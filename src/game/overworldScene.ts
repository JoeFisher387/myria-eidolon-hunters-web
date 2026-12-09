import type { Scene } from "../engine/game";
import type { InputManager, Direction } from "../engine/input";
import { Camera } from "../engine/camera";
import { TILE_SIZE, TERRAIN_COLORS, type TerrainTile } from "../engine/tilemap";
import { generateWorld, type GeneratedWorld, type TownInfo, type TrainerSpawn, type PickupSpawn } from "./worldMapGenerator";
import type { GameState } from "./gameState";
import { badgeCount } from "./gameState";
import { getEncounterTable } from "../data/encounterTables";
import { getItem } from "../data/itemRegistry";
import { getNode } from "../data/worldGraph";
import { getTerrainImage, getDoorImage, getDecorImage, type DoorKind } from "../engine/sprites";
import { drawTrainerSprite, type TrainerPalette } from "../engine/trainerSprite";

const STEP_SECONDS = 0.16; // time to slide one tile - classic-handheld-ish pace
const ENCOUNTER_CHANCE_PER_STEP = 0.12;
const TRAINER_VISION_RANGE = 4;
const TRAINER_APPROACH_SECONDS = 0.5;
const TRAINER_MESSAGE_SECONDS = 1.1;
const TRAINER_PALETTE: TrainerPalette = { shirt: "#a23b3b", shirtShade: "#7a2b2b" };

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

  private tryStep(dir: Direction): void {
    const [dx, dy] = directionDelta(dir);
    const toX = this.state.playerTileX + dx;
    const toY = this.state.playerTileY + dy;

    if (!this.world.tilemap.isWalkable(toX, toY)) return;

    const tile = this.world.tilemap.get(toX, toY)!;
    if (tile.edgeId) {
      const route = this.world.routesByEdgeId.get(tile.edgeId);
      if (route?.requiredBadgeCount !== undefined && badgeCount(this.state) < route.requiredBadgeCount) {
        this.callbacks.onToast(`The road is sealed - you need ${route.requiredBadgeCount} badge(s) to continue.`);
        return;
      }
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

    // Walking straight onto a building's door auto-enters it - no interact press needed (handy on mobile).
    if (this.triggerBuildingAt(this.state.playerTileX, this.state.playerTileY)) return;

    const pickupIndex = this.pickups.findIndex((p) => isAt(p.tile, this.state.playerTileX, this.state.playerTileY));
    if (pickupIndex !== -1) {
      const pickup = this.pickups[pickupIndex];
      this.pickups.splice(pickupIndex, 1);
      this.state.collectedPickups.add(pickup.id);
      const item = getItem(pickup.itemId);
      this.callbacks.onToast(`You found ${pickup.quantity > 1 ? `${pickup.quantity}x ` : ""}${item.displayName}!`);
      this.callbacks.onPickupItem(pickup.itemId, pickup.quantity);
    }

    if ((tile.terrain === "Route" || tile.terrain === "Grass") && tile.edgeId) {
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

  /** "Eye contact": a trainer facing roughly toward the player, within range, forces a battle. */
  private checkTrainerVision(): void {
    for (const trainer of this.trainers) {
      const [fx, fy] = directionDelta(trainer.facing);
      const dx = this.state.playerTileX - trainer.tileX;
      const dy = this.state.playerTileY - trainer.tileY;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.5 || dist > TRAINER_VISION_RANGE) continue;
      const dot = (dx * fx + dy * fy) / dist;
      if (dot < 0.7) continue; // Outside roughly a 45-degree forward cone.

      this.beginTrainerEncounter(trainer, dx, dy, dist);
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
  }

  private updateTrainerEncounter(dt: number): void {
    const trainer = this.activeTrainerEncounter;
    if (!trainer) return;

    if (this.encounterPhase === "Approach") {
      this.encounterElapsed += dt;
      const t = Math.min(1, this.encounterElapsed / TRAINER_APPROACH_SECONDS);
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
        if (terrain === "Grass") this.renderGrassDecor(ctx, tx, ty, screenX, screenY);
      }
    }

    this.renderBuildings(ctx, topLeft);
    this.renderPickups(ctx, topLeft);
    this.renderTrainers(ctx, topLeft);
    this.renderPlayer(ctx, width, height);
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

  /** A sparse, deterministic scatter of trees/bushes on open grass tiles - purely decorative (no collision change). */
  private renderGrassDecor(ctx: CanvasRenderingContext2D, tx: number, ty: number, screenX: number, screenY: number): void {
    const h = ((tx * 92821) ^ (ty * 68917)) >>> 0;
    const roll = h % 23;
    if (roll === 0) {
      const tree = getDecorImage("Tree");
      if (tree) ctx.drawImage(tree, screenX - TILE_SIZE * 0.1, screenY - TILE_SIZE * 0.5, TILE_SIZE * 1.2, TILE_SIZE * 1.2);
    } else if (roll === 1) {
      const bush = getDecorImage("Bush");
      if (bush) ctx.drawImage(bush, screenX, screenY + TILE_SIZE * 0.1, TILE_SIZE * 0.8, TILE_SIZE * 0.8);
    }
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
