/** Saves/loads a GameState to the browser's own localStorage - no backend, no accounts (see README). */

import type { GameState } from "./gameState";
import type { Direction } from "../engine/input";

const SAVE_KEY = "eidolon-hunters-save-v1";
const SCHEMA_VERSION = 1;

interface SavedGameState {
  schemaVersion: number;
  playerTileX: number;
  playerTileY: number;
  facing: Direction;
  currentCityId: string;
  badges: string[];
  party: GameState["party"];
  storage: GameState["storage"];
  inventory: [string, number][];
  crowns: number;
  seenSpecies: string[];
  caughtSpecies: string[];
  defeatedTrainers?: string[]; // optional: absent in saves from before route trainers existed
  collectedPickups?: string[]; // optional: absent in saves from before ground item pickups existed
  unlockedFlags?: string[]; // optional: absent in saves from before branch-route flags existed
}

export function saveGame(state: GameState): void {
  const saved: SavedGameState = {
    schemaVersion: SCHEMA_VERSION,
    playerTileX: state.playerTileX,
    playerTileY: state.playerTileY,
    facing: state.facing,
    currentCityId: state.currentCityId,
    badges: Array.from(state.badges),
    party: state.party,
    storage: state.storage,
    inventory: Array.from(state.inventory.entries()),
    crowns: state.crowns,
    seenSpecies: Array.from(state.seenSpecies),
    caughtSpecies: Array.from(state.caughtSpecies),
    defeatedTrainers: Array.from(state.defeatedTrainers),
    collectedPickups: Array.from(state.collectedPickups),
    unlockedFlags: Array.from(state.unlockedFlags),
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
  } catch {
    // Private-browsing/storage-full - silently skip rather than crash the game.
  }
}

export function hasSave(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | undefined {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as SavedGameState;
    if (saved.schemaVersion !== SCHEMA_VERSION) return undefined;

    return {
      playerTileX: saved.playerTileX,
      playerTileY: saved.playerTileY,
      facing: saved.facing,
      currentCityId: saved.currentCityId,
      badges: new Set(saved.badges),
      party: saved.party,
      storage: saved.storage,
      inventory: new Map(saved.inventory),
      crowns: saved.crowns,
      seenSpecies: new Set(saved.seenSpecies),
      caughtSpecies: new Set(saved.caughtSpecies),
      defeatedTrainers: new Set(saved.defeatedTrainers ?? []),
      collectedPickups: new Set(saved.collectedPickups ?? []),
      unlockedFlags: new Set(saved.unlockedFlags ?? []),
      nextInstanceSeq: 0,
    };
  } catch {
    return undefined;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
