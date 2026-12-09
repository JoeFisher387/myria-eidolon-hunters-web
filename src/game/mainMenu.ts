/** The title screen shown on page load: Continue (only if a save exists) or start a New Game. */
export interface MainMenuCallbacks {
  onContinue: () => void;
  onNewGame: () => void;
}

export class MainMenu {
  private root: HTMLDivElement;

  constructor(container: HTMLElement, hasSave: boolean, callbacks: MainMenuCallbacks) {
    this.root = document.createElement("div");
    this.root.className = "main-menu";

    const title = document.createElement("div");
    title.className = "main-menu-title";
    title.textContent = "Eidolon Hunters";
    this.root.appendChild(title);

    const subtitle = document.createElement("div");
    subtitle.className = "main-menu-subtitle";
    subtitle.textContent = "Isles of Myria";
    this.root.appendChild(subtitle);

    const buttons = document.createElement("div");
    buttons.className = "main-menu-buttons";

    if (hasSave) {
      const continueBtn = document.createElement("button");
      continueBtn.className = "main-menu-button primary";
      continueBtn.textContent = "Continue";
      continueBtn.onclick = () => {
        this.close();
        callbacks.onContinue();
      };
      buttons.appendChild(continueBtn);
    }

    const newGameBtn = document.createElement("button");
    newGameBtn.className = hasSave ? "main-menu-button" : "main-menu-button primary";
    newGameBtn.textContent = "New Game";
    newGameBtn.onclick = () => {
      if (hasSave && !confirm("Starting a new game will erase your current save. Continue?")) return;
      this.close();
      callbacks.onNewGame();
    };
    buttons.appendChild(newGameBtn);

    this.root.appendChild(buttons);
    container.appendChild(this.root);
  }

  private close(): void {
    this.root.remove();
  }
}
