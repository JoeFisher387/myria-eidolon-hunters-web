/** Ported 1:1 from DamageCalculator.luau. */

import type { MoveDefinition, StatBlock } from "../data/types";
import { getEffectivenessMulti } from "../data/typeChart";
import { GameConfig } from "../data/gameConfig";
import type { Rng } from "./rng";

export interface StatStages {
  Attack: number;
  Defense: number;
  Speed: number;
  Accuracy: number;
}

export function newStages(): StatStages {
  return { Attack: 0, Defense: 0, Speed: 0, Accuracy: 0 };
}

export function stageMultiplier(stage: number): number {
  const s = Math.max(-6, Math.min(6, stage));
  if (s >= 0) return (2 + s) / 2;
  return 2 / (2 - s);
}

export interface DamageResult {
  damage: number;
  isCritical: boolean;
  effectiveness: number;
}

/** `rng` should be the battle's own stream so a replay/log can reproduce it. */
export function calculateDamage(
  rng: Rng,
  attackerLevel: number,
  attackerStats: StatBlock,
  attackerStages: StatStages,
  attackerTypeIds: string[],
  defenderStats: StatBlock,
  defenderStages: StatStages,
  defenderTypeIds: string[],
  move: MoveDefinition,
  weatherMultiplier?: number,
): DamageResult {
  if (move.power <= 0) return { damage: 0, isCritical: false, effectiveness: 1 };

  const isPhysical = move.category === "Physical";
  const rawAttackStat = isPhysical ? attackerStats.Attack : attackerStats.SpAttack;
  const rawDefenseStat = isPhysical ? defenderStats.Defense : defenderStats.SpDefense;
  const attackStat = rawAttackStat * stageMultiplier(attackerStages.Attack);
  const defenseStat = Math.max(1, rawDefenseStat * stageMultiplier(defenderStages.Defense));

  const base = ((2 * attackerLevel) / 5 + 2) * move.power * (attackStat / defenseStat) / 50 + 2;

  const isSTAB = attackerTypeIds.includes(move.typeId);
  const stab = isSTAB ? GameConfig.STAB_MULTIPLIER : 1;

  const effectiveness = getEffectivenessMulti(move.typeId, defenderTypeIds);

  const isCrit = rng.next() < GameConfig.CRITICAL_HIT_CHANCE;
  const crit = isCrit ? GameConfig.CRITICAL_HIT_MULTIPLIER : 1;

  const randomFactor = rng.nextInt(85, 100) / 100;
  const weather = weatherMultiplier ?? 1;
  const damage = Math.floor(base * stab * effectiveness * crit * randomFactor * weather);

  return {
    damage: Math.max(effectiveness > 0 ? 1 : 0, damage),
    isCritical: isCrit,
    effectiveness,
  };
}

export function checkAccuracy(rng: Rng, move: MoveDefinition, attackerStages: StatStages): boolean {
  const accuracy = move.accuracy * stageMultiplier(attackerStages.Accuracy);
  return rng.next() <= accuracy;
}
