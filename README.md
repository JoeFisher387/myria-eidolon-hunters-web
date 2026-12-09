# Eidolon Hunters — Web

A standalone, single-player, browser-playable version of **Eidolon Hunters**
(Isles of Myria) — 2D top-down, old-handheld-RPG style. No installs, no
accounts: open the link and play.

This is a sibling project to the original
[Roblox version](https://github.com/JoeFisher387/myria-roblox-game); the full
game *design* (the 174-species roster, type chart, move pools, world map,
Gym teams, route encounter tables) is ported here faithfully as data, but the
*code* is a from-scratch TypeScript + HTML5 Canvas build — Roblox's Luau
doesn't run in a browser, so this isn't a port of the source, just of the
design it describes. See `src/data/*.ts` for exactly what carried over.

## Stack

- TypeScript, bundled with [Vite](https://vite.dev/)
- HTML5 Canvas 2D for rendering (no game engine dependency)
- No backend: this is single-player v1, saved to the browser's own
  `localStorage`. Trading/PvP (which need a live server) are a possible
  future addition, not part of this build.

## Status

Actively under construction. See the task list in-session for the current
build order: shared data layer → engine → overworld → battles → capture/
inventory/save → gyms/progression/shops → deploy.

## Running locally

```
npm install
npm run dev     # dev server with hot reload
npm run build   # production build to dist/
npm run preview # preview the production build
```

## Folder layout

```
src/
  data/      -- ported game design data (species, moves, items, types, world graph, encounter tables, gym leaders)
  battle/    -- pure battle math (stats, damage, status/move-effect resolution, capture odds)
  engine/    -- canvas renderer, input, game loop, camera
  game/      -- game/save state, overworld logic
  ui/        -- HUD, battle screen, menus (DOM-based overlays)
```
