# Outer Rim

A laptop-first Clone Wars action game with twelve heroes, 48 main story missions and 24 distinct 3D theatres. Each hero has three operations and a boss finale, all on different maps. Freeplay also preserves 103 earlier chapters across 3D, 2D, flight and specialist modes. Plagueis remains a separate What If continuity.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open `http://localhost:3000`. Set `PORT` to use another port. No build step or external runtime service is required. Three.js and image assets are local. Run `npm ci` for development tools.

## Continue the story

Choose **Story → character → difficulty → Play story**. Play leads directly into the next 3D mission. Each character has three operations followed by a named boss, with no repeated map within that character’s four-mission arc. Victory offers the next mission; the finale leads to a story completion screen. These original local encounters preserve established character endings; Plagueis is explicitly What If.

Holding F at selected objectives opens a short field challenge: droid slicing, a tracking needle, a maze, a circuit puzzle, a starfighter interception or a 2D duel. The 3D battle pauses while the challenge is open. Success completes the interaction; failure leaves it available for another attempt and costs health. Abort returns without completing it. Defence missions begin their hold timer after the uplink challenge succeeds. See [the story mission list](docs/3d-chapters.md).

Regular main-story missions now have an insertion, an approach fight, the existing field objective and a timed extraction. Sabotage operations add a physical shutter breach. Hold F to plant the charge; the shutter descends and its collision follows the opening. Once the objective is complete, incoming strikes show amber warning circles. Reach the transport and hold F to board before its window closes. Boss finales remain separate encounters.

The optional **planet-hopping tutorial** is available below Story and Freeplay on the home screen. Six exercises switch between Rex, Anakin, Obi-Wan and Ahsoka across Geonosis, Kamino, Ryloth, Anaxes, Felucia and Utapau. Checklists teach the controls through play. Pause to skip an exercise; Retry repeats it. Tutorial results use their own browser record and never change campaign progress or lives.

3D victory clears that existing chapter, awards its existing reward and unlocks the next part of the same story. Cleared chapters cannot be replayed for more rewards. Named deaths and route consequences remain in the chronicle. Story difficulty has unlimited lives; other difficulties keep their finite life limits in both 2D and 3D. Reloading or leaving a deployed story mission records one defeat. Pausing is safe while the page stays open. Finishing the same result twice cannot award the chapter twice.

## 3D controls and heroes

WASD moves; hold Shift to sprint with smooth acceleration. Aiming, attacking, reloading or interacting stops sprinting. Mouse looks; left click attacks; right click guards or aims. Space jumps; Force users can jump a second time with a front flip. The animation turns around the waist without rotating the collision root or camera. Hold Space for height or release it for a short hop. E uses the selected hero’s ability. F interacts and locks movement, attacks and guarding. R reloads a blaster. When a squad is present, 1 rallies it, 2 holds its current position and 3 focuses a visible aimed enemy. Hold F near a downed squadmate for 2.5 seconds to revive them. Hold right click with a lightsaber to deflect frontal blaster bolts toward the reticle. Press just before impact for a timed parry, a stronger returned bolt or a stagger against a nearby melee attacker. Plagueis guards with a Force barrier. M expands the tactical map. Esc pauses and releases the mouse. Controls for 2D, flight and specialist levels appear in their own briefings.

- **Plo Koon:** blue saber, placed Force shelter, a four-mission Wolfpack story and fixed Cato Neimoidia ending. His 2D rally heals nearby allies; shelter extension supports patient rescue play.
- **Anakin:** powerful blue saber; 3D E pulls enemies into saber range.
- **Grievous:** four sabers, six seconds of invulnerable whirling defense, one jump and a four-mission Separatist story ending at Utapau.
- **Obi-Wan:** defensive saber style and a 13-metre Force push.
- **Ahsoka:** paired green sabers and an acrobatic crossing.
- **Rex:** aimed blaster fire and grenades; helmet filtration reduces gas damage.
- **Maul:** a double-bladed red saber and returning saber throw.
- **Dooku:** precise red-saber strikes and forward Force lightning.
- **Ventress:** paired red blades and a close predator counter that restores vitality.
- **Plagueis:** forward lightning, a Force barrier, passive healing and a draining Force circle; no dark projectiles. What If only.
- **Sidious:** long-range lightning and a lethal close-range saber whirlwind.
- **Padmé:** blaster and stun grenade; no saber or Force powers.

Hero training improves 3D vitality and primary damage. Campaign difficulty scales incoming damage, enemy durability, movement and mission deadlines. Changing heroes in the campaign preserves each character’s separate chapter path.

## Planet presentation

Every world now has two playable landmarks and a distinct visual treatment. See the [map-by-map upgrade ledger](docs/map-upgrades.md) for the authored landmarks and the specific changes on each planet. Shutters open real gaps in barriers; service bridges update walkable surfaces and enemy routes. Other landmarks include spring caps, sap traps, healing shelters, fountains, pressure valves, cargo drops, signal decoys, security beams and warned natural hazards. Utilities recharge; Retry restores all temporary state.

**Mustafar** offers: an animated lava field, basalt skyline, lavafalls, suspended refinery decks, ore hoppers, distant moving skiffs, coolant vessels, warm process lighting and embers. Its service crossing and coolant purge offer tactical choices. Falling into lava is fatal. Obi-Wan’s final chapter stages the confrontation with fallen Anakin and records the established aftermath. Other deployments there remain simulations.

Eight additional 3D opponents add repair, command, camouflage, charged sniping, pincer charges, sonic fans, thermal cutters and a counterguard duel. Read their briefing intel and [enemy counterplay](docs/enemy-variants.md).

The 3D scenes are original stylized interpretations of the Star Wars locations, with planet-specific silhouettes and materials. Felucia uses giant blue/orange pitcher and umbrella plants, veined fronds, buttress roots, leaf litter and a layered canopy. Geonosis has terracotta hives and stone arches; Christophsis has faceted emerald crystal towers; Kashyyyk has towering wroshyr trees and buttress roots; Umbara has luminous dark vegetation; Dathomir has red mist, dead trees and sanctuary ruins. Ilum, Serenno and Muunilinst add ice caverns, palace courts and banking colonnades. Other theatres retain their own architecture, coastlines, plants and industrial landmarks.

Kamino, Cato Neimoidia, Teth and Mygeeto have raised walkways and fatal open edges. Follow the deck lights and bridges. Amber rings warn before lightning, ion discharges, toxic vents or spore clouds activate. Move clear: guarding does not stop environmental damage. Droidekas roll unshielded before deploying; rocket troopers mark impact areas; STAPs and probes can cross gaps. Story encounters choose opposition that fits their chapter rather than blindly using a planet’s simulator enemy pool.

## Playable map layouts

All twenty-four worlds have their own playable footprint, objective sites and encounter positions in `frontlines-layout.js`. Ground maps use canyon forks, root lanes, city blocks, switchbacks, garden courts, refinery alleys and loading corridors. Kamino uses round pads and deck spokes; Cato Neimoidia uses a suspended zigzag; Mygeeto has twin bridge crossings; Teth follows the monastery perimeter. Named objective sites and an M-key tactical map help navigation. Junctions stay open for characters without Force jumps.

Story layouts use stable seeds. Freeplay launches supply a seed which varies cover placement, lane widths, ground objective placement and mirrored orientation. The same URL and Retry keep the same arrangement; launching again from the mission library makes a fresh variation. These are authored maps with seeded variations, rather than unrestricted procedural worlds.

## Freeplay

Open **Freeplay** from the campaign hub or `freeplay.html`. All 151 chapters are available regardless of story progress. Filter by hero or search by mission and planet, choose a route, choose the mission difficulty, then launch. The selected combat rules apply in both 2D and 3D; Freeplay attempts remain replayable at every difficulty. Each route retains its assigned 3D, 2D, flight or specialist gameplay. Freeplay uses disposable sessions and never settles an active campaign deployment, changes campaign lives, awards campaign rewards or writes story consequences. Return to the library to replay any mission.

## Optional battle simulator

`geonosis.html` without a chapter parameter is a standalone simulator with all twelve heroes and twenty-four theatres. Its browser completion summaries use `outer-rim-3d-record`; they do not unlock or rewrite campaign chapters. Use the simulator for free practice. Plagueis is explicitly marked What If there too.

The 3D renderer requires WebGL 2 and keyboard/mouse pointer lock. Hardware acceleration is recommended; Balanced and Performance settings are available for laptops. The models and environments remain procedural art, with locally generated skies and reflection lighting. Broader hardware and combat balancing still need player feedback.

## Campaigns and saves

Progress saves in the current browser. Export a save to keep a copy or move to another device. **New campaign** is available in the header, during missions and on result screens; confirmation replaces the current record.

Defeats and abandoned deployments remain recorded. Story has no life limit; other difficulties close the campaign when lives run out. Refreshing a deployed mission counts as abandonment. Cleared chapters stay cleared, choices remain committed and named casualties remain dead. Starting a new campaign resets the record. The current save format is version 2, stored under `outer-rim-campaign-v2`; older saves are normalized on load.

## Development

Start with [CONTRIBUTING.md](CONTRIBUTING.md), then [the architecture guide](docs/architecture.md). The [6.6 story and field challenge notes](docs/release-6.6.md), [6.5 combat and worlds notes](docs/release-6.5.md) and [Frontlines expansion notes](docs/release-frontlines.md) cover the current map, enemy and character changes. The older [6.4 notes](docs/release-6.4.md) document the earlier 2D work. Earlier development notes are archived in [docs/history](docs/history).

```sh
npm run check
npm run format:check
```

The first command checks module syntax; the second checks formatting. Functional review still requires playing the affected screens and missions. The existing automated test suite was not run for this release; validation is detailed in the release notes.

## Artwork and credits

All twelve heroes use sourced local portraits, including a 960 × 960 live-action Plo Koon portrait. Most landscapes are sourced local files; Mustafar uses an original in-game scene capture; arena characters, environments and effects are rendered by the game. The Holocron has an enlarged portrait viewer, full source-card views and a location gallery. The game makes no external asset requests while playing.

See [portrait credits](assets/portraits/CREDITS.md), [location credits](assets/locations/CREDITS.md) and their revision-pinned source manifests. Third-party artwork retains its owners' copyright; this project grants no licence to those images. Original SVG fallback artwork remains in `assets`.

This is an unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners. Local encounters and What If material are fan creations; canonical deaths and endings stay fixed.

3D deployment briefings offer Easy (4× health, 1.5× damage), Medium (1.5× health, normal damage), Hard (normal health and damage), and Nightmare (0.5× health, 0.8× damage). The selection is remembered locally and applies to all 3D missions; campaign lives and minigames retain their campaign rules.

The 3D roster replaces Rishi with Rodia and adds Utapau, Naboo and Malastare. Kashyyyk uses suspended Wookiee walkways and enterable huts. Dooku, Grievous and simulator Ventress fight ten specialist clone variants; Ventress’s authored Dathomir defense still faces Grievous’s droids.

The Invisible Hand adds a flagship command deck for Anakin and Dooku’s finales. Every map has non-combatant civilians, workers or wildlife that flee nearby fighting. Solid scenery uses height-aware collision, including overhead structures; decorative Anaxes factories sit outside the playable lanes.

Combat presentation adds blade-following saber ribbons, brief enemy impact flashes and distinct shield/hit/defeat confirmations. A reticle target readout shows visible enemy health and shield status without revealing enemies through scenery. Dedicated lower-right meters show ammunition, reload progress, ability cooldown and energy requirements.

Republic commanders and Padmé receive three-person clone escorts in regular missions; Dooku and Grievous lead droid details. Maul, Ventress, Plagueis and Sidious operate alone. Named boss finales are solo. Squads shoot, take damage and can be incapacitated; their temporary status does not rewrite named character fates.

Ranged enemies use cover, peek, flank and retreat when badly hurt or shaken by nearby losses. Damaged mechanical troops spark and may lose an arm. Locomotion adds sprint lean, turning weight, airborne leg poses, landing compression and three alternating saber swings. Boss patterns now include Grievous’s climb/pounce, Maul’s follow-up sweeps, Dooku’s counterguard, Obi-Wan’s push, Anakin’s pull/heavy strike, Sidious’s repeated lightning impacts, tactical-droid escorts and security blast zones. Their HUD identifies recovery windows and counterplay.

See [6.7 adventure notes](docs/release-6.7.md) for the new systems and validation.
