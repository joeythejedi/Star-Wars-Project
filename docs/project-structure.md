# Finding and changing the game

The game runs as native browser modules. There is no build step. Run `npm ci`, then `npm start`; open `http://localhost:3000`. Public HTML pages remain at the repository root, so existing links and saves work.

| Folder | Purpose |
| --- | --- |
| `src/characters/` | The shared hero catalogue, signature powers, art, traversal and guard rules |
| `src/combat/` | Attacks, enemies, collision responses, saber poses and battlefield simulation |
| `src/modes/` | Arena, Boss Battle, Kaiju, Starfighter, Frontline, online and training controllers |
| `src/story/` | Missions, objectives, campaign progress and story settlements |
| `src/world/` | Maps, scenery, navigation, wildlife, geometry and Three.js primitives |
| `src/ui/` | Ship stations, menus, HUD, portraits and settings |
| `src/audio/` | Voices, music and procedural sound effects |
| `src/input/` | Keyboard/controller input and directional jump poses |
| `src/game/` | Main ground encounter and launch coordinators |
| `src/legacy/` | The separate 2D minigame |
| `styles/` | Page stylesheets |
| `assets/` | Runtime art, audio and libraries |
| `tests/`, `scripts/` | Rules tests and actual Chrome gameplay reviews |
| `tools/` | Offline asset generation and audits |
| `docs/` | Architecture, release notes and content guides |

`server.js` stays at the root: it serves these files and attaches the online WebSocket room server. GitHub Pages serves the same client; online rooms connect to the configured Render host.

## One hero definition across modes

Start with `src/characters/hero-catalog.js` for a hero's name, weapon, stats, energy cost, cooldown and ability description. `hero-powers.js` supplies signature specifications. `hero-traversal.js`, `hero-guard.js` and `src/combat/saber-rhythms.js` supply shared jumping, guard eligibility and swing cadence. Renderers use `geonosis-actors.js` and the shared art/animation modules. These are data and small reusable controllers rather than a separate hero class per mode.

A ground encounter, a giant-monster encounter and a network server have different responsibilities. Each mode adapts the shared specifications to its targets and rules. Online health and primary damage read the canonical difficulty values; the server owns damage, movement, guards, powers and timers. The browser owns presentation and sends inputs only. Do not construct a renderer, canvas or DOM in server simulation. The shared enemy controller bridge uses vendored Three.js vectors and headless Groups for the existing specialist/rival AI; art callbacks publish bounded events.

Starfighter similarly shares `src/modes/starfighter/space-content.js`, `space-abilities.js` and the current fighter/capital art with online flight. `src/modes/online/online-flight-simulation.js` owns capital victories and ten-second fighter respawns; `online-flight-world.js` draws snapshots. Offline Operations and its saved records remain independent.

## Common changes

- Hero or power: shared catalogue/specifications first, then the relevant mode adapter if its targeting differs.
- Mission: `src/story/`; map geometry and non-combat life: `src/world/`.
- Ship terminal/menu: `src/ui/`; mode setup and simulation: `src/modes/<mode>/`.
- Online rules: `online-rules.js`; ground simulation: `online-simulation.js`/`online-abilities.js`; room security/transport: `online-server.js`/`online-client.js`.
- Existing file mentioned in an old release note: look up its original filename in [module-locations.json](module-locations.json).

Keep save keys, hero/map IDs, HTML routes and asset URLs stable. See [CONTRIBUTING](../CONTRIBUTING.md) for the actual gameplay checks required for each area.

## Shared Arena and capital assault

`src/modes/arena/arena-shared-content.js` owns wave/roster composition and upgrade eligibility. `arena-arrivals.js` selects clear gates against all players. `arena-creature.js` adapts the Kaiju controller to direct Arena HP; offline and online call it. `src/combat/enemy-catalog.js`, `src/world/planet-catalog.js` and `level-layouts.js` are importable data factories without URL selection. The existing browser modules re-export them for compatibility.

`src/modes/online/online-enemy-controller.js` supplies headless actor/callback adapters to the existing specialist and rival controllers. Private actor graphs stay out of snapshots. `online-creatures.js` selects a living teammate target and samples the same hazard geometry for the second player. Clients replay shared monster art/effects/audio without applying damage.

`src/modes/starfighter/capital-assault-rules.js` owns phase durations and chamber/core/wall geometry; simulation and original carrier art use it together. Only interior-launched shots can hurt an exposed core. Sealing kills trapped fighters, preserves hull progress and restores shields.

Ordinary troop HP, movement speeds, ranges, damage, attack intervals and wind-ups live in `src/combat/base-enemy-rules.js`. Both the ground coordinator and online headless adapter consume these profiles. Catalogue IDs and model base kinds are distinct; `online-world.js` retains the requested catalogue identity so a variant is not rebuilt every frame.
