# Start here

This is a browser game. Its playable files are in this repository; it does not need Codex to run.

To run it, install Node.js 22 or newer, open a terminal in this folder, run `npm ci`, then `npm start`, and open **http://localhost:3000**. Do not open the HTML files directly from your file manager.

[Keeping the game and your saves](docs/final-handover.md) · [Contribution rules](CONTRIBUTING.md) · [Full folder guide](docs/project-structure.md)

## Read the code in this order

| Start with | What it does |
|---|---|
| `index.html`, `styles/title-screen.css` | The title screen and its Play link |
| `hub.html`, `src/ui/hub.js` | The walkable ship and coordination between its stations |
| `src/ui/ship/` | Small modules for the first-visit explanation, player menu, backup controls and station directory |
| `src/story/player-saves.js` | Player selection, separate save slots and stale-tab protection |
| `src/story/player-backup-format.js` | Backup validation and JSON encoding; no browser UI |
| `src/characters/definitions/` | Each hero's shared identity, stats, loadout and personal power |
| `src/characters/runtime/` | Shared jump, guard, recovery and attack-channel rules |
| `src/modes/` | The input, enemies, progression and networking needed by each game mode |
| `src/world/` | Map layouts, scenery, movement collision and background life |
| `server.js` | Serves the game and attaches the two-player WebSocket server |

The ship coordinator imports its menus. Menus receive named callbacks such as `open`, `close` and `depart`; they do not reach into the ship's private movement or camera variables. The first-visit explanation and directory share `ship-mode-guide.js`, so their mode descriptions have one owner.

## One hero, several modes

Heroes are shared data plus reusable controllers, rather than a separate class copied into every mode. Change a hero's definition in `src/characters/definitions/`, then review its runtime rules and the relevant mode adapters. Online damage and movement are authoritative on the server; the browser draws snapshots. A rendering change cannot replace a server combat change.

## Where to make common edits

- New character: shared character definitions, art and ability specifications; then the appropriate Story content and parity tests.
- Character movement/blocking: `src/characters/runtime/` and animation modules.
- New map: `src/world/catalog/`, `src/world/layouts/` and named scenery under `src/world/locations/`.
- A ship menu: `src/ui/ship/` or its mode's menu module under `src/modes/`.
- Save/backups: `src/story/`; keep validation separate from buttons and DOM rendering.
- Audio: `src/audio/`, with runtime recordings in `assets/audio/` and their credits alongside them.

Existing saved IDs must stay stable. Append content rather than renaming old identities. The old 2D code under `src/legacy/` is a separate minigame.

## Checks before publishing

Run `npm test`, `npm run check`, `npm run format:check` and `git diff --check`. Browser checks are listed in CONTRIBUTING.md. They run locally; this project does not require GitHub Actions.

The shared Chrome connection/capture helper is `scripts/lib/chrome-review.mjs`. Browser-only review hooks are injected into the test browser, never exposed by production game modules.

## Remaining complexity

`src/game/geonosis.js` is still a large ground-mode coordinator. This release does not claim to have rewritten every system into small modules. Start with its imported rule/controller owners when changing combat; splitting the entire coordinator needs a separate, carefully tested refactor.
