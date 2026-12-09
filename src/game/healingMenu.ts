/** Ported from HealingCenterService.luau - a Revival Center menu popup with a single confirm button, not an instant heal on touch. */

import type { GameState } from "./gameState";
import { healParty } from "./gameState";
import { getSpecies } from "../data/speciesRegistry";

export class HealingMenu {
  private state: GameState;
  private root: HTMLDivElement;
  private onVisibilityChange?: (visible: boolean) => void;
  private visible = false;

  constructor(state: GameState, container: HTMLElement, onVisibilityChange?: (visible: boolean) => void) {
    this.state = state;
    this.onVisibilityChange = onVisibilityChange;
    this.root = document.createElement("div");
    this.root.className = "shop-menu hidden";
    container.appendChild(this.root);
  }

  isOpen(): boolean {
    return this.visible;
  }

  open(displayName: string): void {
    this.visible = true;
    this.render(displayName, "");
    this.onVisibilityChange?.(true);
  }

  close(): void {
    this.visible = false;
    this.root.classList.add("hidden");
    this.onVisibilityChange?.(false);
  }

  private render(displayName: string, status: string): void {
    this.root.innerHTML = "";
    this.root.classList.remove("hidden");

    const header = document.createElement("div");
    header.className = "menu-header";
    const titleEl = document.createElement("span");
    titleEl.textContent = `${displayName} Revival Center`;
    header.appendChild(titleEl);
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.className = "menu-close";
    closeBtn.onclick = () => this.close();
    header.appendChild(closeBtn);
    this.root.appendChild(header);

    for (const p of this.state.party) {
      const species = getSpecies(p.speciesId);
      const row = document.createElement("div");
      row.className = "party-row";
      row.textContent = `${species.displayName} Lv.${p.level} - ${p.currentHP}/${p.stats.HP} HP`;
      this.root.appendChild(row);
    }

    const statusEl = document.createElement("div");
    statusEl.className = "menu-section-title";
    statusEl.textContent = status;
    this.root.appendChild(statusEl);

    const healBtn = document.createElement("button");
    healBtn.className = "item-use-button heal-full-button";
    healBtn.textContent = "Heal Full Party (Free)";
    healBtn.onclick = () => {
      healParty(this.state);
      this.render(displayName, "Your party is fully healed!");
    };
    this.root.appendChild(healBtn);
  }
}
