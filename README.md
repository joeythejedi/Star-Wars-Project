# Outer Rim

A laptop-first Clone Wars story game with eleven heroes and 103 chapters. The chronicle mixes third-person 3D battles, 2D encounters, starfighter levels and specialist minigames. Existing chapter order, route choices, rewards and permanent consequences are shared across those modes. Plagueis remains a separate What If continuity.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open `http://localhost:3000`. Set `PORT` to use another port. No build step or external runtime service is required. Three.js and image assets are local. Run `npm ci` for development tools.

## Continue the story

The home page presents two modes. Choose **Story → character → difficulty → Play story**. The story screen leads with the next main chapter; review its route and deploy. After victory, continue to the next chapter. The character picker can also continue another hero within the existing chronicle. Difficulty stays fixed once a chronicle has begun; starting a new chronicle is explicitly labelled as replacing the current save. The chapter archive, optional missions, training and management tools sit behind **Campaign tools & chapter archive**. Chapter and route labels show **3D story mission**, **2D story mission**, **starfighter** or **specialist mission**. Some routes within one chapter use different modes. For example, Padmé’s diplomatic route stays 2D while her blaster extraction is 3D.

Thirty-one authored chapters/routes now have 3D encounters. They use their existing titles, era, briefing, opposition, objectives and canonical aftermath. Clear a supply corridor, hold an evacuation beacon for its stated duration, secure identification relays, sabotage archive nodes or recover evidence. They do not all run the same relay/boss mission. Flight, slicing, dialogue, negotiations, complex rescue operations and remaining encounters keep their original gameplay. See [the 3D chapter list](docs/3d-chapters.md).

3D victory clears that existing chapter, awards its existing reward and unlocks the next part of the same story. Cleared chapters cannot be replayed for more rewards. Named deaths and route consequences remain in the chronicle. Story difficulty has unlimited lives; other difficulties keep their finite life limits in both 2D and 3D. Reloading or leaving a deployed story mission records one defeat. Pausing is safe while the page stays open. Finishing the same result twice cannot award the chapter twice.

## 3D controls and heroes

WASD moves; mouse looks; left click attacks; right click guards or aims. Space jumps; Force users can jump a second time with a front flip. The animation turns around the waist without rotating the collision root or camera. Hold Space for height or release it for a short hop. E uses the selected hero’s ability. F interacts and locks movement, attacks and guarding. R reloads a blaster. Hold right click with a lightsaber to deflect frontal blaster bolts toward the reticle. Press just before impact for a timed parry, a stronger returned bolt or a stagger against a nearby melee attacker. Plagueis has no lightsaber guard. M expands the tactical map. Esc pauses and releases the mouse. Controls for 2D, flight and specialist levels appear in their own briefings.

- **Plo Koon:** blue saber, placed Force shelter, a nine-chapter Wolfpack story and fixed Cato Neimoidia ending. His 2D rally heals nearby allies; shelter extension supports patient rescue play.
- **Anakin:** powerful blue saber; 3D E pulls enemies into saber range.
- **Grievous:** four sabers, six seconds of invulnerable whirling defense, one jump and a six-chapter Separatist story ending at Utapau.
- **Obi-Wan:** defensive saber style and frontal Soresu ward.
- **Ahsoka:** paired green sabers and an acrobatic crossing.
- **Rex:** aimed blaster fire and grenades; helmet filtration reduces gas damage.
- **Maul:** a double-bladed red saber and returning saber throw.
- **Dooku:** precise red-saber strikes and forward Force lightning.
- **Ventress:** paired red blades and a close predator counter that restores vitality.
- **Plagueis:** short forward lightning and a draining Force circle; no saber or dark projectiles. What If only.
- **Padmé:** blaster and stun grenade; no saber or Force powers.

Hero training improves 3D vitality and primary damage. Campaign difficulty scales incoming damage, enemy durability, movement and mission deadlines. Changing heroes in the campaign preserves each character’s separate chapter path.

## Planet presentation

Every world now has two playable landmarks and a distinct visual treatment. See the [map-by-map upgrade ledger](docs/map-upgrades.md) for all forty landmarks and the specific changes on each planet. Shutters open real gaps in barriers; service bridges update walkable surfaces and enemy routes. Other landmarks include spring caps, sap traps, healing shelters, fountains, pressure valves, cargo drops, signal decoys, security beams and warned natural hazards. Utilities recharge; Retry restores all temporary state.

**Mustafar** adds a twentieth world: an animated lava field, basalt skyline, lavafalls, suspended refinery decks, ore hoppers, distant moving skiffs, coolant vessels, warm process lighting and embers. Its service crossing and coolant purge offer tactical choices. Falling into lava is fatal. Obi-Wan’s final chapter stages the confrontation with fallen Anakin and records the established aftermath. Other deployments there remain simulations.

Eight additional 3D opponents add repair, command, camouflage, charged sniping, pincer charges, sonic fans, thermal cutters and a counterguard duel. Read their briefing intel and [enemy counterplay](docs/enemy-variants.md).

The 3D scenes are original stylized interpretations of the Star Wars locations, with planet-specific silhouettes and materials. Felucia uses giant blue/orange pitcher and umbrella plants, veined fronds, buttress roots, leaf litter and a layered canopy. Geonosis has terracotta hives and stone arches; Christophsis has faceted emerald crystal towers; Kashyyyk has towering wroshyr trees and buttress roots; Umbara has luminous dark vegetation; Dathomir has red mist, dead trees and sanctuary ruins. Ilum, Serenno and Muunilinst add ice caverns, palace courts and banking colonnades. Other theatres retain their own architecture, coastlines, plants and industrial landmarks.

Kamino, Cato Neimoidia, Teth and Mygeeto have raised walkways and fatal open edges. Follow the deck lights and bridges. Amber rings warn before lightning, ion discharges, toxic vents or spore clouds activate. Move clear: guarding does not stop environmental damage. Droidekas roll unshielded before deploying; rocket troopers mark impact areas; STAPs and probes can cross gaps. Story encounters choose opposition that fits their chapter rather than blindly using a planet’s simulator enemy pool.

## Playable map layouts

All twenty worlds have their own playable footprint, objective sites and encounter positions in `frontlines-layout.js`. Ground maps use canyon forks, root lanes, city blocks, switchbacks, garden courts, refinery alleys and loading corridors. Kamino uses round pads and deck spokes; Cato Neimoidia uses a suspended zigzag; Mygeeto has twin bridge crossings; Teth follows the monastery perimeter. Named objective sites and an M-key tactical map help navigation. Junctions stay open for characters without Force jumps.

Story layouts use stable seeds. Freeplay launches supply a seed which varies cover placement, lane widths, ground objective placement and mirrored orientation. The same URL and Retry keep the same arrangement; launching again from the mission library makes a fresh variation. These are authored maps with seeded variations, rather than unrestricted procedural worlds.

## Freeplay

Open **Freeplay** from the campaign hub or `freeplay.html`. All 97 chapters are available regardless of story progress. Filter by hero or search by mission and planet, choose a route, choose the mission difficulty, then launch. The selected combat rules apply in both 2D and 3D; Freeplay attempts remain replayable at every difficulty. Each route retains its assigned 3D, 2D, flight or specialist gameplay. Freeplay uses disposable sessions and never settles an active campaign deployment, changes campaign lives, awards campaign rewards or writes story consequences. Return to the library to replay any mission.

## Optional battle simulator

`geonosis.html` without a chapter parameter is a standalone simulator with all eleven heroes and twenty-three theatres. Its browser completion summaries use `outer-rim-3d-record`; they do not unlock or rewrite campaign chapters. Use the simulator for free practice. Plagueis is explicitly marked What If there too.

The 3D renderer requires WebGL 2 and keyboard/mouse pointer lock. Hardware acceleration is recommended; Balanced and Performance settings are available for laptops. The models and environments remain procedural art, with locally generated skies and reflection lighting. Broader hardware and combat balancing still need player feedback.

## Campaigns and saves

Progress saves in the current browser. Export a save to keep a copy or move to another device. **New campaign** is available in the header, during missions and on result screens; confirmation replaces the current record.

Defeats and abandoned deployments remain recorded. Story has no life limit; other difficulties close the campaign when lives run out. Refreshing a deployed mission counts as abandonment. Cleared chapters stay cleared, choices remain committed and named casualties remain dead. Starting a new campaign resets the record. The current save format is version 2, stored under `outer-rim-campaign-v2`; older saves are normalized on load.

## Development

Start with [CONTRIBUTING.md](CONTRIBUTING.md), then [the architecture guide](docs/architecture.md). The [6.5 combat and worlds notes](docs/release-6.5.md) and [Frontlines expansion notes](docs/release-frontlines.md) cover the current map, enemy and character changes. The older [6.4 notes](docs/release-6.4.md) document the earlier 2D work. Earlier development notes are archived in [docs/history](docs/history).

```sh
npm run check
npm run format:check
```

The first command checks module syntax; the second checks formatting. Functional review still requires playing the affected screens and missions. The existing automated test suite was not run for this release; validation is detailed in the release notes.

## Artwork and credits

All eleven heroes use sourced local portraits, including a 960 × 960 live-action Plo Koon portrait. Most landscapes are sourced local files; Mustafar uses an original in-game scene capture; arena characters, environments and effects are rendered by the game. The Holocron has an enlarged portrait viewer, full source-card views and a location gallery. The game makes no external asset requests while playing.

See [portrait credits](assets/portraits/CREDITS.md), [location credits](assets/locations/CREDITS.md) and their revision-pinned source manifests. Third-party artwork retains its owners' copyright; this project grants no licence to those images. Original SVG fallback artwork remains in `assets`.

This is an unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners. Local encounters and What If material are fan creations; canonical deaths and endings stay fixed.

3D deployment briefings offer Easy (4× health, 1.5× damage), Medium (1.5× health, normal damage), Hard (normal health and damage), and Nightmare (0.5× health, 0.8× damage). The selection is remembered locally and applies to all 3D missions; campaign lives and minigames retain their campaign rules.

The 3D roster replaces Rishi with Rodia and adds Utapau, Naboo and Malastare. Kashyyyk uses suspended Wookiee walkways and enterable huts. Dooku, Grievous and simulator Ventress fight ten specialist clone variants; Ventress’s authored Dathomir defense still faces Grievous’s droids.
