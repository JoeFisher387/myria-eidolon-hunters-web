/**
 * Thessa Cave: the GDD's terrain-gated shortcut spoke off the Crossroads City (see worldGraph.ts's
 * NODE_THESSA_CAVE). Floor 1 is a plain lantern-lit wild-encounter room; Floor 2 adds a boulder
 * blocking the only doorway through, pushable only once Push Boulders is unlocked (granted at
 * Aethera) - so the shortcut back to Nemea only pays off once you've gone past it and returned.
 * Modeled on BuildingInteriorScene's local-room pattern: movement here never touches the
 * overworld's GameState.playerTileX/Y.
 */

import type { Scene } from "../engine/game";
import type { InputManager, Direction } from "../engine/input";
import { Tilemap, TILE_SIZE, TERRAIN_COLORS } from "../engine/tilemap";
import { getTerrainImage } from "../engine/sprites";
import { drawTrainerSprite } from "../engine/trainerSprite";
import { grantFlag, type GameState } from "./gameState";

const FLOOR_W = 7;
const FLOOR_H = 9;
const CENTER_COL = 3;
const STEP_SECONDS = 0.14;
const ENCOUNTER_CHANCE_PER_STEP = 0.12;
const ENCOUNTER_PROFILE_ID = "ENCOUNTER_THESSA_CAVE";
const PUSH_BOULDERS_FLAG = "Ability_PushBoulders_Unlocked";
const PUZZLE_SOLVED_FLAG = "Puzzle_ThessaCaveBoulder_Solved";

const STAIRS_TILE = { x: CENTER_COL, y: 0 };
const FLOOR1_ENTRANCE_TILE = { x: CENTER_COL, y: FLOOR_H - 1 };
const FLOOR2_ENTRY_TILE = { x: CENTER_COL, y: 0 };
const EXIT_TILE = { x: CENTER_COL, y: FLOOR_H - 1 };
const DOORWAY_ROW = 5;
const BOULDER_START = { x: CENTER_COL, y: DOORWAY_ROW };
const BOULDER_SOLVED_REST = { x: CENTER_COL, y: DOORWAY_ROW + 1 };

export interface CaveDungeonCallbacks {
  onExit: () => void;
  onToast: (message: string) => void;
  onWildEncounter: (encounterProfileId: string) => void;
}

export class CaveDungeonScene implements Scene {
  private state: GameState;
  private callbacks: CaveDungeonCallbacks;
  private floor: 1 | 2 = 1;
  private tilemap: Tilemap;
  private boulderTile: { x: number; y: number } | null = null;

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

  constructor(state: GameState, callbacks: CaveDungeonCallbacks) {
    this.state = state;
    this.callbacks = callbacks;
    this.tilemap = buildFloor(1);
    this.playerTileX = FLOOR1_ENTRANCE_TILE.x;
    this.playerTileY = FLOOR1_ENTRANCE_TILE.y - 1;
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

    if (this.floor === 2 && this.boulderTile && toX === this.boulderTile.x && toY === this.boulderTile.y) {
      if (!this.state.unlockedFlags.has(PUSH_BOULDERS_FLAG)) {
        this.callbacks.onToast("It won't budge - you'd need to be much stronger to move this.");
        return;
      }
      const pushX = toX + dx;
      const pushY = toY + dy;
      const isDoorTile = (p: { x: number; y: number }) => isAt(p, EXIT_TILE) || isAt(p, FLOOR2_ENTRY_TILE);
      // A door carve-out in the border wall has no open tile beside it - if the boulder ever landed
      // there, it could never be rescued sideways again, permanently jamming that door. Never push it there.
      if (!this.tilemap.isWalkable(pushX, pushY) || isDoorTile({ x: pushX, y: pushY })) {
        this.callbacks.onToast("There's no room to push it that way.");
        return;
      }
      this.boulderTile = { x: pushX, y: pushY };
      grantFlag(this.state, PUZZLE_SOLVED_FLAG);
    } else if (!this.tilemap.isWalkable(toX, toY)) {
      return;
    }

    this.animating = true;
    this.animElapsed = 0;
    this.animFrom = { x: this.playerTileX, y: this.playerTileY };
    this.animTo = { x: toX, y: toY };
    this.playerTileX = toX;
    this.playerTileY = toY;
  }

  private onArriveAtTile(): void {
    if (this.floor === 1 && this.playerTileX === STAIRS_TILE.x && this.playerTileY === STAIRS_TILE.y) {
      this.enterFloor2();
      return;
    }
    if (this.floor === 2 && this.playerTileX === EXIT_TILE.x && this.playerTileY === EXIT_TILE.y) {
      this.callbacks.onExit();
      return;
    }

    const tile = this.tilemap.get(this.playerTileX, this.playerTileY);
    if (tile?.terrain === "Cave" && Math.random() < ENCOUNTER_CHANCE_PER_STEP) {
      this.callbacks.onToast("A wild Eidolon attacks!");
      this.callbacks.onWildEncounter(ENCOUNTER_PROFILE_ID);
    }
  }

  private enterFloor2(): void {
    this.floor = 2;
    this.tilemap = buildFloor(2);
    this.boulderTile = this.state.unlockedFlags.has(PUZZLE_SOLVED_FLAG) ? { ...BOULDER_SOLVED_REST } : { ...BOULDER_START };
    this.playerTileX = FLOOR2_ENTRY_TILE.x;
    this.playerTileY = FLOOR2_ENTRY_TILE.y + 1;
    this.pixelX = (this.playerTileX + 0.5) * TILE_SIZE;
    this.pixelY = (this.playerTileY + 0.5) * TILE_SIZE;
    this.facing = "Down";
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = TERRAIN_COLORS.Void;
    ctx.fillRect(0, 0, width, height);

    const offsetX = Math.round((width - FLOOR_W * TILE_SIZE) / 2);
    const offsetY = Math.round((height - FLOOR_H * TILE_SIZE) / 2);

    const caveImage = getTerrainImage("Cave");

    for (let ty = 0; ty < FLOOR_H; ty++) {
      for (let tx = 0; tx < FLOOR_W; tx++) {
        const tile = this.tilemap.get(tx, ty)!;
        const screenX = offsetX + tx * TILE_SIZE;
        const screenY = offsetY + ty * TILE_SIZE;
        if (tile.terrain === "Wall") {
          ctx.fillStyle = TERRAIN_COLORS.Wall;
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        } else {
          if (caveImage) ctx.drawImage(caveImage, screenX, screenY, TILE_SIZE, TILE_SIZE);
          else {
            ctx.fillStyle = TERRAIN_COLORS.Cave;
            ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }

    const markerTile = this.floor === 1 ? STAIRS_TILE : EXIT_TILE;
    const markerScreenX = offsetX + markerTile.x * TILE_SIZE;
    const markerScreenY = offsetY + markerTile.y * TILE_SIZE;
    ctx.fillStyle = "#f2d675";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.floor === 1 ? "v" : "EXIT", markerScreenX + TILE_SIZE / 2, markerScreenY + TILE_SIZE / 2);

    if (this.boulderTile) {
      const bx = offsetX + this.boulderTile.x * TILE_SIZE;
      const by = offsetY + this.boulderTile.y * TILE_SIZE;
      ctx.fillStyle = "#777a82";
      ctx.beginPath();
      ctx.ellipse(bx + TILE_SIZE / 2, by + TILE_SIZE * 0.55, TILE_SIZE * 0.4, TILE_SIZE * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4b4d52";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    drawTrainerSprite(ctx, offsetX + this.pixelX, offsetY + this.pixelY, TILE_SIZE, this.facing);

    ctx.fillStyle = "#f2d675";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Thessa Cave - Floor ${this.floor}`, width / 2, offsetY - 14);
  }
}

function buildFloor(floor: 1 | 2): Tilemap {
  const map = new Tilemap(FLOOR_W, FLOOR_H);
  for (let y = 0; y < FLOOR_H; y++) {
    for (let x = 0; x < FLOOR_W; x++) {
      const isBorder = x === 0 || y === 0 || x === FLOOR_W - 1 || y === FLOOR_H - 1;
      map.set(x, y, { terrain: isBorder ? "Wall" : "Cave" });
    }
  }
  // Carve the entrance/stairs/exit doors through the border, matching BuildingInteriorScene's convention.
  if (floor === 1) {
    map.set(FLOOR1_ENTRANCE_TILE.x, FLOOR1_ENTRANCE_TILE.y, { terrain: "Cave" });
    map.set(STAIRS_TILE.x, STAIRS_TILE.y, { terrain: "Cave" });
  } else {
    map.set(FLOOR2_ENTRY_TILE.x, FLOOR2_ENTRY_TILE.y, { terrain: "Cave" });
    map.set(EXIT_TILE.x, EXIT_TILE.y, { terrain: "Cave" });
    // A wall row with a single one-tile doorway (where the boulder sits) splits the floor into two rooms.
    for (let x = 1; x < FLOOR_W - 1; x++) {
      if (x !== CENTER_COL) map.set(x, DOORWAY_ROW, { terrain: "Wall" });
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

function isAt(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  return a.x === b.x && a.y === b.y;
}
