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

export const ENCOUNTER_TABLES: Record<string, EncounterTable> = Object.fromEntries(ROUTES.map(buildTable));

export function getEncounterTable(profileId: string): EncounterTable | undefined {
  return ENCOUNTER_TABLES[profileId];
}
