/** A stylized world-overview screen: every town, the routes between them, where the player
 * currently stands, and which Gym badges have been earned - a classic handheld "Town Map" item,
 * not a literal re-render of the tile art. */

import type { GeneratedWorld } from "./worldMapGenerator";
import type { GameState } from "./gameState";
import { CITIES } from "../data/worldGraph";

const VIEW_W = 400;
const VIEW_H = 280;
const PAD = 36;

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
    body.appendChild(this.buildSvg());
    this.root.appendChild(body);
  }

  private buildSvg(): SVGSVGElement {
    const towns = [...this.world.towns.values()];
    const minX = Math.min(...towns.map((t) => t.tileX));
    const maxX = Math.max(...towns.map((t) => t.tileX));
    const minY = Math.min(...towns.map((t) => t.tileY));
    const maxY = Math.max(...towns.map((t) => t.tileY));
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    const toScreen = (tx: number, ty: number): { x: number; y: number } => ({
      x: PAD + ((tx - minX) / spanX) * (VIEW_W - PAD * 2),
      y: PAD + ((ty - minY) / spanY) * (VIEW_H - PAD * 2),
    });

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);
    svg.setAttribute("class", "map-svg");

    for (const route of this.world.routesByEdgeId.values()) {
      const from = this.world.towns.get(route.fromCityId);
      const to = this.world.towns.get(route.toCityId);
      if (!from || !to) continue;
      const a = toScreen(from.tileX, from.tileY);
      const b = toScreen(to.tileX, to.tileY);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", `${a.x}`);
      line.setAttribute("y1", `${a.y}`);
      line.setAttribute("x2", `${b.x}`);
      line.setAttribute("y2", `${b.y}`);
      line.setAttribute("class", "map-route");
      svg.appendChild(line);
    }

    for (const town of towns) {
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

    return svg;
  }
}
