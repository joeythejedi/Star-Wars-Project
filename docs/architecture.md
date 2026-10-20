# Architecture

Outer Rim runs directly as browser ES modules. There is no bundler. `server.js` serves local files and correct asset MIME types; GitHub Pages can serve the same static checkout.

## Follow one mission

1. `campaign-shell.js` supplies the campaign UI structure.
2. `campaign-ui.js` loads progress, renders choices, prepares a simulation and connects controls, pause and outcomes.
3. `ArenaView` in `arena-view.js` gathers input and advances the selected simulation at a fixed 60 Hz, then renders interpolated positions.
4. `arena.js`, `flight.js`, `minigames.js` or `special-operations.js` updates the encounter. Simulation state is an ordinary object; these modules do not access the DOM.
5. The UI records the outcome through `campaign.js` and `operation-progress.js`, then persists it through `save-store.js`.

## Module owners

| Area | Start here | Responsibility |
| --- | --- | --- |
| Characters, chapters, difficulty | `campaign.js` | Content, chronology, normalization, entry rules, rewards and lives |
| Ground simulation | `arena.js` | Player actions, damage, projectiles and objectives |
| Shared collision | `arena-geometry.js`, `world.js` | Movement, line of sight, cover, pathfinding and map layouts |
| Character Q actions | `hero-abilities.js` | Metadata, activation, resources, effects and signature indicators |
| Character styles | `hero-combat.js` | B actions, aggression, focus, gadgets and style bonuses |
| Enemy decisions | `enemy-ai.js`, `tactics.js` | Ordinary behavior, coordinated teams and attack limits |
| Specialist enemies and terrain | `battlefield.js` | Spider beams, mortar salvos, MagnaGuard counters, footing and conduits |
| Bosses and set pieces | `bosses.js`, `boss-arenas.js`, `showcase.js` | Boss patterns, interactive arenas and bespoke routes |
| Ground rendering | `arena-view.js`, `hero-renderer.js`, `character-art.js` | Scene composition, animated characters and silhouettes |
| Presentation | `presentation.js`, `scenery.js`, `battle-overlay.js` | Feedback, materials, cached surfaces and HUD overlays |
| Field continuity | `campaign-memory.js` | Previous choices, follow-up reports and local deployment support |
| Training | `training.js`, `training-content.js` | Safe drills, optional first steps and stage-specific instructions |
| Operations and resources | `operations-content.js`, `operation-progress.js`, `strategy.js` | Stage checkpoints, logistics, survivors and irreversible choices |
| Assets and image UI | `portraits.js`, `location-art.js`, `image-ui.js` | Source selection, galleries, zoom and local fallbacks |
| Journal and navigation | `app.js` | Tabs, Holocron, permanent records and consequences |
| Timing and input | `game-feel.js`, `bindings.js`, `interactions.js` | Fixed-step support, input buffers, bindings and contextual use |

## State and saves

Encounter state is temporary. Campaign progress stores only validated outcomes, choices, upgrades, operation checkpoints and records. Never serialize a live arena: it contains references between units and temporary render state.

`save-store.js` writes the main record and its latest backup. `cleanProgress` in `campaign.js` validates imported or loaded records. Story difficulty has `unlimitedLives: true`; its serialized `resolve` uses a positive finite sentinel for compatibility with existing availability checks. UI text comes from the difficulty helpers, not that sentinel. No JSON save contains Infinity.

F is an interaction lock. Q, guard and movement must not bypass it. Some routes require a bespoke traversal action; Maul's skybridge vault is handled explicitly rather than granting every character a dash.

Keep canon and Plagueis's What If resources and consequences separate. A retry cannot revive a named casualty or award the same completed mission twice.

## Drawing and performance

The arena uses a 900×560 logical canvas. Rendering scales to device pixels; the simulation remains fixed-rate. Drawing must not change gameplay. Static scenery is cached; adaptive quality reduces optional effects when rendering becomes expensive. The main UI is designed for laptops rather than a phone-first flow.

Downloaded assets remain local and their source manifests record provenance. Community card illustrations use CSS framing; the full source remains available in the viewer.

## Useful extension points

A new mission usually needs content in `campaign.js`, an existing or new layout in `world.js`, and a briefing. Add a simulation subsystem only when its behavior is actually new. A new enemy should have a clear cue, a counter, a field-guide entry and a way to practise against it.

`campaign-ui.js` and `arena.js` remain the orchestration layers. Prefer extracting a coherent subsystem over introducing another large conditional block there.

## Separate 3D prototype

`geonosis.html` is a standalone entry point launched from `campaign-shell.js`. It intentionally has no dependency on campaign state or local storage. `geonosis-world.js` owns the renderer, static terrain, cover, relays and uplink; `geonosis-actors.js` creates and poses procedural character rigs; `geonosis.js` coordinates camera/input, combat, objectives and temporary mission state. `geonosis.css` styles only the standalone page.

Three.js r180 is vendored under `vendor/three` with its MIT licence. There is no CDN request or build step. Static colliders are tagged by mission so invisible objectives cannot block movement. Camera and projectile raycasts filter hidden scene branches. Actor resources and transient effects are disposed on restart; static scene resources persist for the lifetime of the page.

The prototype's Anakin and Rex operations have independent victory/defeat loops and unlimited retries. Do not connect them to campaign saves without an explicit outcome and continuity design. It currently uses variable frame timing with a capped simulation step; pause stops mission time and clears held inputs. Hardware-specific performance and combat balancing still need player feedback.
