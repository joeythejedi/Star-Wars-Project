> Publication note: this development pass is included in release 6.2. References below to local or unpushed work describe its review before publication. The later downloaded-portrait update is documented in `assets/portraits/CREDITS.md`.

# Four rounds of five — local development after 5.0

Twenty additions build on the earlier 36-feature expansion. Ten original optional chapters bring the total to **87**. This batch is local and has not been pushed or published.

## Round 1: campaign decisions

1. **Supplies economy.** First victories earn 25 supplies; each universe starts with 40. Canon and Plagueis What If accounts are separate. Cleared missions cannot be farmed.
2. **Deployment equipment.** Choose reinforced armor, regenerating reserve cells, an automatic emergency patch, or a survey package. Equipment is charged only on deployment, including retries and each adventure stage. Preparing or leaving before deployment costs nothing. Practice never spends equipment. Survey gear is ground-only; other equipment supports ground and flight. Unavailable equipment falls back to travelling light with a preparation notice.
3. **Optional contracts.** Choose a vitality, speed, stealth or intel condition. Meet it and win to earn 15 extra supplies once per chapter. Incompatible contracts are skipped; adventures evaluate the final stage.
4. **Sector support.** Two victories in a sector unlock one selectable passive logistics role: medical reinforcement, continuous ground scanning, or slower reinforcements. This is a support network, not a rewrite of canonical territorial control.
5. **Dispatch inbox.** Three original logistics decisions unlock after one, three and six victories per universe. Choose immediate supplies or an equipment improvement. Choices are final for that chronicle and do not revive anyone.

## Round 2: different ways to play

6. **Shuttle landings.** Anakin on Geonosis and Obi-Wan on Ryloth deliver to three pads using gravity, lateral thrust, braking, gear and fuel. Unsafe contacts damage the hull; missed pads require emergency recovery. Each completed pad replenishes fuel.
7. **Fleet command.** Ahsoka and Dooku direct three escort ships. Select units, issue movement or focus orders, and repair damaged escorts with limited energy. A transport must cross the board while the blockade relay is destroyed. Losing the transport or all escorts fails the mission.
8. **Scoped overwatch.** Padmé and Rex defend evacuation lanes. Aim past moving civilian silhouettes, disable ten droids, steady the scope with limited focus and reload five-round magazines. Droids that remain active fire on the convoy; hitting civilians damages the objective.
9. **Signal reconnaissance.** Ventress and Plagueis identify three authentic 40–60 kHz signals among decoys. Scan individual signatures, manage heat, avoid a moving tracking beam, and upload the evidence. Two pulses reveal frequencies temporarily. Full trace or an expired deadline loses the mission.
10. **Turn-based holotactics.** Maul and Obi-Wan command sentinel, striker and scout pieces on a covered board. Movement range, attack range, occupied cells and cover constrain actions. Each valid move, attack or repair allows an enemy reply. All opposing pieces must be defeated. These are original holographic exercises, not real named casualties.

These chapters have original briefings, fixed local outcomes and character-appropriate placement. They do not adapt or replace a canonical episode. Ventress's bounty work follows her earlier campaign; Maul's Shadow Collective exercise follows his Mandalore victory. Plagueis remains entirely within his separate universe.

## Round 3: a more reactive battlefield

11. **Weather fronts.** Rain slows ground movement. Dust and ash reduce detection and long-range firing opportunities. Ash taxes stamina; ion storms drain energy. Conditions cycle through calm and active periods. Reduced effects removes animated particles while retaining the condition and HUD warning.
12. **Organic morale and surrender.** Wounded organic troops lose morale after sustained losses, suppression or a command unit's defeat. Yielding enemies stop fighting; use F nearby to secure them. Secured enemies count toward neutralizing a detachment. Droids and named bosses do not surrender through this system.
13. **Wounded-trooper extraction.** Eligible Republic ground missions contain an unnamed optional casualty. Pick them up with F, carry them more slowly without dashing, and reach extraction before their condition expires. A rescue grants ten supplies on chapter victory. This cannot restore named canonical deaths.
14. **Reactive original music.** An opt-in synthesized accompaniment changes pace with danger, low vitality and bosses. It uses original generated notes, no recordings or film music. Enable both sound and music in Settings. Pausing stops new notes; existing short notes finish naturally.
15. **Field conversations.** Local contacts offer treatment or a service route. The game pauses while deciding. Treatment heals; a route restores energy, scans threats and delays the next reinforcement. Either earns five supplies on victory. The recorded choice appears in the journal.

## Round 4: ways to observe, collect and customize

16. **Photo mode.** Freeze a battle, choose a grade, zoom and horizontal pan, toggle the caption, then download a PNG. Closing leaves the battle safely paused. No photo changes progress or rewards.
17. **Collected field archive.** Violet diamonds preserve contextual field fragments when the chapter is won. The archive separates canon and What If material and explains the source or original local outcome.
18. **Mission timeline theatre.** Winning records sampled positions, vitality and neutralizations, including start and finish. Scrub or play a simplified map reconstruction from the archive. It is not a video or replayable mission; no rewards can be earned there. Connected adventures currently reconstruct their final stage.
19. **Accessibility assists.** Choose 100%, 80% or 60% simulation pace, tap-to-toggle ground guard, and gentle aim assistance for Padmé/Rex's ground blasters. Simulation timers slow together. Saves and journal entries label assisted victories. Holding F still cancels guard and locks movement. Keyboard cursor controls continue working after the mouse has been used.
20. **Optional deployment modifiers.** Select a veteran ground garrison, medical-supply drought or shorter deadline for ten extra victory supplies. Ground-only modifiers are skipped in unsupported modes. Deadline reduction retains enough time for fixed-duration survival objectives. Cleared chapters remain permanently cleared.

## Review and improvements

No automated test suite was run, following the requested workflow. Reviews used JavaScript syntax/whitespace checks, Chromium sessions and temporary engine-inspection/play scripts outside the repository.

- Opened and deployed all ten new chapters, rendered their game modes and checked their visible action controls. No browser page errors occurred.
- Completed one mission of each new type with ordinary simulated controls and no forced victory or health overrides. Landing used Story; fleet, overwatch, recon and holotactics used Veteran. Charging directly at the fleet relay also produced a legitimate defeat, while escort positioning and repairs won.
- Adjusted shuttle fuel consumption and pad refuelling after the initial approach exhausted fuel. The reviewed three-pad flight subsequently finished with hull intact and fuel remaining.
- Completed a ground mission using the equipment/contract layer. Verified preparation leaves supplies untouched, deployment charges once, victory and contract awards occur once, and retrying victory settlement cannot grant more.
- Reloaded the resulting save through the normal sanitizer. Supplies, the chosen dispatch and mission timeline survived; Plagueis's separate starting balance remained unchanged.
- Inspected wounded pickup/extraction, F movement/guard lock, local-contact resolution and organic surrender. Checked every new ground contact/fragment/casualty location across route variants; none were blocked by cover or unreachable.
- Exercised the field-conversation dialog, settings persistence, sound/music controls, photo grading and actual PNG download in Chromium.
- Played and scrubbed a recorded timeline using review data, opened a collected fragment and checked keyboard cursor movement after pointer input.
- Checked 390px-wide lobby, battle and archive layouts without horizontal overflow. Syntax and whitespace checks passed.

Limits: all 87 chapters and every difficulty combination have not been played end to end. Some state-boundary inspections placed a player near an interaction or seeded archive records to review that UI. Timeline theatre is an abstract reconstruction, not a full gameplay recording. Canvas labels use default keys; the existing remapping legend shows customized bindings. All external publication remains unchanged until a push is requested.
