/** A simple tile grid: generic storage + helpers shared by the generator and the overworld renderer. */

export const TILE_SIZE = 48;

export type TerrainTile = "Void" | "Grass" | "Route" | "TownFloor" | "Water" | "Wall";

export interface TileData {
  terrain: TerrainTile;
  /** Set on Route tiles belonging to a story-spine edge - drives encounters + badge gating. */
  edgeId?: string;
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

  isWalkable(x: number, y: number): boolean {
    const tile = this.get(x, y);
    if (!tile) return false;
    return tile.terrain !== "Void" && tile.terrain !== "Water" && tile.terrain !== "Wall";
  }
}

export const TERRAIN_COLORS: Record<TerrainTile, string> = {
  Void: "#05060a",
  Grass: "#3a7d3c",
  Route: "#8a7a4e",
  TownFloor: "#c9b989",
  Water: "#2a5fa8",
  Wall: "#222222",
};
