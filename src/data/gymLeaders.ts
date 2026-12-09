/**
 * Ported 1:1 from GymService.luau's GymService.Leaders - all 10 Gym Leaders,
 * each fielding a multi-Eidolon team themed to one type matching the route
 * leading into it. Team size and level climb with story position.
 */

import type { GymLeaderDefinition } from "./types";

export const GYM_LEADERS: Record<string, GymLeaderDefinition> = {
  CITY_MYRIA: {
    id: "LEADER_THALOS", cityId: "CITY_MYRIA", displayName: "Thalos", title: "The Ember Initiate", themeTypeId: "Flame",
    teamMembers: [{ speciesId: "FLAME_EMBERCUB", level: 10 }],
    rewardBadgeId: "BADGE_ORIGIN",
  },
  CITY_AEGOS: {
    id: "LEADER_SELENE", cityId: "CITY_AEGOS", displayName: "Selene", title: "The Grove Whisperer", themeTypeId: "Verdant",
    teamMembers: [{ speciesId: "VERDANT_SPRIGGLE", level: 14 }, { speciesId: "VERDANT_THORNIP", level: 16 }],
    rewardBadgeId: "BADGE_VERDANT",
  },
  CITY_THESSA: {
    id: "LEADER_ORION", cityId: "CITY_THESSA", displayName: "Orion", title: "The Wind Duelist", themeTypeId: "Storm",
    teamMembers: [{ speciesId: "STORM_ZAPLET", level: 16 }, { speciesId: "STORM_VOLTINE", level: 18 }],
    rewardBadgeId: "BADGE_ECHO",
  },
  CITY_NEMEA: {
    id: "LEADER_NYX", cityId: "CITY_NEMEA", displayName: "Nyx", title: "The Lantern Keeper", themeTypeId: "Shade",
    teamMembers: [{ speciesId: "SHADE_SHADIMP", level: 18 }, { speciesId: "SHADE_GLOAMLET", level: 20 }],
    rewardBadgeId: "BADGE_SHADOW",
  },
  CITY_AETHERA: {
    id: "LEADER_DORIAN", cityId: "CITY_AETHERA", displayName: "Dorian", title: "The Mirage Master", themeTypeId: "Mind",
    teamMembers: [{ speciesId: "MIND_NEURIMP", level: 20 }, { speciesId: "MIND_MENTOWL", level: 22 }],
    rewardBadgeId: "BADGE_MIRAGE",
  },
  CITY_PYRGOS: {
    id: "LEADER_IGNIS", cityId: "CITY_PYRGOS", displayName: "Ignis", title: "The Flame Warden", themeTypeId: "Flame",
    teamMembers: [{ speciesId: "FLAME_EMBERCUB", level: 20 }, { speciesId: "FLAME_VOLTRILL", level: 23 }, { speciesId: "FLAME_PYROMAGE", level: 26 }],
    rewardBadgeId: "BADGE_EMBER",
  },
  CITY_ELYSION: {
    id: "LEADER_GAIA", cityId: "CITY_ELYSION", displayName: "Gaia", title: "The Harvest Matron", themeTypeId: "Verdant",
    teamMembers: [{ speciesId: "VERDANT_SPRIGGLE", level: 22 }, { speciesId: "VERDANT_LEAFLEAP", level: 25 }, { speciesId: "VERDANT_FEYROOT", level: 28 }],
    rewardBadgeId: "BADGE_BLOOM",
  },
  CITY_DELPHOS: {
    id: "LEADER_NEREUS", cityId: "CITY_DELPHOS", displayName: "Nereus", title: "The Tidecaller", themeTypeId: "Tide",
    teamMembers: [{ speciesId: "TIDE_AQUIBBLE", level: 24 }, { speciesId: "TIDE_SHELLDRA", level: 27 }, { speciesId: "TIDE_DROPLEAF", level: 30 }],
    rewardBadgeId: "BADGE_TIDAL",
  },
  CITY_NAXIA: {
    id: "LEADER_LYRA", cityId: "CITY_NAXIA", displayName: "Lyra", title: "The Beacon Seer", themeTypeId: "Light",
    teamMembers: [{ speciesId: "LIGHT_LUMIPUP", level: 26 }, { speciesId: "LIGHT_GLIMMERIN", level: 29 }, { speciesId: "LIGHT_SHINARI", level: 32 }],
    rewardBadgeId: "BADGE_BEACON",
  },
  CITY_BOREAS: {
    id: "LEADER_KRIOS", cityId: "CITY_BOREAS", displayName: "Krios", title: "The Frost Sentinel", themeTypeId: "Frost",
    teamMembers: [{ speciesId: "FROST_CHILLIP", level: 30 }, { speciesId: "FROST_SNOWGEIST", level: 33 }, { speciesId: "FROST_FRIGORA", level: 36 }],
    rewardBadgeId: "BADGE_GLACIAL",
  },
};

export function getGymLeader(cityId: string): GymLeaderDefinition | undefined {
  return GYM_LEADERS[cityId];
}
