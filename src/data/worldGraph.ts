/**
 * Ported from WorldGraphData.luau (GDD section 4): the 10 canonical cities,
 * story spine, and points of interest. PvP arena nodes are dropped (this is
 * the single-player web build - see README); everything else that gates
 * single-player progression carries over.
 */

import type { CityDefinition, WorldEdge, WorldNode } from "./types";

export const CITIES: CityDefinition[] = [
  { id: "CITY_MYRIA", displayName: "Myria", x: -420, z: 420, leader: "Thalos", title: "The Ember Initiate", badgeId: "BADGE_ORIGIN", badgeName: "Origin Badge", biomeId: "Grassland" },
  { id: "CITY_AEGOS", displayName: "Aegos", x: -360, z: 220, leader: "Selene", title: "The Grove Whisperer", badgeId: "BADGE_VERDANT", badgeName: "Verdant Badge", biomeId: "ForestEdge" },
  { id: "CITY_THESSA", displayName: "Thessa", x: -120, z: 80, leader: "Orion", title: "The Wind Duelist", badgeId: "BADGE_ECHO", badgeName: "Echo Badge", biomeId: "Plains" },
  { id: "CITY_NEMEA", displayName: "Nemea", x: -40, z: -60, leader: "Nyx", title: "The Lantern Keeper", badgeId: "BADGE_SHADOW", badgeName: "Shadow Badge", biomeId: "CaveRegion" },
  { id: "CITY_AETHERA", displayName: "Aethera", x: 180, z: -140, leader: "Dorian", title: "The Mirage Master", badgeId: "BADGE_MIRAGE", badgeName: "Mirage Badge", biomeId: "DesertOasis" },
  { id: "CITY_PYRGOS", displayName: "Pyrgos", x: 300, z: -100, leader: "Ignis", title: "The Flame Warden", badgeId: "BADGE_EMBER", badgeName: "Ember Badge", biomeId: "FireMountain" },
  { id: "CITY_ELYSION", displayName: "Elysion", x: 360, z: 60, leader: "Gaia", title: "The Harvest Matron", badgeId: "BADGE_BLOOM", badgeName: "Bloom Badge", biomeId: "Farmland" },
  { id: "CITY_DELPHOS", displayName: "Delphos", x: -40, z: 360, leader: "Nereus", title: "The Tidecaller", badgeId: "BADGE_TIDAL", badgeName: "Tidal Badge", biomeId: "CoastalPort" },
  { id: "CITY_NAXIA", displayName: "Naxia", x: 220, z: 360, leader: "Lyra", title: "The Beacon Seer", badgeId: "BADGE_BEACON", badgeName: "Beacon Badge", biomeId: "IslandVillage" },
  { id: "CITY_BOREAS", displayName: "Boreas", x: 420, z: 420, leader: "Krios", title: "The Frost Sentinel", badgeId: "BADGE_GLACIAL", badgeName: "Glacial Badge", biomeId: "FrozenIsland" },
];

export const STORY_SPINE_ORDER: string[] = [
  "CITY_MYRIA",
  "CITY_AEGOS",
  "CITY_THESSA",
  "CITY_NEMEA",
  "CITY_AETHERA",
  "CITY_PYRGOS",
  "CITY_ELYSION",
  "CITY_DELPHOS",
  "CITY_NAXIA",
  "CITY_BOREAS",
];

function cityNodes(): WorldNode[] {
  return CITIES.map((city) => ({
    id: city.id,
    displayName: city.displayName,
    nodeType: "City",
    x: city.x,
    z: city.z,
    biomeId: city.biomeId,
    regionId: city.id,
  }));
}

function gymNodes(): WorldNode[] {
  return CITIES.map((city) => ({
    id: `GYM_${city.displayName.toUpperCase()}`,
    displayName: `${city.displayName} Gym`,
    nodeType: "Gym",
    x: city.x + 8,
    z: city.z,
    biomeId: city.biomeId,
    regionId: city.id,
  }));
}

export const POINTS_OF_INTEREST: WorldNode[] = [
  { id: "NODE_NEMEAN_CAVE_ENTRANCE", displayName: "Nemean Cave Entrance", nodeType: "DungeonEntrance", x: -60, z: -70, biomeId: "CaveRegion", regionId: "CITY_NEMEA", encounterProfileId: "ENCOUNTER_NEMEAN_CAVE", requiredFlags: ["Item_Lantern_Acquired"] },
  { id: "NODE_HERONS_CROSSING", displayName: "Heron's Crossing", nodeType: "RouteHub", x: -80, z: 220, biomeId: "CoastalPort", regionId: "CITY_DELPHOS", encounterProfileId: "ENCOUNTER_HERONS_CROSSING", requiredFlags: ["Ability_Surf_Unlocked"] },
  { id: "NODE_MYRIA_SOUTH_TRAIL", displayName: "South Trail", nodeType: "Landmark", x: -420, z: 620, biomeId: "Grassland", regionId: "CITY_MYRIA", encounterProfileId: "ENCOUNTER_MYRIA_SOUTH_TRAIL" },
  { id: "NODE_SOUTH_REACH", displayName: "The South Reach", nodeType: "OptionalArea", x: -420, z: 820, biomeId: "Grassland", regionId: "CITY_MYRIA", encounterProfileId: "ENCOUNTER_SOUTH_REACH", requiredBadgeCount: 10 },
  { id: "NODE_MT_PYRGOS_CALDERA", displayName: "Mt. Pyrgos Caldera", nodeType: "LegendaryLair", x: 320, z: -160, biomeId: "FireMountain", regionId: "CITY_PYRGOS", encounterProfileId: "ENCOUNTER_PYRGOS_CALDERA" },
  { id: "NODE_OLYMPION_FINAL_ARENA", displayName: "Olympion Final Arena", nodeType: "FinalArena", x: 500, z: 480, biomeId: "FrozenIsland", regionId: "NODE_OLYMPION_FINAL_ARENA", requiredBadgeCount: 8, requiredFlags: ["OlympionPass_Acquired"] },
  { id: "NODE_FOREST_SHRINE", displayName: "Forest Shrine", nodeType: "Shrine", x: -390, z: 180, biomeId: "ForestEdge", regionId: "CITY_AEGOS", encounterProfileId: "ENCOUNTER_FOREST_SHRINE" },
  { id: "NODE_ICE_TEMPLE", displayName: "Ice Temple", nodeType: "Dungeon", x: 440, z: 460, biomeId: "FrozenIsland", regionId: "CITY_BOREAS", encounterProfileId: "ENCOUNTER_ICE_TEMPLE" },
  { id: "NODE_WINDMILL", displayName: "Windmill", nodeType: "Landmark", x: 380, z: 40, biomeId: "Farmland", regionId: "CITY_ELYSION" },
  { id: "NODE_OASIS_POOL", displayName: "Oasis Pool", nodeType: "Landmark", x: 200, z: -130, biomeId: "DesertOasis", regionId: "CITY_AETHERA" },
  { id: "NODE_LIGHTHOUSE_NAXIA", displayName: "Lighthouse", nodeType: "Landmark", x: 240, z: 380, biomeId: "IslandVillage", regionId: "CITY_NAXIA", encounterProfileId: "ENCOUNTER_LIGHTHOUSE_NAXIA" },
  { id: "NODE_BLACKSMITH_PYRGOS", displayName: "Blacksmith", nodeType: "Landmark", x: 310, z: -90, biomeId: "FireMountain", regionId: "CITY_PYRGOS" },
  // Thessa's Crossroads spokes (GDD "Hub-and-Spoke" pass): an open side-route
  // carrying the quest item that lifts the NPC roadblock on the Nemea spine
  // route, plus a terrain-gated cave shortcut that only pays off once Surf's
  // sibling ability (Push Boulders, granted at Aethera) is unlocked.
  { id: "NODE_THESSA_WINDSWEPT_PASS", displayName: "Windswept Pass", nodeType: "RouteHub", x: 130, z: 80, biomeId: "Plains", regionId: "CITY_THESSA", encounterProfileId: "ENCOUNTER_THESSA_WINDSWEPT_PASS" },
  { id: "NODE_THESSA_CAVE", displayName: "Thessa Cave", nodeType: "Dungeon", x: -120, z: 260, biomeId: "CaveRegion", regionId: "CITY_THESSA", encounterProfileId: "ENCOUNTER_THESSA_CAVE", requiredFlags: ["Item_Lantern_Acquired"] },
];

export const WORLD_NODES: WorldNode[] = [...cityNodes(), ...gymNodes(), ...POINTS_OF_INTEREST];

const NODE_BY_ID = new Map(WORLD_NODES.map((n) => [n.id, n]));

export function getNode(nodeId: string): WorldNode | undefined {
  return NODE_BY_ID.get(nodeId);
}

// ==== Edges ====

/**
 * Story spine (bidirectional land routes). Leaving StorySpineOrder[i] toward
 * StorySpineOrder[i+1] requires i badges already earned - that city's own
 * Gym must be beaten first. The final spine step (Boreas -> Olympion) is
 * covered by EDGE_FINAL_APPROACH below instead, at the GDD's 8-of-10 badge
 * threshold rather than "all 10."
 */
// Thessa is the Crossroads City (GDD "Hub-and-Spoke" pass): the spine route
// onward to Nemea doubles as its "main route," so beyond the usual badge gate
// it's blocked by an NPC roadblock until the Windswept Pass quest is turned in.
const SPINE_EDGE_FLAG_OVERRIDES: Record<number, string[]> = {
  2: ["Quest_StormSuppliesDelivered"],
};

function spineEdges(): WorldEdge[] {
  const edges: WorldEdge[] = [];
  for (let i = 0; i < STORY_SPINE_ORDER.length - 1; i++) {
    const fromId = STORY_SPINE_ORDER[i];
    const toId = STORY_SPINE_ORDER[i + 1];
    edges.push({
      id: `EDGE_SPINE_${i + 1}`,
      fromNodeId: fromId,
      toNodeId: toId,
      edgeType: "LandRoute",
      width: 12,
      encounterProfileId: `ENCOUNTER_ROUTE_${fromId}_${toId}`,
      requiredBadgeCount: i + 1,
      requiredFlags: SPINE_EDGE_FLAG_OVERRIDES[i],
      failureMessageKey: `Gate_Spine_NeedBadge_${fromId}`,
    });
  }
  return edges;
}

function branchEdges(): WorldEdge[] {
  const edges: WorldEdge[] = [];
  let index = 1;

  for (const city of CITIES) {
    edges.push({ id: `EDGE_GYM_${index}`, fromNodeId: city.id, toNodeId: `GYM_${city.displayName.toUpperCase()}`, edgeType: "LandRoute", width: 6 });
    index += 1;
  }

  const poiToCity: [string, string, WorldEdge["edgeType"]][] = [
    ["NODE_NEMEAN_CAVE_ENTRANCE", "CITY_NEMEA", "CaveRoute"],
    ["NODE_HERONS_CROSSING", "CITY_DELPHOS", "WaterRoute"],
    ["NODE_MT_PYRGOS_CALDERA", "CITY_PYRGOS", "LandRoute"],
    ["NODE_FOREST_SHRINE", "CITY_AEGOS", "LandRoute"],
    ["NODE_ICE_TEMPLE", "CITY_BOREAS", "LandRoute"],
    ["NODE_WINDMILL", "CITY_ELYSION", "LandRoute"],
    ["NODE_OASIS_POOL", "CITY_AETHERA", "LandRoute"],
    ["NODE_LIGHTHOUSE_NAXIA", "CITY_NAXIA", "LandRoute"],
    ["NODE_BLACKSMITH_PYRGOS", "CITY_PYRGOS", "LandRoute"],
    ["NODE_MYRIA_SOUTH_TRAIL", "CITY_MYRIA", "LandRoute"],
    ["NODE_THESSA_WINDSWEPT_PASS", "CITY_THESSA", "LandRoute"],
    ["NODE_THESSA_CAVE", "CITY_THESSA", "CaveRoute"],
  ];

  for (const [poiId, cityId, edgeType] of poiToCity) {
    edges.push({
      id: `EDGE_POI_${index}`,
      fromNodeId: cityId,
      toNodeId: poiId,
      edgeType,
      width: 8,
      requiredAbilities: edgeType === "WaterRoute" ? ["Surf"] : undefined,
    });
    index += 1;
  }

  // The South Trail doesn't just dead-end - it keeps going, gated by a mountain/river crossing
  // that only opens once the whole story is done (all 10 badges), a little postgame payoff for
  // backtracking all the way to the very first town.
  edges.push({
    id: "EDGE_SOUTH_REACH",
    fromNodeId: "NODE_MYRIA_SOUTH_TRAIL",
    toNodeId: "NODE_SOUTH_REACH",
    edgeType: "LandRoute",
    width: 8,
    requiredBadgeCount: 10,
    failureMessageKey: "Gate_SouthReach_NeedAllBadges",
  });

  edges.push({
    id: "EDGE_FINAL_APPROACH",
    fromNodeId: "CITY_BOREAS",
    toNodeId: "NODE_OLYMPION_FINAL_ARENA",
    edgeType: "TrialRoute",
    width: 10,
    requiredBadgeCount: 8,
    requiredItems: ["ITEM_OLYMPION_PASS"],
    failureMessageKey: "Gate_FinalApproach_NeedBadgesAndPass",
  });

  return edges;
}

export const WORLD_EDGES: WorldEdge[] = [...spineEdges(), ...branchEdges()];

export function getEdgesForNode(nodeId: string): WorldEdge[] {
  return WORLD_EDGES.filter((e) => e.fromNodeId === nodeId || e.toNodeId === nodeId);
}
