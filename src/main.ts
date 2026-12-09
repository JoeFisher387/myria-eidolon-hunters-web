import "./style.css";
import { Game } from "./engine/game";
import { OverworldScene, type OverworldCallbacks, cityDisplayName } from "./game/overworldScene";
import { createNewGameState, addToParty, nextInstanceId } from "./game/gameState";
import { getSpecies } from "./data/speciesRegistry";
import { calculateAllStats, experienceForLevel } from "./battle/statCalculator";

const app = document.querySelector<HTMLDivElement>("#app")!;

const canvas = document.createElement("canvas");
canvas.width = 640;
canvas.height = 480;
app.appendChild(canvas);

const toast = document.createElement("div");
toast.className = "toast";
app.appendChild(toast);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

const state = createNewGameState();

// Starter grant, mirroring the Roblox version's onboarding Embercub.
function createStarter() {
  const species = getSpecies("FLAME_EMBERCUB");
  const level = 5;
  return {
    instanceId: nextInstanceId(),
    speciesId: species.id,
    level,
    experience: experienceForLevel(level),
    stats: calculateAllStats(species.baseStats, level),
    currentHP: calculateAllStats(species.baseStats, level).HP,
    moves: species.levelUpMoves.filter((m) => m.level <= level).slice(-4).map((m) => m.moveId),
  };
}
addToParty(state, createStarter());

const callbacks: OverworldCallbacks = {
  onWildEncounter: (encounterProfileId) => {
    showToast(`(Wild battle coming soon - rolled from ${encounterProfileId})`);
  },
  onGymChallenge: (cityId) => {
    showToast(`(Gym challenge at ${cityDisplayName(cityId)} coming soon)`);
  },
  onShop: (cityId) => {
    showToast(`(Shop at ${cityDisplayName(cityId)} coming soon)`);
  },
  onHealing: (cityId) => {
    showToast(`(Healing Center at ${cityDisplayName(cityId)} coming soon)`);
  },
  onToast: showToast,
};

const game = new Game(canvas);
const overworld = new OverworldScene(state, callbacks);

// Start the player at Myria's town center.
const myriaTown = overworld.getWorld().towns.get("CITY_MYRIA")!;
state.playerTileX = myriaTown.tileX;
state.playerTileY = myriaTown.tileY;

game.setScene(overworld);
game.start();

showToast("Welcome to Myria! Arrow keys/WASD to move, Space to interact.");
