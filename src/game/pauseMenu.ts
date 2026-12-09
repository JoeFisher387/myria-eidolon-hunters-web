/** The Escape-key / mobile-corner-icon overlay: a hub that routes to the other overworld screens. */

export interface PauseMenuCallbacks {
  onOpenInventory: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onQuit: () => void;
}

export class PauseMenu {
  private root: HTMLDivElement;
  private visible = false;
  private onVisibilityChange?: (visible: boolean) => void;

  constructor(container: HTMLElement, onVisibilityChange: ((visible: boolean) => void) | undefined, callbacks: PauseMenuCallbacks) {
    this.onVisibilityChange = onVisibilityChange;
    this.root = document.createElement("div");
    this.root.className = "pause-menu hidden";
    container.appendChild(this.root);
    this.render(callbacks);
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
    this.onVisibilityChange?.(true);
  }

  close(): void {
    this.visible = false;
    this.root.classList.add("hidden");
    this.onVisibilityChange?.(false);
  }

  private render(callbacks: PauseMenuCallbacks): void {
    const header = document.createElement("div");
    header.className = "menu-header";
    header.innerHTML = `<span>Menu</span>`;
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.className = "menu-close";
    closeBtn.onclick = () => this.close();
    header.appendChild(closeBtn);
    this.root.appendChild(header);

    const buttons = document.createElement("div");
    buttons.className = "pause-menu-buttons";

    const addButton = (label: string, className: string, onClick: () => void): void => {
      const btn = document.createElement("button");
      btn.className = className;
      btn.textContent = label;
      btn.onclick = onClick;
      buttons.appendChild(btn);
    };

    addButton("Party & Backpack", "pause-menu-button", () => {
      this.close();
      callbacks.onOpenInventory();
    });
    addButton("Map", "pause-menu-button", () => {
      this.close();
      callbacks.onOpenMap();
    });
    addButton("Settings", "pause-menu-button", () => {
      this.close();
      callbacks.onOpenSettings();
    });
    addButton("Resume", "pause-menu-button primary", () => this.close());
    addButton("Quit to Title", "pause-menu-button quit", () => callbacks.onQuit());

    this.root.appendChild(buttons);
  }
}
