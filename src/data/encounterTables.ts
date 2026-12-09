/**
 * Ported 1:1 from EncounterTables.luau - curated wild-encounter tables for
 * the 9 story-spine routes. Each route leans toward the type of the Gym it
 * leads into (Dominant), with a Mortal generalist filler and a rare spawn
 * of whatever counters that Gym (so the counter isn't unobtainable, just
 * not the easy default). Levels climb with route position.
 */

import type { EncounterTable, EncounterEntry } from "./types";

interface RouteSpec {
  fromNodeId: string;
  toNodeId: string;
  levelRange: [number, number];
  dominant: [string, string];
  filler: string;
  rare: string;
}

const ROUTES: RouteSpec[] = [
  { fromNodeId: "CITY_MYRIA", toNodeId: "CITY_AEGOS", levelRange: [3, 8], dominant: ["VERDANT_SPRIGGLE", "VERDANT_BUDBUG"], filler: "MORTAL_TAMIMP", rare: "FLAME_EMBERCUB" },
  { fromNodeId: "CITY_AEGOS", toNodeId: "CITY_THESSA", levelRange: [7, 12], dominant: ["STORM_ZAPLET", "STORM_AMPUP"], filler: "MORTAL_NORMAN", rare: "FROST_CHILLIP" },
  { fromNodeId: "CITY_THESSA", toNodeId: "CITY_NEMEA", levelRange: [11, 16], dominant: ["SHADE_WISPIN", "SHADE_SHADIMP"], filler: "MORTAL_PLAINOX", rare: "LIGHT_LUMIPUP" },
  { fromNodeId: "CITY_NEMEA", toNodeId: "CITY_AETHERA", levelRange: [15, 20], dominant: ["MIND_THINKIN", "MIND_NEURIMP"], filler: "MORTAL_HUMBLIN", rare: "SHADE_WISPIN" },
  { fromNodeId: "CITY_AETHERA", toNodeId: "CITY_PYRGOS", levelRange: [19, 24], dominant: ["FLAME_EMBERCUB", "FLAME_CINDRILL"], filler: "MORTAL_TAMIMP", rare: "TIDE_AQUIBBLE" },
  { fromNodeId: "CITY_PYRGOS", toNodeId: "CITY_ELYSION", levelRange: [23, 28], dominant: ["VERDANT_SPRIGGLE", "VERDANT_BUDBUG"], filler: "MORTAL_NORMAN", rare: "FLAME_EMBERCUB" },
  { fromNodeId: "CITY_ELYSION", toNodeId: "CITY_DELPHOS", levelRange: [27, 32], dominant: ["TIDE_AQUIBBLE", "TIDE_SHELLIP"], filler: "MORTAL_PLAINOX", rare: "VERDANT_SPRIGGLE" },
  { fromNodeId: "CITY_DELPHOS", toNodeId: "CITY_NAXIA", levelRange: [31, 36], dominant: ["LIGHT_LUMIPUP", "LIGHT_GLIMPIX"], filler: "MORTAL_HUMBLIN", rare: "VENOM_TOXIPUP" },
  { fromNodeId: "CITY_NAXIA", toNodeId: "CITY_BOREAS", levelRange: [35, 40], dominant: ["FROST_CHILLIP", "FROST_SNOWIMP"], filler: "MORTAL_TAMIMP", rare: "FLAME_EMBERCUB" },
];

function buildEntry(speciesId: string, weight: number, levelRange: [number, number]): EncounterEntry {
  return { speciesId, tier: "Common", weight, minLevel: levelRange[0], maxLevel: levelRange[1] };
}

function buildTable(route: RouteSpec): [string, EncounterTable] {
  const profileId = `ENCOUNTER_ROUTE_${route.fromNodeId}_${route.toNodeId}`;
  const entries: EncounterEntry[] = [
    ...route.dominant.map((speciesId) => buildEntry(speciesId, 40, route.levelRange)),
    buildEntry(route.filler, 15, route.levelRange),
    buildEntry(route.rare, 5, route.levelRange),
  ];
  return [profileId, { id: profileId, levelRangeDefault: route.levelRange, entries }];
}

/**
 * Branch-route tables (caves, water crossings, shrines/landmarks) for the POIs defined in
 * worldGraph.ts's POINTS_OF_INTEREST - these sit off the story spine, so levels are pegged to
 * roughly where that POI's region falls in story order rather than a strict ladder.
 */
function buildExtraTable(id: string, levelRange: [number, number], entries: [string, number][]): [string, EncounterTable] {
  return [
    id,
    {
      id,
      levelRangeDefault: levelRange,
      entries: entries.map(([speciesId, weight]) => ({ speciesId, tier: "Common", weight, minLevel: levelRange[0], maxLevel: levelRange[1] })),
    },
  ];
}

const EXTRA_TABLES: Record<string, EncounterTable> = Object.fromEntries([
  buildExtraTable("ENCOUNTER_MYRIA_SOUTH_TRAIL", [3, 7], [
    ["VALOR_PAWRITE", 45],
    ["MORTAL_TAMIMP", 35],
    ["VERDANT_SPRIGGLE", 20],
  ]),
  buildExtraTable("ENCOUNTER_NEMEAN_CAVE", [16, 22], [
    ["SHADE_WISPIN", 40],
    ["VENOM_TOXIPUP", 40],
    ["SHADE_SHADIMP", 10],
    ["MORTAL_PLAINOX", 10],
  ]),
  buildExtraTable("ENCOUNTER_PYRGOS_CALDERA", [24, 30], [
    ["OBSIDIAN_CHIPROCK", 45],
    ["FLAME_PYROLYNX", 35],
    ["OBSIDIAN_SHARDOX", 20],
  ]),
  buildExtraTable("ENCOUNTER_FOREST_SHRINE", [8, 14], [
    ["VERDANT_THORNIP", 45],
    ["VERDANT_SPRIGGLE", 35],
    ["MORTAL_NORMAN", 20],
  ]),
  buildExtraTable("ENCOUNTER_ICE_TEMPLE", [38, 45], [
    ["FROST_FROSTO", 45],
    ["FROST_GLACIBEAR", 25],
    ["FROST_CHILLIP", 30],
  ]),
  buildExtraTable("ENCOUNTER_LIGHTHOUSE_NAXIA", [34, 40], [
    ["LIGHT_GLOWTAIL", 45],
    ["LIGHT_LUMIPUP", 35],
    ["LIGHT_RADIHOUND", 20],
  ]),
  buildExtraTable("ENCOUNTER_HERONS_CROSSING", [30, 36], [
    ["TIDE_SPLASHAWK", 45],
    ["TIDE_AQUIBBLE", 35],
    ["TIDE_TORRENTO", 20],
  ]),
  // Thessa's Crossroads spokes (see worldGraph.ts): the open Windswept Pass side-route
  // carries the quest item, the Thessa Cave shortcut needs the Lantern (and, on its
  // lower floor, Push Boulders) - levels sit just past Thessa's own spine range.
  buildExtraTable("ENCOUNTER_THESSA_WINDSWEPT_PASS", [11, 16], [
    ["STORM_VOLTINE", 45],
    ["STORM_THUNDRAKE", 30],
    ["STORM_ZAPLET", 25],
  ]),
  buildExtraTable("ENCOUNTER_THESSA_CAVE", [12, 18], [
    ["STONE_PEBBLIN", 45],
    ["STONE_GRAVLUMP", 35],
    ["STONE_TERRADON", 20],
  ]),
  // Postgame-only (see EDGE_SOUTH_REACH's requiredBadgeCount: 10) - a small payoff for coming all
  // the way back to the first town after beating the whole story.
  buildExtraTable("ENCOUNTER_SOUTH_REACH", [48, 55], [
    ["VALOR_GALLORAX", 35],
    ["VALOR_BRAVORN", 30],
    ["VALOR_VALIOK", 10],
    ["MYTHIC_AETHERION", 5],
    ["MYTHIC_DRAKORYN", 5],
  ]),
]);

export const ENCOUNTER_TABLES: Record<string, EncounterTable> = { ...Object.fromEntries(ROUTES.map(buildTable)), ...EXTRA_TABLES };

export function getEncounterTable(profileId: string): EncounterTable | undefined {
  return ENCOUNTER_TABLES[profileId];
}
