/** A deliberately small Settings screen - there's no audio/options system yet, so this only
 * surfaces the two things that are real: a manual save, and a clean way to wipe the save and
 * restart (the same action the old floating "New Game" button used to perform). */

export interface SettingsMenuCallbacks {
  onSaveNow: () => void;
  onEraseSave: () => void;
}

export class SettingsMenu {
  private root: HTMLDivElement;
  private visible = false;
  private onVisibilityChange?: (visible: boolean) => void;
  private statusEl: HTMLDivElement;

  constructor(container: HTMLElement, onVisibilityChange: ((visible: boolean) => void) | undefined, callbacks: SettingsMenuCallbacks) {
    this.onVisibilityChange = onVisibilityChange;
    this.root = document.createElement("div");
    this.root.className = "inventory-menu hidden";
    container.appendChild(this.root);
    this.statusEl = document.createElement("div");
    this.render(callbacks);
  }

  isOpen(): boolean {
    return this.visible;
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

  private render(callbacks: SettingsMenuCallbacks): void {
    const header = document.createElement("div");
    header.className = "menu-header";
    header.innerHTML = `<span>Settings</span>`;
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.className = "menu-close";
    closeBtn.onclick = () => this.close();
    header.appendChild(closeBtn);
    this.root.appendChild(header);

    const body = document.createElement("div");
    body.className = "menu-body";

    const saveSection = document.createElement("div");
    saveSection.className = "menu-section";
    const saveTitle = document.createElement("div");
    saveTitle.className = "menu-section-title";
    saveTitle.textContent = "Game Data";
    saveSection.appendChild(saveTitle);

    const saveBtn = document.createElement("button");
    saveBtn.className = "item-use-button heal-full-button";
    saveBtn.textContent = "Save Now";
    saveBtn.onclick = () => {
      callbacks.onSaveNow();
      this.statusEl.textContent = "Saved!";
    };
    saveSection.appendChild(saveBtn);
    this.statusEl.className = "menu-section-title";
    saveSection.appendChild(this.statusEl);
    body.appendChild(saveSection);

    const dangerSection = document.createElement("div");
    dangerSection.className = "menu-section";
    const dangerTitle = document.createElement("div");
    dangerTitle.className = "menu-section-title";
    dangerTitle.textContent = "Danger Zone";
    dangerSection.appendChild(dangerTitle);

    const eraseBtn = document.createElement("button");
    eraseBtn.className = "pause-menu-button quit";
    eraseBtn.textContent = "Erase Save & Start Over";
    eraseBtn.onclick = () => {
      if (confirm("This will permanently erase your save and start a brand new game. Continue?")) {
        callbacks.onEraseSave();
      }
    };
    dangerSection.appendChild(eraseBtn);
    body.appendChild(dangerSection);

    this.root.appendChild(body);
  }
}
