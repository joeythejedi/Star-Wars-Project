# 60-point improvement plan

Authorized 11 November 2026. Focus: the 3D game. Legacy side missions remain available. A check requires implementation and verification; major projects stay open until delivered. Earlier character additions will be checked against their intended mechanics before completion is recorded.

1. [x] Consistent primary/secondary/ability explanations in setup
2. [x] Short, specific mission briefings
3. [x] Unmistakable friendly summons
4. [x] Arena difficulty through combinations rather than endless HP inflation
5. [x] Consistent explanations of blocked damage
6. [x] Alternatives to unwanted side minigames
7. [x] Remembered Arena setup and quick follow-ups
8. [x] Less duplicate combat information
9. [x] Colour-independent danger and interaction symbols
10. [x] Fewer repetitive F holds
11. [x] Less repetitive incidental dialogue
12. [x] Consolidated upgrades and fewer duplicate objective steps
13. [x] Broader automated browser lifecycle coverage
14. [x] Clearer ship station signage
15. [x] Captions for important enemy attack sounds
16. [x] Saber, blaster and support Arena build identities
17. [x] Cross-mode balance of exceptional powers
18. [x] Arena results breakdown
19. [x] Restrained offscreen-threat feedback
20. [x] Behaviour-changing Arena upgrades
21. [x] Searchable hero guide and training links
22. [x] Consistent current documentation
23. [x] Fair, readable simultaneous Kaiju attacks
24. [x] Optional Arena encounter modifiers
25. [x] Combat practice room and diagnostics
26. [x] Curated Arena expedition with a final encounter
27. [x] Long-session performance and memory review
28. [x] Better stuck prevention and route repairs
29. [x] Environmental discoveries and local stories
30. [x] Arena suspend/resume between waves
31. [x] Better melee contact and reactions
32. [x] Better music transitions and quiet contrast
33. [x] Satine and Yularen mission-giving NPCs
34. [x] Distinct saber combat rhythms
35. [x] Personality-driven rival tactics
36. [x] Better camera collision and transitions
37. [x] Character-specific story mission mechanics
38. [x] Enemy teamwork and retreats
39. [x] Map variety through routes, elevation and moving landmarks
40. [x] Planet-specific civilian activities
41. [x] More varied Kaiju victory conditions
42. [x] Environmental lighting, materials and scale
43. [x] Wildlife feeding, nesting, hunting and avoidance
44. [x] Fives and an investigation-focused story
45. [x] Bo-Katan and aerial rescue gameplay
46. [x] Crosshair and precision encounters
47. [x] Hunter and tracking/ambush gameplay
48. [x] Republic Commandos (user revision: mirrored Delta Squad and revival)
49. [x] Hunt/Tracking mode
50. [x] Barriss Offee character story
51. [x] Tech and battlefield engineering
52. [x] Durge and regenerative-body counterplay
53. [x] Frontline Assault mode
54. [x] Controller support and suitable assistance
55. [x] Kaiju anatomy, weight and injury reactions
56. [x] Better voice direction and alien identity
57. [x] Wrecker and physical breaching/throwing
58. [x] Authored models and animations for a showcase group
59. [ ] Fully developed 3D space-combat operation
60. [ ] Two-player cooperative play — **Excluded at the user’s request. Do not implement.**

## Completion evidence


- 1 complete: shared four-line loadout descriptions in Arena, Boss Battle, Kaiju setup and mission briefing/pause. Verified every hero’s metadata and actual browser previews in all three selectors; reviewed laptop rendering.

- 2 complete: concise context/goal/extraction briefings and optional Kaiju phase plans. Pure copy checks and native browser briefing review passed.
- 3 complete: depth-tested ALLY identity badges on temporary Bad Batch, Delta and allied detachments; downed squadmates show REVIVE. Browser confirmed four live summoned markers and laptop screenshot review; controller/ability tests passed.

- 4 complete: bounded health/damage, six rotating tactical compositions, interleaved special arrivals and distinct rival/giant picks. Late-wave caps/composition tests and eight waves of controlled native reward/progression review passed.

- 5 complete: shared, rate-limited damage-reason readout; real main-mode cover/shield/guard/defensive outcomes and Kaiju armour/counter/range rejection events feed it. Browser verified real shield and scenery impacts plus pause visibility; prior armour/range simulation regressions retained.

- 6 complete: optional 3D field defence in place of each non-training side minigame. Native browser selected it, defeated the real response team and completed the original target without a failure penalty; original minigame path retained.

- 7 complete: validated per-player remembered choices, preserved resolved-result links, focused hero selection and a paused setup shortcut. Pure persistence tests and real reload/query override/menu focus review passed.

- 8 complete: Arena uses its wave/tactics panel instead of duplicate story objectives/stages. Persistent bosses do not duplicate HP in the reticle panel; guard/opening information remains. Corrected the sniper magazine meter. Browser reviewed real active Arena HUD and rival targeting.

- 9 complete: LOCKED crosses versus READY diamonds in the actual 3D counters; matching text glyphs plus jump/parry/move symbols and warning/impact border styles. Pure accessibility rules and real Queen lock/recovery browser checks passed.

- 10 complete: recovery records collect on a single F tap, including a queued short press between simulation frames; sabotage/repair/boarding retain meaningful holds. Native browser collected a real Coruscant record with one short press.

- 11 complete: larger dialogue pools avoid repeats until their cycle is exhausted; independent paired choices remain unchanged. Incidental calls have longer gaps and an optional saved chatter toggle which preserves critical dialogue. Scheduling tests, real toggle/reload browser review and presentation audio regression passed.

- 12 complete: consolidated new medical offers into field resupply while preserving old record identifiers. Removed default final-authorization busywork and phantom stage labels; authored uploads/decoupling remain. Pure compatibility/composition tests and real Naboo completion browser check passed.

First batch verification: 259 automated tests and the native held-F/healing/pause/audio/laptop presentation regression passed. Browser scenarios use controlled progression where described; no claim of full unaided campaign playthroughs.

- 13 complete: shipped `npm run test:arena-browser`, a dependency-free Chrome/CDP lifecycle gate, and connected it to the existing browser workflow. Local run passed setup/reload, native deployment/reward selection/pause, controlled defeat/retry, record reload, ship return and story isolation. Its DOM assertion caught and fixed the relocated Arena mission-panel selector; controlled simulation hooks exist only in intercepted test responses. Hosted CI is not yet confirmed.

- 14 complete: concise service signs, a six-station directory in Esc help, and an optional direction/distance walking guide (no teleport). Native directory/guide checks passed on Republic and Separatist ships.

- 15 complete: optional sound captions for actual creature and enemy attack wind-ups, with source/action and listener-relative direction. Captions work with muted audio, hide during pause and have a saved Audio setting. Pure observer/direction and real Gorog/toggle browser checks passed.

- 16 complete: family-labelled, hero-filtered rewards prioritise relevant build choices. Added parry follow-up/guard, first aimed shot, squad health/fire and temporary-help duration perks; ordinary modes retain base abilities. Tests cover bounds/offer relevance; native browser verified real parry/shot benefits and Delta armour/revival/fresh-run reset.

Checkpoint verification after item 16: **261 automated tests passed**, 323 modules passed syntax checks, formatting/diff checks passed, and both `test:presentation` and `test:arena-browser` passed locally. The Arena regression also corrected the mission-panel selector after the shared HUD reparented that element. Screenshots and controlled browser fixtures reviewed the actual behaviours recorded above. Physical controller and hosted CI results remain outside these local checks.

- 17 complete: bounded Sidious damage against bosses/rivals/giants, consistent Grievous resistance and proportional recovery across modes. Eleven focused tests and native browser checks verified boss survival, troop defeat and spin chip damage.

- 18 complete: Arena-specific wave, enemy-class, actual HP damage and final-build report. Pure accounting tests and native combat-to-defeat browser report review passed; damage taken now excludes health overkill.

- 19 complete: at most two nearby offscreen wind-up indicators, camera-relative bearing and close-range emphasis in main combat and Kaiju Clash. Bearing rules and native rear-windup/expiry/pause browser checks passed.

- 20 complete: run-only third-defeat reload and once-per-wave lethal safeguard join the conditional parry/first-shot builds. Native reward selection/combat verified an actual reload and one-hit-only safeguard; offer filtering and caps passed.

- 21 complete: searchable 44-hero reference with portraits, shared current controls, combat-style filters, selected-hero Arena links and explicit guided lessons. Native browser tested all entries, ricochet search, support filter, empty results and actual lesson navigation; laptop screenshot reviewed.

- 22 complete: current README, Arena guide, architecture and package roster descriptions aligned with implemented systems, 24 active rewards, 88 performances and new verification commands; historical release evidence retained as historical. Syntax and link/source review passed.

- 23 complete: Arena giant attacks alternate fairly, wait for lingering hazards and leave a short clear gap. The real three-giant simulation showed all three attacking with zero overlapping sequences; scheduler bounds/reset tests passed. Normal solo Kaiju choreography remains intact.

- 24 complete: optional Rival Patrols and Beast Country rules, remembered setup, separate record keys and preserved result links. Eighty-wave composition/cap/compatibility tests and native saved setup → actual wave-two rival → results setup review passed.

- 25 complete: safe 3D practice with all heroes, passive/reactive droid/shield/rival targets, respawns, nonlethal combat, diagnostics and paused drill reset. Native browser covered real shots/parry, respawn, reset and unchanged story/Arena records.

- 26 complete: optional six-wave expedition with distinct patrol/convoy/duel/giant encounters, five build choices and a Gorog finale. Authored composition tests and actual controlled six-wave browser victory/record checks passed. Endless Arena retained.

- 27 complete: fixed a reproduced colour-texture resurrection leak in the shared giant shadow pass with owned depth materials; ally badges now release texture/material resources. Eight real giant GPU cycles returned exactly to baseline and eight squad rebuilds stayed stable after warm-up. Threat/caption DOM reuse and a ten-Hz wave HUD reduce allocation; a 2,000-update allocation test passed. The shipped Arena browser gate now includes repeated GPU cleanup checks and passed.

- 28 complete: safe reset validates supported, reachable exits at walkable height and excludes nearby hostiles/giant bodies. Eight recovery tests passed; native P moved clear of a giant with health unchanged. Existing authored-map and Arena connectivity suites passed in the broader run.

- 29 complete: six distinct optional environmental props and local civilian stories, per-player collection and a pause-menu field journal. Native browser collected all six actual map props and confirmed reload persistence; bounded identity/storage/campaign-isolation tests passed. No mandatory holds or objective rewards were added.

Checkpoint verification through item 29: **271 automated tests passed**, 334 modules passed syntax checks, formatting and diff checks passed, and the presentation and expanded Arena lifecycle/GPU cleanup browser gates passed locally. Item-specific controlled browser scenarios and laptop screenshots are recorded above; these are not full unaided campaign or late-wave balance playthroughs. Physical controller and hosted deployment checks remain unverified.

- 30 complete: explicit between-wave suspension retains validated configuration, stacks, exact offered rewards, HP/resources/cooldowns, squad condition and combat report. Token-matched consumption prevents accidentally resuming a replacement save. Native save → ship → setup → resume preserved state without duplicate healing and advanced to wave three; malformed/overflow/storage-failure tests passed. Temporary power effects deliberately end and the UI says so.

- 31 complete: fixed-size body-contact/clash sparks, source-directed recoil and no generic shove on guarded targets, rivals or giants. Native saber damage/contact/pause review passed; 1,000-contact pooling, surface-position, direction and disposal tests passed.

- 32 complete: equal-power crossfades preserve the outgoing level, true combat can enter promptly, and exploration/reward breaks/Kaiju handoffs have quieter dynamic levels. Native real-MP3 review verified immediate damage-triggered battle, bounded volume and quieter reward break; selector/score tests passed. Custom music, mute/pause and voice ducking remain supported.

- 33 complete: distinct Yularen/Satine archive projections on the Republic ship, contextual briefings, current fleet orders and two optional existing relief simulations. Native F/mission links/ship-allegiance and metadata/dialogue tests passed; laptop model review passed. These new archive contacts have text briefings rather than newly recorded voices.

- 34 complete: six bounded three-strike saber rhythms with committed finishers and differentiated guard pressure. Shared player/AI/Kaiju timing and concise loadout descriptions; native Ahsoka/Dooku/Vader attacks and eleven rhythm/Kaiju-fidelity tests passed.

- 35 complete: character-dependent pressure, measured advance, counter, hunter, skirmish, support and caster tactics; wounded ranged retreats and useful sniper spacing. Counter guards have a cooldown and real posture/flanking/break rules, fixing hero rivals previously posing without blocking saber hits. Native Obi-Wan guard/break and twelve tactical/duel regression tests passed.

- 36 complete: full camera footprint including lower corners, ultrawide near-plane clearance, borrowed ray-state restoration and scenery collision in grounded Kaiju views. Safe relocation settles its camera immediately. Six geometry/view tests and native stadium-cover review passed. The held-F presentation fixture timed out once under concurrent checks, then passed unchanged on repeat with all interaction/healing/pause/audio/layout assertions; no functional regression was reproduced.

Item 36 follow-up: close-cover screenshot review also prompted a screen-door hero fade in ordinary and Kaiju shoulder cameras, so a constrained camera can see through the player rather than filling the reticle with their back. Shader ownership/restore, opaque rendering and distance tests passed; actual compiled rendering was reviewed at laptop size. Shared external character art retains its existing material ownership; current procedural rigs use the fade.

Checkpoint verification through item 36: **283 automated tests passed**, 339 modules passed syntax checks, formatting/diff checks passed, and both production browser commands (`test:presentation` and the expanded `test:arena-browser`) passed sequentially after the camera fade. The earlier presentation timeout and successful repeats are recorded under item 36. Native item-specific scenarios covered suspension, actual combat/counters, real music playback, archive contacts and camera cover; screenshot review included the close-camera fade. Physical controller, full unaided campaign balance and hosted deployment remain unverified.

- 37 complete: authored Crosshair salvage-gun scope/fuse shooting and Delta foundry squad-link interactions, with visible fuse/lock and link effects. Existing hand-console/minigame routes remain available; relay progress uses the existing compatible checkpoint fields. Native real scoped/unscoped shots, actual held F and downed-helper behaviour passed, plus ownership/cover/link rule tests.

- 38 complete: bounded, pause-aware wounded withdrawals to compatible field healers, healthy covering guards and alternate safe treatment rendezvous points. Medical/repair care respects life state, organic/mechanical identity, boss exclusions and real cover; repair casts keep their actual selected target. Three coordination/care tests and native healing, blocked-cover, retreat and pause checks passed.

- 39 complete: connected Kamino maintenance and Mustafar refinery crossings, a reversible optional Anaxes overlook lift and animated noncolliding machinery. Variant connectivity/layout-compatibility tests and actual scene navigation checks passed; all required objectives remained reachable. Native F ascended and descended the lift. The browser check exposed squad-operation prompts masking lift interactions; lift priority now fixes that. Laptop screenshots reviewed.

- 40 complete: safe background research displays, market produce stalls and maintenance benches with articulated work gestures and local activity selection. Native Kamino/Ryloth/Anaxes review verified actual gestures and gunfire evacuation interruption; laptop screenshots reviewed. Ambient collision, resident save ordering and mission objectives remain unchanged.

- 41 complete: Zillo concludes with a grounded, pause-aware living capture field; Exogorth concludes with actual team extraction. Both retain all three combat phases, clear outstanding hazards and show an always-available bearing/blue beacon. Native deployment, movement into each goal, pause/capture and both victories passed; all-monster phase/attack regressions and finale tests passed. Arena giant finishes remain combat based.

- 42 complete: bounded cool silhouette fills and low lava bounce for volcanic worlds, overcast ocean/ice/alien fills shared with Kaiju environments, and rain-washed Kamino deck roughness/reflection. These complement the human-scale workstations and large moving map machinery in 39–40. Native Mustafar/Kamino rendering and navigation review, laptop screenshots and no-extra-shadow-pass rules passed. This is a procedural-environment refinement, not replacement AAA assets.

Checkpoint verification through item 42: **294 automated tests passed**, 346 modules passed syntax checks, formatting/diff checks passed, and the presentation and Arena lifecycle/GPU cleanup browser gates passed locally. Native item-specific scenarios covered scoped fuses/squad links, compatible treatment/retreat, map connectivity/lift travel, local activities/evacuation, capture/extraction and biome rendering. Laptop screenshots were reviewed. The old unbounded Kaiju geometry-test loop was updated to stop at a pending finale rather than assuming every victory follows immediately from damage. Physical controllers, hosted deployment and full unaided campaign balance remain unverified.

- 43 complete: safe food/forage/home cycles, visible nests for nesting species, close-range predator stalking and prey avoidance, all subordinate to threat/evacuation rules. Native Naboo nesting/feeding and Dantooine stalking/prey flight passed; a real primary shot evacuated every visible ambient actor. Geometry, bounded habitat, save-index and behaviour regressions passed. Civilian workplaces now remain after their workers evacuate. No wildlife combat damage or mandatory objectives were added.

Item 43 checkpoint: all **296 automated tests**, 347-module syntax check, formatting and diff checks passed. Its native ecology/evacuation review passed; the production presentation and Arena regressions passed at the immediately preceding 42 checkpoint. No physical-controller or hosted-deployment claim is made.

- 44 complete: playable Fives, ARC armour/scanner details, original illustrated portrait, two unique performances and 52 recorded stock-voice cues. Four original missions in a dedicated quarantine records wing include three evidence comparisons with harmless wrong answers/cancel, then transmitter sabotage, courier defence and a purge-controller finale. Recon uses pooled amber threat/blue record markers and interrupts only visible ordinary units; Kaiju minions respect scenery and giant armour gates. Native F/incorrect answer/cancel/correct conclusions/real E and laptop review passed; map connectivity, full chronicle round-trip, roster/art/audio/ability checks and all 298 automated tests passed. Historical roster-size assertions were updated for 45 heroes.

Item 44 checkpoint: **298 tests passed**, 350 modules passed syntax checks, formatting/diff checks passed, and both production browser commands (`test:presentation`, `test:arena-browser`) passed. New Fives evidence/ability review used native keyboard input with controlled enemy removal and positioning; it is not a full unaided campaign balance playthrough. Existing save IDs and fleet ordering were retained; Fives appends to the light archive.

- 45 complete: Bo-Katan’s first archive now rescues three rooftop scouts at progressively higher elevations, using her real floating double jump or reversible service lifts. Scouting beacons, waving NPCs and physically attached carrier winches replace generic recovery consoles/minigames. Native double-jump landing, F evacuation and both lift alternatives passed; actual cable attachment, stable frontier prop/save indices, completed-rescue restore, pause-clock rules and disposal tests passed. Other chapters retain their missions and existing save fields.

Item 45 checkpoint: **299 automated tests**, 351-module syntax check, formatting/diff checks and the production presentation browser gate passed. Native play verified the double-jump landing, paused winch, F rescue, lift ascent and walking from each lift across its real walkway to the remaining scouts. Existing Arena lifecycle/GPU cleanup passed at item 44; this change adds no Arena encounter or record rule. Hosted deployment, physical controllers and full unaided campaign balance remain unverified.


- 46 complete: Crosshair’s first salvage assignment now has two working firing perches, moving scoped rescue locks, physical retracting cage doors and scouts who walk into armoured refuges. Unscoped shots cannot free them; hand consoles and the optional 3D defence alternative remain available. Native scope/fire, lift/walkway travel, F/keyboard alternatives, pause, actual accuracy accounting and checkpoint reload passed. Old saved enemy positions embedded in new scenery are relocated without changing their health. Geometry ownership, completed-cage restore and existing gun-fuse/Delta-link regressions passed.

Item 46 checkpoint: **300 automated tests**, 352-module syntax check, formatting and diff checks passed. Both complete browser CI batches passed locally with no gameplay errors or missing assets; the production presentation and Arena lifecycle/GPU cleanup gates also passed. Their laptop screenshots were reviewed. The broader CI script had pre-existing stale roster/map counts and used the wrong Kaiju ranged filter; it now compares complete catalogs against the authoritative registries and accepts the mode’s actual ranged Force users. These controlled checks are not full unaided campaign playthroughs; physical controllers and hosted deployment remain unverified.


- 47 complete: playable Hunter with an original portrait, recognisable skull tattoo/headband/armour and physical vibroknife, two unique performances and 52 stock-voice cues. His four-part Kashyyyk archive opens with solo tracking: bounded instanced footprints, six visibly scanning sentries, cover-aware detection and local gunfire alerts. Clues use F taps; required blue navigation stays available, and later chapters return to normal squad combat. Delayed knife contact rechecks reach/cover, rewards rear approaches against troops and preserves boss resistance. Hunter rivals warn and animate the knife; Kaiju uses actual short, single-target contact without reaching remote weak points.

Item 47 checkpoint: **303 automated tests**, 354-module syntax check, formatting/diff checks and both production presentation/Arena lifecycle gates passed. Native keyboard review covered held-F suspension, rear strikes, actual sentry vision, pause, clue taps, reload and all three clues through extraction victory. Hard difficulty and an actual Hunter AI knife cast also passed. The reload fixture exposed duplicated sentries after restore; this was fixed and the same fixture passed. An early-initialization mistake in missed-cast visuals was caught by the presentation unit tests and corrected before the final passing run. Portrait and laptop gameplay images were reviewed. These controlled checks do not establish full unaided campaign balance, physical-controller compatibility or hosted deployment; the voices are stock synthesis, not actor recordings. Hunter appends to the existing archive and existing save IDs remain intact.


- 48 complete: verified the user’s Delta Squad revision (Boss plus Fixer, Scorch and Sev, mirrored movement/aim/firing, fragile helpers and E revival). Added compatible checkpoint vitality so reloading no longer restores downed or wounded helpers for free. Shared validated helper snapshots also retain Arena suspension/build health. Revival affects downed members only in ordinary combat and Kaiju; an all-standing squad does not spend energy or start cooldown.

Item 48 checkpoint: **305 automated tests**, 355-module syntax check, formatting/diff checks and the production Arena lifecycle/GPU cleanup gate passed. Native hard and Story-equivalent Easy reviews verified actual WASD following, four shots converging on the same aim point, held-F firing lock, free all-standing E, pause, checkpoint reload and revival that leaves a wounded standing helper unchanged. The existing native Arena save → ship → resume fixture also passed with a downed Delta helper and its health upgrade retained. Laptop squad rendering was reviewed. The Kaiju roster ability fixture now supplies a downed helper when testing revival instead of assuming every ability should spend resources with no valid need. Presentation/audio regression passed at item 47; this change adds no HUD layout or audio system. Physical controllers, hosted deployment and full unaided campaign balance remain unverified.


- 49 complete: optional Hunt mode has its own walkable station and paw hologram on both ships, three dedicated survey maps (Vanqor gundark, Hoth wampa, Tatooine krayt), any tracker plus an opposite-role partner and four difficulties. Large paw/tail traces follow bounded clearance-checked paths; natural footprints, broken branches/sleds/scales and ground gouges replace terminals. F scans work in any order, survey notes remain readable, and completed surveys hand off to the existing full three-phase lair battles. Token-checked clue/lair/complete records preserve survey progress after defeat and save combined best times separately. Ordinary checkpoints are preserved even on the same map and hero.

Item 49 checkpoint: **310 automated tests**, 361-module syntax check, formatting/diff checks, production presentation/audio and Arena lifecycle/GPU cleanup gates passed. The new dependency-free `test:hunt-browser` gate passed setup, out-of-order clue/reload, matching-map checkpoint isolation, lair handoff, pause, defeat/ship/resume and three-phase settlement, with no browser errors or failed assets; it is included in browser CI. Additional native reviews checked actual walking/F and complete collision connectivity on all three surveys, Nightmare setup, stale/mixed launch rejection, Hunter’s retained six story sentries and physical Hunt interaction on both ships. Laptop menu, stations, wildlife, traces and map renders were reviewed. Browser checks exposed residual terminal colliders and a mismatched Nightmare key; both were corrected. These are new surveys connected to existing lair combat, not new creature attack sets. Controlled encounter completion is not an unaided balance playthrough; physical controllers and hosted deployment remain unverified.

- 50 complete: Barriss Offee appended to the existing fleet (47 heroes, 188 main story missions). Four original earlier Felucia medical-grove chapters include three physical stretcher shelters, wounded clone patients, hold-F or E treatment in any order, false-quarantine sabotage, evacuation defence and a warned two-phase sentinel finale. Bounded LOS-aware triage prioritizes living casualties, rejects machines/expired casualties, and spares resources when no one needs aid; personal Kaiju triage is a bounded self-heal. New Mirialan hood/tattoos/medical gear, original illustrated portrait, two performances and 52 original stock-voice cues. Patient skinning, pause, cover ownership and checkpoint reconstruction verified; no live actors are saved. All 314 automated tests, 364-module syntax check, formatting/diff checks and presentation/Arena/Hunt browser gates passed. Native Story and Hard reviews exercised self-heal limits, medical E, genuine hold-F and action lock, arbitrary treatment order, patient recovery, squad revival/no resurrection, checkpoint reload, pause and actual extraction. A visual review caught and fixed missing patient skin updates. These were controlled gameplay checks, not an unaided balance playthrough of every chapter; stock voices are not television performances.

- 51 complete: Tech appended without reordering saved heroes (48 heroes, 192 main story missions, 63 theatres). His four original earlier Daro chapters include real power-routing distributors: tap F to turn a beam toward the tall receiver, reject capped sockets, reconnect in any order, then sabotage tracking, defend evacuation and face the relay warden. His probe can reconnect one nearby visible coupler or fire four aimed, cover-aware pulses; ordinary droids are briefly disrupted, and bosses resist the disable. Fixed pooled drone/beam presentation, owned cover/colliders, goggles/engineer gear, original portrait, two performances and 52 stock-voice cues. Completed connections reconstruct from relay flags; pause freezes machinery. All 319 tests, 368-module syntax, formatting/diff checks and all three production browser gates passed. Native Story/Hard routing, per-press input, remote repair, reload and actual extraction passed; native rival deployment/damage/pause and Kaiju personal E/F lock/four actual weak-point pulses passed. A portrait-extension regression caught by the suite was fixed. Rival presentation now avoids false probe/healing effects during unrelated attacks, including Barriss’s treatment recipient. Controlled checks do not establish unaided campaign balance, physical controller behavior or hosted deployment.

- 52 complete: Durge’s existing Gen’Dai resurgence now has real cross-mode counterplay. Actual HP damage suppresses healing for two active seconds; sustained pressure totaling a quarter of maximum HP without a long gap breaks the channel and retains its resource/cooldown cost. Pressure is normalized across difficulty/build health, expires across a gap, ignores invalid/zero damage and uses no live actor references. Healing integrates only eligible seconds and stays capped by the original five-second cast; F and pause freeze it. Ground, Kaiju and AI-rival paths use the same rule. Rival health hints and player readouts distinguish recovery, suppression, full health and rupture; green icons represent real healing only. Body-anchored curved, tapered tendrils use fixed buffers and freeze their pose while paused, with a brief initial burst rather than a misleading persistent attack field. Existing stories, maps and save IDs remain intact. All 323 tests, 369-module syntax, formatting/diff and presentation/Arena browser gates passed, plus 22 final focused tests after visual refinements. Native Story/Hard player, rival and Kaiju reviews exercised actual E/F/pause, HP gain/loss, channel suppression and interruption; reviewed laptop screenshots. Controlled damage fixtures verify production HP callbacks, not an unaided combat balance playthrough.

- 53 complete: optional Frontline Assault has a physical three-flag station on both ships, three dedicated Geonosis/Ryloth/Muunilinst theatres, every hero, faction-appropriate allies and four difficulties. Capture a contested forward post, escort a vulnerable physical hover carrier, then defeat a player-character commander and secure their position. Finite energy-funded F repairs and Tech probe repairs share limited supplies; bounded flanking waves keep the route contested. Secured sectors survive defeat, reload and ship visits. Leased primitive saves and separate faction/difficulty records preserve ordinary checkpoints, campaign routes and other simulations. Carrier movement, heading, damage volume, top health bar and required objective beacon agree. Full-world clearance checks caught a late frontier terminal blocking the convoy; new-map placement now reserves the route without changing old saved prop ordering.

Item 53 checkpoint: **328 automated tests**, 375-module syntax check, formatting/diff checks and production Frontline/Arena/Hunt browser lifecycle gates passed. Native Geonosis Hard, Ryloth Nightmare and Muunilinst Medium reviews completed capture, repairs, pause, real defeat/retry, escort, rival finale and settlement; Muunilinst also verified actual enemy projectile impact, Tech repair and complete late-scenery route clearance. Both physical ship stations and laptop screenshots were reviewed. A visual review exposed a generic extraction-marker override; a focused native check now confirms the carrier waypoint, and the production fixture asserts it. The presentation/audio gate initially timed out during parallel load, then passed on rerun, including actual gong F input and positional voices. Controlled completion verifies production paths, not unaided encounter balance. Remote GitHub Actions status and physical-controller behavior remain unverified.

- 54 complete: standard controllers retain true analog movement on the ship, ground and Kaiju Clash. A pause-only controller panel saves drift deadzone, independent look speed/inversion, fine centre response and optional steadier L2 aiming. It changes camera speed, not hit selection or damage. Browser integer mouse-event fields no longer discard fractional stick input; native review verified the exact slowdown. D-pad navigation edits menus/settings; ground D-pad commands rally/hold/focus and change camera shoulder. Disconnect, blur, page hide and device changes release held inputs, with neutral-button rearming after returning. Menus suppress combat. PlayStation prompts include capture/practice hints and restore keyboard wording when disconnected.

Item 54 checkpoint: all **331 automated tests** passed, plus 12 focused controller/camera/specialist tests; 376-module syntax, formatting/diff checks, presentation/audio and Arena lifecycle gates passed. The new dependency-free `test:controller-browser` gate passed native ship setup/settings, analog movement in all three 3D loops, controller deployment, L2 look speed, actual attack/guard flags, held-triangle attack/ability lock, actual L1 spending, pause, blur/disconnect/reconnect safety and translated pause prompts. Its laptop settings screenshot was reviewed; its dedicated CI job avoids extending existing browser-job budgets. An initial fixture checked the ability label in the movement-hint element; it was corrected to assert the proper elements and then passed. Physical DualSense, Bluetooth and operating-system behavior remain unverified; the browser review uses a standard-mapped virtual pad.

- 55 complete: all 26 creatures have anatomy-specific mass, stride, gait and breathing profiles driven by real displacement. Grounded articulated creatures keep world-space foot contacts during stance, lift during swing and flex their real knees/ankles through bounded IK. Joint poses restore before each authored action; aerial moves and committed strikes retain their original contacts and timing. Krykna has eight proper hip/knee/tip chains without changing its original silhouette, allowing its existing stab choreography to use real limbs. Damage reactions follow the attacker direction, preserve a visible first frame for small hits and accumulate bounded skin wear from actual HP loss. Armour rejection and ordinary phase resets create no false injury; Arena’s continuous health remains authoritative across stage boundaries, and Exogorth’s scripted frost stays intact. No combat statistics, phase gates, save IDs or collision rules changed.

Item 55 checkpoint: **336 automated tests**, 376-module syntax, formatting/diff checks and production presentation/audio and Arena lifecycle gates passed; seven final focused anatomy/reaction tests passed after the Arena-boundary refinement. All-creature checks verified finite anatomy, unchanged simulation, paused poses and settled finales. Moving Rancor/Wampa/Gorog/Reek/Krykna/Acklay tests kept planted foot endpoints within 0.2m and bounded stretch. Native Rancor, Reek, Krykna and Gorog review verified real rendered contacts (worst observed error under 0.009m), actual accepted weak-point injury, pause and normal attacks; laptop screenshots were reviewed. A native fixture initially used an obsolete resume-button ID, then passed with the real control. These are procedural anatomy/animation refinements, not replacement cinematic assets or an unaided balance playthrough.

- 56 complete: 45 spoken heroes have explicit authored delivery styles with faster combat exertions, calmer ship/reflection pacing and pitch-preserving offline WSOLA processing. Stock assignments and authored captions stay intact. Clone voices have restrained helmet contour, Bossk has a breath-following rasp, and Trench has original mandible clicks around intelligible Basic. Spoken-only pronunciation aliases retain the original subtitle spelling. Embo's revised alien performance fixes a real four-phrase loop: fifteen mission cues now traverse fifteen distinct invented articulated phrases. Poggle, Tarfful, wildlife and local-species performances remain distinct. Profile/revision-based JSON cache identity complements MP3 signature URLs so stale atlas timings do not mask the new assets. Runtime needs no AI service, model or Python.

Item 56 checkpoint: **338 automated tests**, 376-module syntax, formatting/diff and production presentation/audio checks passed. Five offline direction and three alien-construction tests passed, including pitch preservation and Embo phrase diversity. Actual MP3 decoding audited all **2,392 rebuilt cues** for non-silence, clipping, DC offset, cue extents and matching captions: minimum RMS 0.0480, maximum peak 0.7789, longest directed hurt 0.950s. All 46 affected banks were regenerated; a subsequent bake confirmed cache reproducibility. Native Rex/Trench/Bossk/Embo/Tech playback verified revisioned JSON/MP3 fetches, visible matching captions and paused media. These improve synthetic delivery and original sound design; they do not reproduce the television actors or establish canonical alien language. No event pools, story outcomes or user audio settings changed.

- 57 complete: Wrecker appends to the fleet with four original earlier Bracca breaker-yard chapters, a heavy blaster, recognisable broad demolition armour/scar/clouded eye, original SVG/PNG portrait, two performances and 52 directed stock-voice cues. His E visibly lifts and throws a heavy charge along an aimed arc. A swept crate volume catches thin cover/corners; impact splash respects cover and boss resistance. The physical action and lift/primary lock carry into Kaiju Clash; rivals warn and throw a matching physical charge before their blast.

The opening archive replaces terminals with three substantial framed barriers and detonators. Hold F to plant a charge or land an actual throw, in any order; each destroyed gate releases a real trapped engineer through its opening. Checkpoints reconstruct completed gates and evacuated engineers from existing relay flags, with owned collision cleanup and paused debris/evacuation. Later assignments disable gate-lock controls, defend loading and face the breaker foreman. Scrap machinery, mixed peripheral salvage workers and gliders populate the dedicated theatre. Story count is now 196 across 49 heroes (28 light, 21 dark), with 67 3D theatres and 98 performances. An earlier malformed Tech boss entry was corrected; every story boss now has a finite named-data validation check.

Item 57 checkpoint: **344 automated tests**, 380-module syntax, formatting/diff and presentation/Arena/Hunt/controller browser gates passed. Native Easy and Hard reviews completed real F planting, thrown breaches, arbitrary order, action locks, checkpoint reconstruction, pause and actual extraction. Easy review also checked complete route connectivity to every closed gate service face and extraction with actual late scenery. Native Kaiju E/F/pause/damage and Wrecker rival windup/physical charge/delayed damage passed; both Wrecker's and Tech's real finale bosses loaded with the intended substantial HP and sensible movement values. Laptop portrait, gate, lift and duel screenshots were reviewed. Five offline direction tests and actual decoding of 2,444 directed/alien cues passed, including all new Wrecker speech. A thin decorative gate seam exposed by native aiming was closed with real backing; crate-volume sweep tests cover thin walls and corners. These were controlled production-path checks, not an unaided playthrough of every chapter or an actor-voice recreation.

Scope update: the user explicitly excluded item 60 (two-player co-op). Continue through 59 only; no co-op implementation is authorized by this checklist.

- 58 complete: original Blender-authored Anakin, Obi-Wan, Ahsoka and Maul showcase meshes replace only those four presentation rigs. Each includes continuous weighted limbs, tailored clothing, distinctive hair/markings, 29 articulated joints including fingers/jaw/eyelids, and twelve baked root-relative clips. Editable source and revisioned local GLBs are included. Rest-frame retargeting preserves personal E gestures, both existing performances, defeat and F interaction poses; real strike/reload/jump progress controls clips. Live weapons remain hand-attached. Independent skeletons and materials allow close-camera fading without contaminating another instance; owned cleanup preserves cached geometry during scene disposal. Failed imports retain the playable fallback. Save IDs, collision, movement rules and damage values stay unchanged.

Item 58 checkpoint: all **348 automated tests**, 381-module syntax, formatting/diff checks and production presentation/audio, Arena and controller browser gates passed. Four focused asset/runtime tests audit finite weights/motion, budgets, hashes, repeated attacks, rest-frame presentation, speech/blinking, pause and independent disposal. Native Easy/Hard practice reviews exercised all four actual imported heroes, movement/double jumps, primary/E, held-F lock and paused bone/clip clocks; four-hero studio reviews covered attacks/guard/jumps/dances and abilities. Laptop screenshots were reviewed. Native review exposed and corrected one-frame airborne clip lag; art review improved shoulder/hip joins and facial proportions. These are original stylised project assets, not cinematic scans, actor likenesses or a claim of AAA production quality; the rest of the roster remains procedural. Hosted deployment and physical controller behavior remain unverified.
