/**
 * Shared data shapes for Eidolon Hunters (web). Ported 1:1 from the Roblox
 * Luau source's GameTypes.luau so every id/number in data/* carries over
 * exactly - only the type system syntax changed.
 */

export interface StatBlock {
  HP: number;
  Attack: number;
  Defense: number;
  SpAttack: number;
  SpDefense: number;
  Speed: number;
}

export type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic";

export type EvolutionTrigger = "Level" | "Item" | "Quest" | "Location" | "Time" | "Relationship";

export interface EvolutionDefinition {
  trigger: EvolutionTrigger;
  targetSpeciesId: string;
  level?: number;
  itemId?: string;
  questFlag?: string;
  locationNodeId?: string;
}

export interface LevelUpMove {
  level: number;
  moveId: string;
}

export interface SpeciesDefinition {
  id: string;
  displayName: string;
  typeIds: string[];
  rarity: Rarity;
  baseStats: StatBlock;
  levelUpMoves: LevelUpMove[];
  /** A list, not a single value, so a species can branch (Eevee-style). */
  evolutions?: EvolutionDefinition[];
  catchRate: number;
  catchLocationNodeIds: string[];
}

export type MoveCategory = "Physical" | "Special" | "Status";

export type StatusKind = "Burn" | "Poison" | "Sleep" | "Paralyze" | "Freeze" | "Flinch" | "Confuse";

export type MoveEffectKind =
  | "Burn"
  | "Poison"
  | "Paralyze"
  | "Freeze"
  | "Sleep"
  | "Flinch"
  | "Confuse"
  | "Heal"
  | "Drain"
  | "CureStatus"
  | "RaiseAttack"
  | "RaiseDefense"
  | "RaiseSpeed"
  | "LowerAccuracy";

export interface MoveEffect {
  kind: MoveEffectKind;
  chance: number;
  stages?: number;
  percent?: number;
}

export interface MoveDefinition {
  id: string;
  displayName: string;
  typeId: string;
  category: MoveCategory;
  power: number;
  accuracy: number;
  priority: number;
  maxUses: number;
  effect?: MoveEffect;
}

export interface StatusEffect {
  kind: StatusKind;
}

export interface EidolonInstance {
  instanceId: string;
  speciesId: string;
  level: number;
  experience: number;
  stats: StatBlock;
  currentHP: number;
  moves: string[];
  statusEffect?: StatusEffect;
  nickname?: string;
  capturedAtNodeId?: string;
  captureTimestamp?: number;
}

export type ItemCategory =
  | "Capture"
  | "Healing"
  | "Utility"
  | "Key"
  | "Quest"
  | "Material"
  | "Cosmetic"
  | "Evolution";

export interface ItemDefinition {
  id: string;
  displayName: string;
  category: ItemCategory;
  buyPrice: number;
  sellPrice: number;
  captureMultiplier?: number;
  healAmount?: number;
  tradable: boolean;
  consumable: boolean;
  unique: boolean;
}

export type WorldNodeType =
  | "City"
  | "RouteHub"
  | "Landmark"
  | "DungeonEntrance"
  | "Dungeon"
  | "Gym"
  | "Shrine"
  | "OptionalArea"
  | "LegendaryLair"
  | "FinalArena";

export interface WorldNode {
  id: string;
  displayName: string;
  nodeType: WorldNodeType;
  x: number;
  z: number;
  biomeId: string;
  regionId: string;
  encounterProfileId?: string;
  requiredBadgeCount?: number;
  requiredFlags?: string[];
}

export type WorldEdgeType = "LandRoute" | "WaterRoute" | "CaveRoute" | "Shortcut" | "TrialRoute";

export interface WorldEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  edgeType: WorldEdgeType;
  width: number;
  encounterProfileId?: string;
  requiredItems?: string[];
  requiredAbilities?: string[];
  requiredBadgeCount?: number;
  /** A story-progress flag required to pass, beyond any badge/item/ability gate - an NPC roadblock that only steps aside once some quest is done. */
  requiredFlags?: string[];
  failureMessageKey?: string;
}

export interface GateRequirements {
  items?: string[];
  abilities?: string[];
  minimumBadgeCount?: number;
  questFlags?: string[];
}

export interface Gate {
  id: string;
  parentNodeId: string;
  requirements: GateRequirements;
  failureMessageKey: string;
}

export interface EncounterEntry {
  speciesId: string;
  tier: Rarity;
  weight: number;
  minLevel: number;
  maxLevel: number;
}

export interface EncounterTable {
  id: string;
  levelRangeDefault: [number, number];
  entries: EncounterEntry[];
}

export interface CityDefinition {
  id: string;
  displayName: string;
  x: number;
  z: number;
  leader: string;
  title: string;
  badgeId: string;
  badgeName: string;
  biomeId: string;
}

export interface GymTeamMember {
  speciesId: string;
  level: number;
}

export interface GymLeaderDefinition {
  id: string;
  cityId: string;
  displayName: string;
  title: string;
  themeTypeId: string;
  teamMembers: GymTeamMember[];
  rewardBadgeId: string;
}
