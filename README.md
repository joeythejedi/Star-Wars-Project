# Outer Rim — Shadows of the Clone Wars

A browser action game with **87 unique chapters**, nine playable characters, episode-inspired tactical choices, and a persistent campaign record. Artwork uses local SVG/canvas assets plus downloaded portraits for all nine heroes and four location landscapes. No installation, external asset requests, account, or API key is required.

## Portraits, locations and illustrated screens — 6.3

All nine heroes now have sourced portraits: film images for the original five, live-action Clone Wars-era promotional portraits for Ahsoka and Rex, and detailed community illustrations for Ventress and Plagueis. Original SVG files remain available. The card illustration crops use CSS `object-view-box`; browsers without support show the original card image.

Geonosis, Coruscant and Naboo images appear in matching briefings and as dimmed arena scenery; Kamino joins them in the Holocron location gallery. Unmatched locations retain their original artwork. Set-piece hazard floors keep their existing rendering. The gallery opens full-size images without changing campaign state.

Six rounds of three add **18 image placements**, followed by four more on mission results, the operations desk, saved-adventure shortcuts and the campaign-loss panel. See [the placement checklist and review](IMAGE-EXPANSION.md), [portrait sources](assets/portraits/CREDITS.md), and [landscape sources](assets/locations/CREDITS.md). Images are local, downloaded files remain unmodified, and no runtime hotlinking is required. Third-party images retain their owners’ copyright; no open image licence was established.

## Additional scenery pass

Original procedural floor panels, fasteners, scratches, outdoor stones and terrain traces add surface detail. Directional cover shadows, themed light spill and edge atmosphere give arenas more depth. Parries and takedowns gain short spark bursts when effects are enabled. Static scenery is cached, and set-piece floors keep their existing hazard markings. This scenery pass uses original procedural artwork; downloaded portraits are documented above.

## Current combat and mission pass

All nine heroes gain a ground-combat style action on **B**, with coordinated enemy teams, three mission set pieces, interactive boss arenas and safer retry checkpoints. See [controls, changes and review limits](COMBAT-DEPTH.md). Included in release 6.2. Sound was not changed in this pass.

## Current play-feel and visual pass

Seven rounds add **28 handling and presentation improvements**: a fixed 60 Hz simulation with interpolated rendering, buffered actions, cover-aware melee, committed dashes, contextual USE, better enemy routing, smoother flight and scope controls, fleet formations, tactical previews and analog touch movement. The arenas, ships, landscapes, characters and HUD have new original 2D art, lighting, animation and combat feedback.

See [the seven-round checklist and review evidence](PRESENTATION-PASS.md). The 87-chapter count is unchanged. This pass and the expansion below are included in release 6.2.

## Current expansion

Four rounds of five add **20 features**, including ten original optional chapters across five new game types: shuttle landing, fleet command, scoped overwatch, signal reconnaissance and turn-based holotactics. Existing saves gain these optional chapters without losing completed ones.

The operations desk adds supplies, equipment, contracts, sector support and irreversible dispatch choices. Ground encounters now include weather, organic surrender, wounded-trooper extraction and local conversations. Settings offer original reactive music and accessibility assists. Photo mode exports PNGs, while the recovered archive stores field fragments and plays mission reconstructions. Optional modifiers add a harder deployment for extra supplies.

See [the full four-round checklist and review notes](DEVELOPMENT-ROUNDS.md). This expansion is included in **release 6.2**. Start the local server to try it. New operation controls appear in each briefing and during play.

## Run

Requires Node.js 20 or newer:

```sh
npm start
```

Open the server on port 3000 (override with `PORT`). The game itself is static and can also be served from the repository root with GitHub Pages.

## Campaign paths

- **Anakin:** eleven chapters including three optional episode-inspired operations: *Shadow of Malevolence*, *Cargo of Doom*, and *Landing at Point Rain*.
- **Maul:** nine chapters, including an optional survival duel inspired by *The Phantom Apprentice*. Ahsoka cannot be killed; completing the challenge still leads to Maul’s canonical capture.
- **Ahsoka:** seven chapters inspired by *Storm Over Ryloth*, *Defenders of Peace*, *Padawan Lost / Wookiee Hunt*, *To Catch a Jedi / The Wrong Jedi*, *Old Friends Not Forgotten*, and *Shattered*.
- **Padmé:** four chapters inspired by *Senate Spy*, *Hostage Crisis*, and *Heroes on Both Sides*. She has an aimed blaster and gadgets, never a saber or Force powers.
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

**Holding F / USE locks movement and guard.** On foot you cannot walk, dash, or block while holding USE; in flight you cannot steer, roll, or shield while holding repair. Releasing USE restores those controls. Minigame response selection keeps its own controls.

**Reflection requires aim.** Guarding without an explicit aim point absorbs blaster fire. With an aim point, a blocked bolt travels along your aim direction; it does not snap to the nearest enemy. Guard faces your current aim direction. Keyboard saber combat retains nearest-enemy facing when no explicit aim is set.

Each character plays differently:

| Character | Primary | Special (E) | Distinctive trait |
| --- | --- | --- | --- |
| Rex | Alternating dual DC-17 pistols | Squad cover fire | R field medkit costs 30 energy; cover never reflects bolts |
| Obi-Wan | Defensive saber and primed ripostes | Defensive Force wave | Blocks prime a stronger counter; guard drains less energy |
| Dooku | Narrow, long-reaching saber strikes | Forward lightning cone | Precise aim matters; disarmed Florrum chapter uses Force |
| Ventress | Fast paired blades | Healing predator dash | Only successful dash hits restore vitality |
| Anakin | Heavy saber strikes | Directional Force push | Harder reflected bolts; briefly timed guard recovers Force |
| Maul | Double-bladed saber in every armed mission | Returning saber throw | Cannot attack or guard while the saber is away |
| Ahsoka | Fast dual-saber strikes | Crosscut dash | Third-strike bonus and faster dash cooldown |
| Plagueis | Short-range frontal Force lightning | Circular vitality siphon | Siphon heals only when it hits a target; invented What If? powers |
| Padmé | Manually aimed blaster | Stun grenade | R deploys a holodecoy; cover reduces damage but does not reflect fire |

Padmé spends gadget energy rather than Force. Her blaster does not auto-aim at the nearest enemy. Force users can grab a volatile power cell with R and press R again to throw it along their aim direction; explosions can hurt the player and allies. Ahsoka uses nonlethal Force in clone pursuit encounters. Characters have no lightsaber when the story requires them to be disarmed.

## Combat presentation and disciplines

Each hero has two combat disciplines unlocked at training rank I. Choose freely between deployments: stronger counters or Force pushes for Anakin, long saber throws or close combat for Maul, mobility or defense for Ahsoka, siphon healing or reach for Plagueis, and marksmanship or gadgets for Padmé. These bonuses apply to ground combat.

Mission briefings and deployment screens include equipment-aware tactics and objective advice. Original text transmissions react to combat, damage, and objectives. Floating damage numbers, takedown streaks, enemy wind-up warnings, optional impact effects, fullscreen, and cached terrain backgrounds improve combat readability. Settings preserve sound, transmissions, and effects preferences; reduced-motion preferences disable impact effects by default.

Character portraits and environments use original artwork. Episode context links to official sources; no third-party photos or video clips are bundled.

## Connected adventures, checkpoints and lasting choices

Three optional operations connect multiple game types under one chapter and one final reward:

- **Rex / Operation Ember:** stealth infiltration → droid splice → rescue the fire team or decode targeting intelligence → beacon defense → gunship escort flight.
- **Padmé / Glass Lantern:** negotiation → courier-droid splice → save relief workers or their supplier’s ledger → defend the extraction beacon.
- **Maul / Black Market:** capture freight nodes → enforcer duel → free a mechanic or steal defense codes → capital-ship strike escape.

Each cleared stage saves a checkpoint and clears the pending deployment. Leaving or refreshing at the checkpoint is safe. Defeat or abandonment during deployment still spends a life and resumes at the current stage; reaching zero ends the campaign. Initial deployment and each new stage begin with a fresh loadout. Earlier stages grant no repeatable rewards. Completing the operation grants its chapter reward exactly once.

People-versus-intelligence choices commit immediately and cannot be changed on retry. Original named side characters have persistent fates: casualties in an escort remain dead after failure, reload and retry. If too few remain to complete a rescue, its failure spends a life and advances the operation after retreat instead of restoring the dead or trapping the checkpoint. The rescue’s lost people and missed intelligence remain lost. Rescued Rex troopers offer support and reinforce the evacuation transport; Padmé’s surviving relief workers supply a medical pickup; Maul’s rescued mechanic adds 25 vitality/hull. Intel slows future Rex/Maul reinforcements or accelerates Padmé’s equipment recharge. Raised infiltration alarms increase later operation pressure. The journal records checkpoint, route, survivors and losses. Existing version-2 saves are retained and accept the optional new operation records.

## Boss identities and squad tactics

Dooku guards and punishes reckless attacks with a quick Makashi counter, then alternates narrow thrusts and lightning fans. Grievous climbs toward a wall, leaps onto a marked landing zone, whirls four blades and charges. A new optional Ahsoka duel faces Maul’s spinning attacks, returning double saber, thrown debris and rushes, ending in his established capture. Sidious, Anakin, Ahsoka, Vizsla and the enforcer use their own attack sequences. Committed warnings show where to dodge; cover intercepts lightning; Force guard breaks interrupt bosses.

Rex’s E calls actual supporting troopers with their own positions, health and firing lines. Press **1 advance**, **2 defend**, **3 focus the aim point**, or **C** to cycle. Touch has corresponding buttons. Defend holds the selected location; focus chooses enemies near the marked aim point. Supporting troopers can be hit and eliminated. Rescued named veterans killed in later battles stay dead. Ranged enemies seek usable cover or firing angles, commandos flank, and command units accelerate remaining reinforcements and nearby attacks without changing finite assault objectives.

## Combat feedback

Enable Sound in the toolbar or settings for original synthesized blaster, saber, lightning, impact, guard, explosion, dash and squad-order effects. Audio has no third-party recordings. Muzzle flashes, saber trails, hit reactions, debris, directional damage arrows and clearer boss warnings complement the existing optional hit pause and camera effects. Reduced-motion/effects preferences remain respected.

## Droid splicing and enemy roles

Four optional circuit-splicing chapters belong to Rex, Ahsoka, Padmé and Ventress. Select a tile with WASD/arrows (or point at it), rotate with Space/click, and run the splice with F. Connect the left input to the right output through three scrambled layers. Powered segments light up as the route progresses. Wrong submissions damage interface integrity; deadlines and campaign lives still apply. Every generated layout has a complete solution. Finishing without losing integrity earns the Clean bypass commendation. The missions are original side tasks and preserve existing saves and canonical outcomes.

- Commando droids intermittently fade, flank and fire three-shot bursts after a warning.
- Repair droids restore nearby damaged droids, with visible green links. They cannot heal through cover or repair bosses.
- Ion disruptors fire energy-draining rounds. A damaging hit removes 25 energy and disables special/utility abilities for 1.6 seconds; guarding prevents that secondary effect, and a manually reflected ion round stuns its target. Humanoid encounters use ion-equipped troops rather than adding repair or commando droids to clone squads.

## Turrets and commendations

Six battlefields offer manually controlled heavy turrets: Anakin’s Geonosis and Felucia, Rex’s Christophsis and Anaxes, Ventress’s Sullust and Obi-Wan’s Geonosis. Tap F nearby to mount, aim with mouse/drag and fire with Space/click. Heat builds while firing and cools when released; an overheated cannon recovers below 30% heat. Q dismounts. Mounted players cannot move, guard or use character abilities, and still take damage.

Optional commendations reward winning with 60% vitality/hull, returning five bolts, saving all three civilians, staying undetected, scoring four turret defeats, or completing a negotiation with full confidence. Applicable goals appear in each briefing. Cosmetic distinctions appear on victory and persist in the War Journal and exported saves; they add no training points and cannot be farmed by replaying cleared chapters.

## Visual presentation

The local visual update adds a compact nine-character portrait grid, cinematic mission panorama illustrations (desert, city, jungle and starship), clearer HUD panels, character sleeves and boots, and richer cached battlefield surfaces. Desert contours, forest roots, crystal inlays, deck lighting and beveled cover distinguish environments. Flight includes a shaded planet and more detailed spacecraft. Optional ambient motes follow the existing effects preference; reduced-motion defaults remain respected. `visual.css` holds presentation overrides, and all four panorama illustrations are original local SVGs.

## New character stories

Rex’s six sequential chapters run through Christophsis, Rishi, Saleucami, Umbara, Fives’s investigation and Anaxes. Obi-Wan’s five run from Ryloth through Geonosis, the Citadel, Mandalore and Utapau. Dooku’s five cover Serenno, Florrum, Sullust, Oba Diah and his fixed final confrontation. Ventress’s five follow her betrayal, Dathomir, Quarzite, independent work and help for Ahsoka. Each has an original portrait, two rank-I disciplines, mission briefings and Holocron context.

All local mission encounters are original interpretations around established events. Hevy, Waxer, Fives, Even Piell, Satine, Grievous and Dooku keep their established fates. Dooku’s final survival phase leads to his canonical death rather than an alternate escape. Ventress’s local beacon defense does not prevent the Nightsister massacre. Original squad-cover and healing mechanics are gameplay inventions.

## Character minigames and expanded campaigns

The roster now has Anakin 12, Maul 11, Ahsoka 12, Padmé 11, Plagueis 7, Rex 8, Obi-Wan 5, Dooku 5 and Ventress 6 chapters. New optional operations preserve existing save progression and completed missions.

- **Padmé diplomacy (two chapters):** read a delegate’s concern, select a concrete response with A/D or arrows, and confirm with Space or F. Wrong responses cost confidence; four agreements win. Mouse selects cards and click confirms; touch can select a card then use CONFIRM.
- **Plagueis containment:** move the gold needle with A/D or arrows to follow a blue field that hesitates, accelerates and reverses unpredictably. Stay inside for 18 cumulative seconds (22 in the cooling-array mission). There is no vent button. Instability damages the apparatus.
- **Ahsoka speeder delivery:** change lanes with A/D or arrows, jump low orange barriers with Space, and avoid tall red containers. Survive 40 seconds with the speeder intact.
- **Ground operations:** Padmé recovers a medical shipment; Plagueis disables a covert erasure signal in his separate What If? universe.

All minigames support pause, touch direction/action controls, campaign lives, deadlines, permanent completion and saved rewards. Maul’s double blade is a deliberate gameplay equipment choice across armed chapters; story-required disarmament remains. Plagueis’s primary attack reaches a 155-unit frontal cone and is blocked by cover; it produces no traveling dark bolts. His circular essence siphon remains fictional alternate-universe gameplay.

## Difficulty choices

Choose a tier with the comparison cards or rules selector before deploying. The choice persists after refresh and locks once the chronicle has deployments, victories or losses. Start a new chronicle to choose another tier.

| Tier | Campaign lives | Incoming damage | Delegate response window | Containment band width | Speeder traffic interval |
| --- | --- | --- | --- | --- | --- |
| Story | 5 | 60% | 35 seconds | 34% | 1.4 seconds |
| Veteran | 3 | 100% | 25 seconds | 26% | 1.15 seconds |
| Jedi Master | 2 | 120% | 18 seconds | 22% | 0.95 seconds |
| Nightmare | 1 | 140% | 12 seconds | 19% | 0.8 seconds |

Difficulty also changes enemy health, movement, reinforcements, deadlines, decryption windows and mistake penalties. Containment field motion and speeder speed increase on harder tiers. Missing a diplomatic response window costs confidence. Timers stop while paused.

Eight further operations add Felucia beacon defense for Anakin, freight-node capture for Maul, a transport escort and Ilum scanner mission for Ahsoka, a Naboo quarantine escort and manifest decryption for Padmé, and an archive fight plus faster 22-second containment experiment for Plagueis. These are original side encounters; the Naboo mission acknowledges the established Blue Shadow Virus events, while Plagueis stays in his separate invented universe.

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
- **Enemy roles:** snipers telegraph fast shots, shielded heavies resist basic damage, melee units close for staff attacks, grenadiers place warned explosives, jetpack fighters reposition, and droidekas use sustained shields and paired blaster streams. Droid and humanoid encounters use appropriate pools; clone opponents do not become droidekas.
- **Pursuit:** chase a moving courier, slow them with Force, and tap USE within reach. The optional Ahsoka mission is inspired by *Lightsaber Lost*.
- **Control points:** clear defenders and hold USE to capture nodes; captured guns provide supporting fire. Maul’s optional docks takeover is inspired by *Eminence*.
- **Timed decryption:** at the console, tap USE when a moving marker reaches the blue window. Three successes unlock extraction; mistakes raise the alarm and consume time. Padmé’s optional archive encounter is inspired by *Pursuit of Peace*.
- **Quiet approaches:** patrol cones detect you. Attacking or using offensive Force raises the alarm and activates the garrison. The alarm state is recorded after victory.
- **Shield positions:** standing inside the marked shield zone replenishes Force, and its shield absorbs incoming blaster fire while energy is available.

Examples: charge the center at Point Rain or flank its batteries; slip through Citadel maintenance locks or force a breakout; stabilize a damaged frigate or take its shorter emergency corridor; pressure Vizsla aggressively or build Force through counterattacks.

Cleared chapters cannot be replayed or farmed in the same chronicle. You can try different routes in a separate new chronicle, or change tactics when retrying an unfinished mission.

## Stakes, continuity, and saves

Campaign lives depend on difficulty: **Story: 5**, **Veteran: 3**, **Jedi Master: 2**, **Nightmare: 1**. Choose before the first deployment; rules lock for that chronicle. Difficulty also scales incoming damage, enemy health and movement, reinforcement pressure, and deadlines. Optional accessibility pace slows simulation and its timers together and labels assisted victories. Start an explicitly confirmed new chronicle to change difficulty after play begins. A defeat, expired deadline, or abandoned deployment consumes one. At zero, the campaign is lost: deployment and training lock, and that defeat persists after refresh. Starting a new chronicle requires explicit confirmation and replaces the old record; export it first to retain a copy.

Refreshing or closing a **deployed** mission counts as abandonment on the next visit. Leaving the preparation screen before pressing Deploy costs nothing. Pausing is safe while the page remains open. Browser-storage restrictions are reported in the UI.

The War Journal preserves cleared chapters, chosen approaches, alarm outcomes, losses, and named consequences. Canon and Plagueis What If? consequences are labeled separately. Export/import version 2 JSON saves to move browsers or devices. Earlier mission-console saves remain untouched. Storage key: `outer-rim-campaign-v2`.

## Expanded combat and exploration

Six connected-room layouts add service alleys, archive wings, cargo crossings, ruins, reactor trenches and skybridges. Squadmates, searching enemies and escorted allies can route around obstacles. Shoot or heavy-strike cover to destroy it; hold F near a blast door to open it. Medical stations heal once, intel caches persist, and optional bombs can be disarmed before their timers expire. EMP capacitors stun nearby enemies; ordinary exploding cells leave temporary fire. Stealth routes add shootable cameras and lighting terminals.

| New action | Default key |
| --- | --- |
| Committed heavy attack | G |
| Crouch / move quietly | Hold Z |
| Tactical holomap (battle continues) | M |
| Rex suppressive-fire command | 4 (C cycles all four orders) |
| Flight afterburners | Hold B |
| Missile countermeasure flares | H |
| Review diplomatic evidence (two uses) | E |

Attacks, dashes and guard use stamina. Heavy attacks have a visible wind-up and can be interrupted by damage. Raise guard just before impact for a timed parry. Rank II unlocks a choice of compatible advanced techniques, including Maul's manual saber recall, chained lightning, piercing bolts and dash decoys.

Bosses now have posture and stagger openings. Dooku feints at low health, Grievous loses armor plates to guard breakers, Maul is vulnerable while his saber returns, Sidious warns ground-lightning lanes, and Vizsla must recover jetpack fuel after exposed landings.

In flight, keep aim on a subsystem until its lock ring fills before firing E missiles. Destroying weapons slows capital gunfire, shields protect other subsystems, and engines affect fighter reinforcements. Afterburners consume regenerating fuel; flares clear incoming missiles with an energy cost and cooldown. Advanced droid splices warn before ICE rotates a circuit. Diplomatic responses change position between rounds; evidence hints identify a supported response.

The lobby offers six safe practice drills, an encountered-enemy guide, chapter search and saved-adventure shortcuts. Practice changes no lives, rewards or story outcomes. Settings include remappable action keys, high-contrast warnings, sound volume and camera shake strength. The battle legend displays remapped controls; in-world labels use their default keys. Victory reports and the journal record combat statistics. An automatic mirror of the latest save can recover a corrupt main record; pending deployments still cost a life, and this recovery does not offer older checkpoints to undo losses.

## Development

`campaign.js` owns content, chronology, route configurations, and saves. `arena.js` owns combat and objective simulation. `arena-view.js` renders arenas and handles input. `flight.js` owns starfighter simulation and rendering. `campaign-ui.js` connects deployment, route choices, combat, outcomes, and saves. `operations-content.js` and `operation-progress.js` own connected adventures and checkpoint records. `bosses.js` owns boss patterns; `tactics.js` owns squad orders and enemy positioning. `combat-audio.js` synthesizes original effects. `mastery.js` owns combat disciplines and tactical advice. `minigames.js` owns negotiations, containment and speeder play. `app.js` handles navigation, the journal, and lore context. `world.js`, `field-systems.js` and `stealth.js` manage navigation and environments. `techniques.js` adds rank-II techniques, `training.js` runs safe drills, `bindings.js` manages controls, and `save-store.js` maintains the latest save mirror. `strategy.js` and `strategy-ui.js` own supplies and logistics. `special-content.js`, `special-operations.js`, `special-tactics.js` and `special-view.js` own the new operation types. `living-world.js` manages weather and local encounters; `music.js` generates original accompaniment; `chronicle-tools.js` provides photos, fragments and timeline playback. `game-feel.js` and `interactions.js` support stable timing, input and contextual actions. `presentation.js`, `character-art.js`, `space-art.js`, `operation-art.js`, `tactical-art.js` and `battle-overlay.js` handle the new 2D presentation. No build step or packages.

Automated test suites are not run for this release, per the requested workflow. Verification uses JavaScript syntax checks, whitespace checks and browser exploration. The latest browser review opened all 21 new-character missions, used their special controls, checked nine loaded roster portraits and mobile width, and found no page errors. Earlier reviews covered difficulty persistence, negotiation completion and saving, flight, containment, speeder controls and the existing roster. The adventure review also exercised stage transitions, irreversible choices, a named casualty across a failed-stage retry, safe checkpoint reloads, final rewards, later support and boss pattern cycling. Some reviews advanced local runtime objectives to inspect transitions; these are not full difficulty or end-to-end playthroughs of every mission.

**Release 5.0:** nine characters, 77 chapters, connected adventures, permanent choices and casualties, droid splicing, expanded enemies, squad tactics, original combat audio, and the 36 improvements listed in [EXPANSION.md](EXPANSION.md).

Unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners. Original gameplay and alternate-history material are identified as fan creations.
