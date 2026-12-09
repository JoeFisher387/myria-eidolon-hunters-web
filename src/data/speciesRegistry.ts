/**
 * Ported 1:1 from SpeciesRegistry.luau - the full canonical species roster,
 * generated from a compact stat-weight/move-pool model instead of hand
 * writing ~174 stat blocks. See that file's header (and the Roblox repo) for
 * the full design rationale; this file keeps every id/number identical.
 */

import type { EvolutionDefinition, LevelUpMove, Rarity, SpeciesDefinition, StatBlock } from "./types";
import { TYPE_MOVE_POOLS } from "./moveRegistry";

interface TypeProfile {
  weights: StatBlock;
  location: string;
}

const TYPE_PROFILES: Record<string, TypeProfile> = {
  Flame: { weights: { HP: 0.22, Attack: 0.17, SpAttack: 0.17, Defense: 0.1, SpDefense: 0.1, Speed: 0.24 }, location: "NODE_MT_PYRGOS_CALDERA" },
  Verdant: { weights: { HP: 0.3, Attack: 0.143, SpAttack: 0.077, Defense: 0.14, SpDefense: 0.14, Speed: 0.2 }, location: "NODE_FOREST_SHRINE" },
  Tide: { weights: { HP: 0.28, Attack: 0.077, SpAttack: 0.143, Defense: 0.13, SpDefense: 0.13, Speed: 0.24 }, location: "NODE_HERONS_CROSSING" },
  Storm: { weights: { HP: 0.2, Attack: 0.091, SpAttack: 0.169, Defense: 0.08, SpDefense: 0.08, Speed: 0.38 }, location: "CITY_THESSA" },
  Frost: { weights: { HP: 0.24, Attack: 0.132, SpAttack: 0.108, Defense: 0.14, SpDefense: 0.14, Speed: 0.24 }, location: "NODE_ICE_TEMPLE" },
  Valor: { weights: { HP: 0.24, Attack: 0.306, SpAttack: 0.034, Defense: 0.144, SpDefense: 0.096, Speed: 0.18 }, location: "CITY_MYRIA" },
  Venom: { weights: { HP: 0.24, Attack: 0.15, SpAttack: 0.15, Defense: 0.1, SpDefense: 0.1, Speed: 0.26 }, location: "NODE_NEMEAN_CAVE_ENTRANCE" },
  Stone: { weights: { HP: 0.3, Attack: 0.216, SpAttack: 0.024, Defense: 0.27, SpDefense: 0.09, Speed: 0.1 }, location: "CITY_PYRGOS" },
  Sky: { weights: { HP: 0.2, Attack: 0.204, SpAttack: 0.036, Defense: 0.09, SpDefense: 0.09, Speed: 0.38 }, location: "CITY_NAXIA" },
  Mind: { weights: { HP: 0.22, Attack: 0.03, SpAttack: 0.27, Defense: 0.077, SpDefense: 0.143, Speed: 0.26 }, location: "CITY_AETHERA" },
  Chitin: { weights: { HP: 0.26, Attack: 0.252, SpAttack: 0.028, Defense: 0.12, SpDefense: 0.12, Speed: 0.22 }, location: "NODE_WINDMILL" },
  Obsidian: { weights: { HP: 0.28, Attack: 0.208, SpAttack: 0.112, Defense: 0.182, SpDefense: 0.098, Speed: 0.12 }, location: "NODE_MT_PYRGOS_CALDERA" },
  Shade: { weights: { HP: 0.2, Attack: 0.195, SpAttack: 0.105, Defense: 0.072, SpDefense: 0.108, Speed: 0.32 }, location: "NODE_NEMEAN_CAVE_ENTRANCE" },
  Light: { weights: { HP: 0.26, Attack: 0.077, SpAttack: 0.143, Defense: 0.098, SpDefense: 0.182, Speed: 0.24 }, location: "NODE_LIGHTHOUSE_NAXIA" },
  Forge: { weights: { HP: 0.28, Attack: 0.221, SpAttack: 0.039, Defense: 0.238, SpDefense: 0.102, Speed: 0.12 }, location: "NODE_BLACKSMITH_PYRGOS" },
  Abyss: { weights: { HP: 0.22, Attack: 0.112, SpAttack: 0.208, Defense: 0.09, SpDefense: 0.11, Speed: 0.26 }, location: "NODE_OLYMPION_FINAL_ARENA" },
  Mortal: { weights: { HP: 0.25, Attack: 0.175, SpAttack: 0.075, Defense: 0.125, SpDefense: 0.125, Speed: 0.25 }, location: "CITY_ELYSION" },
};

const RARITY_BUDGETS: Record<string, number> = { Common: 285, Uncommon: 375, Rare: 465, Epic: 525, Legendary: 585 };
const RARITY_CATCH_RATES: Record<string, number> = { Common: 0.5, Uncommon: 0.35, Rare: 0.2, Epic: 0.1, Legendary: 0.03 };

function computeStats(rarity: string, weights: StatBlock): StatBlock {
  const budget = RARITY_BUDGETS[rarity];
  const hp0 = Math.floor(budget * weights.HP + 0.5);
  const attack = Math.floor(budget * weights.Attack + 0.5);
  const spAttack = Math.floor(budget * weights.SpAttack + 0.5);
  const defense = Math.floor(budget * weights.Defense + 0.5);
  const spDefense = Math.floor(budget * weights.SpDefense + 0.5);
  const speed = Math.floor(budget * weights.Speed + 0.5);
  // Push any rounding drift into HP so the tier budget is hit exactly.
  const hp = hp0 + (budget - (hp0 + attack + spAttack + defense + spDefense + speed));
  return { HP: hp, Attack: attack, SpAttack: spAttack, Defense: defense, SpDefense: spDefense, Speed: speed };
}

type MoveStage = "Stage1" | "Stage2" | "Stage3" | "Legendary";

function levelUpMovesForStage(typeId: string, stage: MoveStage): LevelUpMove[] {
  const pool = TYPE_MOVE_POOLS[typeId];
  if (!pool) throw new Error(`No move pool registered for type "${typeId}"`);

  switch (stage) {
    case "Stage1":
      return [
        { level: 1, moveId: pool[0] },
        { level: 1, moveId: pool[1] },
        { level: 10, moveId: pool[2] },
      ];
    case "Stage2":
      return [
        { level: 1, moveId: pool[0] },
        { level: 1, moveId: pool[1] },
        { level: 10, moveId: pool[2] },
        { level: 10, moveId: pool[3] },
      ];
    case "Stage3":
      return [
        { level: 1, moveId: pool[0] },
        { level: 1, moveId: pool[1] },
        { level: 10, moveId: pool[2] },
        { level: 10, moveId: pool[3] },
        { level: 25, moveId: pool[4] },
        { level: 25, moveId: pool[5] },
      ];
    case "Legendary":
      return [
        { level: 1, moveId: pool[3] },
        { level: 1, moveId: pool[4] },
        { level: 1, moveId: pool[5] },
      ];
  }
}

const EVOLUTION_LEVEL_1_TO_2 = 14;
const EVOLUTION_LEVEL_2_TO_3 = 30;
const MORTAL_EVOLUTION_LEVEL = 18;

function idFor(typeId: string, name: string): string {
  if (name === "Plainox+1") return "MORTAL_PLAINOX_ASCENDED";
  return `${typeId.toUpperCase()}_${name.toUpperCase()}`;
}

function makeSpecies(
  id: string,
  displayName: string,
  typeId: string,
  rarity: string,
  moveStage: MoveStage,
  evolutions: EvolutionDefinition[] | undefined,
): SpeciesDefinition {
  const profile = TYPE_PROFILES[typeId];
  if (!profile) throw new Error(`No TypeProfile for "${typeId}"`);

  const isEndgame = rarity === "Legendary" || rarity === "Mythic";

  return {
    id,
    displayName,
    typeIds: [typeId],
    rarity: rarity as Rarity,
    baseStats: computeStats(rarity, profile.weights),
    levelUpMoves: levelUpMovesForStage(typeId, moveStage),
    evolutions,
    catchRate: RARITY_CATCH_RATES[rarity],
    catchLocationNodeIds: isEndgame ? [] : [profile.location],
  };
}

/** A 3-stage evolution line: names[0] (Common) -> names[1] (Uncommon) -> names[2] (finalRarity). */
function generateLine(typeId: string, names: [string, string, string], finalRarity: string): SpeciesDefinition[] {
  const [id1, id2, id3] = [idFor(typeId, names[0]), idFor(typeId, names[1]), idFor(typeId, names[2])];
  const species1 = makeSpecies(id1, names[0], typeId, "Common", "Stage1", [{ trigger: "Level", targetSpeciesId: id2, level: EVOLUTION_LEVEL_1_TO_2 }]);
  const species2 = makeSpecies(id2, names[1], typeId, "Uncommon", "Stage2", [{ trigger: "Level", targetSpeciesId: id3, level: EVOLUTION_LEVEL_2_TO_3 }]);
  const species3 = makeSpecies(id3, names[2], typeId, finalRarity, "Stage3", undefined);
  return [species1, species2, species3];
}

function generateLegendary(typeId: string, name: string): SpeciesDefinition {
  return makeSpecies(idFor(typeId, name), name, typeId, "Legendary", "Legendary", undefined);
}

/** A 2-stage pair (Mortal's naming convention - e.g. Tamimp/Tamox). */
function generatePair(typeId: string, names: [string, string]): SpeciesDefinition[] {
  const [id1, id2] = [idFor(typeId, names[0]), idFor(typeId, names[1])];
  const species1 = makeSpecies(id1, names[0], typeId, "Common", "Stage1", [{ trigger: "Level", targetSpeciesId: id2, level: MORTAL_EVOLUTION_LEVEL }]);
  const species2 = makeSpecies(id2, names[1], typeId, "Uncommon", "Stage2", undefined);
  return [species1, species2];
}

/** A single non-evolving species (Mortal's Equalon, Abyss's Shadusk variant). */
function generateSingle(
  typeId: string,
  name: string,
  rarity: string,
  moveStage: MoveStage,
  idOverride?: string,
  displayNameOverride?: string,
): SpeciesDefinition {
  const id = idOverride ?? idFor(typeId, name);
  return makeSpecies(id, displayNameOverride ?? name, typeId, rarity, moveStage, undefined);
}

// ==== Roster ====

interface StandardRosterEntry {
  line1: [string, string, string];
  line2: [string, string, string];
  line3: [string, string, string];
  legendary: string;
}

const STANDARD_ROSTER: Record<string, StandardRosterEntry> = {
  Flame: { line1: ["Embercub", "Blazear", "Pyrolynx"], line2: ["Cindrill", "Voltrill", "Magmole"], line3: ["Lavaburrow", "Scorchimp", "Pyromage"], legendary: "Solkara" },
  Verdant: { line1: ["Spriggle", "Thornip", "Floraclaw"], line2: ["Budbug", "Leafleap", "Mosshorn"], line3: ["Grothorn", "Petalynx", "Feyroot"], legendary: "Sylvarra" },
  Tide: { line1: ["Aquibble", "Splashawk", "Torrento"], line2: ["Shellip", "Shelldra", "Finlet"], line3: ["Finlash", "Driplet", "Dropleaf"], legendary: "Torravon" },
  Storm: { line1: ["Zaplet", "Voltine", "Thundrake"], line2: ["Ampup", "Ampwolf", "Sparkin"], line3: ["Sparkon", "Stormite", "Voltrax"], legendary: "Zephyros" },
  Frost: { line1: ["Chillip", "Frosto", "Glacibear"], line2: ["Snowimp", "Snowgeist", "Glidgel"], line3: ["Glidgale", "Cryonox", "Frigora"], legendary: "Nytherion" },
  Valor: { line1: ["Pawrite", "Clawron", "Lionhart"], line2: ["Fistoon", "Knucklore", "Shieldimp"], line3: ["Guardimp", "Bravorn", "Gallorax"], legendary: "Valiok" },
  Venom: { line1: ["Toxipup", "Venowolf", "Toxigon"], line2: ["Sludgeling", "Sludgore", "Needlisk"], line3: ["Spikobra", "Mireel", "Venomire"], legendary: "Virexus" },
  Stone: { line1: ["Pebblin", "Gravlump", "Terradon"], line2: ["Dustimp", "Dusthorn", "Rubblet"], line3: ["Bouldra", "Granitusk", "Terrosaur"], legendary: "Geolith" },
  Sky: { line1: ["Fluffin", "Gustail", "Aerolynx"], line2: ["Breezlet", "Breezawk", "Skyrat"], line3: ["Skyrage", "Cloudimp", "Aeroquin"], legendary: "Zepharion" },
  Mind: { line1: ["Thinkin", "Mentowl", "Psyris"], line2: ["Neurimp", "Neurion", "Cognox"], line3: ["Dreamin", "Dreamare", "Mentarch"], legendary: "Omnithought" },
  Chitin: { line1: ["Bugbit", "Crawlix", "Mandibite"], line2: ["Spindel", "Spindrake", "Larvorn"], line3: ["Cocoonox", "Beetalon", "Insectra"], legendary: "Chitara" },
  Obsidian: { line1: ["Chiprock", "Shardox", "Obsilord"], line2: ["Grimite", "Grimjaw", "Basalisk"], line3: ["Basalord", "Rockroach", "Obscurion"], legendary: "Volcanor" },
  Shade: { line1: ["Wispin", "Gloamlet", "Umbraw"], line2: ["Shadimp", "Shadusk", "Noctowl"], line3: ["Noctalon", "Ebonite", "Gloomare"], legendary: "Tenebros" },
  Light: { line1: ["Lumipup", "Glowtail", "Radihound"], line2: ["Glimpix", "Glimmerin", "Sunling"], line3: ["Solara", "Luximp", "Shinari"], legendary: "Luxion" },
  Forge: { line1: ["Scraplet", "Gearbit", "Mechadon"], line2: ["Nailimp", "Nailox", "Cogmite"], line3: ["Cogmancer", "Ironimp", "Steelorn"], legendary: "Ferronox" },
};

const MORTAL_ROSTER = {
  pairs: [["Tamimp", "Tamox"], ["Norman", "Normax"], ["Plainox", "Plainox+1"], ["Humblin", "Humbold"]] as [string, string][],
  single: "Equalon",
  legendary: "Ordinarion",
};

const ABYSS_ROSTER = {
  line1: ["Voidimp", "Nullshade", "Gravemaw"] as [string, string, string],
  line2: ["Dreadlin", "Abyssaur", "Ebonox"] as [string, string, string],
  single: "Shadusk",
  legendary: "Netherion",
};

function buildStandardRoster(): SpeciesDefinition[] {
  const all: SpeciesDefinition[] = [];
  for (const [typeId, roster] of Object.entries(STANDARD_ROSTER)) {
    all.push(...generateLine(typeId, roster.line1, "Rare"));
    all.push(...generateLine(typeId, roster.line2, "Rare"));
    all.push(...generateLine(typeId, roster.line3, "Epic"));
    all.push(generateLegendary(typeId, roster.legendary));
  }
  return all;
}

function buildMortalRoster(): SpeciesDefinition[] {
  const all: SpeciesDefinition[] = [];
  for (const pair of MORTAL_ROSTER.pairs) {
    all.push(...generatePair("Mortal", pair));
  }
  all.push(generateSingle("Mortal", MORTAL_ROSTER.single, "Rare", "Stage3"));
  all.push(generateLegendary("Mortal", MORTAL_ROSTER.legendary));
  return all;
}

function buildAbyssRoster(): SpeciesDefinition[] {
  const all: SpeciesDefinition[] = [];
  all.push(...generateLine("Abyss", ABYSS_ROSTER.line1, "Rare"));
  all.push(...generateLine("Abyss", ABYSS_ROSTER.line2, "Epic"));
  // Resolves the "Shadusk" collision: Shade keeps SHADE_SHADUSK, this one becomes a distinct standalone.
  all.push(generateSingle("Abyss", ABYSS_ROSTER.single, "Uncommon", "Stage2", "ABYSS_SHADUSK_ABYSSAL", "Shadusk (Abyssal)"));
  all.push(generateLegendary("Abyss", ABYSS_ROSTER.legendary));
  return all;
}

// Hand-defined Mythic species - no evolution-line structure, 2 unique world-defining creatures.
const MYTHIC_DEFINITIONS: SpeciesDefinition[] = [
  {
    id: "MYTHIC_AETHERION",
    displayName: "Aetherion",
    typeIds: ["Mythic", "Light"],
    rarity: "Mythic",
    baseStats: { HP: 105, Attack: 75, SpAttack: 115, Defense: 95, SpDefense: 110, Speed: 100 },
    levelUpMoves: [
      { level: 1, moveId: "MYTHIC_RUIN" },
      { level: 1, moveId: "RADIANT_BEAM" },
      { level: 1, moveId: "PURIFY" },
    ],
    catchRate: 0.04,
    catchLocationNodeIds: [],
  },
  {
    id: "MYTHIC_DRAKORYN",
    displayName: "Drakoryn",
    typeIds: ["Mythic", "Flame"],
    rarity: "Mythic",
    baseStats: { HP: 100, Attack: 100, SpAttack: 105, Defense: 90, SpDefense: 90, Speed: 115 },
    levelUpMoves: [
      { level: 1, moveId: "MYTHIC_RUIN" },
      { level: 1, moveId: "FIREBRAND" },
    ],
    catchRate: 0.04,
    catchLocationNodeIds: [],
  },
];

// Branching stone evolution (Eevee-style): Prismling is Mortal-typed and
// branches into three single-type Stage2 forms depending which Evolution
// Stone is used.
const PRISMLING_BRANCHES = [
  { typeId: "Flame", name: "Prismflare", itemId: "ITEM_FLAME_STONE" },
  { typeId: "Tide", name: "Prismtide", itemId: "ITEM_AQUA_STONE" },
  { typeId: "Storm", name: "Prismvolt", itemId: "ITEM_STORM_STONE" },
];

function buildPrismlingLine(): SpeciesDefinition[] {
  const prismlingId = "MORTAL_PRISMLING";
  const branchEvolutions: EvolutionDefinition[] = PRISMLING_BRANCHES.map((branch) => ({
    trigger: "Item",
    targetSpeciesId: idFor(branch.typeId, branch.name),
    itemId: branch.itemId,
  }));

  const all = [makeSpecies(prismlingId, "Prismling", "Mortal", "Uncommon", "Stage1", branchEvolutions)];
  for (const branch of PRISMLING_BRANCHES) {
    all.push(makeSpecies(idFor(branch.typeId, branch.name), branch.name, branch.typeId, "Rare", "Stage2", undefined));
  }
  return all;
}

export const SPECIES_DEFINITIONS: SpeciesDefinition[] = [
  ...buildStandardRoster(),
  ...buildMortalRoster(),
  ...buildAbyssRoster(),
  ...MYTHIC_DEFINITIONS,
  ...buildPrismlingLine(),
];

const SPECIES_BY_ID = new Map(SPECIES_DEFINITIONS.map((s) => [s.id, s]));

export function getSpecies(speciesId: string): SpeciesDefinition {
  const species = SPECIES_BY_ID.get(speciesId);
  if (!species) throw new Error(`Unknown species "${speciesId}"`);
  return species;
}

export function tryGetSpecies(speciesId: string): SpeciesDefinition | undefined {
  return SPECIES_BY_ID.get(speciesId);
}

/** Species catchable at a given WorldNode id (Legendary/Mythic never appear - empty catchLocationNodeIds). */
export function getSpeciesForNode(nodeId: string): string[] {
  const results: string[] = [];
  for (const species of SPECIES_DEFINITIONS) {
    if (species.catchLocationNodeIds.includes(nodeId)) results.push(species.id);
  }
  return results;
}
