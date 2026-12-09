/**
 * Mirrors the real Pokemon stat formula (minus IV/EV, which this game has no
 * concept of): a species' base stat is its value at level 100, scaled down
 * roughly linearly with level rather than being near-fully "banked" from
 * level 1. This keeps low-level Eidolons appropriately fragile - a lvl 5
 * Eidolon sits around 20-30 HP even for the tankiest species, not 70-100.
 */
import type { StatBlock } from "../data/types";

export function calculateStat(baseStat: number, level: number): number {
  return Math.floor((2 * baseStat * level) / 100) + 5;
}

export function calculateHP(baseHP: number, level: number): number {
  return Math.floor((2 * baseHP * level) / 100) + level + 10;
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
