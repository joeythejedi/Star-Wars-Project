# Quality pass progress

Ranking refers to the 49-item ease/impact list agreed on 10 November 2026.
Items are completed only after focused verification; broader art/voice judgement still benefits from player feedback.

- **48 complete — alien vocal performances.** Embo now has articulated invented syllables, Poggle and Geonosian warriors have different formant/click performances, Tarfful has layered chest rumble/breath, and civilian alien calls use softer phrases. Captions, event pools and probabilities are preserved. Original synthetic performances, not canonical-language recordings or actor replicas. Verified: three offline construction tests, all 2,436 shipped cues decoded, 171 JS tests, syntax/format checks, and real Chromium playback/seeking/captions/pause/disposal for all five replacement sprites.

- **1 complete — truthful healing/protection.** Renewal particles/dome stop when healing pauses, with a visible stationary/full-health/interaction status. Tambor's suit effect follows him rather than remaining on the ground; inactive/exhausted protection is hidden. Ground wards retain their placed origins. Verified focused simulation/presentation tests and native Chromium Shaak Ti/Tambor casts, movement, actual HP and visual positions; syntax/format checks passed.

- **2 complete — HUD/label layout.** Kaiju header controls occupy a separate row. World labels wrap and avoid measured instruction, health, warning, interaction and subtitle rectangles, as well as one another. Verified a pure layout test and Chromium Sarlacc layout at 1280, 1366 and 1440 widths with zero panel/label intersections and no page errors.

- **3 complete — relevant attack warnings.** The readout considers actual fan/lane/ring footprints and proximity before impact time, so distant old impacts no longer mask nearby incoming danger. Travelling shockwaves count down to the crest reaching the player and clear after it passes. Verified 14 focused warning/shockwave/fidelity tests and the actual Queen HUD with overlapping controlled hazards.

- **4 complete — shared combat audio settings.** The Audio panel now owns persistent combat enable/volume. Kaiju's shortcut and classic controls stay synchronized; changing music/terminal levels preserves those values. Kaiju effects require a gesture, suspend on pause and use the saved volume/mute. Verified storage and audio lifecycle tests, plus real Chromium UI mute/volume/reload checks. Existing music/interface asset tests and syntax/format checks passed.

- **5 complete — hero-aware controls.** Kaiju controls and guard advice now reflect the active hero's equipped saber, jump count and float boost. Main-mode pause help shows current controls; Vizsla's blaster mode no longer advertises or grants saber guarding/focus. Verified eight guard/hint/warning tests and native Rex HUD review, with no browser errors.

- **6 complete — depleted protection.** The state-driven effect from item 1 also handles a zero reserve while time remains. Added explicit zero-reserve regression coverage and verified actual main-mode suit mitigation/exhaustion in Chromium: protection disappears immediately without changing the real damage reserve or ground wards.

- **7 complete — main 3D combat audio.** Accepted blaster/saber/lightning/magic attacks, damage, guard/parry, reload, ability families, nearby enemy shots/wind-ups, grenades and Cody impacts now trigger original synthesized cues. Shared volume/mute, pause/hidden-tab suspension and disposal apply. Audio noise has its own RNG so sound cannot consume gameplay randomness. Verified 182 full-suite tests, focused audio lifecycle/RNG tests, real native Rex shots/hits with audio events, F firing lock, syntax and formatting.

- **8 complete — Kaiju power outcomes.** Offensive powers explain closed armour/counters, recovery, insufficient reach or facing, and distinguish reachable minions/weak points. Delayed payloads re-evaluate the outcome at impact. Actual damage eligibility is shared with the feedback; counters/resources remain unchanged. Verified 14 focused fidelity/choke/outcome tests and the native Plagueis E notice in the Gorog opening.

- **9 complete — active time versus cooldown.** Main and Kaiju readouts explicitly label cooldown as CD and show actual active effect time separately. Archive buffs/wards, moving protection, jet/roar/spin and placed/volley effects use their owning gameplay timers. Zero-cost readiness remains finite. Verified readout/controller regression tests, native Shaak Ti/Tambor browser casts/movement and visual HUD review; syntax/format checks passed.

- **10 complete — shared camera comfort.** Kaiju reads ordinary-mode sensitivity, invert-Y and reduced-motion preferences, uses them for mouse look/impact shake, and provides synchronized pause controls writing the same saved values. Verified five camera/preference tests and Chromium saved-default/live-sensitivity/native checkbox-slider review, with no page errors.

- **11 complete — Poggle beacon placement.** The continuous field effect uses the ability controller's actual placement, remains there while Poggle moves and does not draw a field after blocked placement. Verified seven placement/ability tests and native Chromium placement/movement (caster moved, field remained ten metres forward at the real beacon), with no errors.

- **12 complete — failed versus successful casts.** Target-dependent archive powers report typed target/placement results; empty targeting/blocked placement renders a small amber fizzle and a clear reason instead of a successful field/mark. Empty Choke is also identified. Kaiju targeted marks use the same failure presentation. Successful physical area powers still animate normally. Resources/cooldowns remain unchanged. Verified controller/presentation/cross-mode tests and native empty Shatterpoint in Chromium, with no errors; syntax/format checks passed.

- **13 complete — marks follow their affected targets.** Main-mode markers retain the selected actor instead of the crosshair position, track its movement and hide on death. Wolffe clears a dead designation; Kaiju marks track actual minions/current weak-point anchors and hide while the opening closes. Verified 18 feedback/controller/fidelity tests and native Wolffe selection plus controlled enemy movement in Chromium, with no errors.

- **14 complete — screen-edge objective bearings.** Offscreen/behind targets now use explicit directional arrows and edge positions rather than appearing attached to the monster in front. Labels retain distance and readiness and continue avoiding HUD panels. Verified bearing/layout tests and Sarlacc browser review at three laptop widths, with no overlap or page errors.

- **15 complete — objective emphasis.** A shared rule selects the next ready/nearest counter while preserving ordered runes/bells and paired feeders, then switches to the exposed weak point. Its label/diamond is larger/brighter; other counters remain visible but subdued. Verified 22 encounter/guidance tests and Sarlacc browser review showing exactly one primary objective with retained secondary guidance.

- **16 complete — subtitle lane.** Captions sit near the bottom instead of across the character, choosing a horizontal lane around telemetry/ammo panels. The same system retains dialog/fullscreen ownership, captions and pause behavior. Verified 11 layout/voice tests, all five revised alien sprites playing in Chromium, and native Shaak Ti dialogue positioned below the central action without errors.

- **17 complete — unmistakable recovery feedback.** Healing uses rising green crosses/green energy instead of brown dust; inactive renewal stops the icons. A bounded HUD observer reports actual gained HP, aggregates fractional regeneration and resets on character/max-HP/run changes, without applying any healing. Verified real Shaak Ti healing/movement and ten visible crosses plus HP feedback, 194 full-suite tests, syntax and formatting.
