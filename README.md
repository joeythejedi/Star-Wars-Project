# Outer Rim — Shadows of the Clone Wars

A browser action game with **31 unique chapters**, five playable characters, episode-inspired tactical choices, and a persistent campaign record. All artwork and arenas are local SVG/canvas assets. No installation, external asset requests, account, or API key is required.

## Run

Requires Node.js 20 or newer:

```sh
npm start
```

Open the server on port 3000 (override with `PORT`). The game itself is static and can also be served from the repository root with GitHub Pages.

## Four paths

- **Anakin:** eleven chapters including three optional episode-inspired operations: *Shadow of Malevolence*, *Cargo of Doom*, and *Landing at Point Rain*.
- **Maul:** eight chapters, including an optional survival duel inspired by *The Phantom Apprentice*. Ahsoka cannot be killed; completing the challenge still leads to Maul’s canonical capture.
- **Ahsoka:** six chapters inspired by *Storm Over Ryloth*, *Defenders of Peace*, *Padawan Lost / Wookiee Hunt*, *To Catch a Jedi / The Wrong Jedi*, *Old Friends Not Forgotten*, and *Shattered*.
- **Padmé:** three chapters inspired by *Senate Spy*, *Hostage Crisis*, and *Heroes on Both Sides*. She has an aimed blaster and gadgets, never a saber or Force powers.
- **Plagueis:** three chapters in a clearly labeled **What If? universe**, imagining that he survived Sidious’s betrayal. This is invented alternate history, not canon or an adaptation of the Legends novel. Its events never overwrite the canon record.

Canon-inspired briefings identify their source episodes and distinguish original gameplay from established story events. Local tactics can change your route, objective, alarm state, and recorded outcome. Named deaths and established canonical endings stay fixed within the canon paths. The core Anakin/Maul conclusion unlocks a fixed *Revenge of the Sith* epilogue. Optional episode encounters do not invalidate older completed saves or erase a previously sealed epilogue.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD / arrows | Hold direction buttons |
| Aim reflected bolts | Move mouse over arena | Drag on arena to set aim |
| Saber / debris | Space / left click | Hold SABER / DEBRIS |
| Block | Shift / right click | Hold BLOCK |
| Dash | Q | DASH |
| Character ability / flight missile | E; cost varies | Labeled ability button |
| Grab / throw power cell; Padmé decoy | R | GRAB / THROW or HOLODECOY |
| Interact | Hold F near a control | Hold USE nearby |
| Pause | P / Escape / button | Pause button |

**Reflection requires aim.** Guarding without an explicit aim point absorbs blaster fire. With an aim point, a blocked bolt travels along your aim direction; it does not snap to the nearest enemy. Guard faces your current aim direction. Keyboard saber combat retains nearest-enemy facing when no explicit aim is set.

Each character plays differently:

| Character | Primary | Special (E) | Distinctive trait |
| --- | --- | --- | --- |
| Anakin | Heavy saber strikes | Directional Force push | Harder reflected bolts; briefly timed guard recovers Force |
| Maul | Wide cleaving saber strikes | Returning saber throw | Cannot attack or guard while the saber is away |
| Ahsoka | Fast dual-saber strikes | Crosscut dash | Third-strike bonus and faster dash cooldown |
| Plagueis | Dark-side bolts | Circular vitality siphon | Siphon heals only when it hits a target; invented What If? powers |
| Padmé | Manually aimed blaster | Stun grenade | R deploys a holodecoy; cover reduces damage but does not reflect fire |

Padmé spends gadget energy rather than Force. Her blaster does not auto-aim at the nearest enemy. Force users can grab a volatile power cell with R and press R again to throw it along their aim direction; explosions can hurt the player and allies. Ahsoka uses nonlethal Force in clone pursuit encounters. Characters have no lightsaber when the story requires them to be disarmed.

## Missions and choices

- **Assault:** clear a defined hostile detachment.
- **Sabotage / recovery:** interact with the route’s controls or records, then reach extraction. Different routes have different numbers and placements of controls.
- **Holdout:** survive until extraction.
- **Duel:** fight a multi-phase opponent, or survive a specified encounter when the canonical opponent cannot die.
- **Artillery lanes:** warning circles mark incoming strikes. Dash clear or sabotage the batteries.
- **Damaged ships:** timed decompression pulls toward the breach. Some routes allow sealing it.
- **Flight missions:** pilot a starfighter with aimed cannons, overheating, homing missiles, shields, rolls, asteroids, and ion-discharge hazards. Choose capital-ship strikes or a 60-second transport escort. Fly close and hold F to spend energy repairing the transport.
- **Civilian escorts:** keep allies nearby so they follow; tap F to switch between follow and wait. At least two must reach extraction. Opponents can target them, and losing the required survivors fails the mission.
- **Beacon defense:** protect an objective with its own integrity bar. Hold F nearby to spend energy repairing it. Its destruction fails the mission even if the player is alive.
- **Moving security beams:** dash across a sweeping active beam; normal contact causes damage.
- **Enemy roles:** snipers telegraph fast shots, shielded heavies resist basic damage, and melee units close for staff attacks.
- **Quiet approaches:** patrol cones detect you. Attacking or using offensive Force raises the alarm and activates the garrison. The alarm state is recorded after victory.
- **Shield positions:** standing inside the marked shield zone replenishes Force, and its shield absorbs incoming blaster fire while energy is available.

Examples: charge the center at Point Rain or flank its batteries; slip through Citadel maintenance locks or force a breakout; stabilize a damaged frigate or take its shorter emergency corridor; pressure Vizsla aggressively or build Force through counterattacks.

Cleared chapters cannot be replayed or farmed in the same chronicle. You can try different routes in a separate new chronicle, or change tactics when retrying an unfinished mission.

## Stakes, continuity, and saves

Three campaign lives are shared across the current chronicle. A defeat, expired deadline, or abandoned deployment consumes one. At zero, the campaign is lost: deployment and training lock, and that defeat persists after refresh. Starting a new chronicle requires explicit confirmation and replaces the old record; export it first to retain a copy.

Refreshing or closing a **deployed** mission counts as abandonment on the next visit. Leaving the preparation screen before pressing Deploy costs nothing. Pausing is safe while the page remains open. Browser-storage restrictions are reported in the UI.

The War Journal preserves cleared chapters, chosen approaches, alarm outcomes, losses, and named consequences. Canon and Plagueis What If? consequences are labeled separately. Export/import version 2 JSON saves to move browsers or devices. Earlier mission-console saves remain untouched. Storage key: `outer-rim-campaign-v2`.

## Development

`campaign.js` owns content, chronology, route configurations, and saves. `arena.js` owns combat and objective simulation. `arena-view.js` renders arenas and handles input. `flight.js` owns starfighter simulation and rendering. `campaign-ui.js` connects deployment, route choices, combat, outcomes, and saves. `app.js` handles navigation, the journal, and lore context. No build step or packages.

Existing automated checks were used for the earlier published snapshot. They have not been run for the subsequent local changes, per the requested workflow. Browser review covered the five-character roster, blaster and gadget controls, the returning saber throw, Force abilities, cockpit rendering, escort controls, source dialogs, alternate approaches, manual aim controls, artillery rendering, game-over persistence, and mobile layout; this is not a claim that every new route has been fully played through.

**Publication:** the latest published code snapshot is commit `758c29f`. Campaign lives, the journal, episode routes, additional heroes, character-specific abilities, starfighter combat, escorts, and aimed reflection are subsequent local work and have not been pushed.

Unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners. Original gameplay and alternate-history material are identified as fan creations.
