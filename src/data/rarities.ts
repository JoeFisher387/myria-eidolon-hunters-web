/** Ported from Rarities.luau - wild-encounter tier weighting. */

export const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"] as const;

/** Legendary/Mythic weight 0 on purpose - they never come from a random wild roll. */
export const ENCOUNTER_WEIGHT: Record<string, number> = {
  Common: 100,
  Uncommon: 45,
  Rare: 18,
  Epic: 5,
  Legendary: 0,
  Mythic: 0,
};
