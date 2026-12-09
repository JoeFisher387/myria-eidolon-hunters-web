/** Shown once, right after "New Game": pick one of the three starting Eidolon before the world loads. */
export interface StarterOption {
  speciesId: string;
  displayName: string;
  typeLabel: string;
  blurb: string;
}

const STARTER_OPTIONS: StarterOption[] = [
  { speciesId: "FLAME_EMBERCUB", displayName: "Embercub", typeLabel: "Flame", blurb: "Fierce and fast - hits hard early." },
  { speciesId: "VERDANT_SPRIGGLE", displayName: "Spriggle", typeLabel: "Verdant", blurb: "Sturdy and steady - built to outlast." },
  { speciesId: "TIDE_AQUIBBLE", displayName: "Aquibble", typeLabel: "Tide", blurb: "Balanced and clever - adapts to any fight." },
];

export class StarterSelectScreen {
  private root: HTMLDivElement;

  constructor(container: HTMLElement, onChoose: (speciesId: string) => void) {
    this.root = document.createElement("div");
    this.root.className = "main-menu";

    const title = document.createElement("div");
    title.className = "main-menu-title";
    title.textContent = "Choose Your Eidolon";
    this.root.appendChild(title);

    const subtitle = document.createElement("div");
    subtitle.className = "main-menu-subtitle";
    subtitle.textContent = "This partner starts the journey with you.";
    this.root.appendChild(subtitle);

    const options = document.createElement("div");
    options.className = "starter-options";
    for (const option of STARTER_OPTIONS) {
      const card = document.createElement("button");
      card.className = "starter-card";
      card.innerHTML = `
        <div class="starter-card-name">${option.displayName}</div>
        <div class="starter-card-type">${option.typeLabel}-type</div>
        <div class="starter-card-blurb">${option.blurb}</div>
      `;
      card.onclick = () => {
        this.close();
        onChoose(option.speciesId);
      };
      options.appendChild(card);
    }
    this.root.appendChild(options);

    container.appendChild(this.root);
  }

  private close(): void {
    this.root.remove();
  }
}
