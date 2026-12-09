/** Ported 1:1 from ItemRegistry.luau. */

import type { ItemDefinition } from "./types";

export const ITEM_DEFINITIONS: ItemDefinition[] = [
  { id: "ITEM_STANDARD_CAPSULE", displayName: "Standard Capsule", category: "Capture", buyPrice: 50, sellPrice: 10, captureMultiplier: 1, tradable: true, consumable: true, unique: false },
  { id: "ITEM_GREATER_CAPSULE", displayName: "Greater Capsule", category: "Capture", buyPrice: 150, sellPrice: 30, captureMultiplier: 1.5, tradable: true, consumable: true, unique: false },
  { id: "ITEM_PRIME_CAPSULE", displayName: "Prime Capsule", category: "Capture", buyPrice: 400, sellPrice: 80, captureMultiplier: 2.5, tradable: true, consumable: true, unique: false },
  { id: "ITEM_LANTERN", displayName: "Lantern", category: "Key", buyPrice: 0, sellPrice: 0, tradable: false, consumable: false, unique: true },
  { id: "ITEM_OLYMPION_PASS", displayName: "Olympion Pass", category: "Key", buyPrice: 0, sellPrice: 0, tradable: false, consumable: false, unique: true },

  { id: "ITEM_LAVA_CRYSTAL", displayName: "Lava Crystal", category: "Quest", buyPrice: 0, sellPrice: 5, tradable: false, consumable: true, unique: false },
  { id: "ITEM_VERDANT_SAMPLE", displayName: "Verdant Sample", category: "Quest", buyPrice: 0, sellPrice: 5, tradable: false, consumable: true, unique: false },
  { id: "ITEM_STORM_SUPPLIES", displayName: "Storm Supplies", category: "Quest", buyPrice: 0, sellPrice: 5, tradable: false, consumable: true, unique: false },

  { id: "ITEM_POTION", displayName: "Potion", category: "Healing", buyPrice: 100, sellPrice: 20, healAmount: 20, tradable: true, consumable: true, unique: false },
  { id: "ITEM_SUPER_POTION", displayName: "Super Potion", category: "Healing", buyPrice: 300, sellPrice: 60, healAmount: 50, tradable: true, consumable: true, unique: false },

  { id: "ITEM_FLAME_STONE", displayName: "Flame Stone", category: "Evolution", buyPrice: 800, sellPrice: 200, tradable: true, consumable: true, unique: false },
  { id: "ITEM_AQUA_STONE", displayName: "Aqua Stone", category: "Evolution", buyPrice: 800, sellPrice: 200, tradable: true, consumable: true, unique: false },
  { id: "ITEM_STORM_STONE", displayName: "Storm Stone", category: "Evolution", buyPrice: 800, sellPrice: 200, tradable: true, consumable: true, unique: false },
];

const ITEM_BY_ID = new Map(ITEM_DEFINITIONS.map((i) => [i.id, i]));

export function getItem(itemId: string): ItemDefinition {
  const item = ITEM_BY_ID.get(itemId);
  if (!item) throw new Error(`Unknown item "${itemId}"`);
  return item;
}

export function tryGetItem(itemId: string): ItemDefinition | undefined {
  return ITEM_BY_ID.get(itemId);
}
