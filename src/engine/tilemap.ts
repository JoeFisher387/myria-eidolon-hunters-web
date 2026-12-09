/** A simple tile grid: generic storage + helpers shared by the generator and the overworld renderer. */

import type { Direction } from "./input";

export const TILE_SIZE = 48;

export type TerrainTile = "Void" | "Grass" | "Route" | "TownFloor" | "Water" | "Wall" | "Cave" | "Ledge" | "Mountain";

export interface TileData {
  terrain: TerrainTile;
  /** Set on Route/field tiles belonging to a world-graph edge - drives encounters + badge/flag gating. */
  edgeId?: string;
  /** A scattered obstacle (tree/rock) occupying this tile - blocks movement, same tile keeps its base terrain for rendering underneath. */
  blocked?: boolean;
  /** Decorative (or obstacle) prop drawn on top of the base terrain. */
  decor?: "Tree" | "Bush" | "Rock";
  /** Set on "Ledge" tiles: the one direction a player may step onto/through this tile from - stepping in from any other side is blocked, so you can hop down to backtrack but can't climb back up. */
  ledgeDir?: Direction;
}

export class Tilemap {
  readonly width: number;
  readonly height: number;
  private tiles: TileData[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.tiles = new Array(width * height).fill(null).map(() => ({ terrain: "Void" as TerrainTile }));
  }

  private index(x: number, y: number): number {
    return y * this.width + x;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x: number, y: number): TileData | undefined {
    if (!this.inBounds(x, y)) return undefined;
    return this.tiles[this.index(x, y)];
  }

  set(x: number, y: number, data: TileData): void {
    if (!this.inBounds(x, y)) return;
    this.tiles[this.index(x, y)] = data;
  }

  /** Base physical walkability, ignoring direction-dependent rules (Ledges) and save-state-dependent rules (Water/Surf, badge/flag gates) - see OverworldScene.canEnterTile for the full check used during play. */
  isWalkable(x: number, y: number): boolean {
    const tile = this.get(x, y);
    if (!tile) return false;
    if (tile.blocked) return false;
    return tile.terrain !== "Void" && tile.terrain !== "Water" && tile.terrain !== "Wall" && tile.terrain !== "Mountain";
  }
}

export const TERRAIN_COLORS: Record<TerrainTile, string> = {
  Void: "#05060a",
  Grass: "#3a7d3c",
  Route: "#8a7a4e",
  TownFloor: "#c9b989",
  Water: "#2a5fa8",
  Wall: "#222222",
  Cave: "#4a4452",
  Ledge: "#6b5a3a",
  Mountain: "#38402e",
};
