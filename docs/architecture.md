# Architecture

Outer Rim runs directly as browser ES modules. There is no bundler. `server.js` serves local files and correct asset MIME types and attaches the separate authoritative online room server; GitHub Pages can serve the same static checkout.

See [project structure](project-structure.md) for current source paths and shared-definition ownership. Historical module basenames below can be resolved with [module-locations.json](module-locations.json).

## Follow a main story mission

1. `index.html` is the lightweight title screen; Play opens `hub.html`, which loads `hub.js` and the walkable `hub-world.js`. Legacy root URLs carrying ship state are forwarded with their query and hash intact. `fleet-state.js` owns the fixed fleet story and selects its next hero/chapter. Freeplay filters all chapters independently. Ship launches carry a pending fleet lease and deploy directly; outcomes settle once before returning to the ship. Original per-character chronicles remain separate.
2. `story-content.js` owns the character four-mission arcs. `campaign.js` validates access, consequences and progression; older chapters remain available in Freeplay.
3. `frontlines-campaign.js` maps the selected chapter to a 3D deployment and settles its outcome through the existing save system.
4. `geonosis.js` coordinates input, combat and objectives. `field-challenges.js` temporarily owns input and pauses combat during F interactions.
5. `frontlines-bosses.js` provides warned boss attacks and second phases. `story-complete.js` presents the final aftermath.

`combat-presentation.js` owns temporary hit flashes, bounded blade ribbons, an occlusion-checked target readout and action meters. It consumes combat state and never applies damage or changes cooldowns. Reset it before disposing actors.

`frontlines-collision.js` registers solid scenery before rendering meshes are merged. Colliders preserve vertical bounds and segment arches so openings remain usable. `frontlines-life.js` owns non-hostile ambient actors and their moving colliders; they are separate from combat targets.

## 3D encounter controllers

`geonosis.js` remains the encounter coordinator. Controllers receive narrow callbacks; they do not write campaign outcomes directly.

| Module                   | Owns                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `frontlines-sortie.js`   | Insertion, approach, shutter breach, objective handoff and timed extraction; moving transport and door collision |
| `frontlines-squad.js`    | Eligible hero detachments, formation movement, rally/hold/focus orders, damage and reviving                      |
| `frontlines-tactics.js`  | Ranged cover/peek/flank goals and temporary suppression/casualty reactions                                       |
| `frontlines-motion.js`   | Locomotion weight, airborne/landing poses and alternating saber strikes                                          |
| `frontlines-bosses.js`   | Named boss wind-ups, follow-ups, guards, recovery windows and second phases                                      |
| `frontlines-tutorial.js` | Seven isolated lessons, checklists, completion records and hero/planet transition URLs                             |

The sortie director pauses the ordinary objective engine during its approach and escape. Native victory checks hand off to extraction rather than bypassing boarding. The objective deadline begins when the operation stage starts; defence timers additionally wait for their uplink challenge. All directors pause with the encounter during field challenges and the pause menu.

Squads are separate from hostiles and non-combatants. Friendly bolts target enemies; hostile bolts can hit the player, squadmates and an active defence uplink. Boss finales disable allied detachments. Dispose temporary squad rigs and presentation effects when resetting an encounter.

Navigation uses direct supported paths where possible, then shared reverse path fields. The bounded cache evicts old fields individually so formation and flanking goals do not repeatedly flush every unit’s route. Opening doors and bridges invalidates the cache. Dynamic scenery must keep its movement colliders and raycast geometry in step with its transform.

Tutorial URLs cannot settle campaign progress. Their validated lesson index controls hero, planet, objectives and next-lesson navigation; completion uses `outer-rim-training-v1` separately from the chronicle.

## Follow one 2D side mission

1. `campaign-shell.js` supplies the campaign UI structure.
2. `campaign-ui.js` loads progress, renders choices, prepares a simulation and connects controls, pause and outcomes.
3. `ArenaView` in `arena-view.js` gathers input and advances the selected simulation at a fixed 60 Hz, then renders interpolated positions.
4. `arena.js`, `flight.js`, `minigames.js` or `special-operations.js` updates the encounter. Simulation state is an ordinary object; these modules do not access the DOM.
5. The UI records the outcome through `campaign.js` and `operation-progress.js`, then persists it through `save-store.js`.

## Module owners

| Area                             | Start here                                                      | Responsibility                                                         |
| -------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Characters, chapters, difficulty | `campaign.js`                                                   | Content, chronology, normalization, entry rules, rewards and saved progress     |
| Ground simulation                | `arena.js`                                                      | Player actions, damage, projectiles and objectives                     |
| Shared collision                 | `arena-geometry.js`, `world.js`                                 | Movement, line of sight, cover, pathfinding and map layouts            |
| Character Q actions              | `hero-abilities.js`                                             | Metadata, activation, resources, effects and signature indicators      |
| Character styles                 | `hero-combat.js`                                                | B actions, aggression, focus, gadgets and style bonuses                |
| Enemy decisions                  | `enemy-ai.js`, `tactics.js`                                     | Ordinary behavior, coordinated teams and attack limits                 |
| Specialist enemies and terrain   | `battlefield.js`                                                | Spider beams, mortar salvos, MagnaGuard counters, footing and conduits |
| Bosses and set pieces            | `bosses.js`, `boss-arenas.js`, `showcase.js`                    | Boss patterns, interactive arenas and bespoke routes                   |
| Ground rendering                 | `arena-view.js`, `hero-renderer.js`, `character-art.js`         | Scene composition, animated characters and silhouettes                 |
| Presentation                     | `presentation.js`, `scenery.js`, `battle-overlay.js`            | Feedback, materials, cached surfaces and HUD overlays                  |
| Field continuity                 | `campaign-memory.js`                                            | Previous choices, follow-up reports and local deployment support       |
| Training                         | `training.js`, `training-content.js`                            | Safe drills, optional first steps and stage-specific instructions      |
| Operations and resources         | `operations-content.js`, `operation-progress.js`, `strategy.js` | Stage checkpoints, logistics, survivors and irreversible choices       |
| Assets and image UI              | `portraits.js`, `location-art.js`, `image-ui.js`                | Source selection, galleries, zoom and local fallbacks                  |
| Journal and navigation           | `app.js`                                                        | Tabs, Holocron, permanent records and consequences                     |
| Timing and input                 | `game-feel.js`, `bindings.js`, `interactions.js`                | Fixed-step support, input buffers, bindings and contextual use         |

## State and saves

Encounter state is temporary. Campaign progress stores only validated outcomes, choices, upgrades, operation checkpoints and records. Never serialize a live arena: it contains references between units and temporary render state.

`save-store.js` writes the main record and its latest backup. `cleanProgress` in `campaign.js` validates imported or loaded records. Every difficulty has `unlimitedLives: true`; serialized `resolve` uses a positive finite sentinel for compatibility with existing availability checks. UI text comes from the difficulty helpers, not that sentinel. No JSON save contains Infinity.

F is an interaction lock. Q, guard and movement must not bypass it. Some routes require a bespoke traversal action; Maul's skybridge vault is handled explicitly rather than granting every character a dash.

Keep canon and Plagueis's What If resources and consequences separate. A retry cannot revive a named casualty or award the same completed mission twice.

## Drawing and performance

The arena uses a 900×560 logical canvas. Rendering scales to device pixels; the simulation remains fixed-rate. Drawing must not change gameplay. Static scenery is cached; adaptive quality reduces optional effects when rendering becomes expensive. The main UI is designed for laptops rather than a phone-first flow.

Downloaded assets remain local and their source manifests record provenance. Community card illustrations use CSS framing; the full source remains available in the viewer.

## Useful extension points

A new mission usually needs content in `campaign.js`, an existing or new layout in `world.js`, and a briefing. Add a simulation subsystem only when its behavior is actually new. A new enemy should have a clear cue, a counter, a field-guide entry and a way to practise against it.

`campaign-ui.js` and `arena.js` remain the orchestration layers. Prefer extracting a coherent subsystem over introducing another large conditional block there.

## Main 3D mode

`index.html` presents the mode, character and difficulty flow, then opens the mixed-mode campaign briefing in `classic.html`. `campaign-ui.js` sends only explicitly mapped chapters/routes to `geonosis.html?chapter=…`. Those deployments share the existing chronicle, while `geonosis.html` without a chapter remains a separate practice simulator using `outer-rim-3d-record`. `geonosis-world.js` owns the renderer, static terrain, cover, relays and uplink; `geonosis-actors.js` creates and poses procedural character rigs; `geonosis.js` coordinates camera/input, combat, objectives and temporary mission state. `geonosis.css` styles only the standalone page.

Three.js r180 is vendored under `vendor/three` with its MIT licence. There is no CDN request or build step. Static colliders are tagged by mission so invisible objectives cannot block movement. Camera and projectile raycasts filter hidden scene branches. Actor resources and transient effects are disposed on restart; static scene resources persist for the lifetime of the page.

Standalone simulator and Freeplay deployments have independent outcome loops. Authored story deployments go through the leased chronicle bridge so defeats, rewards and permanent consequences are recorded exactly once. It currently uses variable frame timing with a capped simulation step; pause stops mission time and clears held inputs. Hardware-specific performance and combat balancing still need player feedback.

`frontlines-content.js` defines twenty simulator theatres; authored story deployments are configured separately in `frontlines-campaign.js`. `frontlines-environment.js` adds biome landmarks and cover, while `frontlines-enemies.js` owns enemy silhouettes and combat stats. `geonosis.js` coordinates the four objective loops, shield damage, spider telegraphs, mission-specific colliders and jump limits. New theatres must supply an id, biome, palette, enemy pool and mission type; do not add canon deaths to these replayable operations.

`frontlines-primitives.js` contains shared Three.js geometry helpers, keeping environment dressing and actor construction independent of the world bootstrap. Reinforcement arrivals are adjusted away from cover to avoid trapped units. Force jumps reset only on landing, with a two-jump limit for Force users and one for Rex.

## Art and elevated terrain

`frontlines-models.js` owns rounded/outlined model parts, procedural worn surfaces and hero construction. Rigid details are consolidated by material within each animated joint to reduce draw calls without flattening the skeleton. Actors own their generated textures; replacement disposes these along with materials and geometry. `frontlines-enemies.js` builds recognizable mechanical rigs, while `geonosis-actors.js` poses biped, spider and droideka rigs separately.

`frontlines-detail.js` adds noninteractive biome detail. `frontlines-terrain.js` defines the union of walkable platform rectangles on Kamino and Cato Neimoidia, draws corresponding decks, and supplies `floorAt`. Surface queries check the union at seams so connected platforms remain traversable. Player gravity lands on valid deck surfaces or low cover, permits double-jump recovery and ends a mission below the fall threshold. Walking off a ledge consumes the ground jump. Normal enemy movement avoids unsupported edges and uses cached reverse breadth-first navigation fields; Force knockback can bypass that edge avoidance and trigger an enemy fall. Ocean waves and rain animate only while the scene is active. Decorative ocean geometry does not participate in combat raycasts.

The navigation cue uses objective bearings independently of projected world markers, so extraction behind the camera stays discoverable. Jump input has a short landing buffer and ledge grace; releasing Space cuts upward velocity. These helpers preserve the Force users' two-jump limit, Rex's single jump and F interaction locking. Combat notices distinguish shield hits and kills; the damage indicator uses the source bearing, and recoil decays back to the player's selected pitch rather than permanently shifting aim.

## Hero profiles, atmosphere and hazards

`frontlines-heroes.js` owns all nine 3D hero profiles: weapon class, swing rate, damage, movement, ability cost/cooldown and gas filtration. The roster is rendered from those profiles. Hero models in `frontlines-models.js` use distinct clothing, markings, hair/headdress and weapons; Ahsoka's striped curved tails retain vertex colours during rigid-mesh consolidation. Her crossing spends ability energy and consumes at least the first jump. Obi-Wan's ward improves frontal defence without protecting against hazards.

`frontlines-atmosphere.js` creates a non-colliding sky and theatre-specific architecture, plus a small reflection scene processed by Three.js PMREM. Reflection generation helpers are disposed after the environment texture is captured. `frontlines-hazards.js` owns a separate resettable simulation clock, warning rings, active windows and periodic damage. Warnings precede damage; gas/spores affect biological players with profile-based filtration, while ion/lightning also affect droids. Hazards receive damage callbacks and never access campaign saves. They advance only during active play.

Rocket troopers use a committed ground target and delayed area impact. STAPs use a flying flag to cross unsupported ground, with elevated projectile hit volumes; ground droids continue to use safe bridge routes.

## Mixed-mode chronicle bridge

`frontlines-campaign.js` maps twenty existing chapter/route combinations to 3D. Unmapped chapters and alternate approaches retain their original engines. `campaign-ui.js` labels the selected mode and redirects before constructing a 2D simulation. The 3D page validates chapter availability, fixes its hero/theatre/objectives to the authored mapping and writes the existing `pendingRun` only when Deploy is pressed.

The bridge uses `recordVictory`, `recordDefeat`, `cleanProgress` and `storeChronicle`, preserving rewards, order, finite/Story life rules, route reports and lore consequences. A per-deployment lease rejects stale results after another tab changes the campaign. Reload recovery records a pending attempt once; restart settles the active attempt before opening another. Cleared chapters are locked and cannot award duplicate rewards. Story deployment requires a writable save because its cross-page outcome must persist. No simulator completion is promoted to a campaign victory.

`frontlines-planets.js` builds dedicated planet identities, keeping hard geometry separate from soft vegetation so decorative leaves do not block camera/combat rays. Felucia has its own dense layered vegetation and log cover; other planets use distinct rock, crystal, tree, bridge and architectural forms. New species-specific models and abilities remain in the actor/model modules. Plagueis's mapped chapters and supply settlement use the existing What If universe account.

## Freeplay sessions

`freeplay.html` and `freeplay.js` enumerate the existing chapter catalog, including routes, through `freeplayURL`. 3D requests use `practiceChapter`, which shares authored mission configuration but bypasses story leases and chronicle writes. Other engines use `classic.html?freeplay=...` and a disposable in-memory progress object seeded with the required preceding chapters. `campaign-ui.js` bypasses chronicle loading and saving in this mode, while multi-stage operation checkpoints remain local to the current session. Preferences are still shared.

## Entry flow and playable layouts

`index.html` and `start.js` handle mode → character → difficulty. A new chronicle is written only when Play is selected; continuing preserves its current difficulty and permanent progress. `campaign-ui.js` leads with the next main chapter and puts the older management interface behind an explicit tools toggle. Freeplay selects a mission/route first, then its own combat difficulty, without touching the chronicle.

`frontlines-layout.js` owns each planet's spawn, extraction, objective sites, collision walls, cover and platform footprint. World geometry, terrain queries, actors, enemy arrivals and objective checks all consume these coordinates. Distant scenery stays in `frontlines-planets.js`. Freeplay URLs carry a seed; layout variation uses a local deterministic generator. Story uses seed zero. `frontlines-map.js` draws the terrain footprint and current objective sites; `frontlines-ground.js` paints biome-specific local surface tiles.

Hero models expose a waist-centred `flipPivot` separate from the collision root. The second jump rotates that pivot for 0.48 seconds and resets on landing/restart. Saber guard requires an actual blade, a frontal hit and energy; a brief window on right-click adds timed parry rewards. Ordinary and timed bolt returns follow the reticle, while interaction and environmental damage bypass guarding.

## Theatre landmarks, enemy variants and Plo Koon

The [map upgrade ledger](map-upgrades.md) records the two landmarks and visual treatment for every theatre. `frontlines-features.js` places controls away from colliders, objectives and solid overhead geometry. `frontlines-landmarks.js` supplies theatre-specific models. Opening a shutter disables only its gate collider; the rest of the wall remains. Optional bridges add/remove terrain surfaces and invalidate navigation and tactical-map caches. Retry restores the closed state. `frontlines-volcano.js` owns Mustafar's lava shader, refinery skyline, distant moving skiffs and embers; its terrain kill height is above the lava surface.

`frontlines-variants.js` supplies eight additional enemy profiles, equipment and interruptible special behaviours. Units retain a base rig kind and a separate variant id so droideka rolling/shields and other existing animation paths keep working. The controller supplies shared projectile, damage, collision and movement operations. Support auras expire; repair beams respect each recipient's difficulty-scaled maximum vitality.

`plo-content.js` contains Plo Koon's hero definition and nine authored chapters, plus Obi-Wan's Mustafar finale. Plo's new strategy loadout, disciplines, techniques, training drills, portrait and Holocron entry use the existing systems. In 2D, shelter and rally support nearby allies; in 3D, a stationary Force dome absorbs ordinary attacks inside its radius and can protect an evacuation beacon. It does not prevent environmental damage or falls. The final patrol permanently records Plo's established Order 66 death. New content is added without resetting existing chronicles.

## 3D combat and worlds

`geonosis.js` owns the active 3D encounter. `frontlines-campaign.js` maps authored story chapters into 3D and handles campaign leases; `frontlines-difficulty.js` defines the independent 3D health and damage presets.

- `frontlines-layout.js` defines walkable topology, deployment points and seeded Freeplay variants. `frontlines-terrain.js` builds those surfaces and provides the same floor query used by movement and navigation.
- `frontlines-planets.js` and `frontlines-scenery.js` build planet identities; `frontlines-architecture.js` builds distinct solid barrier facades. Scenery added inside a playable lane needs a matching collider and clear objective approaches.
- `frontlines-features.js` owns interactions. `frontlines-landmarks.js` decorates their two authored landmarks per planet.
- `frontlines-clones.js` contains the ten Republic enemy configurations, articulated models and specialist tactics. `frontlines-variants.js` dispatches variant behavior; `frontlines-enemies.js` constructs enemy rigs.
- `frontlines-grievous.js` builds and animates Grievous’s four independent saber arms. `grievous-content.js` contains his story and canonical ending.

Keep the scene root at the identity transform: gameplay coordinates, terrain queries and camera placement share that space. Three.js `scene.add(object)` returns the scene, so set light transforms on the light itself.

## Frontier battles and reinforcement ownership

`frontier-content.js` contains the three additional world definitions, three hero profiles and their story arcs. `frontier-art.js` dresses their articulated rigs before rigid meshes are consolidated. Jango’s chapters are labelled pre-war in content and menus; Savage’s established death is recorded through the campaign consequence system.

`frontlines-reinforcements.js` owns difficulty population budgets, separated arrival selection, queued wind-ups, patrol timing and objective response groups. It consumes validated arrival points and live hostile counts from the encounter. Tutorials and named bosses bypass the director. Mission completion considers pending arrivals for elimination encounters and wave defence, so a temporary gap between groups cannot finish a mission early.

`frontier-battlefield.js` owns elevated platforms, service lifts, solid destructible props, terrain terminals, air traffic, freight movement, tunnel sections, fighter launches and support fire. Platforms retain vertical collision bounds. Lift travel updates the actor and pad together; a held F cannot immediately trigger a return trip. Nearby following squadmates transfer to the destination gallery and avoid stepping off its edges. The tactical map excludes overhead geometry from its ground obstacle fill.

The battlefield’s visible collision meshes join the existing raycast set. Destroying a prop disables both its movement collider and raycast geometry, including child meshes. Optional props reserve objective space and avoid narrow passages. Field challenges resume in the same encounter: success suppresses reinforcements, failure raises an alarm, and captured terrain terminals additionally activate support. Support uses normal friendly projectiles, so scenery can intercept it.

### Combat and mission presentation

- `battle-accuracy.js` intersects vertical actor capsules and shield volumes for swept blaster collision.
- `battle-objectives.js` owns the three frontier theatres' final stages and console order, without changing campaign saves.
- `battle-atmosphere.js` owns decorative traffic and event-driven radio captions; it does not deal damage or obstruct movement.
- `hangar-presentation.js` adds flat deck markings, wall signs and local bay lights without adding movement colliders.
- `geonosis.js` captures in-memory checkpoint data after stage changes. Sortie, terrain-prop, reinforcement and objective controllers expose snapshot/restore methods. Campaign life accounting still goes through `finishStory` and `beginStory`; checkpoint retries cannot bypass it.

### Player preferences and recovery

- `battle-checkpoint-store.js` validates versioned browser checkpoint records and matches context before restoring them. The campaign carries a stable `campaignId`; normalisation preserves it and new chronicles generate a new one. Legacy stories acquire an ID when loaded for 3D deployment.
- `battle-controls.js` maps physical keys to existing gameplay action codes, prevents duplicate bindings through swaps, and refreshes hints from their original wording. Key capture runs before gameplay input and reserves Escape for cancellation or pause.
- `battle-preferences.js` validates saved graphics and mouse settings. Storage failures retain working defaults and in-memory settings.
- `battle-waypoints.js` projects destinations onto the visible viewport or its inset edge. The coordinator prioritises the next destination and labels floor changes.
- `battle-debrief.js` renders the final report as text and a definition list. Player-fired bolts carry an explicit tag so allied fire and ability damage cannot inflate accuracy.

## Character and authored encounter systems

- `character-skin.js` batches original actor geometry into skinned meshes; `character-motion.js` layers torso, gait and impact motion onto the existing pose API.
- `saber-combat.js` owns strike definitions, posture, directional parries and staff guard breaks. `geonosis.js` resolves their actual damage and collision.
- `foundry-content.js` fixes Furnace Nine’s footprint. `foundry-mission.js` owns its ordered stages, physical doors/presses/bridge and checkpoint state. `foundry-presentation.js` supplies its original scenery and molten-metal shader.
- `battle-coordination.js` coordinates escorts, while `deployment-transports.js` visualizes safe outdoor arrivals. `battle-direction.js` owns cinematic banners and camera feedback.
- `frontlines-tactics.js` bounds cover time. The inactivity recovery in `geonosis.js` retains existing enemy identities and health rather than awarding kills or replacing units.

`fleet-models.js` builds the shared original Republic gunship used by foundry extraction and reinforcement transports. Its fixed geometry is merged by material to limit draw calls. Actor gait state lives on the actor and advances with distance travelled; input buffering and authoritative damage remain in `geonosis.js`. Presentation impact timing is bounded and reset on deployment.

## Battle craft and art workflow

- `battle-targeting.js` owns optional duel focus, rear-threat indicators and swept camera clearance. Gameplay retains authoritative movement, attack aim and collision.
- `enemy-reactions.js` classifies visible reactions and ordinary infantry limb damage. Health, shield and guard resolution happen before it is called; restored checkpoints retain impairment data.
- `foundry-support.js` owns optional preparation, a rescued non-hostile trooper, support HUD and saved outcomes. `foundry-mission.js` applies those choices to the guardian encounter.
- `battle-checkpoint-safety.js` selects supported retry positions and centralizes the displayed retry policy. `battle-checkpoint-store.js` validates persisted state.
- `character-art-contract.js` is the shared workshop/runtime validator. `character-art-bake.js` exports named clips from the original pose system. `character-assets.js` loads manifest entries, shares validated templates and owns clip blending; actor disposal releases instances without disposing shared resources still in use.
- `art-studio.html` is a developer workshop, separate from Story and Freeplay. The authoring contract is in `docs/character-art.md`. Third-party glTF helpers are vendored locally under `vendor/three/addons/` with the existing Three.js MIT licence.

## Living battlefields

`frontlines-life.js` owns non-combatant state, supported navigation, threat memory and optional assistance. `frontlines-wildlife.js` supplies habitat profiles and original fauna rigs. Combat reports noise at shot origins and destructible props. NPCs deliberately stay outside aim/camera collision geometry; their movement colliders follow their positions. Shelter scoring checks occlusion rather than just proximity to a wall. Clearing a route invalidates cached navigation periodically, and every movement step still checks current geometry.

`battlefield-aftermath.js` owns at most 72 cosmetic records and eight smoke emitters in a single point cloud. Batched wreckage cannot obstruct movement or aiming. Checkpoints store bounded descriptors, not scene objects. `enemy-readability.js` attaches role cues to existing weapon transforms; it does not alter damage or attack timing. `breach-methods.js` defines costs and consequences; `frontlines-sortie.js` owns the physical shutter and delegates slicing to the shared field challenge.

`squad-operation-content.js` holds lightweight operation definitions, usable by Freeplay without loading Three.js. `squad-operations.js` owns stages, defenders, rescue actors and extraction on nine existing planets. It replaces the regular objective director only for eligible Republic heroes, outside tutorials and boss finales. Rescuing transfers the actual actor into `frontlines-squad.js`; the operation must not dispose transferred actors. The squad owns their combat and cleanup. Checkpoints persist recruitment, the expanded squad, stage timers and tagged defenders. Restoring a stage must reuse its saved defenders rather than spawning a second wave.

`mission-ending.js` is presentation after settlement. Campaign results commit exactly once in `finish`, before the skippable scene. Nearby survivors move only over supported, unobstructed ground. Republic gunships appear outdoors; Separatist players receive an original shuttle; indoor missions begin with a secured-position view. After boarding, a separate orbital scene from `createOrbitalView` shows the craft leaving the planet. The ending renderer takes precedence only while its exterior scene is active. Enter, Escape or Space skips without settling the mission again.

`squad-operation-finales.js` implements escort, demolition and shield-network finales separately from the four-stage director. Escort actors join the hostile projectile target list and enemy ally-target selection, but are not squad members: the finale owns their animation and cleanup. Friendly bolts never target them. Rescue recruits transfer ownership into the squad, retaining their clone variant so checkpoint restoration and role effects agree. `operationLeader` tags the network commander in enemy checkpoints; restoring a finale must bind to that saved actor instead of spawning a replacement. Timed escapes run only while the battle is playing, and failure returns before extraction can settle a victory. Finale props are holograms or low planted charges and never add invisible collision boxes.

`mission-arrival.js` owns a separate orbital scene and a temporary ground transport. Its procedural textures are local, seeded by planet ID. During the opening, `geonosis.update` advances only scenery presentation and the arrival camera: combat, objectives and elapsed mission time remain frozen. Skip and completion share one cleanup path restoring unit visibility and controls. Story sorties hide their old insertion transport during this scene and continue at the secure-approach stage. Pausing hides the cinematic UI so pause controls remain available. Checkpoint retries and tutorials bypass this presentation; Furnace Nine keeps its own director.

`createOperationFinale` delegates artillery, prisms and train brakes to `squad-operation-setpieces.js`. Artillery uses `aimPoint` and line of sight, with delayed impacts and a reload; tagged armor survives checkpoints without spawning duplicates. Crystal bodies have matching movement and shot collision, while sockets and targeting rings are holograms. F-edge state prevents a held key rotating a prism repeatedly. Nearby puzzle controls take priority over overlapping rescue prompts. `frontier-battlefield.advance` updates scenery independently of objective interactions, including saved train distance and brake-controlled speed; `update` retains lift and terminal input.


## Shared mission cinematics

`objective-signals.js` applies the same ready/locked/complete colours to regular relays, squad consoles and Furnace Nine controls. Signal materials are independent so changing one marker cannot recolour another. Completed markers remain visible; their flash is presentation state and does not affect mission progression.

`mission-moments.js` observes semantic mission changes, snapshots the camera and plays at most seven short inserts per deployment. Its update runs before combat simulation; effect damage also stops while a cutaway is active. Skip and completion restore the camera and clear held inputs. Pause hides the cinematic panel. The director neither awards results nor writes checkpoints. `battle-direction.operation` displays the current mission stages, while Furnace Nine retains its own stage labels.

`battle-objectives.js` provides ordered relays and final authorization for regular missions, plus final transmissions after defence or elimination. Primary encounter readiness is separate from final-stage completion to avoid circular extraction requirements. Trigger state and partial progress use the existing objective checkpoint fields; restoring a triggered stage must not schedule its reinforcement group twice.

`legacy-mission-cinema.js` supplies canvas arrival/departure presentation for `ArenaView` and campaign reports. Arrival frames run before simulation, while practice bypasses them. `finishBattle` settles results before departure, and its completion callback only opens the existing report. Freeplay bypasses campaign-entry restrictions without relaxing Story unlocks or writing a campaign save.

## Fleet hubs, story branches and player saves

`index.html` and `hub.html` host `hub.js`; its station panels handle deployment and player management. `hub-world.js` owns the two interiors, movement, scenery collision, non-interactive crew and transport motion. Follow-camera bounds keep the lens inside the hull at the rear transfer bay and side walls. `homecoming-poses.js` supplies return gestures. Dialogs freeze walking; movement can interrupt a return pose.

`fleet-state.js` owns the fleet save separately from the original chronicle. The active `story` aliases `stories[side]`; `switchFleetSide` must be used instead of directly assigning a faction. The routes contain twenty perspectives per side, covering each hero once. The dark dossier marks pre-war and What If prologues as separate continuities. Both branches retain their own progress and difficulty; legacy lives fields normalize to null. Existing Republic progress is clamped to the revised route length without discarding earned credits or upgrades.

A launch stores a unique pending deployment ID, route, faction and resume URL. Outcomes advance only the matching branch/step, clear the pending record once, then return to ship. Checkpoints include the fleet nonce, so a fresh attempt cannot inherit another attempt’s checkpoint. Revision checks reject stale fleet writes. Unfinished deployments record a failed attempt without clearing completed progress. Retries require the original settled failure and issue a fresh nonce; all difficulties permit retries. Ordinary encounter checkpoints retain their existing policy.

`player-saves.js` manages up to six named local players. Existing working saves are adopted as Player 1. Switching players first snapshots the current `outer-rim-*` game records, then restores the chosen snapshot; a failed storage write rolls back the working records. The registry is excluded from its own snapshots. Fleet autosaves still use the existing keys. The player menu captures the current working save before showing its metadata. A per-page player identity guards fleet, chronicle and checkpoint writes and battle settlement, preventing an old tab from overwriting a newly selected player’s save. Profile switching reloads the page so in-memory game objects cannot leak between players.

`crew-roster.js` and `ship-crew-models.js` supply background crew definitions and rigs. There is no chat UI, provider adapter, crew password or AI endpoint. `server.js` exposes `/online-socket` for online matches and a small `/api/health` endpoint in addition to static files, with the retired GET-only crew path kept as a health alias for existing Render checks. `game-host.js` pings it every five minutes while the page runs; it cannot promise uptime after a tab is closed or suspended.

`mission-hud.js` times objective and stage notices. Health, Force and the ability timer share the persistent telemetry panel; the lightsaber stance box is no longer created. `portraits.js` remains the sourced-portrait lookup.

`temple-content.js` supplies Yoda’s metadata, Force Heal, arc and layout. His camera and projectile capsule follow the small rig. `jedi-temple.js` owns archive shelves, columns and skyline. Geometry records movement bounds before batching; lights and distant scenery remain presentation-only.

## Hunters and witches expansion

`hunters-witches-content.js` defines Talzin/Embo profiles, campaign metadata, four-part arcs and two map layouts. `hunters-witches-models.js` dresses their shared humanoid rigs; Embo’s hat stays dynamic and outside the skin batches so it can be thrown and moved into a guarding pose. `hunters-witches-worlds.js` builds the distinct sanctuary and farmstead scenery, registering collision before batching and reserving objective approaches. Their authored layouts deliberately ignore random mirroring so scenery and route geometry agree.

`geonosis.js` owns spell projectiles, the spirit field, hat flight and damage gates. Snare damage checks solid line of sight and vertical separation; bosses are damaged without repeated stun refresh. Hat defence requires aiming, an available hat, energy and no F interaction. The existing thrown-effect loop restores hidden equipment on return; reset also restores it. The two fleet chapters append to the existing dark route, so an older completed nine-chapter save naturally continues at Talzin.

## Imperial archive and fleet route migration

`vader-content.js` registers Vader’s profile, four missions and the authored fortress layout. `vader-model.js` supplies his original helmet, mask, armour, chest controls and cape. `vader-world.js` builds the split citadel, open courtyard and lava beneath a connected deck footprint. The authored map is not mirrored; its scenery and collision share the same coordinates.

The dark fleet dossier visits each operative on a distinct map, from Plagueis’s separate What If prologue to Vader’s later Imperial operation. It is an anthology of dated perspectives, not one allied squad or a claim that Vader fought in the Clone Wars. Deck version 3 stores `completedHeroes` per branch. Older step-based records infer those heroes from their original route before selecting the first unfinished entry. Completion skips previously cleared heroes and pays once; an in-flight old-route mission can still settle after migration. Reset clears this list alongside the branch’s progress.

Vader’s choke checks a forward cone, range and solid line of sight. Ordinary ground enemies rise briefly and return to their original height; bosses take damage without suspension or refreshed stagger. Interaction locking, pause and the shared cooldown/resource HUD remain authoritative. Choke is transient encounter state; saved checkpoints restore enemies through the normal safe-ground policy.

`createMissionHUD` also owns the `battle-messages` corner stack. Existing prompt, hazard, target, boss, objective, stage, tutorial and foundry-support elements are reparented there once; encounter controllers keep their existing IDs and update APIs. CSS constrains these notices to a small top-right column instead of independently positioned centre overlays. The redundant navigation text and distant shutter instruction are suppressed. Near-objective F instructions remain available in the corner, and the health/Force/ability panel stays bottom-left. The hub interaction hint follows the same corner placement. Laptop browser review covered 1366×768 and 1440×900, notice bounds and timer expiry; syntax, formatting and whitespace checks passed.

A failed field minigame halves current health directly, bypassing damage scaling and defensive abilities, and queues a nearby alarm wave: 8/10/12/16 infantry on easy/medium/hard/nightmare. `failureAmbush` prioritizes warned arrivals around supported ground near the player, with a temporary ceiling of twice the normal enemy cap. It can deliver a penalty wave in encounters whose routine reinforcement director is disabled; it never substitutes boss enemies for infantry or enables ordinary patrols in those encounters. Ambush queue entries survive the existing checkpoint snapshot/restore path. Escape/Return is an unfinished objective rather than a failure; optional tutorial challenges remain safe. The field challenge introduction states the penalty before starting.

## Squad casualties and timed interactions

`interaction-prompt.js` formats finite F interactions with their actual remaining seconds and percentage. Encounter controllers use it for door, relay, support, extraction, authorization and set-piece holds. `mission-hud.js` mirrors that progress into a persistent corner bar, independent of transient objective notices. Revival takes input priority over an overlapping console, without stopping mission clocks.

`squad-casualties.js` owns difficulty profiles and the shrinking, coloured world ring/countdown for downed allies. `frontlines-squad.js` owns the five-second rescue deadline, held revival, interruption, permanent losses and scaled combat. Starting a revival pauses the deadline only while F remains held in range and line of sight. Expiration or falling out of the map makes the ally permanently unavailable in that deployment. The foundry rescue adds an actual medic to the squad; its old remote-healing proxy can no longer resurrect casualties.

Squad checkpoint descriptors include stable IDs, death state and remaining rescue time. `recordBattleSquadLoss` appends a tombstone to the matching checkpoint without rewinding the battle or replacing its saved position. Restoring that checkpoint cannot bring a recorded casualty back. A full restart from the beginning is a new attempt; its previous checkpoint and casualty ledger are cleared. Player-slot and fleet-context guards remain in force.

`battle-controls.js` formats only supported actions and tolerates retired keys. The old Furnace Guardian Q instruction previously tried to format a removed binding, throwing from the animation frame before the next frame could be scheduled. The guardian hint now describes the light-combo and coolant counters.

Death reports offer **Retry level** and **Back to ship**. Fleet retries go through `retryFleetMission`: validate the settled result’s nonce, check that no other deployment is pending and that campaign lives remain, launch the same chapter/route/difficulty with a fresh nonce, then save before navigating directly into the level. A retry does not settle another defeat or award rewards; the next outcome settles its own attempt. Finite-life game-over rules still apply. Standalone and individual-character retries keep their existing checkpoint policy. Both 3D and legacy fleet reports use the shared retry function.

## Tarfful

`tarfful-content.js` registers the Republic-allied bowcaster profile and four original wartime relief missions. `tarfful-model.js` dresses the humanoid rig with a larger silhouette, a local fur texture, braids, a harness, armour and bowcaster limbs. His portrait is original vector art. The Kashyyyk fleet chapter appends to the Republic route; the legacy light-route snapshot remains seven chapters for step-based save migration. Existing completed stories continue without resetting their credits, equipment or dark branch.

The six-second roar in `geonosis.js` modifies Tarfful’s own shots and non-environmental incoming weapon damage, and the squad’s fire callback boosts shots originating within 12 metres. Its short flinch checks range and static line of sight, excludes bosses and cannot activate during an F interaction. Combat time, rather than wall time, expires it; reset clears it. `combat-presentation.js` keeps both the cooldown and active-duration text in the existing bottom-left ability panel. Republic squad operations include Tarfful, preserving their existing rescue and permanent-casualty rules.

## Persistent encounter health

`encounter-health.js` selects living objective bosses, boss actors, operation commanders and the active squad-operation escort. `geonosis.js` passes current encounter state to its presentation-only panel every frame, including while paused. Health does not depend on aim, range, line of sight or transient notice timers. Rows use actor identity so multiple bosses can coexist and replaced actors cannot leave stale bars after a restart or checkpoint restore. The panel hides outside active encounters; boss attack hints retain their compact corner notice behavior.


## Freeplay library and camera comfort

`freeplay.js` filters each chapter's resolved routes using `chapterPresentation`, so a 3D filter cannot launch a 2D alternate route. Search covers hero, location, briefing, objective and route text with word-based, accent-insensitive matching. The library URL retains hero/search/type/favourites filters, while seeds and difficulty remain owned by the existing launch dialog. Tarfful is eligible for the same squad-operation cards as the other Republic heroes.

`freeplay-library.js` validates the versioned `outer-rim-freeplay-favourites-v1` record against current chapter and squad-operation IDs. The existing player-slot snapshot captures it automatically. Writes check the active player session and only update the UI after storage succeeds. Favourites never enter campaign outcome or reward data.

`battle-preferences.js` adds an optional boolean `reduceMotion` to the existing preference record. Missing or malformed choices inherit the system setting. The pause checkbox feeds a live callback to `battle-direction.js`, suppressing both new and pending shake. `geonosis.js` uses the same preference for sprint FOV; aiming zoom, recoil, cinematic skip controls, hit-stop timing and simulation rules retain their existing behavior.


## Rescue training and mission-critical readouts

`squad-rescue-hud.js` observes squad state without advancing casualty clocks. It sorts casualties by remaining rescue time, then distance, and shows at most two detailed rows in the corner notice stack. Its count announcement changes only when the number down changes; per-frame countdowns are outside the live region. Revival progress replaces the deadline bar while the squad controller pauses that casualty's bleedout. Dead/revived actors and ended deployments clear the panel.

The existing encounter-health panel also accepts a separate defence descriptor for visible uplinks. `geonosis.js` copies authoritative integrity into that descriptor; the UI cannot damage or repair the objective. Integrity, critical state and repair hints update while playing or paused, independently of transient objective text. Boss and escort entries retain their existing behavior.

The seventh tutorial lesson appends to the existing six indices, preserving saved lesson records. It uses one held-position squadmate and an explicitly empty hostile roster. An in-range, unobstructed F interaction starts the casualty; ordinary `frontlines-squad.js` damage, deadlines, interruptions and revival rules then apply. A successful revival completes the lesson; an expired deadline offers unlimited training retries. Tutorial casualties cannot enter persisted squad-loss records. The readout is shared with normal deployments, and the redundant squad summary is hidden only in this rescue drill.


## Native wildlife additions

`wildlife-content.js` defines three additive populations: Ryloth blurrgs, Naboo peko-pekos and Kashyyyk wyyyschokk hatchlings. `habitat-wildlife.js` builds their original articulated rigs and owns grazing/head, tail, bounding, pecking, wing and eight-leg animations. It does not apply damage, award supplies or write saves.

`frontlines-life.js` appends at most three new animals after the original nine ambient actors. This preserves existing positional checkpoint indices and stays within the existing twelve-record validator limit. Old shorter snapshots leave the additional animals at their deterministic defaults. Their collider descriptors are disabled and never registered as movement obstacles; all rig parts also exclude movement/combat collision. Existing populations and their rescue interactions remain intact.

Placement reserves objective space and tests both footprint clearance and a short local escape corridor. The additions use a separate footprint-aware navigation cache, cleared alongside the existing cache as scenery changes. If a coarse route cannot leave a small refuge, a supported local escape point replaces it. Same-species animals forage together. Animation advances only through the ordinary active-play ambient update, and reset reuses the existing rigs rather than creating new meshes or materials.

Utapau adds young varactyls through the original `habitat-wildlife.js` builder, with articulated necks, feathered tails and four-leg bounding. The six original Utapau ambient residents keep their checkpoint indices; the new animals are appended without collision or rescue rewards.

`habitat-fauna-expansion.js` adds three more original procedural species on Felucia, Rodia and Ilum. The existing habitat builder delegates only those species to the new rig module, retaining the first three species unchanged. Sporewings flutter and rise when startled; bog hoppers leap with articulated hind legs and breathing throat pouches; frost burrowers skitter on six legs beneath crystal spines. They use the same bounded population, footprint-aware navigation, disabled colliders, checkpoint order and reset contract.


## Crew briefings, tactical awareness and squad debrief

The four existing ship crew offer optional, non-AI deck briefings. `crew-briefings.js` supplies side-specific assignment and life-aboard topics, with a mission-state summary for pending deployments, setbacks and completed routes. `hub-world.js` handles proximity and visual markers; `hub.js` owns the accessible F-opened dialog and a keyboard-accessible crew directory in Controls / help. Conversations do not modify fleet or campaign records, and the opposing deck remains explicitly a simulator.

The expanded M tactical map overlays only visible, living squad members. Downed allies use outlined orange markers; ready squadmates use violet. `tactical-intel.js` filters invalid or hidden actors, and `frontlines-map.js` retains the existing hazard warnings, objectives, grid, north indicator and legend without modifying pathfinding or revealing hostile positions. The normal combat HUD stays uncluttered.

`battle-debrief-summary.js` derives a mission-end squad roster from existing live squad state. The report distinguishes ready, downed and lost members without settling casualties or writing saves. Existing debrief statistics, commendations and mission consequences remain unchanged.


## Required objective guidance and timed interactions

`objective-beacon.js` owns the non-colliding blue octahedron and required-target selection. `geonosis.js` supplies only currently available required targets, including stage directors, live commanders, required route lifts, final authorization and extraction. `squad-operations.target(false)` bypasses nearby optional recruits while retaining the actual escort actor as a required finale target. The diamond follows the actor each frame, freezes on pause, and disables depth testing only beyond fifteen metres from the player. The projected directional caption remains visible nearby and while facing the target, with space reserved for top-centre readouts.

`mission-hud.js` places the interaction bar directly under the HUD rather than inside the fading corner stack. It observes the authoritative logical Interact key, active-play state and existing `holdPrompt` countdown; it cannot advance an interaction. The bar hides on release, pause, challenges and cinematics, and sits below any active encounter-health bars.

`slicing-circuit.js` generates bounded, seeded, guaranteed-solvable multi-turn conduit paths with decoy tiles. Signal tracing detects loops and requires matching input/output ports. `field-challenges.js` renders and controls the layered puzzle, chooses rules from the current 3D difficulty (or gentler tutorial rules), penalises broken submissions and retains the existing success/failure/abort callbacks. Canvas sizing preserves its coordinate aspect ratio at laptop heights so mouse hitboxes agree with the visible tiles.

## First-shot ambient evacuation

The shared `fireBolt` path calls `ambient.gunfire` at an actual shot's origin. Its first call sends every visible ambient actor onto a supported escape route, including distant actors that would not hear the ordinary local noise radius. Optional assistance stops during evacuation; squads, captives and required escorts are outside this population. Repeated shots do not restart or reverse departures. Actors retire after reaching safe refuge, with bounded stuck/escape time so they cannot accumulate indefinitely in blocked corners. Existing actor checkpoint descriptors carry optional evacuation flags and origin; older records remain valid. Reset restores the original populations for a fresh attempt.


## Thirty-character Clone Wars archive

`cw-*.js` records own the ten new characters’ profiles, briefings, local operations, dedicated theatre layouts and fixed-fate endings. `clone-wars-roster.js` derives the existing profile, campaign, layout and fleet interfaces from those records. Fleet assignments append after legacy migration snapshots; completed-character records and save keys remain valid. The complete roster has fifteen perspectives per side and 120 main chapters.

`clone-wars-models.js` replaces default faces/costumes while preserving the animated joints, weapon attachments and owned-resource lifecycle. New species details remain part of the procedural rigs. `clone-wars-worlds.js` builds ten authored scenery identities, registers segmented colliders before batching and reserves objective lanes. New authored layouts disable seed mirroring so their hard scenery stays aligned.

`clone-wars-abilities.js` owns temporary 3D signature state through narrow callbacks from `geonosis.js`. Activation uses the coordinator’s resource gate, timed effects pause under Interact and reset with transient encounter state. Incoming modifiers apply only to ordinary attack damage. Area attacks and targeted shots use explicit range and line-of-sight checks; ordinary-unit interrupts exclude bosses. Ion damage uses half-second ticks rather than render frames. These 3D-only archives do not enter the legacy 2D ability engine in `hero-abilities.js`.

Eight original local commanders share the tested tactical/security telegraphs through an explicit `pattern` field in `frontlines-bosses.js`, with individual names, health, movement, range and colour. Existing boss IDs and patterns retain their behavior. The new Vizsla/Trench finales use existing Jedi duelists and explicitly nonlethal outcomes. See [the roster guide](clone-wars-roster.md).


## Archive portrait presentation

`portraits.js` is the shared portrait lookup, including the ten Clone Wars additions. Their 3D profiles obtain the same paths through `portraitFor`, avoiding different art in the ship and deployment roster. `portrait-framing.css` supplies character-specific image positions through the shared menu, ship and battle stylesheets. Six sourced reference images remain unmodified; four generated fan-art portraits are identified explicitly in `assets/portraits/sources.json` and the credits. Simple original SVGs remain archived. Portrait changes do not enter campaign or save state.


## Forty-character archive continuation

The second ten `cw-*.js` records append to `clone-wars-roster.js`. Existing fleet entries keep their order, save keys and deck version. The resulting roster has twenty characters per side, 160 main chapters and 52 theatres. `clone-wars-reinforcement-models.js` and `clone-wars-reinforcement-worlds.js` extend the existing rig/scenery builders without replacing the earlier content. Echo’s logical weapon joints are swapped so he uses his left hand, leaving his right interface arm visible; Krell has an offhand double saber and supporting lower arms.

`clone-wars-reinforcement-abilities.js` owns the additional signatures through the existing resource gate. The coordinator supplies decoy/concealment and nonlethal exertion callbacks. Designated-target multipliers apply through friendly damage; suit reserves mitigate ordinary attacks only. Timed volleys and resonance damage advance in bounded steps, use the current facing and line of sight, stop under Interact and clear on encounter reset. Bosses resist added interrupts. Bossk’s regeneration requires measured displacement as well as movement input, so walking into a wall cannot heal him. The new source tests cover these rules and migration from a completed thirty-character fleet.


## Boss Battle simulator

The walk-up `bossBattle` deck station opens `boss-battle-menu.js`. `boss-battle-rules.js` resolves random choices once, rejects mixed story/tutorial/fleet URLs, and owns pure majority-round and bounded record rules. `boss-battle-ai.js` adapts all player profiles into warned encounter signatures; it reserves a connected, supported opponent spawn using actual floor/collision queries, including midpoint clearance.

A valid `bossBattle` URL switches `geonosis.js` into a one-opponent elimination session. It reuses existing player weapons/abilities and rigs, but bypasses operation objectives, extraction, reinforcements, map hazards, checkpoints, campaign settlement and fleet upgrades. Countdown and round state follow the existing pause/reset lifecycle. Finished matches alone update `outer-rim-boss-battle-v1` after the player-session guard; the ordinary player-slot snapshot includes that key automatically. Repeated round settlement is rejected, and reload/withdrawal never awards a result. See [the mode guide](boss-battle.md).


## Character preparations, victories and expanded duels

`character-dance-content.js` authors two named, multi-beat routines for each of the forty heroes. `character-dances.js` samples eased joint transforms from captured baselines, never moving collision roots, and restores every touched joint on completion, cancellation or reset. Auxiliary Besalisk/Harch arms and Geonosian wings are tagged in their model builders. `homecoming-poses.js` delegates successful returns to the victory routine and other arrivals to preparation. Ship movement cancels a routine; open ship dialogs pause its clock.

Mission arrivals show preparation after touchdown, including a preparation-only scene before tutorials and the foundry's own introduction. Boss Battle's paused-combat countdown animates both fighters. `mission-ending.js` shows the same victory routine before ordinary extraction, or a short skippable celebration before a duel report. Outcome settlement precedes presentation and never runs again when the film finishes.

`boss-battle-difficulty.js` owns ten simulator-only tiers. Weapon-filtered random choices resolve once through the shared saber/blaster classification. Opponent movement cycles among rushes, flanks, retreats, feints and short bursts, with profile-based primary cadence, three-cut recovery windows, interruptible medkits and at most two warned support calls per round. Support caps and boss health follow the duel tier; weaker troops cannot prevent victory after the actual boss falls.

`boss-battle-arena.js` adds optional supported-ground hazards (vents, storms, spore clouds and orbital beams), shared by players and opponents and cleared on round reset. Countdown/pause stops their simulation. Arena intensity joins matchup-record identity while old Classic records retain their keys. `cody-rocket.js` owns cosmetic rocket geometry, exhaust, flight and brief impact bursts; existing ability logic remains authoritative for targeting, F-lock, timing and damage.

## Kaiju Clash

The green port-side ship simulator opens `kaiju-menu.js` and launches the separate `kaiju.html` encounter. It does not construct campaign chapters or run the ordinary mission settlement loop. `kaiju-content.js` authors twenty-six dedicated arenas and seventy-eight phase scripts; `kaiju-simulation.js` owns weapon-specific counters, warned attacks, actual environmental contacts, anatomical targets, team handoffs, health and pause/F locks. Selected heroes retain their existing rigs, portraits, primary cadence/damage and movement profiles; E retains each selected hero’s named personal signature. `kaiju-abilities.js` supplies its HUD/help and resource rules. Vader retains Force Choke (45 energy, 16-second cooldown): a forward, 18m cast deals 100 damage only during a counter-completed exposed weak-point window. Giant creatures resist lifting and interruption; failed casts consume no resources. All forty-four heroes use their own signature resources and behaviours; ranged Force casters are available in the ranged slot.

`kaiju-models.js` builds twenty-six articulated creature rigs with original local surfaces from `kaiju-surface.js`. `kaiju-world.js` renders arenas, target props, projectiles and damage cues. `kaiju-setpieces.js` owns persistent restraints/gates/grid and weather; `kaiju-telegraphs.js` keeps rendered lane/cone bearings consistent with simulation footprints. Dispose scene-owned geometry, textures, materials and renderer resources on navigation. Both canvas resizing and the optional performance setting stay presentation-only. `kaiju-records.js` writes only bounded successful simulator records under `outer-rim-kaiju-clash-v1`, guarded by the existing player session. See [the encounter guide](kaiju-clash.md).

Kaiju scenery also uses `kaiju-cutaway.js`: a presentation-only foreground clip prevents tall arena walls and ice formations from hiding the player/ground warnings. It is restricted to static arena materials and does not change collision, creature geometry or damage. Anatomical weak points hold their bearing during recovery, and moving targets/charge endpoints include objective reach in the arena bounds.

`station-holograms.js` supplies the six ship-station projector models and their presentation-only animation. Flat symbols gently turn while the upgrade cog spins separately, so their meaning remains readable from the approach. Holograms never register scenery colliders or modify station proximity rules.

`kaiju-camera.js` owns shoulder/raised camera poses, camera-relative movement transforms and health-bar phase boundaries. Mobile beasts default to the main combat mode's grounded shoulder perspective; the Sarlacc pit defaults to a raised rim view. Mouse capture supplies normal look/aim, middle-drag is a fallback, and C/the pause-panel camera control changes presentation without changing encounter rules. The active hero's telemetry stays at bottom-left with a compact partner health panel beside it; yellow boss-health dividers use the actual authored phase durability weights. Pause, results and pointer-lock loss clear inputs and release capture safely.

`kaiju-expansion.js` appends the five 6.29 encounters, anatomical anchors and timed/ordered interaction rules. Its model, world and setpiece companion modules own their creature rigs, dedicated arena architecture and moving containment/tether effects. The original roster remains in order, and existing simulator record keys/schema are unchanged.

## Controlled boosts, recovery and safe repositioning

`hero-traversal.js` shares the high second-jump impulse and 2.5 m/s terminal descent for Vader, Sidious, Plagueis and Vizsla. These four omit the front flip; other mission jump limits remain unchanged. Grounding resets the jump count, F locks activation, and ordinary ceiling/floor collision still applies. Kaiju jump input is edge-triggered so holding Space cannot consume repeated jumps.

`vizsla-weapons.js` lazily builds a reusable articulated pistol and switches visibility, blade registration and animation stance with the existing Darksaber. Vizsla's E toggles equipment for zero energy with a 0.6-second cooldown; ammunition/reloading remain authoritative in ordinary missions and duels. Kaiju primary effects follow his selected weapon while authored phase counters remain required. AI Vizsla uses the same equipment switch; swapping is transient and resets for a fresh mission.

`player-unstuck.js` measures horizontal displacement only. After ten active seconds without 0.35m of horizontal progress, the mission HUD offers P. Repositioning prefers recent supported ground, then a nearby search; candidates require body clearance and walking room, and the path cannot cross unsupported gaps or other solid barriers. It can exit a collider containing the original trapped position. P does not change health, objectives, enemies or saves and is blocked by F, challenges and duel mode. The pause menu's Return to ship uses normal unfinished-mission settlement, without reducing tries or clearing completed progress, and grants no completion reward.

`hero-recovery.js` limits passive regeneration to Bossk and Plagueis: 0.75 HP/s after ten seconds without damage. Damage restarts the delay, F suspends healing and zero HP cannot regenerate. Universal kill healing, Kaiju phase healing and Plagueis/Ventress instant drain healing are removed; deliberate healer/support actions remain. Bossk's eight-second pursuit now boosts outgoing weapon damage 25% instead of healing in combat. Duel field treatment is limited to the healer profiles rather than every opponent.

`story-medical-packs.js` searches reachable supported ground for at most two remote 30-HP caches per applicable story encounter, at least 24m from the start and 12m from extraction. It excludes tutorials, the foundry's existing medic encounter and simulators. Full-health players do not consume caches. Optional bounded `medicalPacks` checkpoint IDs preserve collections across retries/reloads; older checkpoints remain valid.

`kaiju-minions.js` gives Acklay and Rathtar two hatchlings after a warned brood call. They approach at bounded speed, telegraph close bites and can be killed by either weapon. A surviving brood prevents another wave; phase handoffs clear it. Pause/results stop the simulation, and hatchlings cannot replace required counters or keep a defeated parent alive.

Browser verification used native Space/E/F/P input for the four boost characters and Bossk, actual blaster projectiles, a deliberately embedded scenery position, and the pause-menu return action. Controlled encounter fixtures checked rare-cache pickup/full-health behavior, persisted collection through a story reload, and Acklay/Rathtar brood rendering and pause/resume. Reviews covered 1366×768 and 1440×900. These focused checks do not constitute complete story playthroughs or exhaustive difficulty balancing.


## Background residents and persistent story progress

`ambient-populations.js` assigns local species and roles by world, with aliases for distinct locations on the same planet. Kamino and its annex use Kaminoans; Ryloth uses Twi’leks. Mixed cities retain varied inhabitants, human settlements retain people, and hazardous installations retain service droids. `ambient-resident-models.js` authors the species silhouettes, faces, work clothing and head features without modifying combatants, required escorts or named story characters.

`backgroundPoint` reserves nine metres around objectives/spawn/extraction and 4.5-metre approach corridors, preferring the map outskirts. Placement, idle destinations and movement steps obey the same rule. Ambient colliders are disabled and all meshes exclude combat/movement collision. Gunfire evacuation, assistance and checkpoint indices remain intact; old positions inside action areas fall back to safe background homes. Added kath hounds, scurriers and mesa gliders append after existing actors, keeping the twelve-record checkpoint limit. Maps without suitable supported background space can host fewer residents rather than crowding combat lanes.

Fleet defeat never reduces tries or resets chapters, credits or upgrades. `loadFleet` migrates exhausted legacy saves to `lives: null`; chronicle normalization retains a positive finite `resolve` compatibility sentinel on every difficulty. `recordDefeat` still records mission failure and retains existing story choices/casualties, but no longer gates entry through life exhaustion. The ship briefing has no restart/continue-penalty workflow, and its difficulty selector remains editable after launch history exists.

The mission pause menu can change combat difficulty without restarting. Health changes preserve the current HP fraction rather than healing the hero. The selected difficulty is persisted to the current fleet/chronicle, browser preference and resume URL; a supported-ground checkpoint preserves encounter progress when available. Boss Battle and tutorial rules keep their own controls. New encounters may reuse a planet with a distinct location name/layout; existing IDs remain stable.

Browser review covered local populations on Kamino, Ryloth, Mon Cala and Dantooine, including supported ground, nonblocking actors and gunfire evacuation. Controlled failure fixtures exercised an exhausted fleet save through launch, mid-mission difficulty change, defeat, retry and ship return without losing chapters, upgrades or credits. Focused reviews are not full campaign playthroughs.


`kaiju-frontier.js` appends Oggdo, Terentatek, Drexl, Colo and Fambaa encounters. It owns their authored arenas/phases, anatomical anchors, attack warnings and opening predicates. `kaiju-frontier-models.js` builds and animates their original rigs; `kaiju-frontier-world.js` owns perimeter architecture, machinery, harpoon/rune cables and the shield-carrier dome. Their ordinary collision boundaries, counters, handoffs, input locks and records still run through the shared simulator. Rune numbering also drives the next-counter bearing. Terentatek immunity rejects Force Choke without spending energy. Drexl targets follow its dive height, and the Colo’s pool exclusion has a deterministic outward direction even at the exact centre. All prior encounter IDs/order and save formats remain unchanged.


`kaiju-wilds.js` appends Krykna, Mudhorn, Gorax, K’lor’slug and Mynock battles. Shared simulation delegates their opening predicates, attack warning footprints and paired circuit interactions to this pure module. `powerLink` is temporary encounter state: activation starts a phase-clock deadline, an incorrect partner is rejected before hold progress, expiry clears only the unfinished pair, and completing its matching feeder resolves both counters exactly once. Phase start/retry clears the link; pause does not advance it. Beacon guidance selects the nearest unfinished station; weapon-fired log bells retain their authored sequence.

`kaiju-wilds-models.js` builds five original articulated silhouettes; `kaiju-wilds-world.js` owns their peripheral architecture, counter machinery and persistent web/rope/power/vent effects. Brood helpers append slug and Mynock profiles to the existing bounded system. Energy-draining hazards spend energy only after a real health hit and only once per hazard, retaining ordinary invulnerability, dodge and F locks. All earlier twenty encounter IDs, ordering, records and campaign save keys remain unchanged.


## Physical attack animation and full-scale interaction machinery

`kaiju-choreography.js` consumes attack-tagged hazards to derive wind-up, release and recovery at their actual deadlines. Two-bone articulated hands/claws meet committed contact points; animation never writes combat state. `kaiju-attack-effects.js` replaces generic attack disks with travelling projectiles, connected lashes, waves and impact debris. `kaiju-interaction-props.js` builds distinct full-scale machinery at unchanged service coordinates, animates held controls and retains completed apparatus with disabled markers.

`kaiju-queen.js` appends Karina without changing earlier IDs or records. Her ordered gongs require royal-screech recovery, grounded cords require royal-slam recovery, and fumigators require both egg-volley recovery and no living brood guards. `kaiju-queen-world.js` owns the segmented insect rig, lowered saber-stage head, royal nursery and distinct winged guard rigs. Brood caps, warning time and phase cleanup use the existing minion lifecycle.

`combat-motion.js` finishes player, duel-rival and story-enemy poses after gameplay-specific posing. It blends skeleton quaternions/positions with elapsed-time damping, adds full-body cast anticipation and follow-through, flushes momentum during F interactions/dances and leaves root movement, spin joints, damage, hitboxes and saves to their existing owners. Duel warning callbacks carry action metadata: melee is communicated by the fighter, charge effects track hands, and grenades physically travel according to the authoritative cast clock. Canceled casts discard their cues. Arena environmental hazard warnings retain their own existing rules.


## Shared character presentation and grounded motion

`character-motion-profiles.js` supplies distance-based stride, stance, inertia and ability-gesture styles for the existing forty heroes. `geonosis-actors.js` captures actual root travel through `character-presentation.js` before generating a baseline pose. Blocked movement cannot advance gait phase. A bounded presentation clock prevents idle, cloth and spin phases jumping across a pause. Droideka wheels and spider/Grievous strides also consume actual travel rather than unconditional wall-clock loops.

`updateCharacterSkin` applies the late presentation layer after gameplay poses and combat smoothing. `character-footwork.js` solves non-stretching two-bone limbs, softens planted contacts into toe-off, prevents crossed sidesteps and aligns soles with gentle supported slopes. Foot probes reject gaps/large height changes; jumps, jet movement, interactions and authored routines release plants. The movement root, terrain collision, attack ranges and traversal rules remain authoritative. Grievous has separate articulated toes and a waist pivot, while Yoda keeps his existing scale.

`character-secondary-motion.js` deforms tagged cape/kama geometry from immutable rest buffers: collars stay pinned, hems react in body space to movement, turns and falling, and paused updates are idempotent. These cosmetic meshes stay out of movement/combat collision and are disposed with their actor. `character-weapon-motion.js` supports rifles with the free hand and yields to reloads/abilities; unarmed ship poses relax the arms. Ability gestures yield to primary fire/guard and follow active animation time. Main-mode and Kaiju jumps share the grounded/airborne presentation helper without changing impulses or the four existing float-jump heroes.

`character-defeat-motion.js` gives casualties a bounded collapse or named-boss kneel, without rolling an active movement root. Ordinary casualties settle/fade before their existing removal deadline; outcomes and wreck records remain with existing controllers. Dance flags protect authored preparation/victory poses from grounding and secondary action overlays.

`ambient-motion.js` blends decorative joints after species-specific poses, and ambient stride phase follows actual travel. Glider flight phase remains continuous across alarm changes; evacuation/collision/checkpoint rules are unchanged. `kaiju-weight.js` adds size-dependent turning, travel-based strides and subtle body/tail weight before the existing attack choreography. Kaiju player primaries follow their real cooldown fraction; companion attacks follow actual support hits instead of a periodic fake swing.

See [animation review notes](animation-polish.md) for verified scope and limits.

`kaiju-shockwaves.js` shares the continuous wavefront radius between shockwave rendering and damage. The shared `shockwave` attack releases one travelling crest after its wind-up, replacing three overlapping fixed-area pulses. Collision sweeps the crest's last simulation step, leaving passed ground safe and retaining the existing jump-height exemption. Difficulty tempo scales wind-up and travel together. Layered warm, unlit crests with a dark silhouette remain visible on snow and rock; presentation consumes the simulation clock, so pause freezes both. Other authored ring/cone attacks retain their own area rules.

## Prerecorded character voices

`voice-content.js` defines original dialogue for all forty-four playable heroes and faction/resident/animal pools. `voice-director.js` is a pure active-time scheduler: two-entry pools use independent 50/50 selection; larger pools avoid immediate repeats. Damage accumulates against ten percent of maximum HP, kill barks have a ten percent chance and accepted attacks a 2.5 percent chance. Per-event cooldowns, a four-entry expiring queue, one active line and gaps between speakers prevent chatter floods. Victory/failure clears and interrupts lower-priority dialogue. Mission remarks occur 40–75 active seconds apart. Cosmetic selection never writes combat, objectives, records or campaign saves.

`voice-audio.js` owns one lazy HTML audio sprite player, subtitles and independent persistent voice volume/subtitle controls (`outer-rim-voice-settings-v1`). Playback waits for a keyboard/pointer gesture. Subtitle text is inserted as text, not HTML. Muted, unavailable and browser-blocked audio still has timed captions; pause freezes active-time scheduling and pauses media, and navigation disposes the controller. Only needed speaker manifests/audio are requested. Sprite cues share baked start/duration metadata; per-frame and media-event end checks stop playback before the next cue. The local static server serves MP3 MIME types, known lengths, HEAD and single byte ranges to support seeking; ordinary static hosting serves the same files.

`geonosis.js` connects accepted attacks, E activation/energy rejection, actual health loss, enemy deaths, completed relays/challenges and outcomes. `voice-scene.js` classifies nearby enemies and background residents without changing their behaviour; faction radio/casualty pools and quieter species-appropriate calls share the same single-speaker budget. `hub.js` plays ship-arrival lines after the first user gesture. Kaiju and classic mode adapters observe actual health/counter/cooldown/kill events, with handoffs resetting the hero observer so switching characters cannot invent a damage event. Voice settings do not alter existing effect volume or campaign state.

`tools/generate-voices.py` and `tools/voice-script.json` reproduce the offline bake using Kokoro-82M v1.0 stock voices. Generated MP3 sprites and cue manifests live under `assets/voices/`. The model, Python environment and inference cache are development-only and are not shipped. Aliens and wildlife use original deterministic procedural non-speech calls with descriptive/translated captions. These are synthetic stock performances and effects, not cloned television actors or extracted franchise recordings. See `assets/voices/SOURCES.md` for provenance and regeneration details.

Voice verification includes complete roster/event-count and asset/cue coverage, probability and priority scheduling, accumulated-damage thresholds, pause/reset handling, species classification, real HTTP byte-range responses and full MP3 decoding. Browser fixtures exercise actual sprite playback (including later seek positions), saved volume, caption fallback, dialog/fullscreen ownership, native F/E locks, real duel victory and Kaiju defeat, classic practice, and ship arrival at laptop viewport sizes. These are focused checks rather than complete narrated playthroughs of every campaign or a human listening review of every generated line.

## Original score, terminal feedback and ship audio

`game-soundscape.js` adds lazy, gesture-unlocked MP3 playback to the shared Audio panel. Music, terminal/ship effects and the existing voices have independent saved levels. Two looping music players crossfade among hub, exploration/tension, combat and cinematic scores. A pure music selector holds ordinary mood changes for twelve seconds and requires three stable seconds, preventing repeated swaps at enemy range boundaries. Flight transitions override the hold. Speaking ducks music to thirty percent and releases gradually. Pause/hidden tabs suspend all channels; disposal stops media and releases custom object URLs.

Controllers pass presentation-only mood, flight intensity and actual interaction state. `hub-world.flight` exposes the existing flight clock without changing it. `hub.js` keeps sound running while voice/movement controls are locked during departure. `geonosis.js` follows arrival/landing/exterior-extraction scenes and actual timed F prompts; Kaiju follows its real interaction object. Starting an interaction, processing while held and completed objectives have separate short cues. All source state, mission clocks, F locks, outcomes and saves retain their existing owners.

`assets/audio/` contains original orchestral recordings and offline-generated world, interface, character and creature effects. Sources, sample-bank MIT attribution and offline regeneration instructions are in its credits file. No Star Wars/Battlefront recordings, external video embeds or streaming dependencies are included. `soundtrack-store.js` optionally keeps one user-selected audio Blob in a separate IndexedDB store. A custom track overrides score selection across same-origin navigation; reset restores game music and deletes it. Unsupported/quota-blocked storage falls back gracefully without preventing play. The classic settings music checkbox now controls the shared music bus rather than layering the earlier procedural accompaniment over it.


## Kaiju hero fidelity and attack readability

`kaiju-abilities.js` derives E names, costs and cooldowns from the ordinary forty-four-hero roster. `kaiju-hero-abilities.js` adapts the existing signatures to giant encounters: distinct delayed grenades/rockets and returning weapons, Force attacks, shielding, targeted damage marks, stationary renewal, decoys, area fields, clone volleys, jet flight, weapon swaps and rally/pursuit buffs. Exposed weak-point damage still goes through the existing counter gate; powers cannot complete required stations or move a giant. Ordinary minions can be stunned, pulled or pushed. Delayed damage exits the simulation step immediately on a phase handoff or victory, preserving the fresh transition state. F suspends signature effects, pause freezes the encounter, and handoffs clear the outgoing hero’s effects. None of this changes campaign saves or existing encounter IDs.

Ranged Force casters use the ranged slot with their own primary effects and energy costs, retaining the simulator’s reach to elevated authored targets. Force users regain normal double jumps; the four existing high-jump/slow-descent heroes retain those rules. Normal second jumps use the shared visual flip pivot and return upright. Companion poses clear outgoing spin/flip state on handoff.

`hero-ability-visuals.js` pools reusable geometry for player signatures across ordinary missions and Kaiju, with explicit directional beams, radial lightning/dust storms, shields, jets and travelling weapons. Ordinary-mode existing physical grenades, hats, sabers and Cody rockets retain their own presentation rather than being drawn twice. The presentation layer never damages targets or changes resource timing.

`kaiju-threats.js` draws high-contrast outlines for each authored circle, lane, fan and annulus using its committed coordinates and warning deadline. Tall fan edges and elevated sonic wavefronts remain visible in the grounded camera; a separate HUD readout names the attack, counts down to impact and identifies jumping, moving out of the fan/lane, or timed guarding. Existing physical attack choreography remains authoritative. `stationReady` is shared by actual F input, labels and red/blue diamond/halo colours. Weapon counters use their existing readiness predicate; unavailable stations remain red, including Queen gongs and recovery-gated Rancor/Gorog controls.

Kaiju voice ownership now has a persistent hero cursor, checked after simulation and player attacks rather than comparing only within one frame. An externally triggered weak-point hit or an in-frame projectile handoff cancels the old speaker, resets damage observation and selects the new hero’s arrival and ability pools.


`hero-guard.js` separates defensive saber ownership from primary weapon classification: Sidious and Plagueis keep lightning primaries, but draw red sabers for right-click guard/parry in ordinary combat and Kaiju. Plagueis no longer uses an omnidirectional barrier. Guard poses do not enable saber-only focus targeting for either caster. Kaiju guarding uses the actual hero rather than the team slot; F still locks guarding and unblockable hazards retain their rules.

Queen gongs, Roggwart relays and Krykna sonic beacons can be held in any order, once per station. Their attack-specific openings remain authoritative for interactions, diamonds and guidance. Paired Mynock circuits and weapon sequence puzzles retain their distinct mechanics.

`ship-return.js` carries a validated `shipHero` independently of fighter/menu selections. Kaiju phase handoffs refresh all return links; ordinary missions, Freeplay, classic outcomes and Boss Battle return paths use the actual player hero. The hub selects that hero and its faction ship through existing fleet persistence without settling an extra mission or advancing story progress. Fresh-fleet reloads respect an explicitly saved avatar instead of always resetting to Yoda.

Kaiju camera aiming carries the full 3D ray endpoint into primary fire, including shots that do not acquire a counter or weak point. Blaster weapons orient their local barrel axis toward that point after character posing; Force effects use the same endpoint without changing their casting animations. Shot effects snapshot target positions rather than following moving target objects. Existing hitscan damage and armour/counter predicates remain authoritative, and F/pause/phase transitions retain their fire locks.

Alien performance profiles are opt-in in `tools/voice-script.json`. `tools/alien_performances.py` supplies articulated invented syllables for Embo and distinct formant/breath/click performances for Poggle, Tarfful, Geonosian warriors and background aliens. `--speakers` supports targeted reproducible sprite bakes; the synthesis revision joins the cache signature. Runtime dialogue pools, subtitles, event probabilities and save formats remain unchanged.

`combat-sound-settings.js` owns shared persistent combat enable/volume, preserving existing music/interface settings. Kaiju shortcuts, classic settings and the Audio panel subscribe to the same values. Main 3D `CombatAudio` consumes accepted combat events; it never applies damage and uses a private noise RNG. Both combat buses suspend on pause and dispose on navigation. Alien performance revisions and the quality pass verification log are documented separately in `assets/voices/SOURCES.md` and `docs/quality-pass.md`.

`station-audio.js` maps physical Kaiju mechanisms to gong, winch or pump families; other panels retain terminal cues. The shared soundscape retains the selected apparatus through completion, uses sparse gong work taps and respects the existing effects volume, pause and gesture rules.

`spatial-audio.js` shares HRTF listener/source setup between combat engines and world dialogue. Enemy shots, nearby saber wind-ups, explosions, Kaiju roars/ricochets and scene speakers carry actual world positions, with inverse-distance falloff. The listener follows the camera. `voice-spatial-audio.js` lazily routes the single media element through one reusable panner for nearby speakers, follows live position references and centres hero narration. UI/radio cues remain central; sources and contexts are released on completion/navigation.

`world-foley.js` selects terrain steps and ambience by biome for the ship, main 3D missions and Kaiju arenas. Grounded distance drives footsteps using private cosmetic randomness; pauses, jumps, stationary inputs and teleports do not accumulate steps. Footfalls use the combat bus; environmental beds use the world/interface level. All media is gesture-unlocked, local and disposed with its scene.

`kaiju-effect-pool.js` reuses hazard meshes, GPU materials and a bounded cache of geometry keyed by draw slot/type/parameters. Mutable arc/wave vertices restore their original buffers before being reshaped, so pooling cannot accumulate rotations. Optional drawing tools leave the unpooled path available for exact parity tests. Idle meshes hide; geometry eviction and scene disposal release resources. Other transient scene effects still use their existing lifecycle.

`voice-mission-context.js` classifies mission chatter context and filters calm-only travel lines from combat. The director defers scheduled chatter through imminent danger, drops queued lines that no longer fit, and allows injury/objective/ability feedback to interrupt a reflection without stale completion callbacks ending its replacement. Main 3D missions supply threat/escort/travel context; Kaiju attacks and active hazards defer chatter.

`kaiju-scenery.js` derives solid scenery footprints from visible convex parts before static batching and from current apparatus poses. The world caches nearby raycast meshes and refreshes moving apparatus footprints at five Hz. `kaiju-obstacles.js` keeps swept/sliding movement and line-of-sight math pure; it also resolves an embedded landing/gate without moving the active fighter during F. Minions steer around solid parts, reserve fire waits for clear sight, and primary shots stop at visible scenery. Open service faces and anatomical targets remain usable. Giant hazards intentionally penetrate scenery; the pause help states this limitation.

## Arena survival

`arena.html` / `arena-menu.js` configure the ship's endless Arena simulator. `survival-arena-rules.js` owns wave/upgrade limits and isolated best-run records. The director owns warned spawn queues and modal upgrade breaks; the layout/world modules provide thirteen dedicated flat stadium layouts without changing story theatres. The optional `arena=1` path in `geonosis.js` adapts the existing weapons, personal abilities, rival AI, collision and pause/return controls. `survival-arena-giant.js` bridges Kaiju simulation, three-stage choreography, pooled attack effects and positional audio; giants take direct HP damage instead of apparatus-gated damage. Its external-player flag prevents the Kaiju simulator from moving/clamping the main game's player a second time. Soft giant separation and a camera-facing cutaway keep mixed battles readable.

Arena upgrades are run-local, capped and filtered for the selected hero. Best records use `outer-rim-arena-records-v1`, included automatically in existing player-slot capture. Arena does not write story outcomes, rewards or casualties. See [Arena rules and verification](arena.md).

`pause-settings.js` reparents existing audio/display controls into the paused panel/dialog while retaining their handlers and persisted settings. Combat and ship walking hide menu buttons; Escape opens the applicable menu. `bad-batch-members.js` provides the four original clone costume variants used by Echo's five-second covering-fire ability and his rival-AI adaptation.

## Specialist characters and controller input

`specialist-characters.js` appends Crosshair, Delta Squad, Durge and Bo-Katan through the existing roster/archive pipeline. `specialist-details.js` supplies their procedural equipment and silhouettes. `commando-squad.js` owns the three mirrored friendly actors; the main combat controller owns projectile collision and damage, while Kaiju simulation owns its corresponding fragile squad state. Revival never changes campaign casualty records. `hero-copy.js` provides short player-facing descriptions independently of numerical simulation settings.

`gamepad-controls.js` reads the browser's standard mapping, routes marked input events through the existing 3D actions, and updates text prompts. Marked look/fire events work without pointer lock. Disconnect/blur releases held inputs. Legacy 2D input is unchanged. Retired fleet upgrade fields remain readable for save compatibility; `fleetBonuses` is neutral and purchases are disabled. Arena's per-run upgrade system is independent.

## Ranked improvement pass

`docs/60-point-improvement-plan.md` tracks the authorized 60-item pass and its verification. `hero-loadout.js` and `mission-briefing.js` own concise setup copy; `friendly-identification.js`, `visual-cues.js` and `sound-captions.js` own presentation without applying damage. Non-training field challenges may hand back to a real 3D defence through the normal completion callback. Default final-authorization holds are retired; authored location finales remain.

Arena wave rules cap durability and rotate tactical compositions; hero-filtered build families share the existing per-run stacks and never modify fleet saves. `arena-setup.js` validates per-player setup preferences. The dependency-free `scripts/arena-browser-review.mjs` injects a controlled coordinator only in intercepted browser test responses to exercise lifecycle and persistence; production code exposes no test interface.

## Ranked 3D refinements (November 2026)

The active checklist and item-specific evidence live in [60-point improvement plan](60-point-improvement-plan.md). Legacy ground/flight side missions remain optional minigames; they are not the current 3D development target. Non-training field challenges offer a short 3D defence alternative through the same completion callback.

- `hero-loadout.js` owns shared concise controls and ability explanations. `hero-guide.html` / `hero-guide.js` provide the searchable roster, portraits and training links.
- `mission-briefing.js` supplies short context, objective and extraction text. `friendly-identification.js` attaches depth-tested ally/revive badges.
- `visual-cues.js`, `sound-captions.js` and `offscreen-threats.js` consume combat state for colour-independent symbols, optional sound captions and bounded offscreen wind-up warnings. Centre-screen damage rejection and combat notice popups are retired. Presentation does not apply damage.
- `hero-balance.js` centralises boss power caps and proportional active recovery. Sidious cannot bypass a boss encounter with infantry-clearing damage. Grievous resists damage during his spin rather than ignoring it.
- `arena-setup.js` validates per-player preferences without altering the campaign. `arena-report.js` counts actual enemy health damage and troop/rival/giant defeats; the director resets these with each new run.
- Arena rewards are hero-filtered and family-labelled. Parry follow-ups, aimed first rounds, helper improvements, third-defeat reloads and once-per-wave lethal safeguards alter the current run only. Their identifiers remain compatible with older records.

Run `npm test`, `npm run check`, `npm run format:check`, `CHROME_BIN=/usr/bin/chromium npm run test:presentation` and `CHROME_BIN=/usr/bin/chromium npm run test:arena-browser` locally. Browser fixtures use controlled progression and do not prove unaided campaign completion, physical controller compatibility or a successful hosted deployment. Historical verification counts elsewhere describe their original releases, not the current suite.

`arena-modifiers.js` applies optional bounded encounter substitutions and compatible record suffixes. `arena-expedition.js` is historical data only. Expedition launches are retired; old reward snapshots migrate to endless Arena without losing resources or build. `combat-practice.js` provides a separate safe target controller through the same narrow coordinator callbacks. It has no record writer. `practice-menu.js` validates hero selection; the coordinator validates target and reactive flags.

Arena giants own a disposable depth material. The renderer's shared shadow pass could otherwise retain a removed giant's colour map and upload it again after disposal. The Arena browser gate now measures GPU geometry/texture counts across repeated real creature construction, rendering and disposal. Ally identity badges also explicitly release their canvas texture and sprite material. Threat indicators pool two DOM slots, unchanged sound captions reuse their nodes, and wave status redraws at ten updates per second.

`discovery-content.js` owns six optional local stories and validated collection IDs. `world-discoveries.js` places their small, nonblocking props on supported ground away from required objectives and renders the pause journal. Collection uses the existing player-session assertion and its own `outer-rim-` storage key; it never settles a campaign objective.

`arena-suspend.js` validates explicit between-wave snapshots independently of campaign data. The director saves the exact offered reward IDs after wave-clear recovery; token-matched resume consumes the snapshot on deployment, restores resources and Delta condition, and reopens that choice without another heal. Temporary signature effects end, as described in the UI.

`melee-contact.js` owns a fixed spark pool and body-surface contact positions. `saber-rhythms.js` supplies six authored three-strike timings shared by ordinary combat, rival AI and Kaiju primary cadence. `rival-tactics.js` supplies pressure/counter/hunter/skirmish/support choices; defensive reactions use real posture, facing and guard-break rules. `battle-targeting.js` checks the camera footprint including lower corners; Kaiju views also constrain against static scenery.

Historical ship contacts Yularen and Satine appear as archive projections on the Republic deck, with current fleet-order and optional existing relief-simulation links. They use text briefings; existing crew recordings remain matched to their original dialogue. Their additions do not alter playable rosters or established fates.

`camera-fade.js` adds a distance-driven screen-door fade to current player-owned procedural materials. It chains and restores earlier shader hooks, preserves opaque depth/sorting, leaves collision unchanged and skips shared external-art materials. Main and Kaiju cameras use it when scenery brings the lens close to a hero.

`specialist-mission-rules.js` gates optional chapter-specific approaches: scoped player bolts can sever exposed Crosshair salvage-gun fuses, and two or three nearby living Delta members can link foundry relays during F. `specialist-missions.js` renders their lock/fuse and pooled uplink feedback. Completion uses the existing relay and checkpoint fields; ordinary console routes remain. `support-care.js` defines compatible, non-resurrecting field treatment. Coordination uses active mission time, bounded appointments and safe alternate rendezvous positions, while actual healing checks cover and its chosen patient.

`map-side-routes.js` adds late-built optional crossings and moving noncolliding machinery without changing saved layout or frontier prop indices; optional overlook lifts reuse frontier height/collision rules. `civilian-activities.js` owns background research, market and maintenance gestures and props, while ambient life retains threat/evacuation authority. `kaiju-finales.js` adds capture/extraction after the original three phases for Zillo/Exogorth only; Arena giants keep combat finishes. `environment-lighting.js` provides bounded non-shadowing biome fills; wet Kamino decks use the existing sky reflection.

`wildlife-ecology.js` chooses bounded, safe background food/nest/stalk targets on an activity clock independent of locomotion. Ambient life owns avoidance and gives combat evacuation priority; nests are decorative and add no actors or save indices.

Fives is appended to the archive roster (45 heroes, 180 main story chapters, 57 theatres). `cw-fives.js` owns the four-part earlier inquiry; `investigation-records.js` pauses the 3D battle for three evidence comparisons and uses existing relay completion fields, with no penalty for a wrong inference or cancel. `tactical-scan.js` owns twelve pooled six-second recon markers; only visible ordinary troops are interrupted. His portrait is an original local SVG/raster, with 52 stock synthetic voice cues and two unique performance clips. Established character fates and existing fleet ordering remain unchanged.

`aerial-rescue.js` specializes only `story-bokatan-1`. Late-built compact frontier roofs move existing relays upward, retain their completion/checkpoint fields and add service-lift alternatives. Decorative scout/carrier/winch rigs follow relay state on the active clock; restore hides already-evacuated scouts and disposal owns their generated geometry/materials. Existing frontier props and saved layout indices do not change.

`precision-encounter.js` specializes `story-crosshair-1` with real lift-accessed firing perches, moving scoped release couplings, retracting cage gates and armoured refuges. The original hand-console/optional field-challenge path remains. Existing relay/checkpoint fields drive rescue state; late-built geometry retains frontier prop indices. Hostile spawns avoid occupied cells/refuges, and checkpoint restore retains validated arrival positions when old enemy positions are embedded in current scenery. Focused field-challenge buttons own native Enter/Space activation.

`hunter-tracking.js` owns Hunter’s first solo archive: bounded instanced footprints, six search sentries with visible sight cones, cover-aware detection and local gunfire alerts. Its sentries are disabled outside that exact chapter; the three character field assignments reuse the trail presentation without those story sentries. Required objective navigation remains unchanged; later archives retain ordinary squads and reinforcement rules. Checkpoints retain validated sentry alert/yaw fields alongside the existing living enemy list; restoring never recreates defeated sentries. Hunter’s delayed knife rechecks cover and reach on contact and has a bounded boss bonus; its animation follows the same pause/F-aware ability state in ground combat and Kaiju Clash.

`commando-vitals.js` validates three primitive helper vitality records. `commando-squad.js` shares this bounded snapshot/restore path between ordinary battle checkpoints and Arena suspension. The optional checkpoint field preserves old saves; helper rigs and positions are rebuilt normally, then current build health bounds apply. Squad revival restores downed helpers only; already-standing helpers keep their wounds, and an all-standing request spends no ability resources in ground combat or Kaiju Clash.

## Character field assignments and retired Hunt data

`story-trails.js` registers three optional `storyField` chapters for Hunter, Barriss and Bossk. They append to fleet routes without changing the 196 mandatory `storyMain` chapters or their four-part hero paths. `advancePastCompleted` does not skip these fields merely because their hero was completed earlier; once-only fleet leases settle each field step separately. The Story briefing offers immediate Freeplay replays.

`story-trail-mission.js` implements rescue, real ally medical triage and captain combat finishes. Only relay active/progress/challenge flags enter existing checkpoints; friendly actors are reconstructed and living captain actors rebound after enemy restoration. Zero saved captain health completes rather than resurrecting the bounty. F stabilisation remains available without energy. Paused updates do not advance treatment or rescue. Normal ground extraction ends each assignment; no Kaiju handoff occurs.

`hunt-content.js`, `hunt-world.js`, `hunt-signs.js` and the shared trail renderer retain the original habitat IDs/scenery. The standalone station/configurator has been retired. Old board links open field assignments; old active ground/lair links are rejected with a retirement message. `hunt-records.js` and the `outer-rim-hunts-v1` bank remain readable for historical save compatibility, but no current UI starts a Hunt run. Kaiju Clash itself remains unchanged.

`field-triage.js` selects one living organic recipient with range/line-of-sight checks and downed-first priority. Barriss’s signature heals once, has a small proportional self cap, and cannot restore an expired casualty; empty casts spend no resources. The visual follows the actual recipient. Kaiju uses her bounded personal self-heal rather than replacing her E with a shared class power. Rivals advertise an interruptible, bounded triage cast.

`field-hospital.js` specializes only Barriss’s first archive with three physical stretcher shelters and protected wounded scouts. Hold-F treatment and successful E care settle the same existing relay flags, in any order. Patient recovery and the walk into shelter freeze with pause; completed placement derives from relay flags on reload. No live medical actors enter checkpoint data. Shelters own their added colliders and meshes; disabled old terminal colliders restore on disposal. The later chapters retain sabotage, evacuation defence and the quarantine-sentinel boss. This is an original earlier assignment, preserving her later canonical crimes and arrest.


`engineering-yard.js` specializes only Tech’s first archive. Three physical rotating distributors have visible tall receivers and capped dead sockets. F turns once per press, wrong outputs remain incomplete, and correct connections settle ordinary relay flags in any order. Remote probe assistance picks only one nearby visible incomplete coupler. Restoring derives connected placement from those flags; reset happens after relay flags reset. Geometry/colliders are owned and disposed locally without changing old layout or frontier prop indices.

`engineering-probe.js` owns four delayed, single-target pulses over six seconds. Every pulse rechecks the bearer’s current aim, range and cover; ordinary electronic troops receive stronger damage and a short disruption, while organic opponents and bosses avoid that disable. Hold-F and pause suspend the player’s probe. `engineering-probe-visuals.js` owns a fixed drone/beam pool, reused in ground and Kaiju presentation. Kaiju pulses retain armour gates, current facing, real cover, single-target selection and personal resources. Tech rivals advertise deployment and use the same bounded pulse count, with a per-rival owned drone; presentation never spawns a probe during unrelated primary attacks. Barriss rival treatment likewise appears at the actual recipient after successful healing rather than painting the opponent during a wind-up.


`gen-dai-regrowth.js` owns normalized pressure and eligible healing time for Durge. Only actual HP loss records pressure; damage callbacks run after defence/mitigation. Two active seconds without damage restore eligibility, while sustained pressure breaks the existing channel without refunding energy/cooldown. Ground ability state, Kaiju ability state and rival state share this primitive-only rule. Step integration excludes the suppressed part of an interval and the time beyond channel expiry. Paused/F-held player casts do not advance.

Rival Durge presentation belongs to an owned effect pool during actual regrowth, not the generic primary-attack wind-up visual. Health hints and `syncAbilityFeedback` read real recovery state. The body effect uses preallocated tapered cylinder buffers bent into rooted curves; paused poses reuse their prior geometry. Damage/healing clocks remain in simulation. These transient fields do not alter checkpoint schemas or saved hero/map identifiers.

## Frontline Assault

`frontline-content.js` owns three dedicated theatres and difficulty rules. `frontline-records.js` validates primitive configuration, a single leased run, monotonic secured sectors and bounded per-faction records. It never writes ordinary checkpoints or campaign progress. `hero-factions.js` supplies canonical faction membership and remains re-exported by fleet state for compatibility.

`frontline-battle.js` owns capture, contested escort, finite energy-funded repairs, bounded flanking waves and the final commander/position handoff through coordinator callbacks. Failed storage cannot advance a sector. Defeat retains the secured sector; reload restores it with primitive elapsed/damage/kill totals. `frontline-world.js` owns physical flags, zones and an animated carrier with matching projectile/melee and movement collision. Frontier prop placement reserves convoy corridors only in these new maps; existing saved prop ordering is unchanged.

The coordinator suppresses ordinary mission/checkpoint settlement and reinforces only through the mode controller. Player personal abilities, squads, difficulty, pause, HUD, opponent AI and ship return use the existing systems. Tech can repair the carrier from its finite shared supply. `frontline-menu.js` and both physical ship stations provide setup and resume. The dedicated Chrome CI job checks the complete lifecycle and story isolation.

## Controller precision and lifecycle

`controller-settings.js` validates the independent controller preference bank, stick response and bounded look deltas. Its pause-only panel supports both mouse and D-pad navigation. `gamepad-controls.js` preserves analog magnitude through `controllerMovement` while routing action edges through existing keyboard/pointer handlers. Ground movement, ship movement and Kaiju movement consume the same sample. Mouse sensitivity/inversion does not multiply controller settings. L2 assistance slows look without changing targets, damage or enemy behavior.

Blur, page hide, disconnect and device changes release held inputs. Focus/reconnect requires neutral buttons before combat input is armed. Visible menus suppress movement/attacks and support select/range editing. Squad commands and shoulder switching use the D-pad in ground play. Prompt rewriting follows each input frame and is reversible. The controller CI fixture intercepts only test responses to drive a virtual standard pad through all three native loops; production contains no test globals.

## Creature mass, grounding and injury

`kaiju-weight.js` defines anatomical mass/stride/gait/breathing profiles for all 26 creatures. It samples actual displacement and wrapped turns without changing combat speed. Teleports do not count as strides, and zero delta freezes its clocks. Existing articulated leg chains retain world-space contact anchors during stance and use bounded two-bone IK for swing/grounding. Saved joint poses restore before the next authored animation; airborne and committed strike actions keep their own poses. Grounding limits stretch independently from the generous reach used by attack choreography.

Krykna now has eight real hip/knee/tip chains while preserving its original silhouette and geometry positions. Its existing stab choreography can address those chains. `kaiju-reactions.js` consumes real phase HP deltas, normalizes the response, recoils away from the attacker and adds bounded persistent wear. Blocked hits and phase resets create no injury. Small hits receive a visible first frame; pause does not decay them. Active attacks retain their limb contacts, and scripted Exogorth frost remains authoritative. No injury pose changes health, collisions, warning timing, phase mechanics or save data.

## Directed voice banks

`tools/voice_direction.py` owns explicit stock delivery styles, event pacing, spoken-only pronunciation aliases and restrained character processing. Offline FFmpeg WSOLA changes pace without shifting the stock voice pitch. Original cached speech remains reusable; a versioned direction signature invalidates affected atlases. `tools/check-voice-delivery.py` decodes actual shipped MP3 cues and checks finite non-silent audio, peaks, DC offset, cue extents, caption agreement and short exertions. The browser still needs no model, Python or service.

Embo's `alien-v2` traversal is coprime to the twenty invented phrases, eliminating the previous four-phrase mission cycle. Other alien and wildlife identities retain their existing distinct banks. Human metadata records direction style/revision. `voiceManifestURL` fingerprints authored profiles plus delivery revision so refreshed dialogue cannot reuse stale JSON timings; MP3 requests still use the strong baked signature. Scheduling, event pools, positional mixing, user volume and subtitle ownership are unchanged.

## Wrecker demolition archive

`cw-wrecker.js` appends one light-side hero and four earlier Bracca chapters without reordering saved heroes. `wrecking-charge.js` owns the lift, aimed trajectory, finite swept crate volume, one impact and cover-aware bounded splash. The coordinator supplies raw mesh collision, targets, actual damage and barrier completion. Held F freezes its clock; primary attacks pause during the lift. The shared fixed geometry renderer consumes actual projectile points. Kaiju keeps the same delayed personal action and armour gates; rival casts warn before an analogous physical charge and delayed blast.

`breaching-yard.js` replaces only `story-wrecker-1` relay visuals and owns gate-frame/panel bounds, detonators, fragments and three friendly trapped engineers. Service faces remain outside the panels. A solid backing closes cosmetic seams; the aim ray and crate sweep agree with the obstacle. F planting or a nearby actual charge impact opens each gate once. Existing relay flags reconstruct broken gates and evacuated engineers on reload; live actors never enter saves. Pause freezes fragments and evacuation. Owned meshes/colliders restore and release on disposal. Ambient residents evacuate on demolition noise. The finite story-boss schema test also guards against shifted positional commander definitions; Tech's previously malformed relay-warden entry is corrected.

## Showcase character art

`character-assets.js` owns revisioned validated GLB templates and per-actor skeleton/material lifetimes. `character-art-retarget.js` converts legacy presentation deltas between the two rest frames for performances, personal abilities, defeat and interaction poses; it does not move gameplay roots. Baked clips own ordinary locomotion and strikes, sampled against actual swing/reload progress. Jaw and eyelid joints follow existing speech and pause clocks. `releaseCharacterArtIn` detaches imported instances before scene disposal so cached geometry remains valid across ship/Kaiju transitions. `tools/art/build_showcase.py` is the editable original Blender source for four manifest-backed characters.

## 3D starfighter operation

`space-combat.js` owns the temporary three-dimensional flight simulation, finite projectiles, swept contacts, lock/torpedo/flare rules, escort route and frigate system tiers. Flight heading uses yaw/pitch with automatic visual banking; position moves through three-dimensional space, while HUD bearing, lead and ship meshes consume state only. A system's destruction disables its corresponding warned turret. No renderer, DOM or storage writes occur in simulation.

`space-world.js` owns original faction/craft geometry, the frigate's aiming guns, an original textured planet, instanced asteroids/bolts, bounded bursts and the trailing camera. Reset the camera and captions on resupply/retry. `space.js` coordinates actual inputs, standard-controller support, pause/blur/disconnect safety, existing original music/engine/voice audio and results. Audio controls stay in the pause/briefing panel.

`space-records.js` stores only validated primitive config, stage, lease and counters under `outer-rim-space-operations-v1`. Deployment/retry claims a fresh attempt token; stale tabs, regressing counters, skipped stages and repeated final settlement are rejected. Save errors hold the result until the pending write succeeds; checkpoints never contain live flight actors. Current-stage telemetry autosaves, but restarting that stage reconstructs its initial fight with full supplies. No fleet settlement, casualties, ground checkpoint or other simulation bank is written. `space-menu.js` is reached through the physical station and directory on both ships. `scripts/space-browser-review.mjs` injects its private controls only into intercepted test responses; production exposes no review globals.

### Expanded space content and presentation

`space-content.js` owns eight craft profiles, five operation definitions, enemy roles, capital blueprints and collider descriptions. The default/missing operation ID is `rishi`; its old record keys are retained. New operation records prepend a stable operation ID. `space-abilities.js` consumes narrow firing, damage, sight and event callbacks; it never owns persistence or rendering. Pods, moving raid targets and station-defence timers remain ordinary simulation data. Carrier wings are bounded and dead rigs are pruned; destroyed launch systems stop reinforcements.

`space-expanded-art.js` supplies six new craft and three additional original capital silhouettes. `space-mission-art.js` supplies relay platforms, transports, station/pod geometry and pooled ability presentation. Ship orientation uses an upright look frame plus banking; real player muzzle offsets use the same heading, pitch and bank. Instanced moving lasers and mines disable frustum culling because their cached geometry bounds do not follow instance movement between stages. Static debris retains normal culling. The base native gate now verifies the invisible-laser regression with an obsolete bound and actual draw callback; the expansion gate reviews all new operations and powers through production input, including virtual-pad L1/R1.

## Online two-player rooms

`src/modes/online/online-rules.js` derives all 55 heroes and 13 Arena maps from the shared catalogues, with canonical difficulty health/damage, input validation, shared movement/collision and swept cover checks. `online-abilities.js` adapts shared signature powers to server-owned targets and clocks. Guard eligibility, directional flips, float jumps, saber rhythm and character art use the same shared modules as offline modes. `online-navigation.js` supplies bounded per-target route fields. `online-simulation.js` owns 20 Hz authoritative combat, finite swept bolts, warned enemies/giants, continuous jumpable shockwaves, three-second rescue holds, down/bleed-out states, the shared Arena perk catalogue, configurable Boss Battle rounds and results. It imports no DOM or persistence. Online power targeting/damage remain mode adapters; costs, cooldowns and identities come from the canonical hero catalogue.

`online-server.js` attaches the `ws` upgrade handler to the ordinary Node server. Rooms have at most two authenticated seats with unguessable reconnect tokens; room codes and public snapshots never contain those tokens. Only the host configures/starts, both seats must be ready, and both must vote for rematches. Input sequence/counter baselines survive reconnect/round reset; invalid/stale inputs and positions/damage supplied by clients cannot mutate authoritative health. Active inputs expire after 300 ms. Either player's pause, hidden tab or disconnection freezes the shared simulation. A disconnected seat has 30 seconds to resume, then the remaining player's match ends without a fabricated win. Server restarts lose temporary rooms. A bounded room/socket/message/payload/outbound-buffer policy limits the single-process free host; multiple service replicas require shared room routing and are not supported.

`online-client.js` owns secure endpoint validation, reconnect credentials in a separate sessionStorage key, ping and bounded retries. `online.js` coordinates native keyboard/mouse input, lobby, team/opponent vitals, upgrade votes, pause and original local audio; it never settles campaign/fleet/simulator records. `online-world.js` reuses character art, poses, dances, stadiums and monster choreography; remote actors interpolate snapshots and the local renderer replays unacknowledged horizontal inputs. Damage and revives are never predicted. Render pools are bounded and moving bolts do not use stale instance bounds. The online station uses the previously vacated right-side deck position. The four generic deck NPCs are retired; existing Yularen/Satine mission holograms remain.

The Render free-service blueprint still runs `npm ci --omit=dev` / `npm start`; `ws` is the only new runtime dependency. HTTPS/WSS is supplied by Render. The existing Pages site can connect to the explicitly selected Render origin. `/api/health` reports online protocol/capacity, with a public non-credentialed CORS response. Socket origins allow the same host, the repository's Pages origin, the known Render origin (or `RENDER_EXTERNAL_URL`) and explicit `ONLINE_ORIGINS` entries. No TURN, database, paid API, matchmaking account or persistent multiplayer progression is introduced.

### Mission-aware ship advisers

`mission-advisers.js` derives a mission-lead contact from the next fleet chapter (or a same-side pending Story deployment). Freeplay does not replace the Story contact. `hub.js` passes that derived roster to `hub-world.js` when building the ship; normal mission returns/reloads rebuild the projection for the new saved chapter. Satine/Yularen remain as supporting archives, and the four retired background NPCs remain absent. Completed routes have no invented mission lead.

`ship-crew-models.js` uses the selected hero's recognisable procedural rig for that archived projection and the shared hologram material treatment. No live historical encounter or new spoken recording is implied. `crew-briefings.js` uses the actual chapter/hero/location/objective for all mission advisers, handles pending/completed routes, and keeps archive topic text distinct from legacy recorded crew dialogue. Each adviser can open the current fleet orders; Satine's optional relief replays remain separately labelled. Adviser selection/conversation never writes game progress.


## Direct terminal launches and Arena refinement

`arena-form.js` renders the same hero/map/difficulty/rule form in the ship terminal and standalone setup route. Confirmed terminal launches carry `autodeploy=1`; ground, Kaiju and flight coordinators deploy after validating and initializing their mode. Plain deep links retain their briefing. Invalid/replaced saves retain a visible explanation. Automatic deployment waits for real input before requesting pointer lock; changing controls never re-deploys the mission.

`static-raycast.js` partitions immutable ground geometry into unrendered triangle patches for collision queries, preserving original face IDs, UVs and hit ownership. `battle-targeting.js` rejects scenery outside the swept camera footprint before detailed corner raycasts. Arena scenery collision exclusions apply after mesh merging. Neither change removes scenery or changes movement/shot cover. `jump-flip.js` captures a horizontal somersault axis from travel on the second jump and resets the complete pivot quaternion on landing; float jumps are unchanged. Kaiju movement is transformed back into the hero's facing frame before selecting the axis.

Arena countdowns delay arrivals without suspending player physics, combat or cooldowns. Standard Easy Arena spends a threat budget across ordinary troops, specialists, rivals and giants. Heavy/shielded units consume more budget and unlock later, while higher difficulties retain their existing wave plans. Explicit encounter modifiers retain their early encounters; the first rival and giant waves introduce that threat alone. Saved reward breaks keep their existing format.

Arena giants use `arena-kaiju-rules.js` species health and whole articulated body projectile intersections, instead of the ordinary human capsule. HP thirds select attack phases without a transition cutscene or apparatus gate. Kaiju Clash retains its authored armour, weak points, counters, phases and team swaps.


## Arena coliseums and defensive combat (6.42)

`arena-content.js` owns thirteen simulator profiles, five Arena-only world identities, physical circle/ellipse bounds and radial clamping. New world identities resolve only with `arena=1`; they do not enter campaign planet lists. Layouts scale cover/arrival positions to each footprint. The coordinator, camera and giant bridge share bounds; instanced spectators remain presentation only. `online-arena-layouts.js` now re-exports the solo Arena layout factory. Both modes share cover, footprint and multi-gate arrivals.

`soloArenaIntroduction` runs after encounter modifiers. It removes escorts only on the first rival and first giant wave for that difficulty/rule. Normal subsequent waves, save schemas and historical records remain intact. The director owns the persistent top-right rival/Kaiju health panel; the common aimed-target readout also uses names and health at the top right. Arena never observes mission camera moments, and critical-health tactic cutaways are retired globally.

`hero-guard.js` supplies the horizontal forward cone and explicit projectile reflection policy. Guarded blockable bolts do not require a new parry window or spare posture/energy to stop HP damage. Melee posture rules remain separate. Sonic rings explicitly prohibit reflection, including during Soresu. Obi-Wan's timed Soresu returns ordinary projectiles toward their origin and protects from every bearing while action locks permit defence; main, Clash, rival and online adaptations retain the signature. Kit's forward push uses real cover checks and collision-resolved motion, with giant knockback immunity.

Online connection chooses its endpoint internally. The entry panel asks only for a name and room creation/join; hero/mode settings unlock after both players connect. The existing host/Ready/start checks remain authoritative. Arena configuration links return to the ship's shared panel with the actual played hero, preserving story progression.

`tools/vocal_performances.py` derives brief nonverbal exertions from a stock voiced vowel instead of speaking spelled grunts. The bake uses version 3, with global DC correction and fades. Voice manifest delivery revision 4 invalidates cached atlases, including unchanged dialogue profiles. `tools/audit-audio.py` decodes every cue in all 86 banks and every shipped sound/music file; the checked-in report contains signal measurements, not a claim of professional acting or individual human listening to every line.

## Field assignments and presentation (6.43)

`story-field-content.js` appends eight fleet assignments without inserting into existing routes or changing old IDs. `story-field.js` owns finite survival, escort, cargo-return and unordered capture rules; `story-field-world.js` owns their props and caretaker rig. The encounter coordinator owns enemy combat, F locks, difficulty, checkpoints and outcomes. Validated `fieldStory` state is optional in version-two battle checkpoints, so older checkpoints remain readable. Carrying cargo slows travel only within that assignment.

`story-deployment.js` transfers authored Frontline and Starfighter chapters into their existing modes. `story-mode-bridge.js` binds their saved run ID to the current pending fleet lease in a separate versioned link. Resumes retain the mode's secured stages. Only an authoritative saved stage-three run can settle that exact chapter, once. Defeat does not erase secured stages; returning to the ship offers the existing resume/withdrawal controls. Ordinary optional mode runs never advance the story.

`landmark-content.js` owns six new named locations; `landmark-world.js` builds architecture before scenery collision registration and consolidation. New Frontline routes can reuse this architecture while retaining their own paths and covers. Their geometry and objective routes are checked together.

`score-library.js` owns rotating score pools, tempo metadata and a session-local playback cursor, separate from game saves. `score-state.js` resolves actual victory/defeat moods. `station-layout.js` owns one form/footer layout while retaining native validation. `mode-previews.js` displays actual map layouts and generated renders of original rigs. `sniper-scope.js` owns only the overlay; each mode retains its camera and authoritative aim/fire rules.

## Earlier-era archives (6.44)

`old-republic-content.js` appends six separately labelled archive heroes after the previously saved fleet entries. `old-republic-abilities.js` owns their callback-driven ground powers; Kaiju and rival controllers carry explicit adaptations. `old-republic-models.js`, `old-republic-worlds.js` and `era-ability-visuals.js` own original articulated designs, location architecture and bounded cosmetic pools. `era-enemies.js` owns seventeen enemy definitions, committed warnings, delayed fire and interruptible attacks. Enemy casts recheck line of sight and recovery prevents movement.

The temple assault extends the optional field director with twelve finite defender groups across three gated halls. `powerFantasy` belongs to this authored story deployment only, leaving ordinary simulations balanced. Gate colliders invalidate navigation when cleared; old corpses retire between groups. Semantic hall/wave validation supplements the existing checkpoint format. No existing chapter, hero, map or fleet route index changes. Online also derives its roster from the current hero catalogue.

## Online Starfighter

A third private-room mode runs in `src/modes/online/online-flight-simulation.js`. Two current selectable craft defend separate capital ships. Inputs expire, projectiles use swept 3D collision, shield damage precedes hull damage, and only the authoritative server awards a capital victory. Simultaneous destruction draws. Fighters respawn after ten simulation seconds; pausing/disconnection also freezes that countdown. The existing lobby, Ready, reconnect and mutual-rematch protocol is reused. Shared craft data and `space-abilities.js` own all eight craft signatures. `online-flight-world.js` reuses current ship art and interpolates presentation only. No campaign or flight records are settled by multiplayer.

## Held hero controls

`src/characters/runtime/jetpack-flight.js` is the shared pure thrust/fuel/height controller for Jango. Each mode owns its collision and energy state. Holding Space is a level input, separate from jump edges/counters; online validates a `jumpHeld` boolean, expires stale input and clears it on pause. E makes the existing six-second jet boost fuel-efficient. Normal thrust consumes energy; exhaustion requires release before restarting. Kaiju keeps Space until actual key-up and still uses edges for ordinary double jumps.

`src/combat/lightning-stream.js` owns a fixed vertex buffer with continuously connected branches. It never applies damage. Sidious's ground, Kaiju and online adapters provide actual input/phase/energy eligibility and collision-clipped endpoints. Damage ticks keep their existing cadence and simulation ownership. Streams are hidden on release, F, pause and defeat, and disposed with their owning scene.

## Current online Arena boundaries and budget

Online arrivals use `onlineSpawnPoint` against the same footprint/cover tests as movement. The retired Mandalore arrival ring has no valid points inside its newer stadium, so the server must resolve a clear fallback rather than spawning at a fixed outside coordinate. All thirteen maps have rules tests for player and natural first-giant arrivals. The first giant is presented alone (wave 6 on Medium+, wave 14 on Easy); later mixed waves retain infantry. The HUD announces the first giant milestone.

Online navigation keeps static occupancy per body radius and at most 24 LRU typed-array reverse fields, rather than repeating scenery collision queries for each moving target. Balanced graphics caps pixel ratio at one and uses a single instanced contact-shadow pool; High retains dynamic detailed shadows, while Performance lowers resolution. These are client presentation settings, not changes to server hit checks.

Both lightning heroes now use canonical damage/range and forward-cone multi-target contacts in co-op, without the retired PvP damage caps. Server snapshots carry actual struck target IDs; the common fixed-buffer lightning renderer connects to those moving bodies and clips against scenery. The same renderer and two-hand pose are used on ground and in Kaiju. The online camera moves over the shoulder for these casters, and their reticle projects the real casting axis. This keeps a level stream visible rather than hiding it behind the character's back.

## Shared online encounters (6.46)

Co-op calls the shared Arena wave-plan, roster, upgrade eligibility, arrival selection and creature adapters. Extracted pure `enemy-catalog.js`, `planet-catalog.js` and `level-layouts.js` keep content available to Node without browser URL state. Their original browser modules retain re-exports. Boss Battle environmental rules/art and valid fighter arrivals are shared by the offline and human-vs-human adapters; match rounds use `createBossMatch`. Round resets resolve positions against the selected layout.

The online enemy bridge uses vendored vector math and headless Groups to run existing specialist/rival decisions. It constructs no renderer, canvas or DOM and strips private actor graphs from snapshots. Kaiju controllers publish actual attacks/hazards; clients interpolate their ages, retain stable identities for shared sound observers and render the same choreography/effects. Each living teammate samples canonical hazard contact geometry; only the host applies health changes. Online input, revive, targeting and transport remain mode-specific adapters, rather than running the entire single-player coordinator on a server.

Capital assault has shield/opening/exposed/evacuation phases. `capital-assault-rules.js` supplies shared half-extent collision boxes, chamber bounds and core positions for simulation, carrier art and camera collision. Shield overflow cannot hurt hull. Only shots launched inside an open enemy chamber may damage its reactor, with a per-window hull limit. Twelve-second evacuation precedes sealing; all trapped fighters die even with respawn protection, hull progress remains and shields restore. Phase clocks and ten-second fighter respawns advance only with the unpaused authoritative match.

Ordinary troop profiles are shared through `base-enemy-rules.js`, including commando melee, droideka rolling/deployment, firing intervals and wind-ups. The online adapter retains magazine breaks and warned artillery. Client actor caches compare the requested catalogue identity, not a variant model’s base kind, to avoid repeated construction and disposal on every frame.

## Hazard arenas (6.47)

`src/modes/arena/hazard-arena-content.js` provides three opt-in platform layouts, map profiles, duel starts and the shared `hazardFloorAt` footprint query. Both `createTerrain` and `onlineFloorAt` call that query. The layouts enter Arena and the existing Boss Battle catalogue without changing old IDs or Story missions. `hazard-arena-world.js` builds original geometry at the same deck height; distant sand/lava/shaft bottoms remain unsupported scenery. Only these locations suppress generic world clutter, retaining their authored cover and structural colliders.

Navigation grids and NPC motion reject void. Forced falls still kill troops and credit their last attacking player. Giant controllers restore supported footing after attempted movement into a gap. Online casualties fall without leaving an unreachable rescue interaction, and floor landing requires a crossing from above, matching ground physics. Shared pause and round settlement remain owned by their existing mode coordinators.


## Cinematic blade duels (6.48)

`src/combat/blade-duel-rules.js` is the pure, shared five-game state machine. Eligible close-range primary contacts roll five percent, with a fifteen-second recovery after a contest. Eligibility uses the existing saber guard catalogue, including Durge, Vizsla and the two saber-bearing lightning heroes; ordinary riflemen and giant creatures do not enter blade duels. F interactions, airborne separation and obstructed contact cannot start one. A contest replaces its triggering hit.

`blade-duel-presentation.js` owns reversible joint poses, blade contact, pooled sparks, a scenery-aware side camera and the flip/spin/feint/block/final-strike sequence. Gameplay collision roots remain fixed. `src/ui/blade-duel-ui.js` owns mouse/keyboard contest controls; its stylesheet lives in `styles/blade-duel.css`. Pose caches and Vizsla's selected weapon are restored on finish/reset. The precision, directional and footwork games alternate defensive turns; the target game alternates planting and defence, adds one target and shrinks targets after each successful defence. The five-second lock allows one tied overtime; unresolved ties resume without damage, while a two-minute safety limit settles prolonged contests from their scores.

The ground coordinator renders only the contest while it is active, suspending ordinary combat, cooldowns, mission clocks and ambient/creature updates. Online `stepOnlineMatch` advances only the contest before touching battle time; the server accepts validated, sequenced `duel-action` messages from the authenticated participant seat. Clients never choose the winner or damage. Online protocol three requires older tabs to reload before joining, since older clients cannot answer contest prompts. Public snapshots omit AI random state and input gates. Room pause/reconnect applies to the same contest state. Ordinary input buffers clear at both boundaries. Damage is applied once at the final strike: the greater of thirty and one quarter of the loser's remaining health, capped by remaining health, bypassing normal mitigation and retaining ordinary death/down/reward bookkeeping. Temporary contests introduce no save schema or campaign changes.

Browser review interception suppresses every ordinary/cinematic render call during controlled ticks, then renders explicit screenshot frames. This prevents a new render path from accidentally turning controlled simulation checks into hundreds of software-rendered frames.

## Shared setup and readability polish (6.49)

`src/ui/setup-polish.js` decorates the existing offline mode forms; it does not replace their launch handlers or introduce another configuration screen. The original select controls, hero loadouts, map previews and game URL builders remain authoritative. Search/role tools are collapsible, preserve the current choice and support Enter/Escape without submitting the form. Favourite and recent shortcuts validate against each field's options. The hero role filter derives from the shared character catalogue/guard rules. Location tools cover maps, dedicated creature encounters and operations; difficulty and encounter-rule fields are never shuffled. Existing Boss Battle swap/randomise controls dispatch their change events so summaries and preferences stay synchronized.

`qol-preferences.js` owns the optional, device-local `outer-rim-qol-v1` bank: offline setup values by mode/ship side, Freeplay filters, favourites, recents, a return guidance target and display preferences. It never reads or writes campaign outcomes, checkpoints, inventories or online room credentials. Invalid/obsolete options are ignored, explicit URL selections take precedence, and blocked/quota-limited storage retains UI choices in memory for that visit. Launch guards reject duplicate submissions, report invalid fields beside the action dock, recover after failed navigation and reset on `pageshow` so browser Back remains usable.

`qol-display.js` applies optional text/caption sizing, interface contrast and reduced menu/ship motion. Settings live inside ship Help and existing pause/settings surfaces. Key text elements retain their original font baseline when scaled; captions have a separate scale. `styles/qol.css` owns these rules and responsive setup controls. Ship holograms/rings use a fixed pose when reduced motion is selected.

`ship-navigation.js` owns pure proximity hysteresis and nearest-first searchable directory ordering. The ship world retains actual F targets, collision and guidance. Dark-ship Freeplay is separated from Online; signs, holograms and colliders share its station record. Guidance has explicit arrival/cancel states. Returning to the ship can guide the player toward the last physically used station without moving the avatar or changing story progress. Opening a dialog cancels/relinquishes camera dragging. `blade-duel-readout.js` owns growing-target instructions, defence feedback, local results and exchange progress; it never changes contest rules or damage. The overlay restores focus to gameplay or a visible result action after completion.


## Additive content expansion (6.50)

`world/expansion-locations.js` is the pure shared catalogue for ten optional theatres. Story, Arena, Boss Battle and network rooms resolve the same IDs and authored cover. `expansion-world.js` renders these locations and six simulation-clock background vignettes; Arena boundaries visibly match the authoritative containment shape. Only authored cover enters navigation. Scenery stays outside travel routes and combat collision.

`wildlifeProfilesFor` appends original populations first, then new habitats. The first nine legacy actors and earlier additive animals retain checkpoint indices. Species have separate bounded navigators so larger bodies do not alter older animals’ clearance. `expansion-fauna.js` owns ten original articulated species and reversible poses; all share evacuation and nonblocking background placement.

`combat/expansion-enemies.js` supplies sixteen variants to the existing shared enemy controller. Explicit warnings, burst counts, damage, recovery, range and reflectability supplement its original defaults. `expansion-enemy-models.js` supplies equipment/anatomy. Voice-family metadata resolves even without a renderer on network events. New story commanders use the existing two-phase boss patterns.

`characters/expansion-characters.js` appends four archive heroes through the canonical roster, powers, models, voices, portraits and story generators. An optional `missionWorlds` selects different theatres per chapter; old arcs retain their original world. Fleet order and old chapter IDs are unchanged. The stories are original archive assignments, with Legends labelled and later established events preserved.

`starfighter/space-content-expansion.js` adds six craft, eight operations and four tiered capital blueprints/physical hull sets. The existing combat, save, input and network systems consume them. `space-expanded-art.js` supplies unique silhouettes and matching weapon/drive mounts. Existing Rishi records migrate exactly as before.

`combat/blade-finisher-content.js` supplies ten cosmetic winner choreographies to the shared solo/network duel presenter. Damage stays with the controller’s 3.85-second contact and all captured joints are restored. No extra minigame, reward or save field is added. Sixteen optional discoveries extend the existing journal bank. Ten existing voiced heroes receive six additional lines each, with four full new hero banks. Runtime still uses static local MP3 atlases.

The numbered content ledger is `docs/content-expansion-100.md`. `test:content-browser` renders actual models/props/finisher poses and checks native MP3 cue playback in isolated presentation fixtures. This supplements the real mode/input gates; it does not establish unaided balance or actor-quality voice performances.

New capital target approaches are checked with the actual inclusive segment/box routine, not just point-inside comparisons: a target exactly on a hull face can still be unshootable. Engine targets sit clear of their physical housings. Expansion worlds have procedural planet surfaces appropriate to their setting, including dark Sullust lava seams, Mon Cala water and Coruscant city lights.


## Second additive pack and simulator map coverage (6.51)

The second pack extends the same catalogues through `second-expansion-*` modules in their owning folders. It adds six locations, eight species, twelve enemies, four complete hero archives, eight operations/four craft/four capitals, twenty discoveries, twelve six-line voice extensions, twelve finishers and ten background mechanisms. Components of a complete hero are not counted as extra ledger items. Existing fleet chapters, old maps, powers and saves retain their stable IDs.

`world/battle-map-catalog.js` forms a pure union of ordered Story worlds and Arena-only worlds. Both Boss Battle’s form and `onlineDuelMaps` consume it. The five regular Arena-only stadiums resolve their actual Arena layout/rendering and containment in solo and server duels; they no longer silently fall back to Geonosis. Solo/co-op Arena retain their separate shared 32-map catalogue. The fix does not append simulator-only maps to the ordered campaign bank or inject ground maps into flight/Kaiju encounters.

New authored scenery uses the existing simulation clock and stays paused during menus/cinematic duels. The new heads replace inherited hair rather than layering over it. The same actor factory, feet and pose/restoration helpers serve their live models and generated portraits. See the second numbered ledger and release notes for executed verification and limits.


## Per-character finisher choices (6.52)

`combat/personal-finisher-styles.js` authors each character’s three names, movement family, reach, weight and direction. `personal-finisher-sets.js` composes three personal exchanges, retaining the earlier authored finisher as the first option where present. `heroFinisherSets` supplies all 63 characters with three distinct definitions. Presentation and animation primitives are shared; there is no separate class or copy of the finisher engine for each hero.

`blade-duel-rules.js` selects `finisherVariant` exactly once on a resolved win using the authority’s duel RNG. `publicBladeDuel` includes it, so solo and both online clients apply the same personal routine. A draw has no choice. `blade-duel-presentation.js` reads that stable index and restores the captured rig each frame. Complete rotations use whole revolutions; heavy braced pivots ease back to their starting orientation rather than snapping from a partial spin. The impact remains at 3.85 seconds. Existing blade eligibility is unchanged: 39 eligible heroes use their 117 choices; the remaining character definitions do not enable ranged fighters to enter blade minigames.

Character consistency comes from shared `hero-catalog`, `hero-powers`, traversal/guard rules and the actor factory, backed by cross-mode tests. Separate mode adapters still own targeting and authority. Sharing a class alone would not establish behavioral parity; changes to an adapter need actual simulation/input checks. The existing shared-mode suite checks every hero’s base health/damage and E cost/cooldown on four difficulties, and the online power suite verifies actual bounded effects and cover rules.


## Hero runtime policies and deployment consistency (6.53)

The shared pure `characters/hero-runtime.js` references `heroes`, `heroAbilitySpecs` and traversal rules without copying another roster. Its held-primary and second-jump policies are consumed by the ground coordinator, Kaiju adapter and online simulation/presentation. This removes duplicated Sidious/Plagueis lists and separate second-jump flip/float decisions. Mode coordinate conventions remain explicit at the adapters; the common directional flip axis and continuous stream renderer remain unchanged. Range, damage, energy costs, jumps and float behavior keep their existing balance.

A prefab-like character architecture consists of canonical definitions, shared behaviors and a mode context providing input/targets/collision. It does not require one class per hero. The current runtime centralizes these policies; some ability execution still belongs to mode adapters and needs parity checks. Data sharing alone does not prove identical behavior.

Online compatibility now uses `3:<gameVersion>` rather than accepting every content release with wire protocol 3. `game-version.js`, package metadata and the lockfile must advance together. Application modules on the Node server use `Cache-Control: no-cache`; MP3 range/caching behavior is retained. This prevents mixed *release* connections and reduces stale module reuse, while a developer still must bump releases and test actual behavior. There is no permanent guarantee against future adapter bugs.

`tests/hero-runtime.test.js` covers the canonical references, held-primary blocking states, actual 1v1 damage/channel/release, directional second jumps and release identity. `ONLINE_REVIEW_PART=hero-parity` uses two real browsers for Plagueis's continuous primary and Anakin's backflip in 1v1, including both-client geometry. Placement/target health and freezing an already-observed jump for inspection are controlled fixtures. Full online and terminal gates remain required for changes to held controls.

## Source ownership and reusable ground targeting (6.54)

Character modules are now split into `definitions/`, `runtime/`, `abilities/`, `models/`, `animation/` and `effects/`. World modules are split into `catalog/`, `layouts/`, `geometry/`, `locations/`, `environment/`, `life/` and `interactions/`. Legacy Canvas character/world modules are isolated under `legacy/`. Public HTML routes, assets, content IDs and persistence schemas remain stable. See `project-structure.md` for ownership; `module-locations.json` preserves historical filename lookup.

`combat/ground/ground-lightning.js` owns ground lightning targeting and transient arcs. Its explicit injected world dependencies and live state getters preserve synchronous hit/duel transitions and character replacement. It does not instantiate a second hero or snapshot mutable combat state. The coordinator delegates through its existing entry point. Online passive recovery now calls the same pure policy as ground and Kaiju modes.

The syntax gate also verifies source imports, HTML script entry points, unique source basenames used by native browser fixtures, and historical module destinations. This is incremental decomposition: the ground coordinator and mode-specific ability adapters still contain substantial logic and require continued extraction with parity checks.

## Hold-F terminal minigames (6.55)

`story/field-challenge-content.js` registers the ten field challenge kinds and four authored Story assignments: Anakin chapter 2 uses holographic combat, Tech chapter 2 uses command memory, Echo chapter 2 tunes frequencies, and Padmé chapter 2 opens a timed pin lock. Other first challenges keep their authored type; the ordinary side-objective pool includes the additions. Existing challenge completion flags and mission IDs remain unchanged.

`legacy/holo-battle.js` adapts the original Canvas arena simulation into a bounded, disposable combat archive. It selects a supported archived pilot, maps the current difficulty, and calls `stepArena`; it never settles a classic chapter or writes saves. `holo-battle-view.js` reuses the original character/scenery/effect drawing functions with an archive HUD. These modules load lazily only when opening holographic combat. Their archived pilot is explicitly labelled, rather than pretending that a legacy hero is the current 3D hero implementation.

`story/field-puzzle-rules.js` contains pure light-grid generation/solving, memory, frequency and timing rules; `field-puzzle-view.js` draws them. The nine-square solver offers progressively more specific hints for the current board. Undo and reset preserve elapsed time. Moving after a hint clears its stale highlighted suggestion. Memory ignores input during playback and replays the same pattern after a mistake; signal tuning requires a continuous accurate hold; missed pin timings preserve secured pins. Timing windows are wider on Easy.

`field-challenges.js` owns modal input, focus containment, pause/resume and the existing result callback. Losing focus pauses minigame clocks. Escape remains an unfinished objective without a penalty; losing retains the existing half-current-health/ambush rules outside training. The 3D encounter remains in its existing challenge state throughout, so health, enemies, energy and encounter timers cannot advance. Lazy-load completion is guarded against abort/reopen races. Public classic links remain valid.

## Frontier theatres and expanded terminal/duel content (6.56)

The shared `bladeDuelChance` is 0.075 per eligible close-range primary contact in both ground play and authoritative online simulation; the existing eligibility checks and fifteen-second recovery remain. The shared seven-game state machine adds a two-step timed parry/riposte and a feint-reading contest. AI uses difficulty-specific accuracy; native UI and network snapshots share the same stage flags. Ripostes require two separate accepted clicks, and a guard during the feint is premature even if its direction happens to match. Duel presentation includes the reversal and false strike; the existing per-character finishers and damage rule remain.

`story/terminal-workshop-rules.js` and its view add two cargo docking layouts and three simultaneous coolant gauges. Story's Hunter chapter 2 and Fives chapter 2 use these hold-F challenges; the side pool also includes them. Cargo reset preserves the timer and current bay. Valve stability resets if any gauge leaves its band. The existing modal pause, abort, failure and save-isolation rules apply.

`world/catalog/frontier-theatres.js` adds Varykino, Kessel's spice depot and Endor's bunker clearing to the shared simulator map catalogs. These are Arena-only locations rather than additions to saved Story planet order. `frontier-theatre-world.js` builds pergolas/island villas, silos/rails/elevator structures, or redwoods/bunker architecture outside the battle floor; authored cover remains the collision authority. Solo/co-op Arena and solo/online duels consume the same registrations.

Three `combat/frontier-enemies.js` profiles join the common infantry roster: a two-shot marksman, slow-ordnance enforcer and warned scout sniper. Shared enemy execution, explicit equipment dressing and existing voice banks are reused. `frontier-fauna.js` supplies articulated veermok, Kessel energy spiders and Endor bordok; `frontier-wildlife.js` supplies background populations. They retain existing habitat placement, shot-triggered evacuation and nonblocking rules. Spider audio reuses the existing arachnid bank.


## Chronicle expansion (6.57)

`chronicle-characters.js` adds two data-defined heroes to the shared catalog. Personal powers remain in `hero-powers.js`; the ground, authoritative online and Kaiju adapters apply actual target damage and resource rules. Nihilus’s Force Drain transfers measured health loss, clamped at zero for overkill and at maximum health for its owner. Presentation owns pooled red branches and never grants healing. Sabine uses shared jetpack traversal; her delayed explosive uses the authored blast radius and cover checks.

`chronicle-locations.js`, `chronicle-world.js`, `chronicle-enemies.js` and the Chronicle fauna/data modules own the six shared locations and their content. Habitat spawning dispatches the same creature models as direct model previews; a regression test prevents silent generic-model fallbacks. Map selections derive from the common expansion catalogs.

`chronicle-field-assignments.js` supplies sixteen new assignments. `storyFieldEntries(side, true)` appends them after all existing era archive entries; the original default entries keep their old positions. The complete pre-expansion fleet sequence is frozen in `tests/fixtures/fleet-before-chronicle.json`. Flight/Frontline keep their existing validated mode leases and stage checkpoints.

`chronicle-puzzle-rules.js` / `chronicle-puzzle-view.js` separate four terminal games from canvas/input orchestration. Shared blade duel rules add twin guard, three-beat exchange and slip/counter using existing authenticated input types. Solo AI and online authority advance the same rules; UI and joint poses do not own damage or battle clocks.

### Chronicle reinforcements

`reinforcement-enemies.js` owns the five extra troop kits; `enemy-projectile-style.js` applies their shared projectile properties in ground and headless controllers. Online rendering uses bounded instanced pools by projectile style. `reinforcement-theatres.js` owns walkable deck layouts, while its world companion renders them. `kaiju-walker.js` owns AT-ST phase gates and attacks; separate walker model, effects and world modules handle presentation. Held equipment audio uses `character-audio.js` in online as well as ground and Kaiju modes. No character catalogue is copied into a mode.

## Recorded Story epilogues and exploration soundscapes (6.58)

`story-epilogues.js` derives read-only per-hero debriefs from successful Story records and previous completed-hero markers. It uses the exact chapter outcome or fleet report and never upgrades a partial mission into a completed arc. `story-epilogue-content.js` authors personal reflections; the UI panel owns selection/reply disclosure. The ship's separate archived debrief projection does not replace its next-mission lead. No new campaign save key or outcome mutation is introduced.

Exploration music still passes through `habitatMusic`, `score-library` and the existing soundscape director. New assets are static MP3s generated offline from original phrases in `tools/exploration_arrangements.py`; runtime does not require Python, FluidSynth or a soundfont. Environment Foley uses the same lifecycle and effects settings for the new beds. Original background assets remain available.

## Assembly-annex Story assignment (6.59)

`ordered-field-assignments.js` appends new missions after the complete earlier fleet sequence. `factory-shutdown.js` owns bounded production, uninterrupted holds and persistent shutdown flags using the existing field snapshot shape. `story-field.js` delegates this kind while retaining its ordinary survival/extraction rules. The ground adapter owns canonical enemy creation and checkpoint writes; no renderer changes progression.

`factory-line-world.js` supplies independently animated machinery, solid cover and owned colliders through `story-field-world.js`. `ordered-locations.js` registers the shared annex, and its location renderer keeps architecture beyond navigable bounds. Arena/duels use the same base map without Story-only objectives. New content must continue appending rather than inserting into earlier saved routes.

## Downed-pilot field archive (6.60)

The pilot definition reuses the escort director with `pilotRescue` metadata. `pilot-rescue.js` owns its recorder stage; existing escort state owns activation, travel, survival and extraction. Two captured flags record the recovered recorder and once-only interception, avoiding a new save bank. The pilot stays out of hostile targeting before rescue; the existing escort getter exposes it afterward. Checkpoints retain wounded health.

`pilot-rescue-world.js` reuses the canonical V-19 art, places its physical wreck beside a clear approach, and supplies flight gear, smoke and the recorder prop. Its resources/colliders remain owned by `story-field-world.js`. Optional health display in `friendly-identification.js` does not change other labels. The ordinary planetary squad scenario and foundry sequence exclude dedicated field missions, so objective ownership remains unambiguous.

## Republic supply defence (6.61)

`supply-defense.js` owns three finite defence stages, separate integrity, energy-funded repairs and checkpoint transitions. `supply-defense-world.js` owns distinct depot rigs and movement boxes. A stable `fieldSupply` allied target moves to the current depot; shared enemy targeting and `actorIntersection` apply actual damage. Inactive/secured depot bodies are static cover, while the active body is exclusively the damageable target. The shared encounter-health HUD labels it DEFEND. `story-field.js` validates optional supply integrity without adding save keys or changing old chapter rules.

## Linked shield assault (6.62)

`shield-assault.js` specializes capture fields when `shieldAssault` is set: two contested F relay holds unlock a third generator hold, with checkpoints and a finite counterattack. Captured flags carry the dependencies; semantic validation rejects a completed generator with live shield links. `shield-assault-world.js` owns relay towers, visible links, the shield and opening housing. Its solids and movement boxes are removed by the field world's existing lifecycle. Rendering never completes objectives or deals damage. Other capture missions retain their rules.

## Ordered background populations (6.63)

`ordered-wildlife.js` appends populations after the existing wildlife catalogue, preserving every older ambient actor index. `nuna-model.js` supplies an articulated ground-bird rig through the shared habitat factory. The existing ambient controller owns safe peripheral placement, movement, first-shot evacuation and checkpoint restore; the model only poses joints. New birds have disabled movement and combat colliders and cannot award rescue supplies.

## Shared grapple specialist (6.64)

`ordered-enemies.js` appends specialist identities to the shared catalogue. `grapple-hunter.js` owns alternating hook selection, committed aim, victim identity, the bounded tether clock and interruption. The era controller calls it in solo and authoritative co-op. `grappleHit` delegates to existing projectile guard/damage; `tetherPlayer` delegates to collision and floor checks. No hero state or damage is computed by the renderer. `grapple-hunter-model.js` owns a reusable wrist cable and equipment; online snapshots include tether presentation fields only for grapple hunters, and both clients pose the same rig. Easy's existing threat budget delays elite arrivals.

## Story interaction polish (6.65)

Factory consoles share an authored offset between the model, interaction reach and required-objective guidance. `objective-status-mark.js` supplies pooled, noncolliding completion shapes for production lines and depots; field-world disposal still owns their resources. Supply repairs prorate energy to actual restored integrity, and status text reads the existing three-store snapshot. Recorder and generator animation follow simulation time, with completed restore distinguished from a live shutdown. No new save fields or mission sequencing are introduced.

## Hero-guide browsing (6.66)

`hero-guide-filters.js` owns pure guide-role matching, canonical faction/search filtering, URL restoration and bounded favourite toggling. The page reads existing `heroFavourites` from the optional QoL bank; it never writes campaign records. Hero permalinks remove filters that depend on another player's saved preferences. Native guide review covers keyboard focus, reset, reload, blocked storage, faction/role combinations and three viewport widths; the full QoL gate continues to exercise ship setup and navigation.

The field journal's DOM owner is `ui/field-journal.js`; pure `journalMatches` filters only known IDs. It reads names from the existing world catalogue and never writes Story progress. `world-discoveries.js` retains pickup/persistence ownership. Search-key handling prevents Escape from leaking through to the game resume handler. The scoped journal stylesheet does not alter combat HUD layouts.

## Read-only field reference

`ui/field-reference-content.js` contains append-only reference IDs and original tactic text. `field-reference-rules.js` resolves names, loadouts, enemy counters and Kaiju stages from their canonical catalogues. Arena diagrams sample `arenaContains` plus authored deck support through `hazardFloorAt`, and draw cover/arrival from `createSurvivalArenaLayout`; they are static approximate plans, not live tactical state. `field-reference.js` owns search, category, URL and DOM presentation without touching save records. Hero guide cards reuse the same authored hero tactics. Ship Help and paused combat offer access; paused links open a separate tab.

## Ship onboarding and player backups

`ui/ship/ship-mode-guide.js` owns the one-sentence mode descriptions used by the first-visit panel and station directory. `ship-first-visit.js`, `player-menu.js`, `player-backup-controls.js` and `ship-station-directory.js` are views with explicit callbacks; `ui/hub.js` retains travel, dialog and world ownership. The DOM helpers construct text with `textContent`.

A new player slot has `needsIntroduction: true` in its registry metadata. Acknowledging the guide clears it for that player only. Legacy slots without the property do not receive a surprise first-visit prompt. Explicit station links, returns and ship transfers keep their destinations; Help can reopen the explanation.

`story/player-backup-format.js` validates the bounded JSON envelope, unique slots, active identity and game-only string records without touching storage. `player-saves.js` owns capture, restore and rollback. Slot changes and backup imports assign a registry generation so an older tab cannot overwrite restored progress even when the active player's ID is unchanged. The browser must navigate/reload after activation. Imports require a separate preview and Restore click; file selection alone does not mutate saves.
