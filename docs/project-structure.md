# Finding and changing the game

The game runs as native browser modules. There is no build step. Run `npm ci`, then `npm start`; open `http://localhost:3000`. Public HTML pages remain at the repository root, so existing links and saves work.

| Folder               | Purpose                                                                            |
| -------------------- | ---------------------------------------------------------------------------------- |
| `src/characters/`    | The shared hero catalogue, signature powers, art, traversal and guard rules        |
| `src/combat/`        | Attacks, enemies, collision responses, saber poses and battlefield simulation      |
| `src/modes/`         | Arena, Boss Battle, Kaiju, Starfighter, Frontline, online and training controllers |
| `src/story/`         | Missions, objectives, campaign progress and story settlements                      |
| `src/world/`         | Maps, scenery, navigation, wildlife, geometry and Three.js primitives              |
| `src/ui/`            | Ship stations, menus, HUD, portraits and settings                                  |
| `src/audio/`         | Voices, music and procedural sound effects                                         |
| `src/input/`         | Keyboard/controller input and directional jump poses                               |
| `src/game/`          | Main ground encounter and launch coordinators                                      |
| `src/legacy/`        | The separate 2D minigame                                                           |
| `styles/`            | Page stylesheets                                                                   |
| `assets/`            | Runtime art, audio and libraries                                                   |
| `tests/`, `scripts/` | Rules tests and actual Chrome gameplay reviews                                     |
| `tools/`             | Offline asset generation and audits                                                |
| `docs/`              | Architecture, release notes and content guides                                     |

`server.js` stays at the root: it serves these files and attaches the online WebSocket room server. GitHub Pages serves the same client; online rooms connect to the configured Render host.

## One character kit, with mode adapters

`src/characters/definitions/hero-catalog.js` assembles the canonical roster: names, weapons, stats and ability descriptions. `hero-powers.js` supplies signature specifications. A hero is a data entry plus reusable controllers, not a separate class copied for each mode.

`src/characters/runtime/hero-runtime.js` references those definitions and supplies shared primary-channel and second-jump policies. Traversal, guards and regeneration live beside it. Ground Story, Arena and Boss Battle, Kaiju Clash and online adapters consume those rules. `models/shared-character-actors.js` calls `buildHero()` in `models/frontlines-models.js`; animation and effects use the same rigs.

Modes supply their input, targets, collision and authority. Online simulation owns damage, movement, guard, powers and timers; browsers draw snapshots and send inputs. Keep DOM, canvases and renderers out of authoritative simulation. Kaiju Clash retains its staged counters; Arena monsters intentionally take direct HP damage. Some power execution remains mode-specific and requires parity tests.

Starfighter shares `modes/starfighter/space-content.js`, `space-abilities.js` and fighter/capital art with online flight. `modes/online/online-flight-simulation.js` owns capital victories and ten-second respawns; `online-flight-world.js` draws snapshots. Offline Operations and saved records remain independent.

## Where to make a change

| Change                                     | Start here                                                        |
| ------------------------------------------ | ----------------------------------------------------------------- |
| Hero identity, stats, power                | `characters/definitions/hero-catalog.js`, `hero-powers.js`        |
| Jump, guard, regeneration or channel rules | `characters/runtime/`                                             |
| Hero meshes and costumes                   | `characters/models/`                                              |
| Motion, dances, visual power feedback      | `characters/animation/`, `characters/effects/`                    |
| Story chapter and progression              | `story/` and character story content in `characters/definitions/` |
| Map metadata and placement                 | `world/catalog/`, `world/layouts/`                                |
| Named location scenery                     | `world/locations/`                                                |
| Background residents and wildlife          | `world/life/`                                                     |
| Ship station, menu or HUD                  | `ui/`                                                             |
| Mode setup, targeting or progression       | `modes/<mode>/`                                                   |
| Online rooms and transport                 | `modes/online/online-server.js`, `online-client.js`               |
| Enemy stats and specialist AI              | `combat/base-enemy-rules.js`, `combat/enemies/`                   |
| Finisher choices                           | `combat/personal-finisher-styles.js`, `personal-finisher-sets.js` |

Paths in this table are relative to `src/`. Older release notes may mention a previous location; look up its filename in [module-locations.json](module-locations.json).

## Shared Arena and capital assault

`src/modes/arena/arena-shared-content.js` owns wave/roster composition and upgrade eligibility. `arena-arrivals.js` selects clear gates against all players. `arena-creature.js` adapts the Kaiju controller to direct Arena HP; offline and online call it. `src/combat/enemy-catalog.js`, `src/world/catalog/planet-catalog.js` and `level-layouts.js` are importable data factories without URL selection. The existing browser modules re-export them for compatibility.

`src/modes/online/online-enemy-controller.js` supplies headless actor/callback adapters to the existing specialist and rival controllers. Private actor graphs stay out of snapshots. `online-creatures.js` selects a living teammate target and samples the same hazard geometry for the second player. Clients replay shared monster art/effects/audio without applying damage.

`src/modes/starfighter/capital-assault-rules.js` owns phase durations and chamber/core/wall geometry; simulation and original carrier art use it together. Only interior-launched shots can hurt an exposed core. Sealing kills trapped fighters, preserves hull progress and restores shields.

Ordinary troop HP, movement speeds, ranges, damage, attack intervals and wind-ups live in `src/combat/base-enemy-rules.js`. Both the ground coordinator and online headless adapter consume these profiles. Catalogue IDs and model base kinds are distinct; `online-world.js` retains the requested catalogue identity so a variant is not rebuilt every frame.

## Character and world folders

Current 3D characters are organised by responsibility:

- `characters/definitions/`: roster, stats, powers and character story content.
- `characters/runtime/`: reusable headless policies for traversal, guards, recovery and primary channels. Both network simulation and local modes import these.
- `characters/abilities/`: targeting and world interaction for signature powers.
- `characters/models/`: rigs, meshes, skins and art contracts.
- `characters/animation/`: dances, combat motion and character presentation.
- `characters/effects/`: power effects and their visual shapes.

World code follows the same separation: `catalog/` holds map metadata, `layouts/` holds routes and placement, `geometry/` holds reusable primitives and collision, `locations/` builds specific places, `environment/` handles atmosphere, `life/` handles residents and wildlife, and `interactions/` handles discoveries and field objects.

`legacy/characters/`, `legacy/world/` and `legacy/arena-view.js` belong to the Canvas 2D minigame. They do not implement current 3D heroes. A historical filename can be resolved using `module-locations.json`.

The ground coordinator remains in `game/geonosis.js`. Extracted ground targeting lives in `combat/ground/`: `ground-lightning.js` receives explicit world dependencies and live state getters, so a hero switch or a hit callback cannot leave it using a stale actor. This is a pattern for further incremental extraction, not a second hero definition. Online recovery now calls the same regeneration policy as local modes.

When adding a character, define its identity once, implement reusable rules without browser dependencies, and keep target selection and rendering in adapters. A class per character would not by itself prevent drift: every mode must actually call those shared rules. Mode-specific giant-monster targeting and network authority remain separate responsibilities. The large coordinator and some ability adapters still need further incremental extraction; this organisation does not claim that every combat implementation is already unified.

`npm run check` checks syntax, local module imports, unique source basenames and historical location destinations. Keep source basenames unique because browser review fixtures locate modules by basename. Moving a file also requires updating lazy browser imports and review fixtures; keep public HTML routes and assets stable.

## Compatibility and verification

Keep save keys, hero/map IDs, ordered Story worlds, HTML routes and asset URLs stable. Simulator maps extend battle catalogs without changing saved Story order. Flight and bespoke Kaiju maps have their own catalogs because their geometry and rules differ.

`src/game/game-version.js`, `package.json` and the lockfile identify the same release. Online handshakes include this version; older clients receive an update message. Node-served application modules revalidate on navigation. Both clients and Render must deploy a matching release; a source push alone does not verify deployment.

Run `npm test`, `npm run check`, `npm run format:check` and relevant native browser reviews. See [CONTRIBUTING](../CONTRIBUTING.md) for the actual gameplay checks required for each area. Inspect the generated screenshots as well as assertions.

## Ship UI ownership

`ui/hub.js` coordinates the deck, station launches and navigation. Focused views live under `ui/ship/`: `player-menu.js`, `ship-first-visit.js` and `ship-station-directory.js`. `ship-mode-guide.js` owns the shared one-sentence mode descriptions; `ship-dom.js` supplies text-safe element/button construction. Menus receive explicit callbacks rather than importing mutable ship state. Local storage mutation and player-session checks remain in `story/player-saves.js`.

`trailer.html` is a standalone native video page. The root `trailer.mp4` uses ordinary HTTP byte-range requests for browser seeking; `trailer-poster.svg` supplies its preview frame.
