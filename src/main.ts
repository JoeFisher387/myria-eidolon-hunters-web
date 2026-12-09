import "./style.css";
import { Game } from "./engine/game";
import { OverworldScene, type OverworldCallbacks, cityDisplayName } from "./game/overworldScene";
import { BattleScene, type BattleResult } from "./game/battleScene";
import { InventoryMenu } from "./game/inventoryMenu";
import { ShopMenu } from "./game/shopMenu";
import { HealingMenu } from "./game/healingMenu";
import { MainMenu } from "./game/mainMenu";
import { StarterSelectScreen } from "./game/starterSelectScreen";
import { PauseMenu } from "./game/pauseMenu";
import { MapScreen } from "./game/mapScreen";
import { SettingsMenu } from "./game/settingsMenu";
import { BuildingInteriorScene, type BuildingKind } from "./game/buildingInteriorScene";
import { CaveDungeonScene } from "./game/caveDungeonScene";
import { TouchControls } from "./game/touchControls";
import { createNewGameState, addToParty, addItem, firstLivingPartyIndex, grantFlag, type GameState } from "./game/gameState";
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
gameContainer.appendChild(canvas);

// Desktop keeps the original fixed 640x480 view (centered with letterboxing). Below that width
// we're on a phone/narrow viewport, so size the canvas to the actual window instead - the camera,
// tilemap renderer, and every DOM overlay already take their width/height from the canvas itself
// (see Game.tick/Camera.topLeft), so this is a pure resize with no further plumbing needed.
function resizeCanvas(): void {
  const isNarrow = window.innerWidth < 640;
  canvas.width = isNarrow ? Math.max(320, Math.min(640, window.innerWidth)) : 640;
  canvas.height = isNarrow ? Math.max(400, Math.min(900, window.innerHeight)) : 480;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", resizeCanvas);

function startGame(state: GameState, isNewGame: boolean, starterSpeciesId?: string): void {
  if (isNewGame) {
    addToParty(state, createInstance(starterSpeciesId ?? "FLAME_EMBERCUB", 5));
  }

  const game = new Game(canvas);
  let anyMenuOpen = false;
  // Whichever of the overworld or a building interior is currently active - a DOM menu (or the
  // toast below) opening locks input on that one, since only it is actually being updated/rendered.
  let currentMovementScene: { setInputLocked(locked: boolean): void } = {
    setInputLocked: () => {}, // Replaced once `overworld` exists below; movement can't happen before then anyway.
  };
  let toastVisible = false;
  function updateInputLock(): void {
    currentMovementScene.setInputLocked(anyMenuOpen || toastVisible);
  }
  function onMenuVisibilityChange(visible: boolean): void {
    anyMenuOpen = visible;
    updateInputLock();
  }

  // A blocking message bar, not a passing notification: it covers the D-pad/action button and
  // locks movement, so the player reads it and taps it away (the same tap that would otherwise
  // have hit the D-pad underneath) before they get control back.
  const toast = document.createElement("div");
  toast.className = "toast";
  const toastMessage = document.createElement("div");
  toast.appendChild(toastMessage);
  const toastHint = document.createElement("div");
  toastHint.className = "toast-hint";
  toastHint.textContent = "Tap to continue";
  toast.appendChild(toastHint);
  gameContainer.appendChild(toast);
  function dismissToast(): void {
    if (!toastVisible) return;
    toastVisible = false;
    toast.classList.remove("visible");
    updateInputLock();
  }
  function showToast(message: string): void {
    toastMessage.textContent = message;
    toast.classList.add("visible");
    toastVisible = true;
    updateInputLock();
  }
  toast.addEventListener("click", dismissToast);

  // A small, non-blocking card at the top of the screen that names wherever the player just
  // walked into (a town, a route, a cave, a shrine...) and fades itself out a couple seconds
  // later - unlike the toast above, it never takes input focus or locks movement.
  const locationBanner = document.createElement("div");
  locationBanner.className = "location-banner";
  gameContainer.appendChild(locationBanner);
  let locationBannerTimer: ReturnType<typeof setTimeout> | undefined;
  function showLocationBanner(label: string): void {
    locationBanner.textContent = label;
    locationBanner.classList.add("visible");
    if (locationBannerTimer) clearTimeout(locationBannerTimer);
    locationBannerTimer = setTimeout(() => locationBanner.classList.remove("visible"), 2600);
  }
  // Keyboard-only play has no D-pad to tap through, so any key also dismisses it - captured ahead
  // of InputManager's own (bubble-phase) listener so the dismiss key isn't also read as a move/interact.
  window.addEventListener(
    "keydown",
    (e) => {
      if (!toastVisible) return;
      e.preventDefault();
      e.stopPropagation();
      dismissToast();
    },
    true,
  );

  const inventoryMenu = new InventoryMenu(state, gameContainer, onMenuVisibilityChange);
  const shopMenu = new ShopMenu(state, gameContainer, onMenuVisibilityChange);
  const healingMenu = new HealingMenu(state, gameContainer, onMenuVisibilityChange);
  let inBattle = false;
  // Set while the player is inside a dungeon sub-map (see enterDungeon) - a wild battle triggered
  // from in there resumes back into the dungeon instead of the overworld.
  let activeDungeon: CaveDungeonScene | null = null;

  function returnToOverworld(): void {
    inBattle = false;
    const target = activeDungeon ?? overworld;
    currentMovementScene = target;
    updateInputLock(); // re-applies the lock to the target scene if a post-battle toast is still showing
    setMobileControlsHidden(false);
    game.setScene(target);
    saveGame(state);
  }

  /** Shared by the overworld's and the cave dungeon's wild-encounter callbacks - same battle setup either way, just entered from a different Scene. */
  function triggerWildBattle(encounterProfileId: string): void {
    const wild = rollWildEncounter(encounterProfileId);
    if (!wild) return;
    const playerIndex = firstLivingPartyIndex(state);
    if (playerIndex === -1) {
      showToast("Your party has no usable Eidolon! Visit a Revival Center.");
      return;
    }
    state.seenSpecies.add(wild.speciesId);
    inBattle = true;
    setMobileControlsHidden(true);
    const session = new BattleSession(state.party, playerIndex, [wild], "Wild", "Random");
    const battle = new BattleScene(state, session, gameContainer, (result) => finishBattle(result));
    game.setScene(battle);
  }

  function finishBattle(result: BattleResult, badgeId?: string, trainerEdgeId?: string): void {
    if (result.outcome === "Won") {
      if (trainerEdgeId) state.defeatedTrainers.add(trainerEdgeId);
      if (result.crownsWon) state.crowns += result.crownsWon;

      if (badgeId) {
        state.badges.add(badgeId);
        showToast(`You earned a Gym Badge! (${state.badges.size}/10)`);
        if (badgeId === "BADGE_BEACON" && grantFlag(state, "Ability_Surf_Unlocked")) {
          showToast("Lyra teaches you to Surf! You can now cross open water - including routes you couldn't before.");
        }
        if (badgeId === "BADGE_MIRAGE" && grantFlag(state, "Ability_PushBoulders_Unlocked")) {
          showToast("Dorian shows you how to push boulders aside! Some old cave blockages aren't a problem anymore.");
        }
      } else if (result.crownsWon) {
        showToast(`You won the battle and earned ${result.crownsWon} Crowns!`);
      } else {
        showToast("You won the battle!");
      }
    } else if (result.outcome === "Captured") {
      showToast(result.destination === "Storage" ? "Added to your storage (party is full)!" : "Added to your party!");
    } else if (result.outcome === "Lost") {
      showToast("You blacked out... your party needs healing.");
      for (const p of state.party) {
        const species = getSpecies(p.speciesId);
        p.currentHP = Math.max(p.currentHP, Math.floor(species.baseStats.HP * 0.1) || 1);
      }
    } else if (result.outcome === "Fled") {
      showToast("Got away safely!");
    }
    if (result.evolved) {
      showToast(`Evolved into ${getSpecies(result.evolved.to).displayName}!`);
    }
    returnToOverworld();
  }

  const callbacks: OverworldCallbacks = {
    onWildEncounter: (encounterProfileId) => triggerWildBattle(encounterProfileId),
    onGymChallenge: (cityId) => {
      const town = world.towns.get(cityId);
      if (!town) return;
      enterBuilding("Gym", cityId, town.gymTile, () => {
        const { session, reason } = startGymBattle(state, cityId);
        if (!session) {
          if (reason === "BadgeAlreadyEarned") showToast(`You've already beaten ${cityDisplayName(cityId)}'s Gym.`);
          else if (reason === "NoUsableEidolon") showToast("Your party has no usable Eidolon! Visit a Revival Center.");
          else showToast(`This Gym isn't ready yet.`);
          return;
        }
        inBattle = true;
        setMobileControlsHidden(true);
        const badgeId = session.rewards?.badgeId;
        const battle = new BattleScene(state, session, gameContainer, (result) => finishBattle(result, badgeId));
        game.setScene(battle);
      });
    },
    onShop: (cityId) => {
      const town = world.towns.get(cityId);
      if (!town) return;
      enterBuilding("Shop", cityId, town.shopTile, () => shopMenu.open(cityId));
    },
    onHealing: (cityId) => {
      const town = world.towns.get(cityId);
      if (!town) return;
      enterBuilding("Healing", cityId, town.healingTile, () => healingMenu.open(cityDisplayName(cityId)));
    },
    onTrainerBattle: (trainer) => {
      const playerIndex = firstLivingPartyIndex(state);
      if (playerIndex === -1) {
        showToast("Your party has no usable Eidolon! Visit a Revival Center.");
        return;
      }
      inBattle = true;
      setMobileControlsHidden(true);
      const opponentTeam = trainer.team.map((m) => createInstance(m.speciesId, m.level));
      const session = new BattleSession(state.party, playerIndex, opponentTeam, "Trainer", "Strongest");
      const battle = new BattleScene(state, session, gameContainer, (result) => finishBattle(result, undefined, trainer.id));
      game.setScene(battle);
    },
    onPickupItem: (itemId, quantity) => addItem(state, itemId, quantity),
    onToast: showToast,
    onLocationBanner: showLocationBanner,
    onEnterDungeon: (_dungeonId) => enterDungeon(),
  };

  const overworld = new OverworldScene(state, callbacks);
  currentMovementScene = overworld;
  updateInputLock();
  const world = overworld.getWorld();

  const BUILDING_TITLES: Record<BuildingKind, string> = { Shop: "Shop", Healing: "Revival Center", Gym: "Gym" };

  /** Swaps to a small interior room for the given building; exits back outside just south of its door. */
  function enterBuilding(kind: BuildingKind, cityId: string, doorTile: { x: number; y: number }, onApproachNpc: () => void): void {
    const interior = new BuildingInteriorScene(kind, `${cityDisplayName(cityId)} ${BUILDING_TITLES[kind]}`, {
      onApproachNpc,
      onExit: () => {
        state.playerTileX = doorTile.x;
        state.playerTileY = doorTile.y + 1;
        currentMovementScene = overworld;
        updateInputLock();
        game.setScene(overworld);
      },
    });
    currentMovementScene = interior;
    updateInputLock();
    game.setScene(interior);
  }

  /** Swaps to the Thessa Cave dungeon sub-map; exiting it (once the boulder puzzle is solved) places the player at Nemea - the terrain-gated shortcut/backtrack payoff. */
  function enterDungeon(): void {
    const dungeon = new CaveDungeonScene(state, {
      onToast: showToast,
      onWildEncounter: triggerWildBattle,
      onExit: () => {
        activeDungeon = null;
        const nemea = world.towns.get("CITY_NEMEA")!;
        state.playerTileX = nemea.tileX;
        state.playerTileY = nemea.tileY;
        state.currentCityId = "CITY_NEMEA";
        currentMovementScene = overworld;
        updateInputLock();
        game.setScene(overworld);
        overworld.announceStartingLocation();
      },
    });
    activeDungeon = dungeon;
    currentMovementScene = dungeon;
    updateInputLock();
    game.setScene(dungeon);
  }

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
  overworld.announceStartingLocation();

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

  const touchControls = new TouchControls(gameContainer, game.input);

  /** Hidden during battle - BattleScene has its own full-size tappable buttons, and the D-pad/menu
   * icon would otherwise sit on top of them. */
  function setMobileControlsHidden(hidden: boolean): void {
    menuIconButton.classList.toggle("hidden", hidden);
    touchControls.setHidden(hidden);
  }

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
    const state = createNewGameState();
    new StarterSelectScreen(gameContainer, (starterSpeciesId) => startGame(state, true, starterSpeciesId));
  },
});
