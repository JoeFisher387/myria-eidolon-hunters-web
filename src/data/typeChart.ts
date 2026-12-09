/** Ported 1:1 from TypeChart.luau. */

export const TYPES = [
  "Mortal",
  "Flame",
  "Tide",
  "Verdant",
  "Storm",
  "Frost",
  "Valor",
  "Venom",
  "Stone",
  "Sky",
  "Mind",
  "Chitin",
  "Obsidian",
  "Shade",
  "Light",
  "Forge",
  "Abyss",
  "Mythic",
] as const;

export type TypeId = (typeof TYPES)[number];

const TYPE_SET = new Set<string>(TYPES);

export function isValidType(typeId: string): boolean {
  return TYPE_SET.has(typeId);
}

interface Relation {
  strongVs: string[];
  weakVs: string[];
}

const RELATIONS: Record<string, Relation> = {
  Mortal: { strongVs: ["Abyss"], weakVs: ["Mythic"] },
  Flame: { strongVs: ["Verdant", "Chitin", "Forge"], weakVs: ["Tide", "Stone", "Obsidian"] },
  Tide: { strongVs: ["Flame", "Stone"], weakVs: ["Verdant", "Storm"] },
  Verdant: { strongVs: ["Tide", "Stone"], weakVs: ["Flame", "Sky", "Venom"] },
  Storm: { strongVs: ["Sky", "Tide"], weakVs: ["Stone", "Frost"] },
  Frost: { strongVs: ["Sky", "Verdant", "Storm"], weakVs: ["Flame", "Obsidian"] },
  Valor: { strongVs: ["Stone", "Forge", "Obsidian"], weakVs: ["Sky", "Mind"] },
  Venom: { strongVs: ["Verdant", "Light"], weakVs: ["Stone", "Shade"] },
  Stone: { strongVs: ["Flame", "Storm", "Sky"], weakVs: ["Verdant", "Valor", "Forge"] },
  Sky: { strongVs: ["Valor", "Chitin"], weakVs: ["Frost", "Storm", "Stone"] },
  Mind: { strongVs: ["Valor", "Venom"], weakVs: ["Shade", "Abyss"] },
  Chitin: { strongVs: ["Verdant", "Mind"], weakVs: ["Flame", "Sky"] },
  Obsidian: { strongVs: ["Frost", "Valor"], weakVs: ["Tide", "Forge"] },
  Shade: { strongVs: ["Mind", "Light"], weakVs: ["Light", "Mythic"] },
  Light: { strongVs: ["Shade", "Abyss"], weakVs: ["Venom", "Obsidian"] },
  Forge: { strongVs: ["Stone", "Frost"], weakVs: ["Flame", "Valor"] },
  Abyss: { strongVs: ["Mind", "Light"], weakVs: ["Light", "Mortal"] },
  Mythic: { strongVs: ["Abyss", "Obsidian"], weakVs: [] },
};

export const TYPE_EFFECTIVENESS_STRONG = 2;
export const TYPE_EFFECTIVENESS_WEAK = 0.5;
export const TYPE_EFFECTIVENESS_NEUTRAL = 1;

export function getEffectiveness(attackType: string, defendType: string): number {
  const relation = RELATIONS[attackType];
  if (!relation) return TYPE_EFFECTIVENESS_NEUTRAL;
  if (relation.strongVs.includes(defendType)) return TYPE_EFFECTIVENESS_STRONG;
  if (relation.weakVs.includes(defendType)) return TYPE_EFFECTIVENESS_WEAK;
  return TYPE_EFFECTIVENESS_NEUTRAL;
}

/** Combined multiplier against a defender with up to two types. */
export function getEffectivenessMulti(attackType: string, defendTypeIds: string[]): number {
  let multiplier = 1;
  for (const defendType of defendTypeIds) {
    multiplier *= getEffectiveness(attackType, defendType);
  }
  return multiplier;
}

/** Attacker types that are strong against `defendType` - used to bias route encounters away from a Gym's hard counter. */
export function getCounterTypes(defendType: string): string[] {
  const counters: string[] = [];
  for (const [attackType, relation] of Object.entries(RELATIONS)) {
    if (relation.strongVs.includes(defendType)) counters.push(attackType);
  }
  return counters;
}
