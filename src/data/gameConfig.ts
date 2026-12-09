/** Ported from GameConfig.luau - tunable constants, single source of truth. */

export const GameConfig = {
  // Party / progression
  PARTY_SIZE: 6,
  MAX_LEVEL: 100,
  TOTAL_BADGES_AVAILABLE: 10,
  BADGES_REQUIRED_FOR_FINAL_TRIAL: 8,

  // Capture
  CAPTURE_BASE_FLOOR: 0.02,
  CAPTURE_BASE_CEILING: 0.95,
  CAPTURE_LOW_HP_BONUS_MULTIPLIER: 3,
  CAPTURE_STATUS_BONUS_MULTIPLIER: 1.5,

  // Evolution
  EVOLUTION_MODE: "Level" as const,

  // Battle tuning
  CRITICAL_HIT_CHANCE: 0.0625,
  CRITICAL_HIT_MULTIPLIER: 1.5,
  STAB_MULTIPLIER: 1.5,

  // Economy
  STARTING_CROWNS: 250,
  CITY_HEALING_IS_FREE: true,
  FAST_TRAVEL_COST: 25,

  // Weather
  WEATHER_CYCLE_SECONDS: 300,
  WEATHER_KINDS: ["Clear", "Rain", "Storm", "Snow", "Sandstorm"] as const,
} as const;
