/** Ported 1:1 from CaptureService.luau's ComputeCaptureChance. */

import type { EidolonInstance } from "../data/types";
import { getSpecies } from "../data/speciesRegistry";
import { tryGetItem } from "../data/itemRegistry";
import { GameConfig } from "../data/gameConfig";
import type { Rng } from "./rng";

export function computeCaptureChance(wildInstance: EidolonInstance, itemId: string): number {
  const species = getSpecies(wildInstance.speciesId);
  const item = tryGetItem(itemId);
  const itemMultiplier = item?.captureMultiplier ?? 1;

  const hpFraction = wildInstance.stats.HP > 0 ? wildInstance.currentHP / wildInstance.stats.HP : 0;
  const hpBonus = 1 + (1 - hpFraction) * (GameConfig.CAPTURE_LOW_HP_BONUS_MULTIPLIER - 1);

  const statusBonus = wildInstance.statusEffect ? GameConfig.CAPTURE_STATUS_BONUS_MULTIPLIER : 1;

  const chance = species.catchRate * hpBonus * itemMultiplier * statusBonus;
  return Math.max(GameConfig.CAPTURE_BASE_FLOOR, Math.min(GameConfig.CAPTURE_BASE_CEILING, chance));
}

export function rollCapture(rng: Rng, wildInstance: EidolonInstance, itemId: string): boolean {
  const chance = computeCaptureChance(wildInstance, itemId);
  return rng.next() < chance;
}
