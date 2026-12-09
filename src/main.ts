import "./style.css";
import { Game } from "./engine/game";
import { OverworldScene, type OverworldCallbacks, cityDisplayName } from "./game/overworldScene";
import { BattleScene, type BattleResult } from "./game/battleScene";
import { InventoryMenu } from "./game/inventoryMenu";
import { ShopMenu } from "./game/shopMenu";
import { HealingMenu } from "./game/healingMenu";
import { MainMenu } from "./game/mainMenu";
import { PauseMenu } from "./game/pauseMenu";
import { MapScreen } from "./game/mapScreen";
import { SettingsMenu } from "./game/settingsMenu";
import { createNewGameState, addToParty, firstLivingPartyIndex, type GameState } from "./game/gameState";
import { loadGame, saveGame, hasSave, clearSave } from "./game/saveManager";
import { createInstance } from "./battle/progression";
import { BattleSession } from "./battle/battleSession";
import { rollWildEncounter } from "./battle/wildEncounter";
import { startGymBattle } from "./game/gymChallenge";
import { getSpecies } from "./data/speciesRegistry";
import { loadSprites } from "./engine/sprites";

void loadSprites();

const app = document.querySelector<HTMLDivElement>("#app")!;

const gameContainer = document.createElement("div");
gameContainer.className = "game-container";
app.appendChild(gameContainer);

const canvas = document.createElement("canvas");
canvas.width = 640;
canvas.height = 480;
gameContainer.appendChild(canvas);

const toast = document.createElement("div");
toast.className = "toast";
gameContainer.appendChild(toast);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function startGame(state: GameState, isNewGame: boolean): void {
  if (isNewGame) {
    addToParty(state, createInstance("FLAME_EMBERCUB", 5)); // Starter grant, mirroring the Roblox onboarding Embercub.
  }

  const game = new Game(canvas);
  let anyMenuOpen = false;
  function onMenuVisibilityChange(visible: boolean): void {
    anyMenuOpen = visible;
    overworld.setInputLocked(visible);
  }
  const inventoryMenu = new InventoryMenu(state, gameContainer, onMenuVisibilityChange);
  const shopMenu = new ShopMenu(state, gameContainer, onMenuVisibilityChange);
  const healingMenu = new HealingMenu(state, gameContainer, onMenuVisibilityChange);
  let inBattle = false;

  function returnToOverworld(): void {
    inBattle = false;
    menuIconButton.classList.remove("hidden");
    game.setScene(overworld);
    saveGame(state);
  }

  function finishBattle(result: BattleResult, badgeId?: string): void {
    if (result.outcome === "Won" && badgeId) {
      state.badges.add(badgeId);
      showToast(`You earned a Gym Badge! (${state.badges.size}/10)`);
    } else if (result.outcome === "Captured") {
      showToast(result.destination === "Storage" ? "Added to your storage (party is full)!" : "Added to your party!");
    } else if (result.outcome === "Lost") {
      showToast("You blacked out... your party needs healing.");
      for (const p of state.party) {
        const species = getSpecies(p.speciesId);
        p.currentHP = Math.max(p.currentHP, Math.floor(species.baseStats.HP * 0.1) || 1);
      }
    }
    if (result.evolved) {
      showToast(`Evolved into ${getSpecies(result.evolved.to).displayName}!`);
    }
    returnToOverworld();
  }

  const callbacks: OverworldCallbacks = {
    onWildEncounter: (encounterProfileId) => {
      const wild = rollWildEncounter(encounterProfileId);
      if (!wild) return;
      const playerIndex = firstLivingPartyIndex(state);
      if (playerIndex === -1) {
        showToast("Your party has no usable Eidolon! Visit a Revival Center.");
        return;
      }
      state.seenSpecies.add(wild.speciesId);
      inBattle = true;
      menuIconButton.classList.add("hidden");
      const session = new BattleSession(state.party, playerIndex, [wild], "Wild", "Random");
      const battle = new BattleScene(state, session, gameContainer, (result) => finishBattle(result));
      game.setScene(battle);
    },
    onGymChallenge: (cityId) => {
      const { session, reason } = startGymBattle(state, cityId);
      if (!session) {
        if (reason === "BadgeAlreadyEarned") showToast(`You've already beaten ${cityDisplayName(cityId)}'s Gym.`);
        else if (reason === "NoUsableEidolon") showToast("Your party has no usable Eidolon! Visit a Revival Center.");
        else showToast(`This Gym isn't ready yet.`);
        return;
      }
      inBattle = true;
      menuIconButton.classList.add("hidden");
      const badgeId = session.rewards?.badgeId;
      const battle = new BattleScene(state, session, gameContainer, (result) => finishBattle(result, badgeId));
      game.setScene(battle);
    },
    onShop: (cityId) => {
      shopMenu.open(cityId);
    },
    onHealing: (cityId) => {
      healingMenu.open(cityDisplayName(cityId));
    },
    onToast: showToast,
  };

  const overworld = new OverworldScene(state, callbacks);
  const world = overworld.getWorld();

  if (isNewGame) {
    // Fresh save: start the player at Myria's town center.
    const myriaTown = world.towns.get("CITY_MYRIA")!;
    state.playerTileX = myriaTown.tileX;
    state.playerTileY = myriaTown.tileY;
  } else if (!world.tilemap.isWalkable(state.playerTileX, state.playerTileY)) {
    // World geometry (tile scale/town size) can change between releases; an old save's coordinates
    // may no longer land anywhere walkable, so fall back to the town the player was last in.
    const home = world.towns.get(state.currentCityId) ?? world.towns.get("CITY_MYRIA")!;
    state.playerTileX = home.tileX;
    state.playerTileY = home.tileY;
  }

  const mapScreen = new MapScreen(world, state, gameContainer, onMenuVisibilityChange);
  const settingsMenu = new SettingsMenu(gameContainer, onMenuVisibilityChange, {
    onSaveNow: () => saveGame(state),
    onEraseSave: () => {
      clearSave();
      location.reload();
    },
  });
  const pauseMenu = new PauseMenu(gameContainer, onMenuVisibilityChange, {
    onOpenInventory: () => inventoryMenu.open(),
    onOpenMap: () => mapScreen.open(),
    onOpenSettings: () => settingsMenu.open(),
    onQuit: () => {
      saveGame(state);
      location.reload();
    },
  });

  // Escape (desktop) and this icon (mobile, no Escape key) both open the same pause menu -
  // or, if a submenu is already open, step back out of it one level at a time.
  function toggleGameMenu(): void {
    if (inBattle) return;
    if (mapScreen.isOpen()) mapScreen.close();
    else if (settingsMenu.isOpen()) settingsMenu.close();
    else if (inventoryMenu.isOpen()) inventoryMenu.close();
    else if (shopMenu.isOpen()) shopMenu.close();
    else if (healingMenu.isOpen()) healingMenu.close();
    else pauseMenu.toggle();
  }

  const menuIconButton = document.createElement("button");
  menuIconButton.className = "menu-icon-button";
  menuIconButton.textContent = "☰";
  menuIconButton.title = "Menu";
  menuIconButton.onclick = () => toggleGameMenu();
  gameContainer.appendChild(menuIconButton);

  game.setScene(overworld);
  game.start();
  game.input.onPress((key) => {
    if ((key === "i" || key === "I") && !inBattle && (inventoryMenu.isOpen() || !anyMenuOpen)) {
      inventoryMenu.toggle();
    }
    if (key === "Escape") {
      toggleGameMenu();
    }
  });

  setInterval(() => saveGame(state), 15000);
  window.addEventListener("beforeunload", () => saveGame(state));

  showToast(isNewGame ? "Welcome to Myria! Arrow keys/WASD to move, Space to interact, I for Bag." : "Welcome back!");
}

new MainMenu(gameContainer, hasSave(), {
  onContinue: () => startGame(loadGame() ?? createNewGameState(), false),
  onNewGame: () => {
    clearSave();
    startGame(createNewGameState(), true);
  },
});
