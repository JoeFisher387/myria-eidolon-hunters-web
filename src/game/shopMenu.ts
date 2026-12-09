/** Ported from ShopService.luau's GetCatalog/RequestPurchase - a menu popup, never an instant action on touch. */

import type { GameState } from "./gameState";
import { badgeCount, spendCrowns, addItem } from "./gameState";
import { getShop } from "../data/shops";
import { getItem } from "../data/itemRegistry";

export class ShopMenu {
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

  open(cityId: string): void {
    const shop = getShop(cityId);
    if (!shop) return;
    this.visible = true;
    this.onVisibilityChange?.(true);
    if (badgeCount(this.state) < shop.minimumBadgeCount) {
      this.renderLocked(shop.displayName, shop.minimumBadgeCount);
      return;
    }
    this.renderCatalog(shop.displayName, shop.itemIds);
  }

  close(): void {
    this.visible = false;
    this.root.classList.add("hidden");
    this.onVisibilityChange?.(false);
  }

  private renderLocked(displayName: string, minimumBadgeCount: number): void {
    this.root.innerHTML = "";
    this.root.classList.remove("hidden");
    const header = this.buildHeader(displayName);
    this.root.appendChild(header);
    const msg = document.createElement("div");
    msg.className = "menu-section";
    msg.textContent = `This shop opens once you have ${minimumBadgeCount} badge(s).`;
    this.root.appendChild(msg);
  }

  private renderCatalog(displayName: string, itemIds: string[]): void {
    this.root.innerHTML = "";
    this.root.classList.remove("hidden");
    this.root.appendChild(this.buildHeader(displayName));

    const crownsLabel = document.createElement("div");
    crownsLabel.className = "menu-section-title";
    crownsLabel.textContent = `${this.state.crowns} Crowns`;
    this.root.appendChild(crownsLabel);

    for (const itemId of itemIds) {
      const item = getItem(itemId);
      const row = document.createElement("div");
      row.className = "item-row";

      const label = document.createElement("span");
      label.textContent = `${item.displayName} (${item.buyPrice}g)`;
      row.appendChild(label);

      const buyBtn = document.createElement("button");
      buyBtn.className = "item-use-button";
      buyBtn.textContent = "Buy x1";
      buyBtn.onclick = () => {
        if (spendCrowns(this.state, item.buyPrice)) {
          addItem(this.state, itemId, 1);
          crownsLabel.textContent = `${this.state.crowns} Crowns`;
        }
      };
      row.appendChild(buyBtn);

      this.root.appendChild(row);
    }
  }

  private buildHeader(title: string): HTMLDivElement {
    const header = document.createElement("div");
    header.className = "menu-header";
    const titleEl = document.createElement("span");
    titleEl.textContent = title;
    header.appendChild(titleEl);
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.className = "menu-close";
    closeBtn.onclick = () => this.close();
    header.appendChild(closeBtn);
    return header;
  }
}
