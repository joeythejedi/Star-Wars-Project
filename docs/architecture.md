# Architecture

Outer Rim runs directly as browser ES modules. There is no bundler. `server.js` serves local files and correct asset MIME types; GitHub Pages can serve the same static checkout.

## Follow one 2D side mission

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

## Main 3D mode

`index.html` opens `geonosis.html`, the main Frontlines entry point. `classic.html` preserves the old 2D entry and its campaign saves. The 3D mode has no dependency on 2D campaign state. Its completion summaries use the separate `outer-rim-3d-record` storage key. `geonosis-world.js` owns the renderer, static terrain, cover, relays and uplink; `geonosis-actors.js` creates and poses procedural character rigs; `geonosis.js` coordinates camera/input, combat, objectives and temporary mission state. `geonosis.css` styles only the standalone page.

Three.js r180 is vendored under `vendor/three` with its MIT licence. There is no CDN request or build step. Static colliders are tagged by mission so invisible objectives cannot block movement. Camera and projectile raycasts filter hidden scene branches. Actor resources and transient effects are disposed on restart; static scene resources persist for the lifetime of the page.

Frontlines' Anakin and Rex operations have independent victory/defeat loops and unlimited retries. Do not connect them to campaign saves without an explicit outcome and continuity design. It currently uses variable frame timing with a capped simulation step; pause stops mission time and clears held inputs. Hardware-specific performance and combat balancing still need player feedback.

`frontlines-content.js` defines twelve theatres and derives the 24 character operations. `frontlines-environment.js` adds biome landmarks and cover, while `frontlines-enemies.js` owns enemy silhouettes and combat stats. `geonosis.js` coordinates the four objective loops, shield damage, spider telegraphs, mission-specific colliders and jump limits. New theatres must supply an id, biome, palette, enemy pool and mission type; do not add canon deaths to these replayable operations.

`frontlines-primitives.js` contains shared Three.js geometry helpers, keeping environment dressing and actor construction independent of the world bootstrap. Reinforcement arrivals are adjusted away from cover to avoid trapped units. Force jumps reset only on landing, with a two-jump limit for Anakin and one for Rex.

## Art and elevated terrain

`frontlines-models.js` owns rounded/outlined model parts, procedural worn surfaces and hero construction. Rigid details are consolidated by material within each animated joint to reduce draw calls without flattening the skeleton. Actors own their generated textures; replacement disposes these along with materials and geometry. `frontlines-enemies.js` builds recognizable mechanical rigs, while `geonosis-actors.js` poses biped, spider and droideka rigs separately.

`frontlines-detail.js` adds noninteractive biome detail. `frontlines-terrain.js` defines the union of walkable platform rectangles on Kamino and Cato Neimoidia, draws corresponding decks, and supplies `floorAt`. Surface queries check the union at seams so connected platforms remain traversable. Player gravity lands on valid deck surfaces or low cover, permits double-jump recovery and ends a mission below the fall threshold. Walking off a ledge consumes the ground jump. Normal enemy movement avoids unsupported edges and uses cached reverse breadth-first navigation fields; Force knockback can bypass that edge avoidance and trigger an enemy fall. Ocean waves and rain animate only while the scene is active. Decorative ocean geometry does not participate in combat raycasts.

The navigation cue uses objective bearings independently of projected world markers, so extraction behind the camera stays discoverable. Jump input has a short landing buffer and ledge grace; releasing Space cuts upward velocity. These helpers preserve Anakin's two-jump limit, Rex's single jump and F interaction locking. Combat notices distinguish shield hits and kills; the damage indicator uses the source bearing, and recoil decays back to the player's selected pitch rather than permanently shifting aim.
