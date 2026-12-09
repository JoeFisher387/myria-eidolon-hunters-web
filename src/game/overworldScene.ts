import type { Scene } from "../engine/game";
import type { InputManager, Direction } from "../engine/input";
import { Camera } from "../engine/camera";
import { TILE_SIZE, TERRAIN_COLORS, type TerrainTile } from "../engine/tilemap";
import { generateWorld, type GeneratedWorld, type TownInfo } from "./worldMapGenerator";
import type { GameState } from "./gameState";
import { badgeCount } from "./gameState";
import { getEncounterTable } from "../data/encounterTables";
import { getNode } from "../data/worldGraph";
import { getTerrainImage, getDoorImage, getDecorImage, type DoorKind } from "../engine/sprites";
import { drawTrainerSprite } from "../engine/trainerSprite";

const STEP_SECONDS = 0.16; // time to slide one tile - classic-handheld-ish pace
const ENCOUNTER_CHANCE_PER_STEP = 0.12;

export interface OverworldCallbacks {
  onWildEncounter: (encounterProfileId: string, fallbackNodeId: string) => void;
  onGymChallenge: (cityId: string) => void;
  onShop: (cityId: string) => void;
  onHealing: (cityId: string) => void;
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

  constructor(state: GameState, callbacks: OverworldCallbacks) {
    this.world = generateWorld();
    this.state = state;
    this.callbacks = callbacks;
    this.pixelX = (state.playerTileX + 0.5) * TILE_SIZE;
    this.pixelY = (state.playerTileY + 0.5) * TILE_SIZE;
  }

  onEnter(): void {
    this.pixelX = (this.state.playerTileX + 0.5) * TILE_SIZE;
    this.pixelY = (this.state.playerTileY + 0.5) * TILE_SIZE;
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

    if ((tile.terrain === "Route" || tile.terrain === "Grass") && tile.edgeId) {
      const route = this.world.routesByEdgeId.get(tile.edgeId);
      if (route?.encounterProfileId && Math.random() < ENCOUNTER_CHANCE_PER_STEP) {
        const table = getEncounterTable(route.encounterProfileId);
        if (table) {
          this.callbacks.onWildEncounter(route.encounterProfileId, route.fromCityId);
        }
      }
    }
  }

  private tryInteract(): void {
    const [dx, dy] = directionDelta(this.state.facing);
    const facingX = this.state.playerTileX + dx;
    const facingY = this.state.playerTileY + dy;

    // A building triggers whether the player is standing on its tile or
    // facing it from next door - the player can land exactly on a 1-tile
    // marker (e.g. after walking straight toward it), not just beside it.
    const isAtBuilding = (tile: { x: number; y: number }): boolean =>
      isAt(tile, facingX, facingY) || isAt(tile, this.state.playerTileX, this.state.playerTileY);

    for (const town of this.world.towns.values()) {
      if (isAtBuilding(town.gymTile)) {
        this.callbacks.onGymChallenge(town.cityId);
        return;
      }
      if (isAtBuilding(town.shopTile)) {
        this.callbacks.onShop(town.cityId);
        return;
      }
      if (isAtBuilding(town.healingTile)) {
        this.callbacks.onHealing(town.cityId);
        return;
      }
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
    this.renderPlayer(ctx, width, height);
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

export function cityDisplayName(cityId: string): string {
  return getNode(cityId)?.displayName ?? cityId;
}
