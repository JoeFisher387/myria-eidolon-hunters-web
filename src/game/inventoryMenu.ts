/**
 * The "I" party/backpack overlay - ported in spirit from the Roblox
 * version's InventoryController: view the party and items, and Use a
 * Healing/Evolution item on a chosen party member. Overworld-only (no
 * mid-battle item use - see BattleScene's header for why).
 */

import type { GameState } from "./gameState";
import { consumeItem, addItem } from "./gameState";
import { getSpecies } from "../data/speciesRegistry";
import { getItem, tryGetItem } from "../data/itemRegistry";
import { evolveWithStone } from "../battle/progression";

export class InventoryMenu {
  private state: GameState;
  private root: HTMLDivElement;
  private visible = false;
  private onVisibilityChange?: (visible: boolean) => void;

  constructor(state: GameState, container: HTMLElement, onVisibilityChange?: (visible: boolean) => void) {
    this.state = state;
    this.onVisibilityChange = onVisibilityChange;
    this.root = document.createElement("div");
    this.root.className = "inventory-menu hidden";
    container.appendChild(this.root);
  }

  isOpen(): boolean {
    return this.visible;
  }

  toggle(): void {
    if (this.visible) this.close();
    else this.open();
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
    header.innerHTML = `<span>Party &amp; Backpack</span>`;
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.className = "menu-close";
    closeBtn.onclick = () => this.close();
    header.appendChild(closeBtn);
    this.root.appendChild(header);

    const body = document.createElement("div");
    body.className = "menu-body";

    const partySection = document.createElement("div");
    partySection.className = "menu-section";
    const partyTitle = document.createElement("div");
    partyTitle.className = "menu-section-title";
    partyTitle.textContent = `Party (${this.state.party.length})`;
    partySection.appendChild(partyTitle);

    this.state.party.forEach((p) => {
      const species = getSpecies(p.speciesId);
      const row = document.createElement("div");
      row.className = "party-row";
      row.textContent = `${species.displayName} Lv.${p.level} - ${p.currentHP}/${p.stats.HP} HP${p.currentHP <= 0 ? " (fainted)" : ""}`;
      partySection.appendChild(row);
    });
    body.appendChild(partySection);

    const itemsSection = document.createElement("div");
    itemsSection.className = "menu-section";
    const itemsTitle = document.createElement("div");
    itemsTitle.className = "menu-section-title";
    itemsTitle.textContent = `Items (${this.state.crowns} Crowns)`;
    itemsSection.appendChild(itemsTitle);

    for (const [itemId, quantity] of this.state.inventory.entries()) {
      if (quantity <= 0) continue;
      const item = tryGetItem(itemId);
      if (!item) continue;

      const row = document.createElement("div");
      row.className = "item-row";

      const label = document.createElement("span");
      label.textContent = `${item.displayName} x${quantity}`;
      row.appendChild(label);

      if (item.category === "Healing" || item.category === "Evolution") {
        const useBtn = document.createElement("button");
        useBtn.textContent = "Use";
        useBtn.className = "item-use-button";
        useBtn.onclick = () => this.openTargetPicker(itemId);
        row.appendChild(useBtn);
      }

      itemsSection.appendChild(row);
    }
    body.appendChild(itemsSection);

    this.root.appendChild(body);
  }

  private openTargetPicker(itemId: string): void {
    const item = getItem(itemId);
    const picker = document.createElement("div");
    picker.className = "menu-picker";

    const title = document.createElement("div");
    title.className = "picker-title";
    title.textContent = `Use ${item.displayName} on...`;
    picker.appendChild(title);

    this.state.party.forEach((p, index) => {
      const species = getSpecies(p.speciesId);
      const isFull = p.currentHP >= p.stats.HP;
      if (item.category === "Healing" && isFull) return;

      const row = document.createElement("button");
      row.className = "picker-row";
      row.textContent = `${species.displayName} Lv.${p.level} (${p.currentHP}/${p.stats.HP})`;
      row.onclick = () => {
        this.useItemOn(itemId, index);
        picker.remove();
      };
      picker.appendChild(row);
    });

    const cancel = document.createElement("button");
    cancel.className = "picker-row cancel";
    cancel.textContent = "Cancel";
    cancel.onclick = () => picker.remove();
    picker.appendChild(cancel);

    this.root.appendChild(picker);
  }

  private useItemOn(itemId: string, partyIndex: number): void {
    const item = getItem(itemId);
    const target = this.state.party[partyIndex];
    if (!target) return;

    if (item.category === "Healing" && item.healAmount) {
      if (!consumeItem(this.state, itemId, 1)) return;
      target.currentHP = Math.min(target.stats.HP, target.currentHP + item.healAmount);
    } else if (item.category === "Evolution") {
      if (!consumeItem(this.state, itemId, 1)) return;
      const result = evolveWithStone(target, itemId);
      if (!result.success) {
        addItem(this.state, itemId, 1); // Refund - the stone never took effect.
      }
    }
    this.render();
  }
}
