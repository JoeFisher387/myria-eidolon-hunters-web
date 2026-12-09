/**
 * Real, freely-licensed tile art (CC0, originally by Kenney - www.kenney.nl) for terrain and
 * building doors, loaded once at startup. Rendering always has the flat TERRAIN_COLORS fallback
 * to draw under these, so a slow/failed image load never leaves a visible gap.
 */
import type { TerrainTile } from "./tilemap";

export type DoorKind = "Gym" | "Shop" | "Healing";
export type DecorKind = "Tree" | "Bush" | "Rock";

const TERRAIN_SOURCES: Partial<Record<TerrainTile, string>> = {
  Grass: "tiles/grass.png",
  Route: "tiles/dirt.png",
  TownFloor: "tiles/cobble.png",
  Water: "tiles/water.png",
};

const DOOR_SOURCES: Record<DoorKind, string> = {
  Shop: "tiles/door_brown_panel.png",
  Healing: "tiles/door_rounded_tan.png",
  Gym: "tiles/door_gray.png",
};

// No freestanding Rock sprite in the CC0 pack this ported from - OverworldScene falls back to a
// drawn boulder shape for that one, the same way every terrain/decor kind falls back to flat color
// or a shape if its image never loads.
const DECOR_SOURCES: Partial<Record<DecorKind, string>> = {
  Tree: "tiles/tree_green.png",
  Bush: "tiles/bush_green.png",
};

const terrainImages = new Map<TerrainTile, HTMLImageElement>();
const doorImages = new Map<DoorKind, HTMLImageElement>();
const decorImages = new Map<DecorKind, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Kicks off loading every sprite; safe to call once at startup and not await (renders fall back until ready). */
export async function loadSprites(): Promise<void> {
  const base = import.meta.env.BASE_URL;
  const jobs: Array<Promise<void>> = [];

  for (const [terrain, path] of Object.entries(TERRAIN_SOURCES) as Array<[TerrainTile, string]>) {
    jobs.push(
      loadImage(base + path)
        .then((img) => void terrainImages.set(terrain, img))
        .catch(() => {}),
    );
  }
  for (const [kind, path] of Object.entries(DOOR_SOURCES) as Array<[DoorKind, string]>) {
    jobs.push(
      loadImage(base + path)
        .then((img) => void doorImages.set(kind, img))
        .catch(() => {}),
    );
  }
  for (const [kind, path] of Object.entries(DECOR_SOURCES) as Array<[DecorKind, string]>) {
    jobs.push(
      loadImage(base + path)
        .then((img) => void decorImages.set(kind, img))
        .catch(() => {}),
    );
  }

  await Promise.all(jobs);
}

export function getTerrainImage(terrain: TerrainTile): HTMLImageElement | undefined {
  return terrainImages.get(terrain);
}

export function getDoorImage(kind: DoorKind): HTMLImageElement | undefined {
  return doorImages.get(kind);
}

export function getDecorImage(kind: DecorKind): HTMLImageElement | undefined {
  return decorImages.get(kind);
}
