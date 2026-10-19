# Release 6.4

This update combines the laptop UI and unlimited Story lives work with ten rounds of combat, mission presentation and developer-maintenance changes. Save format version 2 is retained; the chapter count remains 87.

## Ten rounds

| Round | Addition | Improvement |
| --- | --- | --- |
| 1 | Nine character-specific Q actions | Replaced the shared ground dash/roll; retained Ahsoka's evade and Maul's required skybridge vault |
| 2 | Dwarf spider droid with a charged beam | Locked aiming, an interruptible warning and cover-aware beam damage provide counterplay |
| 3 | B1 mortar team with a three-shell salvo | Impact circles show countdowns and the salvo targets a fixed area rather than following the player |
| 4 | MagnaGuard with a defensive counter stance | A distinct electrostaff silhouette and breakable guard distinguish it from ordinary melee units |
| 5 | Loose sand, tall grass and live conduits; new Geonosis/Anaxes layouts | Terrain has visible warnings and is placed away from objective controls; ordinary traversal no longer assumes everyone can dash |
| 6 | Optional five-stage first-steps tutorial | Stage-specific instructions teach movement, guard, attack, Q and the F interaction lock without campaign rewards |
| 7 | Previous-field reports connecting missions | Service-route and shelter choices provide a scan or medical station in a later field deployment; permanent losses remain acknowledged |
| 8 | Safe specialist-enemy practice | The HUD explains counters and tracks progress without consuming campaign lives or granting rewards |
| 9 | Separate animated hero renderer | Eased alternating swings, heavy anticipation, articulated arms, weapon hilts, distinct equipment and consistent blade cores replace the previous shared pose |
| 10 | Enemy-reference silhouettes in discovered guide entries | Q displays and cooldown rings now use actual character ability rules rather than a shared dash timer |

## Campaign and UI changes

Story has unlimited campaign lives. Failed attempts remain recorded and survive reload; older exhausted Story saves become playable. Other difficulties retain their finite limits. Choices, named casualties and permanently failed optional rescues are not reset by unlimited lives.

New campaign is available across tabs, during missions and on results. It pauses the current encounter while the confirmation is open; cancellation restores its previous state. Confirmation tears down the encounter and starts a fresh campaign at the chosen difficulty.

The UI targets laptop screens. Main story missions are recommended first; clear tiles show titles, locations, main/optional labels and availability. A scrollable tile panel keeps the briefing nearby. Optional training and logistics controls are grouped away from the primary path. Prepare mission and Deploy are separate steps.

Portrait inspection supports zoom, original card views, keyboard focus restoration and local fallback artwork. Source and artist credits remain available.

## Repository maintenance

- Split hero actions, hero rendering, geometry, ordinary enemy decisions, campaign UI structure, specialist enemies/terrain and field continuity into named modules.
- Applied the shared Prettier configuration and pinned the formatter in the lockfile.
- Added contributor instructions, a module map and reproducible syntax/format commands.
- Moved the older feature-by-feature development notes into `docs/history`.
- Removed redundant release chatter from source comments; retained explanations of invariants and non-obvious behavior.
- Added a source-quality workflow for syntax and formatting. It does not run automated gameplay tests or deploy the site.

## Review

- `npm ci`, `npm run check`, `npm run format:check` and `git diff --check` passed. The syntax command checked 56 browser modules. The GitHub workflow itself has not been verified remotely yet.
- A temporary ordinary-input play driver completed Anakin's eight core missions plus the cruiser route, Maul's seven core missions including the skybridge, and Padmé's three core missions on Story with earned upgrades and paid equipment. It did not force victories or alter health to complete missions. These are simulated play-throughs, not human playtesting or proof of harder-difficulty balance.
- Direct state inspection exercised all nine Q actions, verified that only Ahsoka's normal Q moves the character, and checked that holding F prevents movement and guard for each hero. The five tutorial stages completed; specialist enemies produced attacks; a service-route report applied its eight-second scan; and a conduit damaged a nearby enemy.
- Browser exploration checked the optional tutorial and its changing HUD instructions, the specialist arena, the Geonosis scene, Q labels, discovered-enemy silhouettes, image viewing, photo preview, operation checkpoints and epilogue. The reviewed screens reported no page errors or failed image requests. Practice did not create a campaign save.
- At laptop resolutions, six consecutive Story withdrawals remained retryable after reload. Cancelling a reset preserved the save and restored a running mission; confirming a reset created a clean two-life Jedi Master campaign. No horizontal overflow was observed at 1366×768 or 1440×900.
- A JSON save round trip retained 105 Story defeats without locking deployment. Veteran, Jedi Master and Nightmare still locked at their life limits.

Automated gameplay test suites were not run. Not every chapter, route, character/difficulty combination or browser has received a complete play-through. The mission art remains procedural Canvas 2D, with local reference imagery for portraits and landscapes; this is not a 3D renderer.
