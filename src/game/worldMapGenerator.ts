/**
 * Builds a walkable Tilemap from the ported WorldGraph data: a small open
 * "town" area per city, and a story-spine "route" corridor connecting each
 * consecutive pair - mirroring the Roblox version's deterministic
 * island+corridor MVP geometry (see that repo's ProceduralWorldService
 * header), just as 2D tiles instead of 3D parts.
 */

import { CITIES, STORY_SPINE_ORDER, WORLD_EDGES } from "../data/worldGraph";
import { Tilemap } from "../engine/tilemap";

const SCALE = 1 / 8;
const TOWN_RADIUS = 6;
/** The walkable grass field flanking each route - this is the "where do I grind wild encounters" space. */
const ROUTE_FIELD_HALF_WIDTH = 5;
/** A narrower dirt path running down the middle of that field, for a readable route through the grass. */
const ROUTE_PATH_HALF_WIDTH = 1;
const MARGIN = 10;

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

/**
 * Stamps a whole walkable field along a route: a wide band of wild-encounter Grass (the actual
 * "where do I train" space, à la a classic handheld RPG's tall grass) with a narrower dirt Route
 * path running down the middle of it so the way through is still readable. Both carry the edge's
 * id, so either one rolls wild encounters and is blocked by the same badge gate.
 */
function stampRoute(tilemap: Tilemap, x0: number, y0: number, x1: number, y1: number, edgeId: string) {
  const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  const centers: Array<{ cx: number; cy: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    centers.push({ cx: Math.round(x0 + (x1 - x0) * t), cy: Math.round(y0 + (y1 - y0) * t) });
  }

  for (const { cx, cy } of centers) {
    for (let dy = -ROUTE_FIELD_HALF_WIDTH; dy <= ROUTE_FIELD_HALF_WIDTH; dy++) {
      for (let dx = -ROUTE_FIELD_HALF_WIDTH; dx <= ROUTE_FIELD_HALF_WIDTH; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        const existing = tilemap.get(px, py);
        if (existing && existing.terrain === "Void") {
          tilemap.set(px, py, { terrain: "Grass", edgeId });
        }
      }
    }
  }
  // Second pass so the dirt path always wins over grass where the two overlap.
  for (const { cx, cy } of centers) {
    for (let dy = -ROUTE_PATH_HALF_WIDTH; dy <= ROUTE_PATH_HALF_WIDTH; dy++) {
      for (let dx = -ROUTE_PATH_HALF_WIDTH; dx <= ROUTE_PATH_HALF_WIDTH; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        const existing = tilemap.get(px, py);
        if (existing && existing.terrain === "Grass" && existing.edgeId === edgeId) {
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
      gymTile: { x: tile.x + 4, y: tile.y },
      shopTile: { x: tile.x - 4, y: tile.y - 2 },
      healingTile: { x: tile.x - 4, y: tile.y + 2 },
    });
  }

  return { tilemap, towns, routesByEdgeId };
}

/** Index of story-spine position (1-based) for a city, or undefined if not on the spine. */
export function spineIndexOf(cityId: string): number | undefined {
  const index = STORY_SPINE_ORDER.indexOf(cityId);
  return index === -1 ? undefined : index + 1;
}
