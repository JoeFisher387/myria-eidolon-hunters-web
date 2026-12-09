/** Ported from EidolonService.luau's RollWildEncounter (EncounterTable branch). */

import { getEncounterTable } from "../data/encounterTables";
import { createInstance } from "./progression";
import type { EidolonInstance } from "../data/types";

export function rollWildEncounter(encounterProfileId: string): EidolonInstance | undefined {
  const table = getEncounterTable(encounterProfileId);
  if (!table) return undefined;

  const totalWeight = table.entries.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0) return undefined;

  let roll = Math.random() * totalWeight;
  for (const entry of table.entries) {
    roll -= entry.weight;
    if (roll <= 0) {
      const level = entry.minLevel + Math.floor(Math.random() * (entry.maxLevel - entry.minLevel + 1));
      return createInstance(entry.speciesId, level);
    }
  }

  const last = table.entries[table.entries.length - 1];
  const level = last.minLevel + Math.floor(Math.random() * (last.maxLevel - last.minLevel + 1));
  return createInstance(last.speciesId, level);
}
