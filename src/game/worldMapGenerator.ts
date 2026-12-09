/**
 * Builds a walkable Tilemap from the ported WorldGraph data: a small open "town" area per city,
 * and a route/field corridor for every edge in the graph - not just the story spine. Branch edges
 * (cave entrances, water crossings, shrines/landmarks - see worldGraph.ts's branchEdges()) render
 * with their own terrain (Cave, Water) and carry whatever ability/item/flag gate their destination
 * node defines, so a once-dormant part of the ported data now actually shows up on the map.
 */

import { CITIES, STORY_SPINE_ORDER, WORLD_EDGES, WORLD_NODES, getNode } from "../data/worldGraph";
import type { WorldEdge } from "../data/types";
import { Tilemap, type TerrainTile } from "../engine/tilemap";
import { getEncounterTable } from "../data/encounterTables";
import type { Direction } from "../engine/input";

// A Pokémon-handheld route runs 20-50+ tiles between gates, not the ~10-15 a smaller scale here
// used to give every edge - this is the single lever that beefs up every route/branch at once.
const SCALE = 1 / 5;
export const TOWN_RADIUS = 6;
/** The walkable grass/cave/water field flanking each route - this is the "where do I grind wild encounters" space. */
const ROUTE_FIELD_HALF_WIDTH = 5;
/** A narrower dirt path running down the middle of a land route's field, for a readable way through. */
const ROUTE_PATH_HALF_WIDTH = 1;
/** How far out from the center path a ledge line sits. */
const LEDGE_OFFSET = 3;
const MARGIN = 10;
/** Tiles of Mountain fringe grown out from every walkable area, so the map's edge (and the gap between parallel routes) reads as a mountain/forest wall instead of plain black void. */
const MOUNTAIN_BORDER_THICKNESS = 4;
/** One trainer per this many tiles of open route - a long gauntlet should take several fights to clear, not just one. */
const TILES_PER_TRAINER = 18;
const MAX_TRAINERS_PER_ROUTE = 4;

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
  fromCityId: string; // may be a POI id, not just a city, for a branch edge
  toCityId: string;
  displayName: string;
  requiredBadgeCount?: number;
  /** Story-progress flags required to pass (badge/item/ability gates all normalize to these - see GameState.unlockedFlags). */
  requiredFlags?: string[];
  requiredItems?: string[];
  encounterProfileId?: string;
}

/** A trainer that paces back and forth between two points on a route - one per route edge. */
export interface TrainerSpawn {
  id: string; // = edgeId; stable so a win can be remembered across saves
  displayName: string;
  team: { speciesId: string; level: number }[];
  patrolA: { x: number; y: number };
  patrolB: { x: number; y: number };
}

/** A one-time item lying on the ground along a route. */
export interface PickupSpawn {
  id: string;
  itemId: string;
  quantity: number;
  tile: { x: number; y: number };
}

/** A stationary NPC blocking a route (visually) until an edge's own requiredFlags - the quest-flag NPC roadblock, not a badge/item/ability gate - are satisfied. */
export interface GateNpc {
  tile: { x: number; y: number };
  requiredFlags: string[];
}

export interface GeneratedWorld {
  tilemap: Tilemap;
  towns: Map<string, TownInfo>;
  routesByEdgeId: Map<string, RouteInfo>;
  trainers: TrainerSpawn[];
  pickups: PickupSpawn[];
  /** Overworld tile of each "Dungeon"-type POI (a multi-floor sub-map chokepoint) - stepping onto it swaps to that dungeon's own Scene. Keyed by the POI's node id. */
  dungeonEntrances: Map<string, { x: number; y: number }>;
  gateNpcs: GateNpc[];
}

const TRAINER_NAMES = ["Scout Mira", "Ranger Odo", "Camper Lio", "Hiker Bram", "Trekker Yuna", "Forager Kai", "Wanderer Sol", "Pathfinder Ren", "Drifter Nix"];
const PICKUP_ITEM_POOL = ["ITEM_POTION", "ITEM_STANDARD_CAPSULE"];
/** Branch routes that hand out a key/quest item instead of a random pickup. */
const KEY_ITEM_ROUTES: Record<string, string> = {
  NODE_MYRIA_SOUTH_TRAIL: "ITEM_LANTERN",
  NODE_THESSA_WINDSWEPT_PASS: "ITEM_STORM_SUPPLIES",
};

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

function lineTiles(x0: number, y0: number, x1: number, y1: number): Array<{ cx: number; cy: number }> {
  const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  const centers: Array<{ cx: number; cy: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    centers.push({ cx: Math.round(x0 + (x1 - x0) * t), cy: Math.round(y0 + (y1 - y0) * t) });
  }
  return centers;
}

/**
 * Stamps a whole walkable field along a route - a wide band (the actual "where do I train" space,
 * à la a classic handheld RPG's tall grass/cave floor/open water) and, when `pathTerrain` is given,
 * a narrower strip down the middle that overrides it (a dirt path through grass; caves and water
 * crossings skip this second pass and are just one uniform field). Both carry the edge's id, so any
 * of it rolls wild encounters and is blocked by the same badge/flag gate.
 */
function stampField(
  tilemap: Tilemap,
  centers: Array<{ cx: number; cy: number }>,
  edgeId: string,
  fieldTerrain: TerrainTile,
  pathTerrain: TerrainTile | undefined,
  fieldHalfWidth: number,
  pathHalfWidth: number | undefined,
) {
  for (const { cx, cy } of centers) {
    for (let dy = -fieldHalfWidth; dy <= fieldHalfWidth; dy++) {
      for (let dx = -fieldHalfWidth; dx <= fieldHalfWidth; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        const existing = tilemap.get(px, py);
        if (existing && existing.terrain === "Void") {
          tilemap.set(px, py, { terrain: fieldTerrain, edgeId });
        }
      }
    }
  }
  if (!pathTerrain || pathHalfWidth === undefined) return;
  for (const { cx, cy } of centers) {
    for (let dy = -pathHalfWidth; dy <= pathHalfWidth; dy++) {
      for (let dx = -pathHalfWidth; dx <= pathHalfWidth; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        const existing = tilemap.get(px, py);
        if (existing && existing.terrain === fieldTerrain && existing.edgeId === edgeId) {
          tilemap.set(px, py, { terrain: pathTerrain, edgeId });
        }
      }
    }
  }
}

/**
 * Carves two one-way "hop down toward the path" lines into a land route's grass field, Pokémon
 * ledge-style: cross one moving toward the center path and you're through for good, but you can't
 * come back the way you came - so wandering out into the deep grass still has a quick, fight-free
 * way back to the safe path without walking out the same way you walked in.
 */
function stampLedges(
  tilemap: Tilemap,
  centers: Array<{ cx: number; cy: number }>,
  edgeId: string,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const totalDx = to.x - from.x;
  const totalDy = to.y - from.y;
  const horizontal = Math.abs(totalDx) >= Math.abs(totalDy);
  const start = Math.floor(centers.length * 0.15);
  const end = Math.ceil(centers.length * 0.85);
  for (let i = start; i < end; i++) {
    const { cx, cy } = centers[i];
    if (horizontal) {
      placeLedge(tilemap, cx, cy + LEDGE_OFFSET, edgeId, "Up");
      placeLedge(tilemap, cx, cy - LEDGE_OFFSET, edgeId, "Down");
    } else {
      placeLedge(tilemap, cx + LEDGE_OFFSET, cy, edgeId, "Left");
      placeLedge(tilemap, cx - LEDGE_OFFSET, cy, edgeId, "Right");
    }
  }
}

function placeLedge(tilemap: Tilemap, x: number, y: number, edgeId: string, dir: Direction) {
  const existing = tilemap.get(x, y);
  if (existing && existing.terrain === "Grass" && existing.edgeId === edgeId) {
    tilemap.set(x, y, { terrain: "Ledge", edgeId, ledgeDir: dir });
  }
}

function hasBlockedNeighbor(tilemap: Tilemap, x: number, y: number): boolean {
  return !!(tilemap.get(x + 1, y)?.blocked || tilemap.get(x - 1, y)?.blocked || tilemap.get(x, y + 1)?.blocked || tilemap.get(x, y - 1)?.blocked);
}

/** A sparse, deterministic scatter of trees (block movement) and bushes (purely decorative) in grass, and rocks (block) in caves. */
function scatterObstacles(tilemap: Tilemap): void {
  for (let y = 0; y < tilemap.height; y++) {
    for (let x = 0; x < tilemap.width; x++) {
      const tile = tilemap.get(x, y);
      if (!tile) continue;
      const h = ((x * 92821) ^ (y * 68917)) >>> 0;
      const roll = h % 100;
      if (tile.terrain === "Grass") {
        if (roll < 5) {
          if (!hasBlockedNeighbor(tilemap, x, y)) tilemap.set(x, y, { ...tile, decor: "Tree", blocked: true });
        } else if (roll < 9) {
          tilemap.set(x, y, { ...tile, decor: "Bush" });
        }
      } else if (tile.terrain === "Cave") {
        if (roll < 6 && !hasBlockedNeighbor(tilemap, x, y)) {
          tilemap.set(x, y, { ...tile, decor: "Rock", blocked: true });
        }
      }
    }
  }
}

/**
 * Grows a Mountain fringe out of every patch of Void that touches something walkable, a few tiles
 * thick - so the edge of the explored world (and the gap between two routes that run near each
 * other) reads as a mountain/forest wall you've hit the limit of, not an abrupt cut to black.
 */
function addMountainBorder(tilemap: Tilemap, thickness: number): void {
  for (let pass = 0; pass < thickness; pass++) {
    const toConvert: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < tilemap.height; y++) {
      for (let x = 0; x < tilemap.width; x++) {
        const tile = tilemap.get(x, y);
        if (!tile || tile.terrain !== "Void") continue;
        const neighbors = [tilemap.get(x + 1, y), tilemap.get(x - 1, y), tilemap.get(x, y + 1), tilemap.get(x, y - 1)];
        if (neighbors.some((n) => n && n.terrain !== "Void")) toConvert.push({ x, y });
      }
    }
    for (const { x, y } of toConvert) tilemap.set(x, y, { terrain: "Mountain" });
  }
}

/** A branch POI's own name if either endpoint is one, else "A-B Route" for a plain city-to-city edge. */
function routeDisplayName(fromId: string, toId: string): string {
  const fromNode = getNode(fromId);
  const toNode = getNode(toId);
  const poi = toNode && toNode.nodeType !== "City" ? toNode : fromNode && fromNode.nodeType !== "City" ? fromNode : undefined;
  if (poi) return poi.displayName;
  return `${fromNode?.displayName ?? fromId}-${toNode?.displayName ?? toId} Route`;
}

function fieldTerrainFor(edgeType: WorldEdge["edgeType"]): { field: TerrainTile; path: TerrainTile | undefined } {
  if (edgeType === "WaterRoute") return { field: "Water", path: undefined };
  if (edgeType === "CaveRoute") return { field: "Cave", path: undefined };
  return { field: "Grass", path: "Route" };
}

export function generateWorld(): GeneratedWorld {
  const minX = Math.min(...WORLD_NODES.map((n) => n.x)) * SCALE;
  const maxX = Math.max(...WORLD_NODES.map((n) => n.x)) * SCALE;
  const minZ = Math.min(...WORLD_NODES.map((n) => n.z)) * SCALE;
  const maxZ = Math.max(...WORLD_NODES.map((n) => n.z)) * SCALE;

  const originX = Math.floor(minX) - MARGIN;
  const originZ = Math.floor(minZ) - MARGIN;
  const width = Math.ceil(maxX - minX) + MARGIN * 2;
  const height = Math.ceil(maxZ - minZ) + MARGIN * 2;

  const tilemap = new Tilemap(width, height);
  const nodeTile = new Map<string, { x: number; y: number }>();
  for (const node of WORLD_NODES) {
    nodeTile.set(node.id, worldToTile(node.x, node.z, originX, originZ));
  }
  const cityTiles = CITIES.map((c) => nodeTile.get(c.id)!);
  const nearAnyTown = (x: number, y: number) => cityTiles.some((t) => Math.hypot(x - t.x, y - t.y) <= TOWN_RADIUS + 1);

  const routesByEdgeId = new Map<string, RouteInfo>();
  const trainers: TrainerSpawn[] = [];
  const pickups: PickupSpawn[] = [];
  const dungeonEntrances = new Map<string, { x: number; y: number }>();
  const gateNpcs: GateNpc[] = [];

  for (const edge of WORLD_EDGES) {
    if (edge.id.startsWith("EDGE_GYM_")) continue; // in-town door, not an overworld route
    const from = nodeTile.get(edge.fromNodeId);
    const to = nodeTile.get(edge.toNodeId);
    if (!from || !to) continue;

    const centers = lineTiles(from.x, from.y, to.x, to.y);
    const { field, path } = fieldTerrainFor(edge.edgeType);
    stampField(tilemap, centers, edge.id, field, path, ROUTE_FIELD_HALF_WIDTH, path ? ROUTE_PATH_HALF_WIDTH : undefined);
    if (edge.edgeType === "LandRoute" && centers.length >= 8) {
      stampLedges(tilemap, centers, edge.id, from, to);
    }

    const fromNode = getNode(edge.fromNodeId);
    const toNode = getNode(edge.toNodeId);
    const requiredFlags = Array.from(
      new Set([
        ...(edge.requiredAbilities?.map((a) => `Ability_${a}_Unlocked`) ?? []),
        ...(edge.requiredFlags ?? []),
        ...(toNode?.requiredFlags ?? []),
        ...(fromNode?.requiredFlags ?? []),
      ]),
    );

    routesByEdgeId.set(edge.id, {
      edgeId: edge.id,
      fromCityId: edge.fromNodeId,
      toCityId: edge.toNodeId,
      displayName: routeDisplayName(edge.fromNodeId, edge.toNodeId),
      requiredBadgeCount: edge.requiredBadgeCount,
      requiredFlags: requiredFlags.length ? requiredFlags : undefined,
      requiredItems: edge.requiredItems,
      encounterProfileId: edge.encounterProfileId ?? toNode?.encounterProfileId ?? fromNode?.encounterProfileId,
    });

    if (toNode?.nodeType === "Dungeon") dungeonEntrances.set(toNode.id, to);
    // The NPC roadblock itself - an edge's own requiredFlags (a quest flag, not a badge/item/ability
    // gate) also gets a visible guard standing a few tiles into the route from the city side.
    if (edge.requiredFlags?.length) {
      const npcIdx = Math.min(3, centers.length - 1);
      gateNpcs.push({ tile: { x: centers[npcIdx].cx, y: centers[npcIdx].cy }, requiredFlags: edge.requiredFlags });
    }

    if (edge.edgeType === "WaterRoute") continue; // no patrolling trainers or dry-land pickups on a water crossing

    // Trainers/pickups only belong in the open field between towns - a short branch route (the
    // Myria South Trail, the Nemean Cave entrance...) can easily be entirely within a town's own
    // radius at both ends, and spawning a trainer there used to force a battle right at spawn.
    let safeStart = centers.findIndex((c) => !nearAnyTown(c.cx, c.cy));
    let safeEnd = -1;
    for (let i = centers.length - 1; i >= 0; i--) {
      if (!nearAnyTown(centers[i].cx, centers[i].cy)) {
        safeEnd = i;
        break;
      }
    }
    if (safeStart === -1 || safeEnd === -1 || safeEnd <= safeStart) {
      safeStart = -1;
      safeEnd = -1;
    }

    const route = routesByEdgeId.get(edge.id)!;
    const table = route.encounterProfileId ? getEncounterTable(route.encounterProfileId) : undefined;
    if (table && safeStart !== -1 && safeEnd - safeStart >= 4) {
      const span = safeEnd - safeStart;
      const trainerCount = Math.max(1, Math.min(MAX_TRAINERS_PER_ROUTE, Math.floor(span / TILES_PER_TRAINER)));
      const dominant = [...table.entries].sort((a, b) => b.weight - a.weight).slice(0, 2);
      const level = table.levelRangeDefault[1];
      for (let i = 0; i < trainerCount; i++) {
        const segStart = safeStart + Math.floor((span * i) / trainerCount);
        const segEnd = safeStart + Math.floor((span * (i + 1)) / trainerCount);
        const idxA = segStart + Math.floor((segEnd - segStart) * 0.5);
        const idxB = Math.min(segEnd - 1, idxA + 3);
        if (idxB <= idxA) continue;
        trainers.push({
          id: `${edge.id}_T${i}`,
          displayName: TRAINER_NAMES[trainers.length % TRAINER_NAMES.length],
          team: dominant.map((e) => ({ speciesId: e.speciesId, level })),
          patrolA: { x: centers[idxA].cx, y: centers[idxA].cy },
          patrolB: { x: centers[idxB].cx, y: centers[idxB].cy },
        });
      }
    }

    if (safeStart !== -1) {
      const idx = safeStart + Math.floor((safeEnd - safeStart) * 0.75);
      const keyItem = KEY_ITEM_ROUTES[edge.toNodeId] ?? KEY_ITEM_ROUTES[edge.fromNodeId];
      pickups.push({
        id: `PICKUP_${edge.id}`,
        itemId: keyItem ?? PICKUP_ITEM_POOL[pickups.length % PICKUP_ITEM_POOL.length],
        quantity: 1,
        tile: { x: centers[idx].cx, y: centers[idx].cy },
      });
    }
  }

  scatterObstacles(tilemap);

  // A scattered obstacle can't be allowed to land on a tile the player actually needs to reach -
  // a dungeon's own entrance tile, or a ground pickup - so clear any that did.
  for (const tile of dungeonEntrances.values()) {
    const existing = tilemap.get(tile.x, tile.y);
    if (existing?.blocked) tilemap.set(tile.x, tile.y, { ...existing, blocked: false, decor: undefined });
  }
  for (const pickup of pickups) {
    const existing = tilemap.get(pickup.tile.x, pickup.tile.y);
    if (existing?.blocked) tilemap.set(pickup.tile.x, pickup.tile.y, { ...existing, blocked: false, decor: undefined });
  }

  // Towns stamp last, so they always draw cleanly (and clear any stray obstacle) at every junction.
  const towns = new Map<string, TownInfo>();
  for (const city of CITIES) {
    const tile = nodeTile.get(city.id)!;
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

  addMountainBorder(tilemap, MOUNTAIN_BORDER_THICKNESS);

  return { tilemap, towns, routesByEdgeId, trainers, pickups, dungeonEntrances, gateNpcs };
}

/** Index of story-spine position (1-based) for a city, or undefined if not on the spine. */
export function spineIndexOf(cityId: string): number | undefined {
  const index = STORY_SPINE_ORDER.indexOf(cityId);
  return index === -1 ? undefined : index + 1;
}
