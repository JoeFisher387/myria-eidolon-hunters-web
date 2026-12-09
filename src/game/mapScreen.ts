/** A zoomed-out "Town Map" overview, Pokémon-style: the actual world terrain shrunk down to a
 * handful of pixels per tile (so the route corridors connecting towns are visibly there, not just
 * implied), with town markers, the player's live position, and earned badges overlaid on top. */

import type { GeneratedWorld } from "./worldMapGenerator";
import type { GameState } from "./gameState";
import { CITIES } from "../data/worldGraph";
import { TERRAIN_COLORS } from "../engine/tilemap";

const VIEW_W = 400;
const VIEW_H = 280;
const MAX_TILE_PX = 3;

export class MapScreen {
  private world: GeneratedWorld;
  private state: GameState;
  private root: HTMLDivElement;
  private visible = false;
  private onVisibilityChange?: (visible: boolean) => void;

  constructor(world: GeneratedWorld, state: GameState, container: HTMLElement, onVisibilityChange?: (visible: boolean) => void) {
    this.world = world;
    this.state = state;
    this.onVisibilityChange = onVisibilityChange;
    this.root = document.createElement("div");
    this.root.className = "inventory-menu hidden";
    container.appendChild(this.root);
  }

  isOpen(): boolean {
    return this.visible;
  }

  open(): void {
    this.visible = true;
    this.root.classList.remove("hidden");
    this.render();
    this.onVisibilityChange?.(true);
  }

  close(): void {
    this.visible = false;
    this.root.classList.add("hidden");
    this.onVisibilityChange?.(false);
  }

  private render(): void {
    this.root.innerHTML = "";

    const header = document.createElement("div");
    header.className = "menu-header";
    header.innerHTML = `<span>Map</span>`;
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.className = "menu-close";
    closeBtn.onclick = () => this.close();
    header.appendChild(closeBtn);
    this.root.appendChild(header);

    const body = document.createElement("div");
    body.className = "menu-body map-body";
    body.appendChild(this.buildMap());
    this.root.appendChild(body);
  }

  /** A terrain canvas (every tile shrunk to a few px, so route corridors read as actual paths
   * through the grass) with an SVG overlay in the same tile-space for town/player markers. */
  private buildMap(): HTMLDivElement {
    const tilemap = this.world.tilemap;
    const scale = Math.max(1, Math.min(MAX_TILE_PX, Math.floor(Math.min(VIEW_W / tilemap.width, VIEW_H / tilemap.height))));
    const pxW = tilemap.width * scale;
    const pxH = tilemap.height * scale;

    const wrap = document.createElement("div");
    wrap.className = "map-canvas-wrap";

    const canvas = document.createElement("canvas");
    canvas.width = pxW;
    canvas.height = pxH;
    canvas.className = "map-canvas";
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = TERRAIN_COLORS.Void;
    ctx.fillRect(0, 0, pxW, pxH);
    for (let y = 0; y < tilemap.height; y++) {
      for (let x = 0; x < tilemap.width; x++) {
        const tile = tilemap.get(x, y);
        if (!tile || tile.terrain === "Void") continue;
        ctx.fillStyle = TERRAIN_COLORS[tile.terrain];
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    wrap.appendChild(canvas);

    const toScreen = (tx: number, ty: number): { x: number; y: number } => ({ x: tx * scale + scale / 2, y: ty * scale + scale / 2 });

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${pxW} ${pxH}`);
    svg.setAttribute("class", "map-svg");

    for (const town of this.world.towns.values()) {
      const pos = toScreen(town.tileX, town.tileY);
      const isHere = town.cityId === this.state.currentCityId;
      const badgeId = CITIES.find((c) => c.id === town.cityId)?.badgeId;
      const earned = badgeId ? this.state.badges.has(badgeId) : false;

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", `${pos.x}`);
      circle.setAttribute("cy", `${pos.y}`);
      circle.setAttribute("r", isHere ? "9" : "7");
      circle.setAttribute("class", `map-town${isHere ? " here" : ""}${earned ? " earned" : ""}`);
      svg.appendChild(circle);

      if (earned) {
        const check = document.createElementNS("http://www.w3.org/2000/svg", "text");
        check.setAttribute("x", `${pos.x}`);
        check.setAttribute("y", `${pos.y + 3}`);
        check.setAttribute("class", "map-check");
        check.textContent = "✓";
        svg.appendChild(check);
      }

      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", `${pos.x}`);
      label.setAttribute("y", `${pos.y - 13}`);
      label.setAttribute("class", `map-label${isHere ? " here" : ""}`);
      label.textContent = town.displayName;
      svg.appendChild(label);
    }

    const playerPos = toScreen(this.state.playerTileX, this.state.playerTileY);
    const player = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    player.setAttribute("cx", `${playerPos.x}`);
    player.setAttribute("cy", `${playerPos.y}`);
    player.setAttribute("r", "3.5");
    player.setAttribute("class", "map-player");
    svg.appendChild(player);

    wrap.appendChild(svg);
    return wrap;
  }
}
