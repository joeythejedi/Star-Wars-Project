> Publication note: this development pass is included in release 6.2. References below to local or unpushed work describe its review before publication. The later downloaded-portrait update is documented in `assets/portraits/CREDITS.md`.

# Seven rounds: play feel and presentation

This local pass implements **28 improvements: two gameplay/smoothness changes and two visual changes in each of seven rounds**. It builds on the unpushed 20-feature expansion. There are still 87 chapters; this pass develops their handling and presentation rather than adding more chapters. Nothing in this batch has been pushed or published.

## Round 1 — the rendering foundation

1. **Stable simulation.** Game logic runs at a fixed 60 Hz with bounded catch-up. Positions and facing interpolate between simulation steps, so high-refresh displays do not change gameplay speed. Rendering temporarily interpolates coordinates and always restores authoritative simulation state.
2. **Buffered actions.** Ground dash and heavy-attack taps remain available for 160 milliseconds near recovery. A held key does not repeatedly queue the action. USE clears those queues; pause clears held controls.
3. **Crisp rendering.** Canvas drawing uses device-pixel resolution up to 2× while preserving the 900×560 logical coordinate system. Pointer aim, touch controls and photo capture continue to use logical coordinates.
4. **Scene lighting.** Ground arenas have a vignette, character-colored bounce light, lit mission equipment and warm fire spill. The lighter presentation tier reduces optional light sources.

## Round 2 — combat that reads and responds

5. **Fair contact.** Player light/heavy melee and physical enemy melee respect intervening cover. Swept bolt checks catch fast projectiles crossing targets between simulation steps.
6. **Committed dodges.** A ground dash keeps the direction chosen at launch rather than reversing instantly when another movement key is pressed. Dismounting consumes the dash command. Holding USE still stops movement and guard immediately.
7. **Animated characters.** Boots, sleeves and cloaks respond to actual travel. Redesigned enemy bodies distinguish skeletal droids, armored units, organics and clones. Hero details include Maul's horns/tattoos, Ahsoka's markings, Rex's armor and character-specific hair or robes.
8. **Combat motion.** Short saber trails, dash afterimages, parry/break rings and takedown pulses reinforce attacks without changing their damage. Dead enemies no longer render as standing active units. Impact effects can be disabled.

## Round 3 — ground movement and environmental depth

9. **One interaction at a time.** USE chooses the nearest valid interaction, highlights it and retains that target until release. Medical use, doors, mission controls, conversations, surrendered troops and escort orders no longer all react to one press. Carrying and repairs retain their movement/guard locks.
10. **Enemy routing and spacing.** Ordinary approaches route around cover and closed doors. Nearby enemies separate gently instead of occupying a single position. Existing telegraphs and difficulty rules remain.
11. **Material detail.** Cover has shaded faces, seams, vents, inset panels, edge highlights and visible damage. Blast doors have their own panel and status detail. These visuals follow the actual collision rectangles.
12. **Atmosphere and depth.** Outdoor terrain gains ground shadows, foliage detail, crystal forms and subtle water ripples; interiors gain light shafts and floor fixtures. Optional ambient motion respects reduced-effects settings.

## Round 4 — starfighter handling and art

13. **Flight acceleration.** Short velocity easing makes steering less abrupt, with quick release damping. Holding repair zeroes velocity, so the craft cannot drift while USE is held.
14. **More reliable aiming.** Target locks tolerate a brief 180 ms aim slip before decaying. Swept cannon collisions reduce tunnelling through fighters, hull batteries, asteroids and the escort transport.
15. **Space scenery.** Cached nebula layers, planetary bands, atmospheric rims, a moon and parallax star layers replace the sparse background. Optional star motion can be disabled.
16. **Ship models.** Fighters, bombers, transports and droid craft have distinct silhouettes, shaded hulls, glass, panel work and engine plumes. Capital targets sit on a detailed panelled hull.

## Round 5 — landing and overwatch

17. **Readable landing control.** Shuttle thrust ramps smoothly. The approach display shows drift, descent safety and projected coasting impact. Touchdown requires crossing the pad surface from above; the three pads no longer overlap visually.
18. **Smoother scope control.** Overwatch aim follows the cursor quickly with a small settling motion and recoil. Empty magazines automatically reload when fire is held, while manual reload remains available. Impact markers distinguish hits from misses.
19. **Landing landscapes.** Geonosis and Ryloth use separate layered skies, sun haze, ridges, distant spires and structural landing-pad supports. Shuttles have illustrated hulls, glass, gear and thruster plumes.
20. **Overwatch scenery.** Depth-layered skylines, shaded corridor walls, architecture, animated droid/civilian figures and a scope vignette replace the placeholder blocks. Green civilian markings remain clear.

## Round 6 — fleet and holotactics

21. **Formation commands.** Q selects all surviving escorts; F sends a spaced formation to the cursor, and R assigns group focus fire. Selecting a ship restores single-unit control. Commands recover sensibly if the selected ship is destroyed.
22. **Tactical previews.** Holotactics highlights legal movement and attacks. Hovering a destination previews damage or exposure to the opponent's current attack range before committing. This is a forecast, not a guarantee of the enemy's next move.
23. **Fleet presentation.** Illustrated vessels, engine detail, smooth heading changes, selection rings, plotted orders and a translucent tactical grid sit over the space scene.
24. **Holographic board.** The board has an elevated frame, shaded cover and distinct sentinel/striker/scout holograms with health pips. Pieces visually settle into their new cells; simulation squares and input coordinates remain unchanged.

## Round 7 — sustained responsiveness and interface polish

25. **Rendering budget.** Static scenery and tactical legal-cell calculations are cached. HUD updates are capped at 30 Hz while simulation stays at 60 Hz; events are retained until the next HUD/audio update. Persistently expensive rendering can reduce pixel density and optional decoration, without deleting enemies or changing objectives.
26. **Analog touch movement.** Drag within the direction pad for proportional movement, including diagonal input and a central dead zone. Separate action touches remain available. Releasing, cancelling or blurring clears the analog state; keyboard and directional-button controls still work.
27. **Battle HUD.** A quieter interface improves meter hierarchy, contextual prompts, cooldown fills, boss health/posture, critical-vitality warnings and tactile action buttons. The layout remains usable at mobile widths.
28. **Cinematic framing.** A brief, nonblocking chapter/location title accompanies the first deployment; outcome panels have stronger visual hierarchy and restrained transitions. Reduced motion disables these animations. No transition changes rewards, lives or canonical outcomes.

## Review evidence and limits

No automated test suite was run, following the requested workflow. Reviews used Chromium sessions, syntax/whitespace checks and temporary play/inspection scripts outside the repository.

- A controlled two-second browser timing review at 30, 60 and 144 Hz produced exactly 120 simulation steps, identical elapsed simulation time and identical displacement. A separate interpolation inspection confirmed rendering restored authoritative coordinates.
- Inspected dash/heavy buffers, committed dash direction, melee blocked by cover, a fast bolt crossing a target, lock grace, repair movement/guard lock and three-ship formation destinations.
- Completed an ordinary ground mission with supplies/contracts still intact. Repeated reward settlement remained a no-op; equipment charged once on deployment and existing saves retained resources and dispatch choices.
- Recompleted landing, overwatch, reconnaissance, fleet command and holotactics using ordinary simulated controls without forced victory or health overrides. These are representative runs, not exhaustive balance coverage.
- Opened all ten new special-operation chapters and their visible controls without browser page errors. Reviewed ground, flight, landing, fleet, overwatch and holotactics screenshots. Corrected duplicate headings and overlapping pads found during review.
- Exercised analog movement using real Chromium touch events, confirmed release stops movement, confirmed pause holds simulation time, and found no horizontal page overflow at 390px width.
- Rechecked field conversations, photo grading/PNG download, accessibility settings and sound/music integration after the loop changes. High-DPI ground rendering used an 1800×1120 backing canvas with logical aim coordinates intact.
- All root JavaScript files passed syntax checks; whitespace checks passed.

The art remains an original procedural 2D style, not film footage or a 3D remake. Headless-browser checks do not establish performance on every phone or GPU. All 87 chapters and every difficulty have not been played end to end. Some boundary inspections positioned actors near interactions or introduced a fast projectile specifically to inspect that behavior. All changes remain local and unpushed.
