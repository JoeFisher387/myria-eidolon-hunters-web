/** Ported from EidolonService.luau: instance creation, XP/level-up/evolution, and the Backpack's stone-evolution action. */

import type { EidolonInstance, SpeciesDefinition } from "../data/types";
import { getSpecies } from "../data/speciesRegistry";
import { calculateAllStats, experienceForLevel, levelForExperience } from "./statCalculator";
import { nextInstanceId } from "../game/gameState";

const MAX_KNOWN_MOVES = 4;
const MAX_LEVEL = 100;

function pickKnownMoves(species: SpeciesDefinition, level: number): string[] {
  const eligible = species.levelUpMoves.filter((m) => m.level <= level).map((m) => m.moveId);
  return eligible.slice(-MAX_KNOWN_MOVES);
}

export function createInstance(speciesId: string, level: number): EidolonInstance {
  const species = getSpecies(speciesId);
  const clampedLevel = Math.max(1, Math.min(MAX_LEVEL, level));
  const stats = calculateAllStats(species.baseStats, clampedLevel);
  return {
    instanceId: nextInstanceId(),
    speciesId,
    level: clampedLevel,
    experience: experienceForLevel(clampedLevel),
    stats,
    currentHP: stats.HP,
    moves: pickKnownMoves(species, clampedLevel),
  };
}

/** Applies experience, handling level-ups, relearning moves, and Level-trigger evolution. Mutates `instance`; returns whether it evolved. */
export function applyExperience(instance: EidolonInstance, expGained: number): boolean {
  instance.experience += expGained;
  const newLevel = Math.min(MAX_LEVEL, levelForExperience(instance.experience));
  let evolved = false;

  if (newLevel > instance.level) {
    instance.level = newLevel;
    const species = getSpecies(instance.speciesId);
    const stats = calculateAllStats(species.baseStats, newLevel);
    const hpFraction = instance.stats.HP > 0 ? instance.currentHP / instance.stats.HP : 1;
    instance.stats = stats;
    instance.currentHP = Math.floor(stats.HP * hpFraction + 0.5);
    instance.moves = pickKnownMoves(species, newLevel);

    for (const evolution of species.evolutions ?? []) {
      if (evolution.trigger === "Level" && evolution.level !== undefined && newLevel >= evolution.level) {
        instance.speciesId = evolution.targetSpeciesId;
        const evolvedSpecies = getSpecies(evolution.targetSpeciesId);
        const evolvedStats = calculateAllStats(evolvedSpecies.baseStats, newLevel);
        instance.stats = evolvedStats;
        instance.currentHP = Math.floor(evolvedStats.HP * hpFraction + 0.5);
        instance.moves = pickKnownMoves(evolvedSpecies, newLevel);
        evolved = true;
        break;
      }
    }
  }

  return evolved;
}

/** The Backpack's Evolution Stone action - explicit, never automatic. Returns false with a reason if no branch matches. */
export function evolveWithStone(instance: EidolonInstance, itemId: string): { success: boolean; reason?: string } {
  const species = getSpecies(instance.speciesId);
  if (!species.evolutions) return { success: false, reason: "NoEvolution" };

  const match = species.evolutions.find((e) => e.trigger === "Item" && e.itemId === itemId);
  if (!match) return { success: false, reason: "WrongStone" };

  const evolvedSpecies = getSpecies(match.targetSpeciesId);
  const hpFraction = instance.stats.HP > 0 ? instance.currentHP / instance.stats.HP : 1;
  const evolvedStats = calculateAllStats(evolvedSpecies.baseStats, instance.level);
  instance.speciesId = match.targetSpeciesId;
  instance.stats = evolvedStats;
  instance.currentHP = Math.floor(evolvedStats.HP * hpFraction + 0.5);
  instance.moves = pickKnownMoves(evolvedSpecies, instance.level);
  return { success: true };
}
