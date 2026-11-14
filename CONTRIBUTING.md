# Working on Outer Rim

## Set up

Use the existing checkout and Node.js 20+. Run `npm ci` for development tools and `npm start` for the game. No API keys, accounts or build step are needed. The server listens on port 3000 unless `PORT` is set.

Read [docs/architecture.md](docs/architecture.md) before changing gameplay. Content, simulation, rendering and persistence have different owners.

## Working conventions

Follow [the source folder guide](docs/project-structure.md). Shared character definitions belong in `src/characters/`, combat in `src/combat/`, maps in `src/world/`, and mode-specific adapters in `src/modes/`. Browser and server simulations share pure definitions; do not duplicate hero catalogues.

- Use two-space indentation and single quotes; `npm run format` applies the checked-in Prettier configuration.
- Name functions for the behavior they perform. Keep rules out of drawing functions and DOM code out of simulation modules.
- Put new character actions in `hero-abilities.js`, specialist AI in `battlefield.js`, and map geometry in `world.js`.
- Keep comments for constraints, algorithms and reasons a decision is necessary. Explain ordinary code through names and structure.
- A planet may host multiple maps. Give each new map a distinct location name and layout (for example, Naboo · Gungan City or Mustafar · Lava River versus Fortress Vader); retain existing saved map IDs.
- Keep runtime dependencies small. Development tools belong in `devDependencies` and the lockfile.
- Preserve save compatibility, permanent casualties, separate timelines and the movement/guard lock while F is held.
- Record downloaded artwork in the appropriate source manifest and credits file. Do not describe third-party work as original project art.

## Review a change

Run `npm run check`, `npm run format:check` and `git diff --check`. Check the actual behavior in the browser; syntax checks cannot establish that a mission works.

For gameplay changes, review the affected character, interactions while holding F, victory/failure, pause/leave/retry, and save reload. Use safe training where possible. For campaign rules, check both Story and a harder combat difficulty. For presentation, use laptop viewports such as 1366×768 and 1440×900, including keyboard focus and text contrast.

The existing `npm test` command is retained. Automated suites were not run for the 6.4 update; see its release notes for the checks actually performed. Do not report checks that were not executed as passing.

Keep commits focused and describe what changed and how it was reviewed. Publishing code and verifying a live deployment are separate steps.

For changes to combat feedback, audio or HUD layout, run `npm run test:presentation` with the game server running. This uses Node.js 22+ and local Chrome (`CHROME_BIN=/path/to/chrome` if needed), with no browser-package dependency. `BROWSER_REVIEW_URL` overrides the server URL. The controlled training fixture checks actual F/E input, apparatus audio, healing, paused health/effect clocks, three laptop layouts and positional voice playback. Screenshots go to `browser-review/`; review them as well as the assertions. The existing browser CI runs this once per workflow, alongside its broader gameplay review. It is a regression fixture, not a full unassisted playthrough or a substitute for listening/art review.

For changes to Arena or cross-mode persistence, also run `CHROME_BIN=/path/to/chrome npm run test:arena-browser` with the server running. The dependency-free Chrome fixture checks configuration reload, deployment, reward choice, pause, defeat/retry, record reload, ship return and story isolation. It intercepts the coordinator only inside the test browser to control enemy defeats; production modules expose no test controls.

For character field assignments or Hunt retirement/save compatibility, run `CHROME_BIN=/path/to/chrome npm run test:story-trails-browser` with the server running. This native Chrome gate checks retired board/deep links, three F trails, Barriss’s personal E, checkpoint reload, captain settlement and normal extraction. Navigation and combat damage are controlled fixtures; production modules expose no review globals. Inspect the three `browser-review/story-*.png` screenshots. Legacy Hunt data tests remain save compatibility checks, not evidence that the removed mode is playable.

For Frontline Assault or shared simulation persistence, run `CHROME_BIN=/path/to/chrome npm run test:frontline-browser`. The dependency-free Chrome gate exercises ship setup, capture/reload, carrier repair, action locks, pause/defeat/retry, commander victory and separate records while preserving a matching ordinary checkpoint. Controlled enemies and review hooks exist only in intercepted test responses. Review the carrier and result screenshots in `browser-review/`.

For controller/input changes run `CHROME_BIN=/path/to/chrome npm run test:controller-browser`. The dependency-free Chrome fixture supplies a standard-mapped virtual pad, drives the actual ship, ground and Kaiju input paths, and checks menus, saved settings, analog travel, aiming slowdown, pause and release/reconnect safety. It intercepts review hooks only in the test browser. Virtual-pad verification does not establish physical device, Bluetooth or operating-system compatibility.

For creature-model changes, include `tests/kaiju-mass.test.js`, the animation/reaction suites and native Kaiju review. New creatures need a mass/gait profile in `kaiju-weight.js`. Check real contact endpoints, pause, committed attacks, phase handoffs and final poses; scenery/counter markers alone cannot verify articulated anatomy.

For offline voice-direction changes, run the direction and alien Python unit suites in the isolated voice environment, regenerate affected atlases, then run `tools/check-voice-delivery.py` and the Node voice tests. Verify native media playback and subtitle ownership as well as the presentation gate. Runtime manifest cache identity includes authored profiles and delivery revision; update its revision when changing processing without changing profiles. Never describe stock synthesis or invented alien syllables as original actor recordings or a canonical language.

For Starfighter Operations or its save/input integration, run `CHROME_BIN=/path/to/chrome npm run test:space-browser`. The dependency-free native fixture checks both reachable physical ship stations, virtual-controller steering/menu input, pause, a real projectile defeat/retry, Hard flight through all three stages using mouse/key events, checkpoint reload, once-only records, ship return, storage rejection and stale-tab protection. Its pilot aims and fires through production controls; only the deliberate defeat fixture changes player health. Review its laptop screenshots in `browser-review/`. This is controlled automation, not an unaided balance playthrough or physical-controller verification.

For expanded space content, also run `CHROME_BIN=/path/to/chrome npm run test:space-expansion-browser`. It flies all four added operations to completion through production mouse/key events, reviews six new craft and their E powers, checks records/pause and standard-pad L1/R1, and saves laptop screenshots. Only the separate power fixtures adjust target/player HP to make their effects inspectable. `SPACE_REVIEW_PART=abilities` runs just that fixture during iteration; report it separately from a full operation review. Include `tests/space-expansion.test.js` and preserve default Rishi save/record compatibility.

For online rooms, run `node --test tests/online-*.test.js` and `CHROME_BIN=/path/to/chrome npm run test:online-browser`. The latter starts its own ephemeral Node server and two independent Chrome clients. It verifies actual room/Ready/start controls, native movement/fire, F revive/lock/pause, reconnect, individual upgrades, two duel wins and mutual rematch. Enemy placement, damage setup and low target HP are controlled fixtures, not unassisted balance or geographically separate laptop tests. Hooks are injected into intercepted responses only. Inspect `browser-review/online-*.png`. Keep tokens out of room snapshots/URLs and game saves untouched. The browser CI must install runtime dependencies before starting the server. Hosted testing requires access to the actual Render domain and is separate from these local checks.

`ONLINE_REVIEW_PART=ship npm run test:online-browser` runs only the station/adviser review during iteration; report that subset separately from a full online review. The network unit suite includes an actual WebSocket connection through a proxy with 200 ms emulated round-trip delay. This is not evidence of a live Render or geographically separate laptop playthrough.

For terminal launch, directional jump, guard presentation or Arena countdown changes, run `CHROME_BIN=/path/to/chrome npm run test:terminal-browser`. It starts its own server, confirms ship configuration launches in five modes, checks invalid flight saves remain visible, and drives Plo's actual E/jump/guard input. The fixture freezes RAF and advances controlled ticks; screenshots are saved under `browser-review/`. `TERMINAL_REVIEW_PART=hero` runs only the animation/countdown subset. Optional `ARENA_PROFILE=name` records a local CPU profile and compares camera collision work against the original full-floor triangle scan; this is not an on-device FPS guarantee. Hooks and rendering suppression exist only in intercepted test responses.

For the coliseum catalogue, retired expedition compatibility, solo introductions or blocking rules, run `CHROME_BIN=/path/to/chrome npm run test:arena-maps-browser`. This starts its own server and checks all thirteen map selections, native travel against boundaries, Easy wave twelve critical-health continuity, first Kaiju introductions, top-right health, actual body projectile hits, Aayla's front guard, Obi-Wan's native E and ship return. `ARENA_MAP_REVIEW_PART=combat` runs the combat/return subset. Wave setup, shots, invulnerability and ticks are controlled fixtures. Run GPU-heavy browser gates sequentially on constrained machines. Review `browser-review/arena-map-*.png` and combat screenshots.

For voice bake changes, use the isolated voice Python environment and cached model: `python tools/generate-voices.py --model-dir /path/to/model --cache /path/to/cache`. Run offline direction, alien and vocal performance unit tests, `python tools/check-voice-delivery.py`, and `python tools/audit-audio.py --report docs/audio-audit-6.42.json`, plus Node voice tests and native presentation/audio review. A signal audit does not establish acting quality. Do not ship the model or Python dependencies to the browser.

For field-story or landmark changes, run `CHROME_BIN=/path/to/chrome npm run test:story-field-browser` plus `tests/story-field-upgrade.test.js`. The native review starts its own server and drives F, scope and combat input across the new ground assignments; enemy defeats, travel and clocks are controlled fixtures. Inspect `browser-review/field-*.png`, `crosshair-first-person-scope.png` and `durge-primary-tendrils.png`. It does not establish unaided balance or acting quality. Cross-mode story leases must validate the saved mode run before settling fleet progress, with no rewards on forged, stale or duplicate completion.

`STORY_FIELD_REVIEW_PART=heroes`, `frontline`, or a ground rule such as `escort` selects a focused field review. Report subsets separately from the full default gate. The default also completes a Hard Frontline story chapter and checks native movement out of carrier contact, carried-cargo pause/reload and ground/Kaiju scope cleanup.

For earlier-era archives run `npm run test:era-browser`, `tests/era-content.test.js`, the roster/world/voice suites and the shared presentation/field gates. The native era review uses private intercepted hooks to control travel and defeats while exercising real F/E input, checkpoint reload and temple victory. It is not an unaided balance playthrough. Inspect `browser-review/era-*.png`.

`ERA_REVIEW_DIFFICULTY=master npm run test:era-browser` repeats the era review on Hard. `ERA_REVIEW_HERO=malgus` focuses the temple review; `ERA_REVIEW_SKIP_ASSAULT=1` checks only its initial presentation. `ERA_REVIEW_FINALES=1` reviews all six commanders' real rigs, pause, second phases and extraction, plus ordinary Malgus defeat/retry and isolation of story-only power. Report subsets separately from a full era review.

For sustained primary or held-jump changes, include `tests/held-hero-controls.test.js` and the full terminal and online native gates. `TERMINAL_REVIEW_PART=kaiju-controls` runs only the Kaiju held-Space and continuous-lightning controls; report it as a subset. The full terminal gate also checks ground held controls, directional flips and direct station launches. A renderer stream is cosmetic; verify server hits and energy separately. Preserve release, F, pause and stale-input behavior.

`ONLINE_REVIEW_PART=current npm run test:online-browser` is the focused current co-op gate: actual two-client room selection on Mandalore, Plagueis channel/release, natural Easy wave-fourteen giant creation, balanced renderer settings and save isolation. Previous-wave defeats, enemy health and camera presentation placement are controlled. Include `tests/online-current-arena.test.js` for every map's real arrival geometry, milestone creation and bounded navigation caches. Performance timing from a controlled local benchmark is not a promise about a user's FPS or hosted latency.

`ONLINE_REVIEW_PART=flight npm run test:online-browser` focuses on capital assault: two native clients select craft, break shields, enter the physical doorway, shoot the reactor from inside, brake/turn and escape, retain hull progress through sealing, pause the ten-second respawn, win and mutually rematch. Shield/target HP, contact placement and the last evacuation timer are controlled fixtures; movement, cannon fire, actual chamber contacts and respawn time use production rules. It skips the separate ship-station review. Inspect `online-starfighter.png` and `online-capital-reactor.png` in `browser-review/`.
