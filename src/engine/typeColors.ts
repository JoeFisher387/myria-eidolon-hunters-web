/** Flavor colors per type, used for placeholder "sprites" (no real art) and move-button accents. */
export const TYPE_COLORS: Record<string, string> = {
  Mortal: "#9a8f7e",
  Flame: "#e2572b",
  Tide: "#2f8fd6",
  Verdant: "#4a9b4a",
  Storm: "#d9c23a",
  Frost: "#7fd3e8",
  Valor: "#c94b4b",
  Venom: "#8e4bc9",
  Stone: "#9c8257",
  Sky: "#a9c9e8",
  Mind: "#d665b8",
  Chitin: "#8fae3a",
  Obsidian: "#4a3f4e",
  Shade: "#4a4a6a",
  Light: "#f2e07a",
  Forge: "#b0742a",
  Abyss: "#2e1f3d",
  Mythic: "#f2d675",
};

export function colorForTypes(typeIds: string[]): string {
  return TYPE_COLORS[typeIds[0]] ?? "#888888";
}
