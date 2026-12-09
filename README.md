# Eidolon Hunters — Web

A standalone, single-player, browser-playable version of **Eidolon Hunters**
(Isles of Myria) — 2D top-down, old-handheld-RPG style. No installs, no
accounts: open the link and play.

**Play it:** https://joefisher387.github.io/myria-eidolon-hunters-web/
(deploys automatically from `main` via GitHub Actions - see
`.github/workflows/deploy.yml`).

This is a sibling project to the original
[Roblox version](https://github.com/JoeFisher387/myria-roblox-game); the full
game *design* (the 174-species roster, type chart, move pools, world map,
Gym teams, route encounter tables) is ported here faithfully as data, but the
*code* is a from-scratch TypeScript + HTML5 Canvas build — Roblox's Luau
doesn't run in a browser, so this isn't a port of the source, just of the
design it describes. See `src/data/*.ts` for exactly what carried over.

## What's implemented

- **Overworld**: all 10 cities + the 9 story-spine routes connecting them,
  generated straight from the ported World Graph data (`src/game/worldMapGenerator.ts`)
  - a small walkable town per city, a route corridor between each
  consecutive pair. Tile-stepped movement, a camera that follows the
  player, and per-town Gym/Shop/Revival-Center building markers.
- **Progression gating**: each route requires the previous city's Gym
  badge to cross (same rule as the Roblox version), so the story order is
  enforced by the map itself, not just a checklist.
- **Battles**: turn-based, wild and Gym (multi-Eidolon teams that cycle on
  faint), a Switch action, Capture (hybrid catch-rate formula), EXP/
  leveling, and both Level-trigger and Item-trigger (Evolution Stone)
  evolution - see `src/battle/*.ts`.
- **Backpack**: view the party and items; Use a Potion or Evolution Stone
  on a chosen party member (`I` to open, overworld-only).
- **Shops & Revival Centers**: every city has a general store (Delphos the
  Grand Bazaar); every city has a free full-party heal. Both are menu
  popups opened by walking up and pressing Space - never instant on touch.
- **Save/load**: the whole run persists to the browser's own
  `localStorage` - autosaves periodically, on battle end, and on page
  unload; loads automatically next time; a "New Game" button resets it.

## Deliberately out of scope for this v1

- **Multiplayer** (trading/PvP in the Roblox version) needs a live backend
  + database; this build is a pure static site with no server at all.
- **Trials** (the Roblox version's puzzle/race/investigation minigames) -
  a Gym here is challengeable as soon as its route's badge gate is
  satisfied, which already enforces story order on its own.
- **Mid-battle item use** - Potions/Evolution Stones are Backpack-only,
  out of battle (matches the Roblox version's current state too).
- **Hand-drawn Eidolon art** - the 174 species are original to this game and
  can't be matched by any existing sprite, so each one is rendered by a
  deterministic procedural generator (`src/engine/creatureSprite.ts`)
  instead: a body shape, palette and type-flavored accent (a flame tuft, a
  fin, wings, ...) picked from the species' own id, so the same species
  always looks the same. Terrain, trees and building doors use real CC0
  tile art (see Art credits below); the player and other humans are a
  small procedural sprite (`src/engine/trainerSprite.ts`).

## Stack

- TypeScript, bundled with [Vite](https://vite.dev/)
- HTML5 Canvas 2D for rendering (no game engine dependency)
- No backend: this is single-player v1, saved to the browser's own
  `localStorage`.

## Running locally

```
npm install
npm run dev     # dev server with hot reload
npm run build   # production build to dist/
npm run preview # preview the production build
```

## Deploying

Pushing to `main` builds and publishes to GitHub Pages automatically
(`.github/workflows/deploy.yml`). The only one-time setup step is enabling
Pages itself: repo **Settings → Pages → Build and deployment → Source:
GitHub Actions**. `vite.config.ts`'s `base` is set to `/myria-eidolon-hunters-web/`
to match where GitHub Pages serves a project site - override it with the
`BASE_PATH` env var for a different static host (Vercel/Netlify serve from
the root, so `BASE_PATH=/`).

## Art credits

- Terrain, trees/bushes and building doors (`public/tiles/*.png`): the
  "Roguelike/RPG pack" by [Kenney](https://kenney.nl/), CC0 1.0 Universal -
  free for any use, credit appreciated but not required.
- The player sprite and every Eidolon species are original, procedurally
  drawn by this project's own code (see "What's implemented" above).

## Folder layout

```
src/
  data/      -- ported game design data (species, moves, items, types, world graph, encounter tables, gym leaders, shops)
  battle/    -- pure battle math + session logic (stats, damage, status/move-effect resolution, capture odds, progression, battle session)
  engine/    -- canvas renderer, input, game loop, camera, tilemap
  game/      -- game/save state, overworld scene, battle scene, menus (Backpack/Shop/Healing)
```
