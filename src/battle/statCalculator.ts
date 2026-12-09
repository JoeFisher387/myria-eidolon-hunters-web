/** Ported 1:1 from StatCalculator.luau. */

import type { StatBlock } from "../data/types";

export function calculateStat(baseStat: number, level: number): number {
  return Math.floor(baseStat + (baseStat * level) / 50);
}

export function calculateHP(baseHP: number, level: number): number {
  return Math.floor(baseHP + (baseHP * level) / 25 + level);
}

export function calculateAllStats(baseStats: StatBlock, level: number): StatBlock {
  return {
    HP: calculateHP(baseStats.HP, level),
    Attack: calculateStat(baseStats.Attack, level),
    Defense: calculateStat(baseStats.Defense, level),
    SpAttack: calculateStat(baseStats.SpAttack, level),
    SpDefense: calculateStat(baseStats.SpDefense, level),
    Speed: calculateStat(baseStats.Speed, level),
  };
}

export function experienceForLevel(level: number): number {
  return Math.floor(level ** 3 * 0.8);
}

export function levelForExperience(experience: number): number {
  let level = 1;
  while (experienceForLevel(level + 1) <= experience) {
    level += 1;
  }
  return level;
}
