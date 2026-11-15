# 6.51 · Second additive content expansion

[One hundred additions, numbered 101–200](content-expansion-200.md), extend the existing game without introducing another mode or replacing old content. Complete hero entries include their component portraits, voices, powers, dances and four chapters; those components are not counted twice.

- Four heroes: Sifo-Dyas, Jocasta Nu, Darth Zannah and Darth Marr. Each has an original four-chapter archive, personal E, articulated costume/head, generated portrait, paired performances, complete synthetic voice bank and a two-phase commander finale. Legends and original archive assignments are labelled; established later events are preserved.
- Six locations: Felucia’s Nysillin terraces, Kamino’s archive rotunda, a Coruscant diplomatic transit hangar, an Ossus library cloister, Ambria’s abandoned survey outpost and a Dromund Kaas citadel service court. Distinct cover, skylights/dome/hangar architecture and ten background mechanisms expand their setting. Giant centres remain clear; scenery stays outside movement/combat collision and uses the paused simulation clock. Shared materials keep each new background under 100 meshes after batching.
- Eight articulated wildlife types, twelve enemy variants, twenty optional discoveries, twelve existing-hero voice extensions (72 lines) and twelve distinct cosmetic duel finishers.
- Four flyable craft: V-wing, HMP escort gunship, D-5 Mantis and Fury. Eight three-stage operations introduce Hammerhead, Thranta, Terminus and Valor capital classes, with physical hulls, tiered targets and accessible firing approaches.

Current totals: **63 heroes, 252 core chapters, 101 ordered Story worlds, 32 Arena selections, 106 ground duel locations, 18 craft, 21 flight operations, 12 capital classes, 42 discoveries and 126 arrival/victory routines**. Existing field assignments and earlier Freeplay content remain.

## Availability audit

| Content | Where it is available |
| --- | --- |
| All 63 heroes | Story/Freeplay archives, Boss Battle, Kaiju hero selection, both Arenas and online duels |
| All 32 Arena locations | Identical shared selection in solo and co-op Arena; their location IDs also appear in both duel selectors |
| Five previously Arena-only stadiums | Now selectable and rendered with their actual stadium layouts in Boss Battle and online 1v1, with correct containment instead of a default-map fallback |
| All twelve new enemy variants and four new rivals | Their story locations plus the shared solo/network Arena wave pools |
| All eighteen craft | Solo Operations and online capital assault |
| Twenty-one flight operations / twelve capital classes | Authored solo Operations; online keeps its separate shield/door/reactor assault rules |
| Twenty-six Kaiju / twenty-two Arena giants | Bespoke Clash encounters; only land-compatible giants enter Arena, retaining direct-damage rules there |
| Wildlife and discoveries | Their authored ground locations, with legacy animal checkpoint indices and separate collection records preserved |

The pure `battle-map-catalog.js` union appends simulator-only stadiums without inserting them into Story’s ordered planet bank. Ground maps are not injected into space missions or bespoke Kaiju encounters. See [the code overview](project-structure.md) for catalogue/factory ownership and mode adapters.

## Verification

- Final automated suite: **507 passed, 0 failed**. Includes all heroes’ shared stats/powers, all Arena arrival geometry, every troop/rival controller, save/record compatibility, four archive settlements, discovery uniqueness/reachability, reversible dances/finishers, capital firing approaches and the new background batching/clock contract.
- Syntax: 490 modules. Formatting and whitespace checks passed.
- Python direction, vocal and alien suites: ten tests passed. [Decoded audio audit](audio-audit-6.51.json): **112 banks, 4,112 cues and 175 sound files; zero technical issues or spelled exertions**. Separate delivery audit decoded 3,304 directed/alien cues with matching captions/extents, peak below 0.83 and directed hurt clips no longer than 0.95 seconds.
- New-content native atlas: eight fauna, twelve enemy rigs, twenty collected props, twelve finisher poses, eight planet surfaces and actual MP3 playback from sixteen affected banks. Reviewed rendered portraits and model/flight atlases.
- Native hero subset: all four new heroes deployed with real F/E input and action-lock checks. Their four Hard finales passed actual rig, pause, second-phase and extraction checks; ordinary Malgus still passed defeat/retry without story-only power leaking.
- Native flight subset: all eight new operations completed all three stages through flight inputs, including capital systems. All four new craft passed personal-power, pause, records and laptop rendering checks.
- Native Boss Battle subset: five formerly Arena-only stadiums launched with their own rigs and boundaries; menu exposes all 106 locations plus random.

- Two-client catalogue subset: all five formerly omitted stadiums passed selection, actual world geometry, native travel/fire and save isolation.
- Full two-client online gate passed co-op combat, F revive/lock, shared pause/resume, held flight/lightning controls, capital assault/respawn/rematch, ground duel outcomes and ship stations. A separate current co-op subset on the new Kaas court passed safe arrival, the natural Easy wave-fourteen giant milestone, shared Plagueis lightning and save isolation.

- Final six-map native rereview passed the architectural refinements, authored cover, containment and background pause checks. Zannah’s completed double-bladed live rig passed a focused deployment/F/E rereview.
- Solo blade gate passed all five minigames, native inputs and frozen battle/pause clocks. Two-client blade gate passed clash/target inputs, shared results and once-only rewards. The complete rig restoration suite also passed after the final costume/weapon adjustments.
- Shared presentation gate passed real F holds, apparatus sound, healing, paused effect clocks, positional voices and three laptop layouts. Full field-story gate passed all six ground assignments, carried-cargo pause/reload, scope, carrier contact/escape and Hard Frontline settlement.
- Standard flight gate passed both physical ship stations, virtual controller/flight input, real defeat/retry, Hard three-stage flight, checkpoint/record persistence, ship return and rejected/stale saves. Standard Arena gate passed setup/reload, deployment, rewards, pause, defeat/retry, records, ship return and story isolation.

## Issues corrected during development

- Added the missing simulator-map union and matching solo/server layout/containment resolution.
- Replaced inherited hair on the new heads, then regenerated portraits; completed Zannah’s rear saber blade and rechecked her live rig.
- Used real geometric shape fingerprints rather than vertex counts, which can alias different ship silhouettes.
- Kept Sifo-Dyas/Marr rival protection and Marr’s boost aligned with their canonical personal specifications in solo/co-op.
- Added indoor architectural envelopes and two-sided library cover detail after visual review; reused book materials to avoid one draw per book.
- Resolved expansion chapter locations to their authored names instead of internal map IDs.
- Updated stale public roster/map/craft counts and removed an obsolete six-wave expedition claim from the README.

Intermediate test failures were new-content count assertions and assets still being generated; they were corrected. The first native atlas exceeded its 45-second harness evaluation budget while other work was running. A 120-second atlas evaluation budget passed the complete fixture. It renders many isolated scenes and is not an in-game FPS measurement.

Browser fixtures control travel placement, clocks, selected target health and some enemy defeats as documented in their scripts. They verify real browser input, models, media and state transitions, rather than an unaided balance playthrough of every chapter. Technical audio checks do not establish actor-quality performances; the voices remain local synthetic performances. Local two-client checks do not establish cross-country latency or physical-controller compatibility. Publishing the commit does not verify a live Render deployment or remote CI result.
