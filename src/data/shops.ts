/**
 * Ported from ShopService.luau's Definitions - keyed directly by cityId
 * since this web build's simplified overworld doesn't have a separate
 * Blacksmith POI node; Pyrgos's shop folds that catalog in instead.
 */

export interface ShopDefinition {
  cityId: string;
  displayName: string;
  itemIds: string[];
  minimumBadgeCount: number;
}

export const SHOPS: Record<string, ShopDefinition> = {
  CITY_MYRIA: { cityId: "CITY_MYRIA", displayName: "Myria General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_POTION"], minimumBadgeCount: 0 },
  CITY_AEGOS: { cityId: "CITY_AEGOS", displayName: "Aegos General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_POTION"], minimumBadgeCount: 0 },
  CITY_THESSA: { cityId: "CITY_THESSA", displayName: "Thessa Inn and Shop", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_POTION"], minimumBadgeCount: 0 },
  CITY_NEMEA: { cityId: "CITY_NEMEA", displayName: "Nemea General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_POTION"], minimumBadgeCount: 0 },
  CITY_AETHERA: { cityId: "CITY_AETHERA", displayName: "Aethera General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_POTION"], minimumBadgeCount: 0 },
  CITY_PYRGOS: { cityId: "CITY_PYRGOS", displayName: "Pyrgos Blacksmith", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_PRIME_CAPSULE", "ITEM_SUPER_POTION"], minimumBadgeCount: 4 },
  CITY_ELYSION: { cityId: "CITY_ELYSION", displayName: "Elysion General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_POTION", "ITEM_SUPER_POTION"], minimumBadgeCount: 0 },
  CITY_DELPHOS: {
    cityId: "CITY_DELPHOS",
    displayName: "Delphos Grand Bazaar",
    itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_PRIME_CAPSULE", "ITEM_POTION", "ITEM_SUPER_POTION", "ITEM_FLAME_STONE", "ITEM_AQUA_STONE", "ITEM_STORM_STONE"],
    minimumBadgeCount: 0,
  },
  CITY_NAXIA: { cityId: "CITY_NAXIA", displayName: "Naxia General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_POTION", "ITEM_SUPER_POTION"], minimumBadgeCount: 0 },
  CITY_BOREAS: { cityId: "CITY_BOREAS", displayName: "Boreas General Store", itemIds: ["ITEM_STANDARD_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_PRIME_CAPSULE", "ITEM_SUPER_POTION"], minimumBadgeCount: 0 },
};

export function getShop(cityId: string): ShopDefinition | undefined {
  return SHOPS[cityId];
}
