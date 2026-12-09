/**
 * Builds a walkable Tilemap from the ported WorldGraph data: a small open
 * "town" area per city, and a story-spine "route" corridor connecting each
 * consecutive pair - mirroring the Roblox version's deterministic
 * island+corridor MVP geometry (see that repo's ProceduralWorldService
 * header), just as 2D tiles instead of 3D parts.
 */

import { CITIES, STORY_SPINE_ORDER, WORLD_EDGES } from "../data/worldGraph";
import { Tilemap } from "../engine/tilemap";

const SCALE = 1 / 20;
const TOWN_RADIUS = 3;
const ROUTE_HALF_WIDTH = 1;
const MARGIN = 6;

export interface TownInfo {
  cityId: string;
  displayName: string;
  tileX: number;
  tileY: number;
  /** Building positions, relative offsets from the town center already applied. */
  gymTile: { x: number; y: number };
  shopTile: { x: number; y: number };
  healingTile: { x: number; y: number };
}

export interface RouteInfo {
  edgeId: string;
  fromCityId: string;
  toCityId: string;
  requiredBadgeCount?: number;
  encounterProfileId?: string;
}

export interface GeneratedWorld {
  tilemap: Tilemap;
  towns: Map<string, TownInfo>;
  routesByEdgeId: Map<string, RouteInfo>;
}

function worldToTile(x: number, z: number, originX: number, originZ: number): { x: number; y: number } {
  return { x: Math.round(x * SCALE) - originX, y: Math.round(z * SCALE) - originZ };
}

function stampCircle(tilemap: Tilemap, cx: number, cy: number, radius: number, terrain: "TownFloor") {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= radius * radius) {
        tilemap.set(cx + dx, cy + dy, { terrain });
      }
    }
  }
}

function stampRoute(tilemap: Tilemap, x0: number, y0: number, x1: number, y1: number, edgeId: string) {
  const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x0 + (x1 - x0) * t);
    const cy = Math.round(y0 + (y1 - y0) * t);
    for (let dy = -ROUTE_HALF_WIDTH; dy <= ROUTE_HALF_WIDTH; dy++) {
      for (let dx = -ROUTE_HALF_WIDTH; dx <= ROUTE_HALF_WIDTH; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        const existing = tilemap.get(px, py);
        if (existing && existing.terrain === "Void") {
          tilemap.set(px, py, { terrain: "Route", edgeId });
        }
      }
    }
  }
}

export function generateWorld(): GeneratedWorld {
  const minX = Math.min(...CITIES.map((c) => c.x)) * SCALE;
  const maxX = Math.max(...CITIES.map((c) => c.x)) * SCALE;
  const minZ = Math.min(...CITIES.map((c) => c.z)) * SCALE;
  const maxZ = Math.max(...CITIES.map((c) => c.z)) * SCALE;

  const originX = Math.floor(minX) - MARGIN;
  const originZ = Math.floor(minZ) - MARGIN;
  const width = Math.ceil(maxX - minX) + MARGIN * 2;
  const height = Math.ceil(maxZ - minZ) + MARGIN * 2;

  const tilemap = new Tilemap(width, height);
  const cityTile = new Map<string, { x: number; y: number }>();
  for (const city of CITIES) {
    cityTile.set(city.id, worldToTile(city.x, city.z, originX, originZ));
  }

  // Routes first, so towns always draw cleanly on top at their junctions.
  const routesByEdgeId = new Map<string, RouteInfo>();
  const spineEdgeIds = new Set(WORLD_EDGES.filter((e) => e.id.startsWith("EDGE_SPINE_")).map((e) => e.id));
  for (const edge of WORLD_EDGES) {
    if (!spineEdgeIds.has(edge.id)) continue;
    const from = cityTile.get(edge.fromNodeId);
    const to = cityTile.get(edge.toNodeId);
    if (!from || !to) continue; // The final spine step (Boreas -> Olympion) isn't a city; skip for this v1 overworld.
    stampRoute(tilemap, from.x, from.y, to.x, to.y, edge.id);
    routesByEdgeId.set(edge.id, {
      edgeId: edge.id,
      fromCityId: edge.fromNodeId,
      toCityId: edge.toNodeId,
      requiredBadgeCount: edge.requiredBadgeCount,
      encounterProfileId: edge.encounterProfileId,
    });
  }

  const towns = new Map<string, TownInfo>();
  for (const city of CITIES) {
    const tile = cityTile.get(city.id)!;
    stampCircle(tilemap, tile.x, tile.y, TOWN_RADIUS, "TownFloor");
    towns.set(city.id, {
      cityId: city.id,
      displayName: city.displayName,
      tileX: tile.x,
      tileY: tile.y,
      gymTile: { x: tile.x + 2, y: tile.y },
      shopTile: { x: tile.x - 2, y: tile.y - 1 },
      healingTile: { x: tile.x - 2, y: tile.y + 1 },
    });
  }

  return { tilemap, towns, routesByEdgeId };
}

/** Index of story-spine position (1-based) for a city, or undefined if not on the spine. */
export function spineIndexOf(cityId: string): number | undefined {
  const index = STORY_SPINE_ORDER.indexOf(cityId);
  return index === -1 ? undefined : index + 1;
}
