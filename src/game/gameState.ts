import type { EidolonInstance } from "../data/types";
import type { Direction } from "../engine/input";
import { GameConfig } from "../data/gameConfig";

/**
 * The single save-able state blob for a playthrough. Trials (the Roblox
 * version's puzzle/race/investigation minigames) are out of scope for this
 * v1 - a Gym is challengeable as soon as its route's badge-count gate is
 * satisfied, which already enforces story order on its own.
 */
export interface GameState {
  playerTileX: number;
  playerTileY: number;
  facing: Direction;
  currentCityId: string;

  badges: Set<string>; // badgeId
  party: EidolonInstance[]; // battle-ready, ordered; party[0] is the default lead
  storage: EidolonInstance[]; // overflow beyond GameConfig.PARTY_SIZE
  inventory: Map<string, number>; // itemId -> quantity
  crowns: number;

  seenSpecies: Set<string>;
  caughtSpecies: Set<string>;

  defeatedTrainers: Set<string>; // route trainer ids (one per route edge), beaten and gone for good
  collectedPickups: Set<string>; // ground item pickup ids, collected and gone for good

  /** Generic story-progress flags (e.g. "Item_Lantern_Acquired", "Ability_Surf_Unlocked") that gate branch routes in worldGraph.ts. */
  unlockedFlags: Set<string>;

  nextInstanceSeq: number;
}

let instanceCounter = 0;

export function nextInstanceId(): string {
  instanceCounter += 1;
  return `local_${Date.now().toString(36)}_${instanceCounter}`;
}

export function createNewGameState(): GameState {
  return {
    playerTileX: 0,
    playerTileY: 0,
    facing: "Down",
    currentCityId: "CITY_MYRIA",
    badges: new Set(),
    party: [],
    storage: [],
    inventory: new Map([["ITEM_STANDARD_CAPSULE", 5]]),
    crowns: GameConfig.STARTING_CROWNS,
    seenSpecies: new Set(),
    caughtSpecies: new Set(),
    defeatedTrainers: new Set(),
    collectedPickups: new Set(),
    unlockedFlags: new Set(),
    nextInstanceSeq: 0,
  };
}

/** Grants a story-progress flag; returns whether it was newly granted (false if already held). */
export function grantFlag(state: GameState, flag: string): boolean {
  if (state.unlockedFlags.has(flag)) return false;
  state.unlockedFlags.add(flag);
  return true;
}

export function badgeCount(state: GameState): number {
  return state.badges.size;
}

export function addToParty(state: GameState, instance: EidolonInstance): "Party" | "Storage" {
  if (state.party.length < GameConfig.PARTY_SIZE) {
    state.party.push(instance);
    return "Party";
  }
  state.storage.push(instance);
  return "Storage";
}

export function firstLivingPartyIndex(state: GameState): number {
  return state.party.findIndex((p) => p.currentHP > 0);
}

export function addItem(state: GameState, itemId: string, quantity: number): void {
  state.inventory.set(itemId, (state.inventory.get(itemId) ?? 0) + quantity);
}

export function consumeItem(state: GameState, itemId: string, quantity: number): boolean {
  const current = state.inventory.get(itemId) ?? 0;
  if (current < quantity) return false;
  state.inventory.set(itemId, current - quantity);
  return true;
}

export function spendCrowns(state: GameState, amount: number): boolean {
  if (state.crowns < amount) return false;
  state.crowns -= amount;
  return true;
}

/** Fully heals every Eidolon in the party (not just the active one) and clears status - GDD 14.6's free-healing option. */
export function healParty(state: GameState): void {
  for (const p of state.party) {
    p.currentHP = p.stats.HP;
    p.statusEffect = undefined;
  }
}
