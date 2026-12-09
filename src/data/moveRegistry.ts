/** Ported 1:1 from MoveRegistry.luau - every id/number carries over exactly. */

import type { MoveDefinition } from "./types";

export const TYPE_MOVE_POOLS: Record<string, string[]> = {
  Mortal: ["TACKLE", "GUARD", "BODY_SLAM", "FOCUS_UP", "CRUSHING_BLOW", "REGROUP"],
  Flame: ["EMBER", "FLAME_WHIP", "FIREBRAND", "SEAR", "INCINERATE", "INFERNO"],
  Tide: ["AQUA_JET", "BUBBLE_BEAM", "TIDAL_SURGE", "MEND", "WHIRLPOOL", "RIPTIDE"],
  Verdant: ["VINE_LASH", "TOXIN_SPORES", "LEAF_BLADE", "ENTANGLE", "OVERGROWTH", "PHOTOSYNTHESIS"],
  Storm: ["GALE_STRIKE", "STATIC_SHOCK", "WIND_SLASH", "THUNDERCLAP", "CHAIN_LIGHTNING", "OVERCHARGE"],
  Frost: ["FROST_BITE", "ICE_SHARD", "BLIZZARD", "CHILLING_GAZE", "AVALANCHE", "PERMAFROST"],
  Valor: ["IRON_FIST", "RALLY", "TAKEDOWN", "BLADESTORM", "CHAMPIONS_STRIKE", "WAR_CRY"],
  Venom: ["TOXIC_SPIT", "VENOM_FANG", "VENOM_SPIKE", "SLUDGE_BOMB", "CORROSIVE_TOUCH", "PLAGUE_BITE"],
  Stone: ["PEBBLE_TOSS", "ROCK_SLAM", "STONE_EDGE", "FORTIFY", "SEISMIC_SLAM", "SANDSTORM_VEIL"],
  Sky: ["GUST", "WING_CUTTER", "AERIAL_ACE", "TAILWIND", "HURRICANE", "SKY_DIVE"],
  Mind: ["CONFUSION_RAY", "MIND_SPIKE", "PSYSHOCK", "TELEKINESIS", "MIND_CRUSH", "NIGHTMARE_PULSE"],
  Chitin: ["QUICK_STING", "SWARM_BITE", "SWARM_RUSH", "CHITIN_ARMOR", "EXOSKELETON_SLAM", "VENOM_MANDIBLE"],
  Obsidian: ["STONE_FIST", "OBSIDIAN_CRUSH", "MAGMA_PUNCH", "OBSIDIAN_SPIKE", "ERUPTION", "CATACLYSM"],
  Shade: ["SHADOW_CLAW", "SHADOW_STRIKE", "DARK_PULSE", "NIGHT_VEIL", "NIGHTMARE", "UMBRAL_STRIKE"],
  Light: ["LIGHT_JAB", "RADIANT_BEAM", "PRISM_BEAM", "PURIFY", "HOLY_LANCE", "DAYBREAK"],
  Forge: ["SCRAP_TOSS", "MOLTEN_FORGE", "GEAR_GRIND", "OVERCLOCK", "IRON_SLAM", "METAL_BURST"],
  Abyss: ["SHADOW_DRAIN", "ABYSSAL_GRASP", "VOID_CLAW", "DESPAIR_WAVE", "OBLIVION", "SOUL_RIP"],
};

export const MOVE_DEFINITIONS: MoveDefinition[] = [
  // Mortal
  { id: "TACKLE", displayName: "Tackle", typeId: "Mortal", category: "Physical", power: 35, accuracy: 1, priority: 0, maxUses: 35 },
  { id: "GUARD", displayName: "Guard", typeId: "Mortal", category: "Status", power: 0, accuracy: 1, priority: 1, maxUses: 20, effect: { kind: "RaiseDefense", chance: 1, stages: 1 } },
  { id: "BODY_SLAM", displayName: "Body Slam", typeId: "Mortal", category: "Physical", power: 60, accuracy: 0.95, priority: 0, maxUses: 15 },
  { id: "FOCUS_UP", displayName: "Focus Up", typeId: "Mortal", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "RaiseAttack", chance: 1, stages: 1 } },
  { id: "CRUSHING_BLOW", displayName: "Crushing Blow", typeId: "Mortal", category: "Physical", power: 85, accuracy: 0.85, priority: 0, maxUses: 10 },
  { id: "REGROUP", displayName: "Regroup", typeId: "Mortal", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 10, effect: { kind: "Heal", chance: 1, percent: 0.5 } },

  // Flame
  { id: "EMBER", displayName: "Ember", typeId: "Flame", category: "Special", power: 40, accuracy: 0.95, priority: 0, maxUses: 25, effect: { kind: "Burn", chance: 0.1 } },
  { id: "FLAME_WHIP", displayName: "Flame Whip", typeId: "Flame", category: "Physical", power: 35, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "FIREBRAND", displayName: "Firebrand", typeId: "Flame", category: "Physical", power: 75, accuracy: 0.9, priority: 0, maxUses: 15, effect: { kind: "Burn", chance: 0.15 } },
  { id: "SEAR", displayName: "Sear", typeId: "Flame", category: "Special", power: 55, accuracy: 0.95, priority: 0, maxUses: 15, effect: { kind: "Burn", chance: 0.15 } },
  { id: "INCINERATE", displayName: "Incinerate", typeId: "Flame", category: "Physical", power: 85, accuracy: 0.85, priority: 0, maxUses: 10, effect: { kind: "Burn", chance: 0.2 } },
  { id: "INFERNO", displayName: "Inferno", typeId: "Flame", category: "Special", power: 95, accuracy: 0.85, priority: 0, maxUses: 8, effect: { kind: "Burn", chance: 0.25 } },

  // Tide
  { id: "AQUA_JET", displayName: "Aqua Jet", typeId: "Tide", category: "Physical", power: 40, accuracy: 1, priority: 1, maxUses: 20 },
  { id: "BUBBLE_BEAM", displayName: "Bubble Beam", typeId: "Tide", category: "Special", power: 45, accuracy: 0.95, priority: 0, maxUses: 20 },
  { id: "TIDAL_SURGE", displayName: "Tidal Surge", typeId: "Tide", category: "Special", power: 80, accuracy: 0.9, priority: 0, maxUses: 10 },
  { id: "MEND", displayName: "Mend", typeId: "Tide", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 10, effect: { kind: "Heal", chance: 1, percent: 0.5 } },
  { id: "WHIRLPOOL", displayName: "Whirlpool", typeId: "Tide", category: "Special", power: 90, accuracy: 0.8, priority: 0, maxUses: 8 },
  { id: "RIPTIDE", displayName: "Riptide", typeId: "Tide", category: "Physical", power: 85, accuracy: 0.9, priority: 0, maxUses: 10 },

  // Verdant
  { id: "VINE_LASH", displayName: "Vine Lash", typeId: "Verdant", category: "Physical", power: 45, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "TOXIN_SPORES", displayName: "Toxin Spores", typeId: "Verdant", category: "Status", power: 0, accuracy: 0.85, priority: 0, maxUses: 15, effect: { kind: "Poison", chance: 1 } },
  { id: "LEAF_BLADE", displayName: "Leaf Blade", typeId: "Verdant", category: "Physical", power: 65, accuracy: 0.95, priority: 0, maxUses: 15 },
  { id: "ENTANGLE", displayName: "Entangle", typeId: "Verdant", category: "Status", power: 0, accuracy: 0.9, priority: 0, maxUses: 15, effect: { kind: "LowerAccuracy", chance: 1, stages: 1 } },
  { id: "OVERGROWTH", displayName: "Overgrowth", typeId: "Verdant", category: "Special", power: 85, accuracy: 0.85, priority: 0, maxUses: 10 },
  { id: "PHOTOSYNTHESIS", displayName: "Photosynthesis", typeId: "Verdant", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 10, effect: { kind: "Heal", chance: 1, percent: 0.33 } },

  // Storm
  { id: "GALE_STRIKE", displayName: "Gale Strike", typeId: "Storm", category: "Physical", power: 50, accuracy: 0.95, priority: 0, maxUses: 20, effect: { kind: "Flinch", chance: 0.2 } },
  { id: "STATIC_SHOCK", displayName: "Static Shock", typeId: "Storm", category: "Special", power: 40, accuracy: 0.95, priority: 0, maxUses: 20, effect: { kind: "Paralyze", chance: 0.1 } },
  { id: "WIND_SLASH", displayName: "Wind Slash", typeId: "Storm", category: "Physical", power: 65, accuracy: 0.95, priority: 0, maxUses: 15 },
  { id: "THUNDERCLAP", displayName: "Thunderclap", typeId: "Storm", category: "Special", power: 85, accuracy: 0.85, priority: 0, maxUses: 10, effect: { kind: "Paralyze", chance: 0.2 } },
  { id: "CHAIN_LIGHTNING", displayName: "Chain Lightning", typeId: "Storm", category: "Special", power: 95, accuracy: 0.8, priority: 0, maxUses: 8, effect: { kind: "Paralyze", chance: 0.2 } },
  { id: "OVERCHARGE", displayName: "Overcharge", typeId: "Storm", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "RaiseAttack", chance: 1, stages: 1 } },

  // Frost
  { id: "FROST_BITE", displayName: "Frost Bite", typeId: "Frost", category: "Physical", power: 45, accuracy: 1, priority: 0, maxUses: 20, effect: { kind: "Freeze", chance: 0.1 } },
  { id: "ICE_SHARD", displayName: "Ice Shard", typeId: "Frost", category: "Physical", power: 35, accuracy: 1, priority: 1, maxUses: 25 },
  { id: "BLIZZARD", displayName: "Blizzard", typeId: "Frost", category: "Special", power: 90, accuracy: 0.75, priority: 0, maxUses: 8, effect: { kind: "Freeze", chance: 0.15 } },
  { id: "CHILLING_GAZE", displayName: "Chilling Gaze", typeId: "Frost", category: "Status", power: 0, accuracy: 0.9, priority: 0, maxUses: 15, effect: { kind: "LowerAccuracy", chance: 1, stages: 1 } },
  { id: "AVALANCHE", displayName: "Avalanche", typeId: "Frost", category: "Physical", power: 90, accuracy: 0.8, priority: 0, maxUses: 10, effect: { kind: "Freeze", chance: 0.1 } },
  { id: "PERMAFROST", displayName: "Permafrost", typeId: "Frost", category: "Special", power: 90, accuracy: 0.8, priority: 0, maxUses: 8, effect: { kind: "Freeze", chance: 0.15 } },

  // Valor
  { id: "IRON_FIST", displayName: "Iron Fist", typeId: "Valor", category: "Physical", power: 40, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "RALLY", displayName: "Rally", typeId: "Valor", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "RaiseAttack", chance: 1, stages: 1 } },
  { id: "TAKEDOWN", displayName: "Takedown", typeId: "Valor", category: "Physical", power: 60, accuracy: 0.9, priority: 0, maxUses: 15 },
  { id: "BLADESTORM", displayName: "Bladestorm", typeId: "Valor", category: "Physical", power: 65, accuracy: 1, priority: 0, maxUses: 15 },
  { id: "CHAMPIONS_STRIKE", displayName: "Champion's Strike", typeId: "Valor", category: "Physical", power: 95, accuracy: 0.85, priority: 0, maxUses: 8 },
  { id: "WAR_CRY", displayName: "War Cry", typeId: "Valor", category: "Status", power: 0, accuracy: 1, priority: 1, maxUses: 10, effect: { kind: "RaiseAttack", chance: 1, stages: 2 } },

  // Venom
  { id: "TOXIC_SPIT", displayName: "Toxic Spit", typeId: "Venom", category: "Special", power: 35, accuracy: 0.95, priority: 0, maxUses: 25, effect: { kind: "Poison", chance: 0.2 } },
  { id: "VENOM_FANG", displayName: "Venom Fang", typeId: "Venom", category: "Physical", power: 45, accuracy: 1, priority: 0, maxUses: 20, effect: { kind: "Poison", chance: 0.3 } },
  { id: "VENOM_SPIKE", displayName: "Venom Spike", typeId: "Venom", category: "Physical", power: 60, accuracy: 0.95, priority: 0, maxUses: 15, effect: { kind: "Poison", chance: 0.15 } },
  { id: "SLUDGE_BOMB", displayName: "Sludge Bomb", typeId: "Venom", category: "Special", power: 65, accuracy: 0.9, priority: 0, maxUses: 15, effect: { kind: "Poison", chance: 0.25 } },
  { id: "CORROSIVE_TOUCH", displayName: "Corrosive Touch", typeId: "Venom", category: "Special", power: 90, accuracy: 0.85, priority: 0, maxUses: 8, effect: { kind: "Poison", chance: 0.2 } },
  { id: "PLAGUE_BITE", displayName: "Plague Bite", typeId: "Venom", category: "Physical", power: 90, accuracy: 0.85, priority: 0, maxUses: 8, effect: { kind: "Poison", chance: 0.25 } },

  // Stone
  { id: "PEBBLE_TOSS", displayName: "Pebble Toss", typeId: "Stone", category: "Physical", power: 35, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "ROCK_SLAM", displayName: "Rock Slam", typeId: "Stone", category: "Physical", power: 55, accuracy: 0.9, priority: 0, maxUses: 15 },
  { id: "STONE_EDGE", displayName: "Stone Edge", typeId: "Stone", category: "Physical", power: 70, accuracy: 0.9, priority: 0, maxUses: 12 },
  { id: "FORTIFY", displayName: "Fortify", typeId: "Stone", category: "Status", power: 0, accuracy: 1, priority: 1, maxUses: 15, effect: { kind: "RaiseDefense", chance: 1, stages: 2 } },
  { id: "SEISMIC_SLAM", displayName: "Seismic Slam", typeId: "Stone", category: "Physical", power: 95, accuracy: 0.8, priority: 0, maxUses: 8 },
  { id: "SANDSTORM_VEIL", displayName: "Sandstorm Veil", typeId: "Stone", category: "Status", power: 0, accuracy: 0.9, priority: 0, maxUses: 15, effect: { kind: "LowerAccuracy", chance: 1, stages: 1 } },

  // Sky
  { id: "GUST", displayName: "Gust", typeId: "Sky", category: "Physical", power: 35, accuracy: 1, priority: 1, maxUses: 25 },
  { id: "WING_CUTTER", displayName: "Wing Cutter", typeId: "Sky", category: "Physical", power: 50, accuracy: 1, priority: 0, maxUses: 20 },
  { id: "AERIAL_ACE", displayName: "Aerial Ace", typeId: "Sky", category: "Physical", power: 65, accuracy: 0.97, priority: 0, maxUses: 15 },
  { id: "TAILWIND", displayName: "Tailwind", typeId: "Sky", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "RaiseSpeed", chance: 1, stages: 1 } },
  { id: "HURRICANE", displayName: "Hurricane", typeId: "Sky", category: "Special", power: 90, accuracy: 0.8, priority: 0, maxUses: 8, effect: { kind: "Confuse", chance: 0.1 } },
  { id: "SKY_DIVE", displayName: "Sky Dive", typeId: "Sky", category: "Physical", power: 95, accuracy: 0.85, priority: 0, maxUses: 8 },

  // Mind
  { id: "CONFUSION_RAY", displayName: "Confusion Ray", typeId: "Mind", category: "Special", power: 35, accuracy: 0.95, priority: 0, maxUses: 25, effect: { kind: "Confuse", chance: 0.2 } },
  { id: "MIND_SPIKE", displayName: "Mind Spike", typeId: "Mind", category: "Special", power: 55, accuracy: 0.95, priority: 0, maxUses: 15, effect: { kind: "Confuse", chance: 0.15 } },
  { id: "PSYSHOCK", displayName: "Psyshock", typeId: "Mind", category: "Special", power: 65, accuracy: 0.9, priority: 0, maxUses: 15 },
  { id: "TELEKINESIS", displayName: "Telekinesis", typeId: "Mind", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "RaiseDefense", chance: 1, stages: 1 } },
  { id: "MIND_CRUSH", displayName: "Mind Crush", typeId: "Mind", category: "Special", power: 95, accuracy: 0.85, priority: 0, maxUses: 8, effect: { kind: "Confuse", chance: 0.15 } },
  { id: "NIGHTMARE_PULSE", displayName: "Nightmare Pulse", typeId: "Mind", category: "Special", power: 90, accuracy: 0.85, priority: 0, maxUses: 8, effect: { kind: "Sleep", chance: 0.1 } },

  // Chitin
  { id: "QUICK_STING", displayName: "Quick Sting", typeId: "Chitin", category: "Physical", power: 35, accuracy: 1, priority: 1, maxUses: 25 },
  { id: "SWARM_BITE", displayName: "Swarm Bite", typeId: "Chitin", category: "Physical", power: 45, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "SWARM_RUSH", displayName: "Swarm Rush", typeId: "Chitin", category: "Physical", power: 65, accuracy: 0.95, priority: 0, maxUses: 15 },
  { id: "CHITIN_ARMOR", displayName: "Chitin Armor", typeId: "Chitin", category: "Status", power: 0, accuracy: 1, priority: 1, maxUses: 15, effect: { kind: "RaiseDefense", chance: 1, stages: 1 } },
  { id: "EXOSKELETON_SLAM", displayName: "Exoskeleton Slam", typeId: "Chitin", category: "Physical", power: 95, accuracy: 0.85, priority: 0, maxUses: 8 },
  { id: "VENOM_MANDIBLE", displayName: "Venom Mandible", typeId: "Chitin", category: "Physical", power: 70, accuracy: 0.9, priority: 0, maxUses: 12, effect: { kind: "Poison", chance: 0.15 } },

  // Obsidian
  { id: "STONE_FIST", displayName: "Stone Fist", typeId: "Obsidian", category: "Physical", power: 40, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "OBSIDIAN_CRUSH", displayName: "Obsidian Crush", typeId: "Obsidian", category: "Physical", power: 80, accuracy: 0.85, priority: 0, maxUses: 10 },
  { id: "MAGMA_PUNCH", displayName: "Magma Punch", typeId: "Obsidian", category: "Physical", power: 70, accuracy: 0.9, priority: 0, maxUses: 12, effect: { kind: "Burn", chance: 0.1 } },
  { id: "OBSIDIAN_SPIKE", displayName: "Obsidian Spike", typeId: "Obsidian", category: "Special", power: 70, accuracy: 0.9, priority: 0, maxUses: 12 },
  { id: "ERUPTION", displayName: "Eruption", typeId: "Obsidian", category: "Special", power: 95, accuracy: 0.8, priority: 0, maxUses: 8, effect: { kind: "Burn", chance: 0.15 } },
  { id: "CATACLYSM", displayName: "Cataclysm", typeId: "Obsidian", category: "Physical", power: 100, accuracy: 0.75, priority: 0, maxUses: 5 },

  // Shade
  { id: "SHADOW_CLAW", displayName: "Shadow Claw", typeId: "Shade", category: "Physical", power: 40, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "SHADOW_STRIKE", displayName: "Shadow Strike", typeId: "Shade", category: "Physical", power: 60, accuracy: 0.95, priority: 0, maxUses: 15, effect: { kind: "Flinch", chance: 0.1 } },
  { id: "DARK_PULSE", displayName: "Dark Pulse", typeId: "Shade", category: "Special", power: 65, accuracy: 0.9, priority: 0, maxUses: 15, effect: { kind: "Flinch", chance: 0.1 } },
  { id: "NIGHT_VEIL", displayName: "Night Veil", typeId: "Shade", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "LowerAccuracy", chance: 1, stages: 1 } },
  { id: "NIGHTMARE", displayName: "Nightmare", typeId: "Shade", category: "Special", power: 90, accuracy: 0.85, priority: 0, maxUses: 8, effect: { kind: "Sleep", chance: 0.1 } },
  { id: "UMBRAL_STRIKE", displayName: "Umbral Strike", typeId: "Shade", category: "Physical", power: 95, accuracy: 0.85, priority: 0, maxUses: 8 },

  // Light
  { id: "LIGHT_JAB", displayName: "Light Jab", typeId: "Light", category: "Physical", power: 35, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "RADIANT_BEAM", displayName: "Radiant Beam", typeId: "Light", category: "Special", power: 70, accuracy: 0.95, priority: 0, maxUses: 12 },
  { id: "PRISM_BEAM", displayName: "Prism Beam", typeId: "Light", category: "Special", power: 65, accuracy: 0.92, priority: 0, maxUses: 15 },
  { id: "PURIFY", displayName: "Purify", typeId: "Light", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 10, effect: { kind: "CureStatus", chance: 1 } },
  { id: "HOLY_LANCE", displayName: "Holy Lance", typeId: "Light", category: "Physical", power: 90, accuracy: 0.85, priority: 0, maxUses: 8 },
  { id: "DAYBREAK", displayName: "Daybreak", typeId: "Light", category: "Special", power: 95, accuracy: 0.8, priority: 0, maxUses: 8 },

  // Forge
  { id: "SCRAP_TOSS", displayName: "Scrap Toss", typeId: "Forge", category: "Physical", power: 35, accuracy: 1, priority: 0, maxUses: 25 },
  { id: "MOLTEN_FORGE", displayName: "Molten Forge", typeId: "Forge", category: "Physical", power: 60, accuracy: 0.95, priority: 0, maxUses: 15 },
  { id: "GEAR_GRIND", displayName: "Gear Grind", typeId: "Forge", category: "Physical", power: 65, accuracy: 0.92, priority: 0, maxUses: 15 },
  { id: "OVERCLOCK", displayName: "Overclock", typeId: "Forge", category: "Status", power: 0, accuracy: 1, priority: 0, maxUses: 15, effect: { kind: "RaiseAttack", chance: 1, stages: 1 } },
  { id: "IRON_SLAM", displayName: "Iron Slam", typeId: "Forge", category: "Physical", power: 95, accuracy: 0.85, priority: 0, maxUses: 8 },
  { id: "METAL_BURST", displayName: "Metal Burst", typeId: "Forge", category: "Special", power: 90, accuracy: 0.85, priority: 0, maxUses: 8 },

  // Abyss
  { id: "SHADOW_DRAIN", displayName: "Shadow Drain", typeId: "Abyss", category: "Special", power: 45, accuracy: 0.95, priority: 0, maxUses: 20, effect: { kind: "Drain", chance: 1, percent: 0.5 } },
  { id: "ABYSSAL_GRASP", displayName: "Abyssal Grasp", typeId: "Abyss", category: "Special", power: 65, accuracy: 0.9, priority: 0, maxUses: 12, effect: { kind: "Drain", chance: 1, percent: 0.5 } },
  { id: "VOID_CLAW", displayName: "Void Claw", typeId: "Abyss", category: "Physical", power: 65, accuracy: 0.9, priority: 0, maxUses: 15 },
  { id: "DESPAIR_WAVE", displayName: "Despair Wave", typeId: "Abyss", category: "Special", power: 75, accuracy: 0.88, priority: 0, maxUses: 12 },
  { id: "OBLIVION", displayName: "Oblivion", typeId: "Abyss", category: "Special", power: 100, accuracy: 0.8, priority: 0, maxUses: 5 },
  { id: "SOUL_RIP", displayName: "Soul Rip", typeId: "Abyss", category: "Physical", power: 95, accuracy: 0.82, priority: 0, maxUses: 8, effect: { kind: "Drain", chance: 1, percent: 0.4 } },

  // Mythic
  { id: "MYTHIC_RUIN", displayName: "Mythic Ruin", typeId: "Mythic", category: "Special", power: 100, accuracy: 0.9, priority: 0, maxUses: 5 },
];

const MOVE_BY_ID = new Map(MOVE_DEFINITIONS.map((m) => [m.id, m]));

export function getMove(moveId: string): MoveDefinition {
  const move = MOVE_BY_ID.get(moveId);
  if (!move) throw new Error(`Unknown move "${moveId}"`);
  return move;
}

export function tryGetMove(moveId: string): MoveDefinition | undefined {
  return MOVE_BY_ID.get(moveId);
}
