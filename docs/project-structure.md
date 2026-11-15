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


## Where the latest content lives (6.51)

There is **not one JavaScript class for each hero**. Some early content has a character-specific file; larger archives use named data entries in a themed file. `hero-catalog.js` assembles one canonical roster. `second-expansion-characters.js`, for example, defines Sifo-Dyas, Jocasta Nu, Zannah and Marr, then the existing archive generator supplies their four authored chapter structures. Their personal stats and power specifications are shared across modes.

`createActor()` in `geonosis-actors.js` calls `buildHero()` in `frontlines-models.js`; shared joints, feet, traversal, guarding and animation controllers are reused. `second-expansion-hero-models.js` adds those four heroes’ costumes and heads. `hero-powers.js` defines personal E rules; `old-republic-abilities.js` applies archive powers to ground targets, while Kaiju and authoritative online adapters apply those specifications to their own target representations. Shared definitions reduce drift; the adapters still need cross-mode tests and do not mean every mode runs one identical controller. Arena monsters intentionally use direct HP damage while Kaiju Clash retains its staged counter mechanics.

`world/second-expansion-locations.js` owns the six new map identities, cover and layouts. `second-expansion-world.js` renders their scenery; `second-expansion-fauna.js` renders the new animals. `planet-catalog.js` preserves ordered Story worlds. `battle-map-catalog.js` appends simulator-only stadiums for Boss Battle and online duels, while `modes/arena/arena-content.js` owns the shared solo/co-op Arena selection. Flight and bespoke Kaiju maps have separate catalogues because their geometry and rules differ.

The remaining additions follow the same boundaries: enemy data in `combat/second-expansion-enemies.js`, discoveries in `story/second-expansion-discoveries.js`, reversible finisher poses in `combat/second-expansion-finishers.js`, flight data/art in `modes/starfighter/second-expansion-*.js`, and baked voices under `assets/voices/`. Python tooling runs offline; the browser downloads ordinary MP3 cue atlases.


Personal finisher content follows the same pattern: `combat/personal-finisher-styles.js` authors three choices per hero, `personal-finisher-sets.js` builds the personal pose data, and the shared duel presenter animates it. The authority sends one `finisherVariant` in duel snapshots, keeping solo and network animation selection consistent. See [all routines](character-finishers.md).


## Shared hero runtime and release matching (6.53)

`characters/hero-runtime.js` is a pure blueprint/policy entry point. Each entry references the canonical hero and power definitions and exposes traversal and primary traits. Story/Boss Battle/Arena ground play, Kaiju and online now call its `primaryChannelActive()` and `secondJumpPresentation()` policies. A change to who channels a primary or flips on a second jump belongs there or in the canonical traversal rules, rather than separate hero-name lists in each mode. Existing stream rendering and flip animation primitives remain shared.

This is a foundation for reusable character kits. Ability execution and targeting still have mode adapters; not every combat routine is one universal controller. Modes supply their input, activity/interaction state, targets, collision and network authority. New behavior should extend shared rules with adapters and cross-mode tests, instead of adding another standalone hero implementation.

`game/game-version.js` identifies a release. Online handshake compatibility includes that version, and CI tests compare it with `package.json`. Older client/server releases reject the connection with a reload/update message. Node-served HTML, CSS, JavaScript and JSON revalidate on navigation. A matching release is still required on Render and both laptops; a source push alone does not verify deployment.
