import type { Scene } from "../engine/game";
import type { InputManager, Direction } from "../engine/input";
import { Camera } from "../engine/camera";
import { TILE_SIZE, TERRAIN_COLORS, type TerrainTile, type TileData } from "../engine/tilemap";
import { generateWorld, TOWN_RADIUS, type GeneratedWorld, type TownInfo, type TrainerSpawn, type PickupSpawn } from "./worldMapGenerator";
import type { GameState } from "./gameState";
import { badgeCount, grantFlag } from "./gameState";
import { getEncounterTable } from "../data/encounterTables";
import { getItem } from "../data/itemRegistry";
import { getNode } from "../data/worldGraph";
import { getTerrainImage, getDoorImage, getDecorImage, type DoorKind } from "../engine/sprites";
import { drawTrainerSprite, type TrainerPalette } from "../engine/trainerSprite";

const STEP_SECONDS = 0.22; // time to slide one tile - classic-handheld-ish pace
const ENCOUNTER_CHANCE_PER_STEP = 0.12;
const TRAINER_VISION_RANGE = 4;
/** Seconds per tile while a trainer dashes up to the player - same per-tile pace as ordinary movement, not a fixed-length lunge (which made far-off trainers look like they teleported in). */
const TRAINER_APPROACH_SECONDS_PER_TILE = STEP_SECONDS;
const TRAINER_MESSAGE_SECONDS = 1.1;
const TRAINER_PALETTE: TrainerPalette = { shirt: "#a23b3b", shirtShade: "#7a2b2b" };
/** Terrain a wild Eidolon can actually be hiding in - the dirt path/town floor/cobble never rolls an encounter. */
const ENCOUNTER_TERRAIN = new Set<TerrainTile>(["Grass", "Cave", "Water"]);
/** A ground item that, once picked up, also unlocks the matching branch-route gate (see worldGraph.ts's requiredFlags). */
const ITEM_FLAG_GRANTS: Record<string, string> = { ITEM_LANTERN: "Item_Lantern_Acquired", ITEM_STORM_SUPPLIES: "Quest_StormSuppliesDelivered" };
const FLAG_SEAL_MESSAGES: Record<string, string> = {
  Item_Lantern_Acquired: "It's pitch black in there - you'll need a Lantern to find your way.",
  Ability_Surf_Unlocked: "The water's too deep to wade - you'll need to learn to Surf first.",
  OlympionPass_Acquired: "The arena is sealed without the Olympion Pass.",
  Quest_StormSuppliesDelivered: "A guard blocks the way. \"Orion needs those Storm Supplies from Windswept Pass before I can let anyone through.\"",
};
const GUARD_PALETTE: TrainerPalette = { shirt: "#4a4a6b", shirtShade: "#34344d" };

interface RuntimeTrainer extends TrainerSpawn {
  tileX: number;
  tileY: number;
  pixelX: number;
  pixelY: number;
  facing: Direction;
  target: { x: number; y: number };
  animating: boolean;
  animFrom: { x: number; y: number };
  animTo: { x: number; y: number };
  animElapsed: number;
}

type EncounterPhase = "Approach" | "Message";

export interface OverworldCallbacks {
  onWildEncounter: (encounterProfileId: string, fallbackNodeId: string) => void;
  onGymChallenge: (cityId: string) => void;
  onShop: (cityId: string) => void;
  onHealing: (cityId: string) => void;
  onTrainerBattle: (trainer: { id: string; displayName: string; team: { speciesId: string; level: number }[] }) => void;
  onPickupItem: (itemId: string, quantity: number) => void;
  onToast: (message: string) => void;
  /** A short, non-blocking "you've arrived somewhere new" card - fired whenever the player's current town/route/POI changes. */
  onLocationBanner: (label: string) => void;
  /** Stepping onto a "Dungeon"-type POI's tile (a multi-floor sub-map chokepoint) - swap to its own Scene. */
  onEnterDungeon: (dungeonId: string) => void;
}

export class OverworldScene implements Scene {
  private world: GeneratedWorld;
  private camera = new Camera();
  private state: GameState;
  private callbacks: OverworldCallbacks;

  // Smooth tile-to-tile slide animation state.
  private animating = false;
  private animFrom = { x: 0, y: 0 };
  private animTo = { x: 0, y: 0 };
  private animElapsed = 0;
  private pixelX: number;
  private pixelY: number;

  private trainers: RuntimeTrainer[] = [];
  private pickups: PickupSpawn[] = [];
  private activeTrainerEncounter: RuntimeTrainer | null = null;
  private encounterPhase: EncounterPhase | null = null;
  private encounterElapsed = 0;
  private encounterApproachSeconds = 0;
  private lastAreaLabel: string | undefined;

  constructor(state: GameState, callbacks: OverworldCallbacks) {
    this.world = generateWorld();
    this.state = state;
    this.callbacks = callbacks;
    this.pixelX = (state.playerTileX + 0.5) * TILE_SIZE;
    this.pixelY = (state.playerTileY + 0.5) * TILE_SIZE;
    this.trainers = this.world.trainers.filter((spawn) => !state.defeatedTrainers.has(spawn.id)).map(makeRuntimeTrainer);
    this.pickups = this.world.pickups.filter((spawn) => !state.collectedPickups.has(spawn.id));
  }

  onEnter(): void {
    this.pixelX = (this.state.playerTileX + 0.5) * TILE_SIZE;
    this.pixelY = (this.state.playerTileY + 0.5) * TILE_SIZE;
    this.activeTrainerEncounter = null;
    this.encounterPhase = null;
    // Prune (not rebuild) so an untouched trainer's in-progress patrol position survives a battle elsewhere.
    this.trainers = this.trainers.filter((t) => !this.state.defeatedTrainers.has(t.id));
    this.pickups = this.pickups.filter((p) => !this.state.collectedPickups.has(p.id));
  }

  /** Announces wherever the player actually starts - called once the caller has finished placing them (a fresh game's spawn point, or a save's restored/clamped position), since that happens after this scene is constructed. */
  announceStartingLocation(): void {
    this.lastAreaLabel = this.currentAreaLabel(this.state.playerTileX, this.state.playerTileY);
    if (this.lastAreaLabel) this.callbacks.onLocationBanner(this.lastAreaLabel);
  }

  private currentAreaLabel(x: number, y: number): string | undefined {
    for (const town of this.world.towns.values()) {
      if (Math.hypot(x - town.tileX, y - town.tileY) <= TOWN_RADIUS) return town.displayName;
    }
    const tile = this.world.tilemap.get(x, y);
    if (tile?.edgeId) return this.world.routesByEdgeId.get(tile.edgeId)?.displayName;
    return undefined;
  }

  private announceAreaIfChanged(x: number, y: number): void {
    const label = this.currentAreaLabel(x, y);
    if (label && label !== this.lastAreaLabel) {
      this.callbacks.onLocationBanner(label);
    }
    this.lastAreaLabel = label;
  }

  getWorld(): GeneratedWorld {
    return this.world;
  }

  private inputLocked = false;

  /** Movement/interact are suspended while a DOM menu overlay (Backpack/Shop/Healing) is open. */
  setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
  }

  update(dt: number, input: InputManager): void {
    if (this.inputLocked) {
      this.camera.centerOn(this.pixelX, this.pixelY);
      return;
    }

    if (this.activeTrainerEncounter) {
      this.updateTrainerEncounter(dt);
      this.camera.centerOn(this.pixelX, this.pixelY);
      return;
    }

    for (const trainer of this.trainers) this.updateTrainerPatrol(trainer, dt);
    this.checkTrainerVision();
    if (this.activeTrainerEncounter) {
      this.camera.centerOn(this.pixelX, this.pixelY);
      return;
    }

    if (this.animating) {
      this.animElapsed += dt;
      const t = Math.min(1, this.animElapsed / STEP_SECONDS);
      this.pixelX = lerp(this.animFrom.x, this.animTo.x, t) * TILE_SIZE + TILE_SIZE / 2;
      this.pixelY = lerp(this.animFrom.y, this.animTo.y, t) * TILE_SIZE + TILE_SIZE / 2;
      if (t >= 1) {
        this.animating = false;
        this.onArriveAtTile();
      }
      this.camera.centerOn(this.pixelX, this.pixelY);
      return;
    }

    const dir = input.getDirection();
    if (dir) {
      this.state.facing = dir;
      this.tryStep(dir);
    }

    if (input.isConfirmPressed()) {
      this.tryInteract();
    }

    this.camera.centerOn(this.pixelX, this.pixelY);
  }

  /**
   * The full "can the player actually move onto this tile" check - base terrain, a scattered
   * obstacle, a one-way Ledge's direction, Water needing Surf, and any badge/flag/item gate
   * attached to the route. Tilemap.isWalkable only covers the direction/state-independent part of
   * this; everything that depends on which way you're facing or what you've unlocked lives here.
   */
  private canEnterTile(toX: number, toY: number, dir: Direction): { ok: boolean; message?: string } {
    const tile = this.world.tilemap.get(toX, toY);
    if (!tile || tile.terrain === "Void" || tile.terrain === "Wall" || tile.blocked) return { ok: false };
    if (tile.terrain === "Ledge" && tile.ledgeDir !== dir) return { ok: false };
    if (tile.terrain === "Water" && !this.state.unlockedFlags.has("Ability_Surf_Unlocked")) {
      return { ok: false, message: FLAG_SEAL_MESSAGES.Ability_Surf_Unlocked };
    }
    if (tile.edgeId) {
      const route = this.world.routesByEdgeId.get(tile.edgeId);
      if (route?.requiredBadgeCount !== undefined && badgeCount(this.state) < route.requiredBadgeCount) {
        return { ok: false, message: `The road is sealed - you need ${route.requiredBadgeCount} badge(s) to continue.` };
      }
      const missingFlag = route?.requiredFlags?.find((f) => !this.state.unlockedFlags.has(f));
      if (missingFlag) return { ok: false, message: FLAG_SEAL_MESSAGES[missingFlag] ?? "You can't go this way yet." };
      const missingItem = route?.requiredItems?.find((itemId) => (this.state.inventory.get(itemId) ?? 0) <= 0);
      if (missingItem) return { ok: false, message: "You're missing something you need to go this way." };
    }
    return { ok: true };
  }

  private tryStep(dir: Direction): void {
    const [dx, dy] = directionDelta(dir);
    const toX = this.state.playerTileX + dx;
    const toY = this.state.playerTileY + dy;

    const result = this.canEnterTile(toX, toY, dir);
    if (!result.ok) {
      if (result.message) this.callbacks.onToast(result.message);
      return;
    }

    this.animating = true;
    this.animElapsed = 0;
    this.animFrom = { x: this.state.playerTileX, y: this.state.playerTileY };
    this.animTo = { x: toX, y: toY };
    this.state.playerTileX = toX;
    this.state.playerTileY = toY;
  }

  private onArriveAtTile(): void {
    const tile = this.world.tilemap.get(this.state.playerTileX, this.state.playerTileY);
    if (!tile) return;

    for (const town of this.world.towns.values()) {
      if (town.tileX === this.state.playerTileX && town.tileY === this.state.playerTileY) {
        this.state.currentCityId = town.cityId;
      }
    }

    this.announceAreaIfChanged(this.state.playerTileX, this.state.playerTileY);

    // Walking straight onto a building's door auto-enters it - no interact press needed (handy on mobile).
    if (this.triggerBuildingAt(this.state.playerTileX, this.state.playerTileY)) return;

    for (const [dungeonId, tile] of this.world.dungeonEntrances) {
      if (isAt(tile, this.state.playerTileX, this.state.playerTileY)) {
        this.callbacks.onEnterDungeon(dungeonId);
        return;
      }
    }

    const pickupIndex = this.pickups.findIndex((p) => isAt(p.tile, this.state.playerTileX, this.state.playerTileY));
    if (pickupIndex !== -1) {
      const pickup = this.pickups[pickupIndex];
      this.pickups.splice(pickupIndex, 1);
      this.state.collectedPickups.add(pickup.id);
      const item = getItem(pickup.itemId);
      this.callbacks.onToast(`You found ${pickup.quantity > 1 ? `${pickup.quantity}x ` : ""}${item.displayName}!`);
      this.callbacks.onPickupItem(pickup.itemId, pickup.quantity);
      const grantedFlag = ITEM_FLAG_GRANTS[pickup.itemId];
      if (grantedFlag) grantFlag(this.state, grantedFlag);
    }

    // Only actual tall grass/cave floor/open water hides a wild Eidolon - the dirt path through it never does.
    if (ENCOUNTER_TERRAIN.has(tile.terrain) && tile.edgeId) {
      const route = this.world.routesByEdgeId.get(tile.edgeId);
      if (route?.encounterProfileId && Math.random() < ENCOUNTER_CHANCE_PER_STEP) {
        const table = getEncounterTable(route.encounterProfileId);
        if (table) {
          this.callbacks.onToast("A wild Eidolon attacks!");
          this.callbacks.onWildEncounter(route.encounterProfileId, route.fromCityId);
        }
      }
    }
  }

  private tryInteract(): void {
    // A fallback for a player facing a door without having walked onto it, or one loaded from a
    // save sitting exactly on a door tile (where there's no fresh arrival to auto-trigger on).
    const [dx, dy] = directionDelta(this.state.facing);
    const facingX = this.state.playerTileX + dx;
    const facingY = this.state.playerTileY + dy;
    if (this.triggerBuildingAt(facingX, facingY)) return;
    this.triggerBuildingAt(this.state.playerTileX, this.state.playerTileY);
  }

  /** Fires the matching callback if (x, y) is a Gym/Shop/Healing door tile in any town. Returns whether one fired. */
  private triggerBuildingAt(x: number, y: number): boolean {
    for (const town of this.world.towns.values()) {
      if (isAt(town.gymTile, x, y)) {
        this.callbacks.onGymChallenge(town.cityId);
        return true;
      }
      if (isAt(town.shopTile, x, y)) {
        this.callbacks.onShop(town.cityId);
        return true;
      }
      if (isAt(town.healingTile, x, y)) {
        this.callbacks.onHealing(town.cityId);
        return true;
      }
    }
    return false;
  }

  /** Paces a trainer back and forth between its two patrol tiles, one step at a time. */
  private updateTrainerPatrol(trainer: RuntimeTrainer, dt: number): void {
    if (trainer.animating) {
      trainer.animElapsed += dt;
      const t = Math.min(1, trainer.animElapsed / STEP_SECONDS);
      trainer.pixelX = lerp(trainer.animFrom.x, trainer.animTo.x, t) * TILE_SIZE + TILE_SIZE / 2;
      trainer.pixelY = lerp(trainer.animFrom.y, trainer.animTo.y, t) * TILE_SIZE + TILE_SIZE / 2;
      if (t >= 1) {
        trainer.animating = false;
        trainer.tileX = trainer.animTo.x;
        trainer.tileY = trainer.animTo.y;
        if (trainer.tileX === trainer.target.x && trainer.tileY === trainer.target.y) {
          trainer.target = trainer.target === trainer.patrolA ? trainer.patrolB : trainer.patrolA;
        }
      }
      return;
    }

    const dx = Math.sign(trainer.target.x - trainer.tileX);
    const dy = Math.sign(trainer.target.y - trainer.tileY);
    if (dx === 0 && dy === 0) {
      trainer.target = trainer.target === trainer.patrolA ? trainer.patrolB : trainer.patrolA;
      return;
    }
    trainer.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "Right" : "Left") : dy > 0 ? "Down" : "Up";
    trainer.animating = true;
    trainer.animElapsed = 0;
    trainer.animFrom = { x: trainer.tileX, y: trainer.tileY };
    trainer.animTo = { x: trainer.tileX + dx, y: trainer.tileY + dy };
  }

  /**
   * "Direct eye contact": a trainer only notices the player when standing exactly in the trainer's
   * own row/column, in the direction the trainer is actually facing - not merely somewhere nearby in
   * a wide forward cone. Matches the classic handheld convention (a trainer's sight line is a single
   * straight lane, not a wedge).
   */
  private checkTrainerVision(): void {
    for (const trainer of this.trainers) {
      const dx = this.state.playerTileX - trainer.tileX;
      const dy = this.state.playerTileY - trainer.tileY;
      let inSight = false;
      switch (trainer.facing) {
        case "Up":
          inSight = dx === 0 && dy < 0 && dy >= -TRAINER_VISION_RANGE;
          break;
        case "Down":
          inSight = dx === 0 && dy > 0 && dy <= TRAINER_VISION_RANGE;
          break;
        case "Left":
          inSight = dy === 0 && dx < 0 && dx >= -TRAINER_VISION_RANGE;
          break;
        case "Right":
          inSight = dy === 0 && dx > 0 && dx <= TRAINER_VISION_RANGE;
          break;
      }
      if (!inSight) continue;

      this.beginTrainerEncounter(trainer, dx, dy, Math.hypot(dx, dy));
      return;
    }
  }

  private beginTrainerEncounter(trainer: RuntimeTrainer, dx: number, dy: number, dist: number): void {
    const stopX = this.state.playerTileX - dx / dist;
    const stopY = this.state.playerTileY - dy / dist;
    trainer.animating = false;
    trainer.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "Right" : "Left") : dy > 0 ? "Down" : "Up";
    trainer.animFrom = { x: trainer.pixelX / TILE_SIZE - 0.5, y: trainer.pixelY / TILE_SIZE - 0.5 };
    trainer.animTo = { x: stopX, y: stopY };
    this.activeTrainerEncounter = trainer;
    this.encounterPhase = "Approach";
    this.encounterElapsed = 0;
    this.encounterApproachSeconds = Math.max(TRAINER_APPROACH_SECONDS_PER_TILE, (dist - 1) * TRAINER_APPROACH_SECONDS_PER_TILE);
  }

  private updateTrainerEncounter(dt: number): void {
    const trainer = this.activeTrainerEncounter;
    if (!trainer) return;

    if (this.encounterPhase === "Approach") {
      this.encounterElapsed += dt;
      const t = Math.min(1, this.encounterElapsed / this.encounterApproachSeconds);
      trainer.pixelX = lerp(trainer.animFrom.x, trainer.animTo.x, t) * TILE_SIZE + TILE_SIZE / 2;
      trainer.pixelY = lerp(trainer.animFrom.y, trainer.animTo.y, t) * TILE_SIZE + TILE_SIZE / 2;
      if (t >= 1) {
        trainer.tileX = Math.round(trainer.animTo.x);
        trainer.tileY = Math.round(trainer.animTo.y);
        this.encounterPhase = "Message";
        this.encounterElapsed = 0;
        this.callbacks.onToast(`${trainer.displayName} wants to battle!`);
      }
      return;
    }

    this.encounterElapsed += dt;
    if (this.encounterElapsed >= TRAINER_MESSAGE_SECONDS) {
      this.activeTrainerEncounter = null;
      this.encounterPhase = null;
      this.callbacks.onTrainerBattle({ id: trainer.id, displayName: trainer.displayName, team: trainer.team });
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = TERRAIN_COLORS.Void;
    ctx.fillRect(0, 0, width, height);

    const topLeft = this.camera.topLeft(width, height);
    const startTileX = Math.floor(topLeft.x / TILE_SIZE) - 1;
    const startTileY = Math.floor(topLeft.y / TILE_SIZE) - 1;
    const tilesAcross = Math.ceil(width / TILE_SIZE) + 2;
    const tilesDown = Math.ceil(height / TILE_SIZE) + 2;

    for (let ty = startTileY; ty < startTileY + tilesDown; ty++) {
      for (let tx = startTileX; tx < startTileX + tilesAcross; tx++) {
        const tile = this.world.tilemap.get(tx, ty);
        const terrain: TerrainTile = tile?.terrain ?? "Void";
        const screenX = Math.round(tx * TILE_SIZE - topLeft.x);
        const screenY = Math.round(ty * TILE_SIZE - topLeft.y);
        const image = getTerrainImage(terrain);
        if (image) {
          ctx.drawImage(image, screenX, screenY, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = TERRAIN_COLORS[terrain];
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        }
        if (tile?.decor) this.renderDecor(ctx, tile.decor, screenX, screenY);
        if (terrain === "Ledge") this.renderLedgeEdge(ctx, tile!, screenX, screenY);
      }
    }

    this.renderBuildings(ctx, topLeft);
    this.renderPickups(ctx, topLeft);
    this.renderGateNpcs(ctx, topLeft);
    this.renderTrainers(ctx, topLeft);
    this.renderPlayer(ctx, width, height);
  }

  /** A stationary guard standing on a route whose requiredFlags (a quest flag, not badge/item/ability) aren't satisfied yet - purely visual reinforcement of the gate already enforced in canEnterTile. */
  private renderGateNpcs(ctx: CanvasRenderingContext2D, topLeft: { x: number; y: number }): void {
    for (const npc of this.world.gateNpcs) {
      if (npc.requiredFlags.every((f) => this.state.unlockedFlags.has(f))) continue;
      const screenX = Math.round(npc.tile.x * TILE_SIZE - topLeft.x) + TILE_SIZE / 2;
      const screenY = Math.round(npc.tile.y * TILE_SIZE - topLeft.y) + TILE_SIZE / 2;
      drawTrainerSprite(ctx, screenX, screenY, TILE_SIZE, "Down", GUARD_PALETTE);
    }
  }

  private renderPickups(ctx: CanvasRenderingContext2D, topLeft: { x: number; y: number }): void {
    for (const pickup of this.pickups) {
      const screenX = Math.round(pickup.tile.x * TILE_SIZE - topLeft.x) + TILE_SIZE / 2;
      const screenY = Math.round(pickup.tile.y * TILE_SIZE - topLeft.y) + TILE_SIZE / 2;
      ctx.beginPath();
      ctx.arc(screenX, screenY, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#f2d675";
      ctx.fill();
      ctx.strokeStyle = "#7a5a1a";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#4a3410";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", screenX, screenY + 1);
    }
  }

  private renderTrainers(ctx: CanvasRenderingContext2D, topLeft: { x: number; y: number }): void {
    for (const trainer of this.trainers) {
      const screenX = Math.round(trainer.pixelX - topLeft.x);
      const screenY = Math.round(trainer.pixelY - topLeft.y);
      drawTrainerSprite(ctx, screenX, screenY, TILE_SIZE, trainer.facing, TRAINER_PALETTE);
      if (this.activeTrainerEncounter === trainer && this.encounterPhase === "Approach") {
        ctx.fillStyle = "#f2d675";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", screenX, screenY - TILE_SIZE * 0.65);
      }
    }
  }

  /** Draws whatever prop the generator scattered onto this tile (see worldMapGenerator.ts's scatterObstacles) - a Tree/Rock here also blocks movement, a Bush is decorative only. */
  private renderDecor(ctx: CanvasRenderingContext2D, decor: NonNullable<TileData["decor"]>, screenX: number, screenY: number): void {
    if (decor === "Tree") {
      const tree = getDecorImage("Tree");
      if (tree) {
        ctx.drawImage(tree, screenX - TILE_SIZE * 0.1, screenY - TILE_SIZE * 0.5, TILE_SIZE * 1.2, TILE_SIZE * 1.2);
        return;
      }
      ctx.fillStyle = "#1f5c2b";
      ctx.beginPath();
      ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE * 0.45, TILE_SIZE * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (decor === "Bush") {
      const bush = getDecorImage("Bush");
      if (bush) {
        ctx.drawImage(bush, screenX, screenY + TILE_SIZE * 0.1, TILE_SIZE * 0.8, TILE_SIZE * 0.8);
        return;
      }
      ctx.fillStyle = "#2f6b33";
      ctx.beginPath();
      ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE * 0.6, TILE_SIZE * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (decor === "Rock") {
      const rock = getDecorImage("Rock");
      if (rock) {
        ctx.drawImage(rock, screenX, screenY, TILE_SIZE, TILE_SIZE);
        return;
      }
      ctx.fillStyle = "#777a82";
      ctx.beginPath();
      ctx.ellipse(screenX + TILE_SIZE / 2, screenY + TILE_SIZE * 0.6, TILE_SIZE * 0.36, TILE_SIZE * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4b4d52";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  /** A short dark "lip" on a Ledge tile's blocked side - the visual tell for which way you can hop it. */
  private renderLedgeEdge(ctx: CanvasRenderingContext2D, tile: TileData, screenX: number, screenY: number): void {
    if (!tile.ledgeDir) return;
    ctx.strokeStyle = "#3f3222";
    ctx.lineWidth = 3;
    ctx.beginPath();
    switch (tile.ledgeDir) {
      case "Up":
        ctx.moveTo(screenX, screenY + TILE_SIZE - 1);
        ctx.lineTo(screenX + TILE_SIZE, screenY + TILE_SIZE - 1);
        break;
      case "Down":
        ctx.moveTo(screenX, screenY + 1);
        ctx.lineTo(screenX + TILE_SIZE, screenY + 1);
        break;
      case "Left":
        ctx.moveTo(screenX + TILE_SIZE - 1, screenY);
        ctx.lineTo(screenX + TILE_SIZE - 1, screenY + TILE_SIZE);
        break;
      case "Right":
        ctx.moveTo(screenX + 1, screenY);
        ctx.lineTo(screenX + 1, screenY + TILE_SIZE);
        break;
    }
    ctx.stroke();
  }

  private renderBuildings(ctx: CanvasRenderingContext2D, topLeft: { x: number; y: number }): void {
    for (const town of this.world.towns.values()) {
      this.renderBuildingMarker(ctx, topLeft, town.gymTile, "Gym", "#c9a338", "G");
      this.renderBuildingMarker(ctx, topLeft, town.shopTile, "Shop", "#8a5a2b", "$");
      this.renderBuildingMarker(ctx, topLeft, town.healingTile, "Healing", "#d05a7a", "+");
      this.renderLabel(ctx, topLeft, town);
    }
  }

  private renderBuildingMarker(
    ctx: CanvasRenderingContext2D,
    topLeft: { x: number; y: number },
    tile: { x: number; y: number },
    kind: DoorKind,
    badgeColor: string,
    glyph: string,
  ): void {
    const screenX = Math.round(tile.x * TILE_SIZE - topLeft.x);
    const screenY = Math.round(tile.y * TILE_SIZE - topLeft.y);
    const door = getDoorImage(kind);
    if (door) {
      ctx.drawImage(door, screenX, screenY, TILE_SIZE, TILE_SIZE);
    } else {
      ctx.fillStyle = badgeColor;
      ctx.fillRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
    // A small color-coded badge keeps the building type instantly readable even with a real door sprite.
    const badgeR = 7;
    const badgeX = screenX + TILE_SIZE - badgeR - 1;
    const badgeY = screenY + badgeR + 1;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#1a1a1a";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(glyph, badgeX, badgeY + 1);
  }

  private renderLabel(ctx: CanvasRenderingContext2D, topLeft: { x: number; y: number }, town: TownInfo): void {
    const screenX = Math.round(town.tileX * TILE_SIZE - topLeft.x);
    const screenY = Math.round(town.tileY * TILE_SIZE - topLeft.y) - TILE_SIZE * 2.5;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(town.displayName, screenX + TILE_SIZE / 2, screenY);
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    drawTrainerSprite(ctx, width / 2, height / 2, TILE_SIZE, this.state.facing);
  }
}

function directionDelta(dir: Direction): [number, number] {
  switch (dir) {
    case "Up":
      return [0, -1];
    case "Down":
      return [0, 1];
    case "Left":
      return [-1, 0];
    case "Right":
      return [1, 0];
  }
}

function isAt(a: { x: number; y: number }, x: number, y: number): boolean {
  return a.x === x && a.y === y;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function makeRuntimeTrainer(spawn: TrainerSpawn): RuntimeTrainer {
  return {
    ...spawn,
    tileX: spawn.patrolA.x,
    tileY: spawn.patrolA.y,
    pixelX: (spawn.patrolA.x + 0.5) * TILE_SIZE,
    pixelY: (spawn.patrolA.y + 0.5) * TILE_SIZE,
    facing: "Down",
    target: spawn.patrolB,
    animating: false,
    animFrom: { x: spawn.patrolA.x, y: spawn.patrolA.y },
    animTo: { x: spawn.patrolA.x, y: spawn.patrolA.y },
    animElapsed: 0,
  };
}

export function cityDisplayName(cityId: string): string {
  return getNode(cityId)?.displayName ?? cityId;
}
