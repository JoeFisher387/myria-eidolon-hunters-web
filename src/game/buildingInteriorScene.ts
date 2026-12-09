/**
 * A small, fixed-size room entered when the player walks through a Gym/Shop/Healing door outside.
 * Movement is local to the room only - the overworld's GameState.playerTileX/Y is left untouched
 * while inside, so a battle/menu triggered from here can return straight to the overworld without
 * this scene ever having to reconcile two coordinate spaces.
 */

import type { Scene } from "../engine/game";
import type { InputManager, Direction } from "../engine/input";
import { Tilemap, TILE_SIZE, TERRAIN_COLORS } from "../engine/tilemap";
import { getTerrainImage, getDoorImage } from "../engine/sprites";
import { drawTrainerSprite, type TrainerPalette } from "../engine/trainerSprite";

const ROOM_W = 7;
const ROOM_H = 6;
const STEP_SECONDS = 0.14;

export type BuildingKind = "Shop" | "Healing" | "Gym";

const NPC_PALETTES: Record<BuildingKind, TrainerPalette> = {
  Shop: { shirt: "#8a5a2b", shirtShade: "#6b4620" },
  Healing: { shirt: "#d05a7a", shirtShade: "#a84562" },
  Gym: { shirt: "#c9a338", shirtShade: "#9c7d29" },
};

const NPC_LABELS: Record<BuildingKind, string> = {
  Shop: "Shopkeeper",
  Healing: "Nurse",
  Gym: "Gym Leader",
};

export interface BuildingInteriorCallbacks {
  /** Fired once, when the player walks up to the counter/leader - never re-fires until they step away and back. */
  onApproachNpc: () => void;
  onExit: () => void;
}

export class BuildingInteriorScene implements Scene {
  private kind: BuildingKind;
  private title: string;
  private callbacks: BuildingInteriorCallbacks;
  private tilemap: Tilemap;

  private readonly npcTile = { x: Math.floor(ROOM_W / 2), y: 1 };
  private readonly approachTile = { x: Math.floor(ROOM_W / 2), y: 2 };
  private readonly doorTile = { x: Math.floor(ROOM_W / 2), y: ROOM_H - 1 };

  private inputLocked = false;
  private animating = false;
  private animFrom = { x: 0, y: 0 };
  private animTo = { x: 0, y: 0 };
  private animElapsed = 0;
  private pixelX: number;
  private pixelY: number;
  private playerTileX: number;
  private playerTileY: number;
  private facing: Direction = "Up";
  private atCounter = false; // Guards onApproachNpc from re-firing every frame while standing still on the tile.

  constructor(kind: BuildingKind, title: string, callbacks: BuildingInteriorCallbacks) {
    this.kind = kind;
    this.title = title;
    this.callbacks = callbacks;
    this.tilemap = buildRoom(this.doorTile);
    this.playerTileX = Math.floor(ROOM_W / 2);
    this.playerTileY = ROOM_H - 2;
    this.pixelX = (this.playerTileX + 0.5) * TILE_SIZE;
    this.pixelY = (this.playerTileY + 0.5) * TILE_SIZE;
  }

  setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
  }

  update(dt: number, input: InputManager): void {
    if (this.inputLocked) return;

    if (this.animating) {
      this.animElapsed += dt;
      const t = Math.min(1, this.animElapsed / STEP_SECONDS);
      this.pixelX = lerp(this.animFrom.x, this.animTo.x, t) * TILE_SIZE + TILE_SIZE / 2;
      this.pixelY = lerp(this.animFrom.y, this.animTo.y, t) * TILE_SIZE + TILE_SIZE / 2;
      if (t >= 1) {
        this.animating = false;
        this.onArriveAtTile();
      }
      return;
    }

    const dir = input.getDirection();
    if (dir) {
      this.facing = dir;
      this.tryStep(dir);
    }
  }

  private tryStep(dir: Direction): void {
    const [dx, dy] = directionDelta(dir);
    const toX = this.playerTileX + dx;
    const toY = this.playerTileY + dy;
    if (!this.canWalk(toX, toY)) return;

    this.animating = true;
    this.animElapsed = 0;
    this.animFrom = { x: this.playerTileX, y: this.playerTileY };
    this.animTo = { x: toX, y: toY };
    this.playerTileX = toX;
    this.playerTileY = toY;
  }

  private canWalk(x: number, y: number): boolean {
    if (x === this.npcTile.x && y === this.npcTile.y) return false; // The counter/leader blocks the tile like a solid obstacle.
    return this.tilemap.isWalkable(x, y);
  }

  private onArriveAtTile(): void {
    const atCounterNow = this.playerTileX === this.approachTile.x && this.playerTileY === this.approachTile.y;
    if (atCounterNow && !this.atCounter) {
      this.callbacks.onApproachNpc();
    }
    this.atCounter = atCounterNow;

    if (this.playerTileX === this.doorTile.x && this.playerTileY === this.doorTile.y) {
      this.callbacks.onExit();
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = TERRAIN_COLORS.Void;
    ctx.fillRect(0, 0, width, height);

    const offsetX = Math.round((width - ROOM_W * TILE_SIZE) / 2);
    const offsetY = Math.round((height - ROOM_H * TILE_SIZE) / 2);

    const floorImage = getTerrainImage("TownFloor");
    const doorImage = getDoorImage(this.kind);

    for (let ty = 0; ty < ROOM_H; ty++) {
      for (let tx = 0; tx < ROOM_W; tx++) {
        const tile = this.tilemap.get(tx, ty)!;
        const screenX = offsetX + tx * TILE_SIZE;
        const screenY = offsetY + ty * TILE_SIZE;
        if (tile.terrain === "Wall") {
          ctx.fillStyle = TERRAIN_COLORS.Wall;
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        } else {
          if (floorImage) ctx.drawImage(floorImage, screenX, screenY, TILE_SIZE, TILE_SIZE);
          else {
            ctx.fillStyle = TERRAIN_COLORS.TownFloor;
            ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }

    const doorScreenX = offsetX + this.doorTile.x * TILE_SIZE;
    const doorScreenY = offsetY + this.doorTile.y * TILE_SIZE;
    if (doorImage) ctx.drawImage(doorImage, doorScreenX, doorScreenY, TILE_SIZE, TILE_SIZE);

    const npcScreenX = offsetX + this.npcTile.x * TILE_SIZE + TILE_SIZE / 2;
    const npcScreenY = offsetY + this.npcTile.y * TILE_SIZE + TILE_SIZE / 2;
    drawTrainerSprite(ctx, npcScreenX, npcScreenY, TILE_SIZE, "Down", NPC_PALETTES[this.kind]);
    ctx.fillStyle = "#e6e6e6";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(NPC_LABELS[this.kind], npcScreenX, npcScreenY + TILE_SIZE * 0.62);

    drawTrainerSprite(ctx, offsetX + this.pixelX, offsetY + this.pixelY, TILE_SIZE, this.facing);

    ctx.fillStyle = "#f2d675";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(this.title, width / 2, offsetY - 14);
  }
}

function buildRoom(doorTile: { x: number; y: number }): Tilemap {
  const map = new Tilemap(ROOM_W, ROOM_H);
  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const isBorder = x === 0 || y === 0 || x === ROOM_W - 1 || y === ROOM_H - 1;
      const isDoor = x === doorTile.x && y === doorTile.y;
      map.set(x, y, { terrain: isBorder && !isDoor ? "Wall" : "TownFloor" });
    }
  }
  return map;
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
