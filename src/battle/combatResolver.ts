/** Ported 1:1 from CombatResolver.luau - status/move-effect/exchange resolution shared by every battle mode. */

import type { EidolonInstance, MoveDefinition, StatusKind } from "../data/types";
import { calculateDamage, checkAccuracy, type StatStages } from "./damageCalculator";
import type { Rng } from "./rng";

export function applyStatusDamageIfAny(instance: EidolonInstance, log: string[], ownerLabel: string): void {
  if (!instance.statusEffect || instance.currentHP <= 0) return;
  const kind = instance.statusEffect.kind;
  if (kind === "Burn" || kind === "Poison") {
    const tick = Math.max(1, Math.floor(instance.stats.HP / 8));
    instance.currentHP = Math.max(0, instance.currentHP - tick);
    log.push(`${ownerLabel} takes ${tick} damage from ${kind}.`);
  }
}

export function canAct(rng: Rng, instance: EidolonInstance, log: string[], ownerLabel: string): boolean {
  if (!instance.statusEffect) return true;
  const kind = instance.statusEffect.kind;
  if (kind === "Sleep") {
    if (rng.next() < 0.33) {
      instance.statusEffect = undefined;
      log.push(`${ownerLabel} wakes up!`);
      return true;
    }
    log.push(`${ownerLabel} is fast asleep.`);
    return false;
  } else if (kind === "Freeze") {
    if (rng.next() < 0.2) {
      instance.statusEffect = undefined;
      log.push(`${ownerLabel} thaws out!`);
      return true;
    }
    log.push(`${ownerLabel} is frozen solid!`);
    return false;
  } else if (kind === "Paralyze") {
    if (rng.next() < 0.25) {
      log.push(`${ownerLabel} is fully paralyzed!`);
      return false;
    }
  } else if (kind === "Flinch") {
    instance.statusEffect = undefined;
    log.push(`${ownerLabel} flinched!`);
    return false;
  }
  return true;
}

export function applyMoveEffect(
  rng: Rng,
  move: MoveDefinition,
  userInstance: EidolonInstance,
  userStages: StatStages,
  targetInstance: EidolonInstance,
  targetStages: StatStages,
  log: string[],
  userLabel: string,
  targetLabel: string,
  lastDamageDealt: number,
): void {
  const effect = move.effect;
  if (!effect || rng.next() > effect.chance) return;

  const statusKinds: MoveEffectStatusKind[] = ["Burn", "Poison", "Paralyze", "Freeze", "Sleep"];
  if (statusKinds.includes(effect.kind as MoveEffectStatusKind)) {
    if (!targetInstance.statusEffect && targetInstance.currentHP > 0) {
      targetInstance.statusEffect = { kind: effect.kind as StatusKind };
      log.push(`${targetLabel} is afflicted with ${effect.kind}!`);
    }
  } else if (effect.kind === "Flinch" || effect.kind === "Confuse") {
    if (targetInstance.currentHP > 0) {
      targetInstance.statusEffect = { kind: effect.kind };
    }
  } else if (effect.kind === "Heal" && effect.percent !== undefined) {
    const healed = Math.floor(userInstance.stats.HP * effect.percent);
    userInstance.currentHP = Math.min(userInstance.stats.HP, userInstance.currentHP + healed);
    log.push(`${userLabel} heals ${healed} HP.`);
  } else if (effect.kind === "Drain" && effect.percent !== undefined) {
    const healed = Math.floor(lastDamageDealt * effect.percent);
    if (healed > 0) {
      userInstance.currentHP = Math.min(userInstance.stats.HP, userInstance.currentHP + healed);
      log.push(`${userLabel} drains ${healed} HP.`);
    }
  } else if (effect.kind === "CureStatus") {
    userInstance.statusEffect = undefined;
    log.push(`${userLabel} feels refreshed.`);
  } else if (effect.kind === "RaiseAttack" && effect.stages !== undefined) {
    userStages.Attack = clampStage(userStages.Attack + effect.stages);
    log.push(`${userLabel}'s Attack rose!`);
  } else if (effect.kind === "RaiseDefense" && effect.stages !== undefined) {
    userStages.Defense = clampStage(userStages.Defense + effect.stages);
    log.push(`${userLabel}'s Defense rose!`);
  } else if (effect.kind === "RaiseSpeed" && effect.stages !== undefined) {
    userStages.Speed = clampStage(userStages.Speed + effect.stages);
    log.push(`${userLabel}'s Speed rose!`);
  } else if (effect.kind === "LowerAccuracy" && effect.stages !== undefined) {
    targetStages.Accuracy = clampStage(targetStages.Accuracy - effect.stages);
    log.push(`${targetLabel}'s Accuracy fell!`);
  }
}

type MoveEffectStatusKind = "Burn" | "Poison" | "Paralyze" | "Freeze" | "Sleep";

function clampStage(value: number): number {
  return Math.max(-6, Math.min(6, value));
}

export function executeMove(
  rng: Rng,
  move: MoveDefinition,
  userInstance: EidolonInstance,
  userStages: StatStages,
  userTypes: string[],
  targetInstance: EidolonInstance,
  targetStages: StatStages,
  targetTypes: string[],
  log: string[],
  userLabel: string,
  targetLabel: string,
  weatherMultiplier?: number,
): void {
  if (targetInstance.currentHP <= 0) return;

  if (!checkAccuracy(rng, move, userStages)) {
    log.push(`${userLabel}'s ${move.displayName} missed!`);
    return;
  }

  const result = calculateDamage(
    rng,
    userInstance.level,
    userInstance.stats,
    userStages,
    userTypes,
    targetInstance.stats,
    targetStages,
    targetTypes,
    move,
    weatherMultiplier,
  );

  let lastDamageDealt = 0;
  if (result.damage > 0) {
    targetInstance.currentHP = Math.max(0, targetInstance.currentHP - result.damage);
    lastDamageDealt = result.damage;
    let suffix = result.isCritical ? " Critical hit!" : "";
    if (result.effectiveness > 1) suffix += " It's super effective!";
    else if (result.effectiveness < 1 && result.effectiveness > 0) suffix += " It's not very effective.";
    else if (result.effectiveness === 0) suffix += " It had no effect.";
    log.push(`${userLabel} used ${move.displayName}! (${result.damage} damage)${suffix}`);
  } else {
    log.push(`${userLabel} used ${move.displayName}, but it had no effect.`);
  }

  applyMoveEffect(rng, move, userInstance, userStages, targetInstance, targetStages, log, userLabel, targetLabel, lastDamageDealt);
}

/** Higher move Priority always goes first; ties break on effective Speed (stage multiplier already applied by the caller). */
export function firstAttackerIsA(moveA: MoveDefinition, speedA: number, moveB: MoveDefinition, speedB: number): boolean {
  if (moveA.priority !== moveB.priority) return moveA.priority > moveB.priority;
  return speedA >= speedB;
}
