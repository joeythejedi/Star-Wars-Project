# 6.28 — Kaiju Clash

The green simulator opposite Boss Battle on both ship decks opens a new two-hero monster mode. Choose a saber fighter and a blaster fighter; the lead changes with the encounter phase. Ten separately modelled creatures each have a dedicated themed arena, three authored phases, warned attacks, environmental counters and guarded anatomical weak points: Gorog, rancor, Sarlacc, wampa matriarch, Zillo Beast, greater Krayt Dragon, acklay broodmother, reek warbull, nexu alpha and exogorth.

The encounters combine restraints/winches, charge-broken supports, a portcullis, feeding limbs and burning fuel, timed parries and falling ice, an ion grid and lightning conductors, burrowing and mines, leg joints/venom/resin, harnesses and broken horns, tracking lights/decoys, and mynock nests/jaw tendons/coolant. Enemy recovery exposes different openings for the active weapon. The reserve hero follows and contributes to reachable openings. Separate health, energy, dodge/jump/guard, simulator team techniques, phase handoffs and creature-specific endings support the fights.

Setup includes four difficulties, filtered random heroes, full phase briefings and best times. Persistent monster/phase/team health, required-target diamonds/bearings, warning footprints and the top-centre held-F bar explain the current task. Pause freezes the encounter and clears inputs; retry, leave, results and player-session-guarded records are isolated from campaign/fleet saves. A performance detail option and optional local synthesized cues are included. Foreground scenery cuts away to keep the fighter visible.

See [the mode guide](kaiju-clash.md) for controls, encounter counters and module ownership. Models, surfaces and animations use local procedural assets and the game's existing hero art. This is a stylized encounter mode within the game's existing browser technology; it does not reproduce TFU2 assets or its scripted cinematic campaign.

This update follows the separately pushed test-repair checkpoint `bad68b5`: current Anakin/Maul arcs can unlock and persist the epilogue, missing combat telemetry no longer poisons saved timelines, obsolete test fixtures use the correct character actions/mission engines, and CI now runs the complete test suite.

## Verification

The full Node suite passes 80 tests; syntax, formatting and whitespace checks pass. New coverage exercises all thirty counters through victory, weapon/role validation, warnings and damage, parries/dodge/jump, arena-edge reachability, bounded effects/records, F/pause locks, partial hold cancellation, articulated rigs and warning geometry. A separate automated pilot clears all ten Training encounters with ordinary movement/combat inputs and without teleporting or forcing counters.

Chromium review rendered all thirty phases and exercised pointer attacks, environmental counters, handoffs and victory; controlled state fixtures/fast-forward were used to reach each phase efficiently. Follow-up review checked the updated anatomy/camera/interaction presentation. Actual WASD/F walks on both ships, menu launch, held-F UI, pause, defeat, retry, reload, setup return and storage-blocked startup passed at laptop viewports (1366×768 and 1440×900), with no page errors or missing resources in the final lifecycle pass. Software-rendered browser review used the performance option; high-detail performance on individual hardware and long-term difficulty balance still need player feedback. The committed browser-review script now also checks both initial lead roles across its existing/continuation CI batches.

## Ship and camera refinements

Every station on both ships now has a distinct animated projector: the Kaiju skull, crossed Boss Battle sabers, mission star map, upgrade cog/arrow, Freeplay planet/orbits and transfer shuttle. Flat symbols stay readable as they move, and the cog rotates separately. These models do not change collision, interactions or saves.

Kaiju Clash now defaults to the grounded shoulder perspective used by the other 3D combat modes, with mouse look and camera-relative movement. The Sarlacc retains a raised view of its pit; C or the pause-panel button switches views. Close props behind the fighter cannot obstruct the lens or intercept a forward shot. The active hero has the standard health/energy/ability telemetry at bottom-left, with a smaller partner health panel alongside; handoffs swap their sizes/order automatically. Yellow boss-bar lines match the actual weighted phase-health transitions, while stage instructions stay at top-left.

Follow-up verification passes 83 automated tests, syntax/format/whitespace checks, all ten default camera views, actual mouse-look/movement and blaster/saber aiming, hero HUD handoffs, the raised-pit view and station presentation/proximity on both ships. Browser smoke coverage also guards the grounded camera, compact partner HUD and phase dividers.
