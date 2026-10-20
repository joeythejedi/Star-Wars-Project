# Outer Rim

A laptop-first Clone Wars fan game. **Frontlines**, the main mode, is a third-person 3D action game with Anakin and Rex operations across twelve planets. The preserved 2D side campaign includes nine characters, 87 chapters, starfighters and specialist minigames. Plagueis belongs to a separate What If story.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open `http://localhost:3000`. Set `PORT` to use another port. There is no build step or external runtime service. The 3D mode bundles Three.js locally. For development tools, run `npm ci`.

## Play Frontlines (main mode)

The home page opens 3D Frontlines. Choose a planet and Anakin or Rex, read the operation and enemy intel, then deploy. There are 24 operations across four objective types: shield assaults, timed sabotage, data recovery and uplink defence. Completed operations are marked in the briefing; completion records persist in this browser under `outer-rim-3d-record`. All operations are available immediately and retries are unlimited.

WASD moves; mouse looks; left click attacks; right click guards (Anakin) or aims (Rex). E uses Force push or a grenade. Space jumps; Anakin can jump again in mid-air. Hold Space for height or release it for a shorter hop. Brief jump buffering and ledge grace make platform movement more forgiving. F interacts and locks movement and guarding. R reloads Rex's blaster. Esc pauses and releases the mouse. Use the graphics selector for laptop performance.

The ten new theatres alongside Geonosis are Christophsis, Felucia, Umbara, Rishi, Ryloth, Kashyyyk, Mygeeto, Cato Neimoidia, Saleucami and Anaxes. They have biome-specific geometry, light, colours and cover layouts. These are original Clone Wars-era operations, not exact episode reenactments; Anakin's Umbara operation depicts the opening assault, before his departure.

Enemies include B1s, B2s, BX commandos, droidekas, OOM marksmen, dwarf spider droids, IG-100 MagnaGuards and Umbaran militia. Droideka shields regenerate after a break in damage; Force push disrupts them. Move out of a spider droid's red warning circle before its strike lands. Marksmen punish open sightlines and commandos rush into melee.

## Play the 2D side campaign

Choose **2D side campaign** from Frontlines, or open `/classic.html`. Its existing campaign records and minigames remain available.


1. Choose a difficulty. **Story has unlimited lives**; Veteran has three, Jedi Master two, and Nightmare one.
2. Choose a character, then a mission. Main-story missions are recommended before optional chapters.
3. Select **Prepare mission**, read the controls, then **Deploy**.

The optional tutorial and specialist-enemy practice are available without spending lives, changing the story or awarding campaign rewards. Training can be left whenever you want.

| Key | Ground action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| Space / left click | Primary attack |
| Shift / right click | Guard |
| Q | Character signature ability |
| E | Special ability |
| R | Utility |
| G | Heavy attack |
| F | Interact; movement and guard lock while held |
| B | Character combat style |
| Z / M / P | Crouch / holomap / pause |

Q is no longer a shared ground dash. Ahsoka evades; Anakin grips, Obi-Wan braces, Dooku disarms, Maul counters with a saber ward, Ventress deploys a smoke veil, Plagueis crushes, Rex suppresses and Padmé fires a precision shot. Maul uses a vault on the broken-skybridge route and a Force shove when disarmed. Flight and minigame controls appear in their briefings. Bindings can be changed in Settings.

## Models, terrain and fall hazards

Anakin has layered robes and tabards, a modelled face, hair locks and articulated limbs. Rex uses segmented clone armour with a Phase II T-visor helmet, blue markings, jaig-eye motifs, rangefinder and kama. Enemy rigs include B1 backpack/neck assemblies, recessed-head B2 armour and wrist weapons, BX faceplates and vibroblades, MagnaGuard capes/electrostaves, jointed spider legs and droideka shells, sensors and twin cannons. They remain original stylized procedural models, not film scans.

Droidekas roll to close distance with their shields down, then deploy to fire paired bolts and recharge their shields. Use the unshielded approach window, sustained fire or Force push. Kamino adds two operations, bringing the total to 24. Its platforms have deck lights, selected railings, wet metal, domed structures, moving ocean waves and rain. **Kamino and Cato Neimoidia have fatal unrailed edges.** Follow the bridges; falling ends the operation and permits a free retry. Anakin can recover some bad jumps with his second jump; Rex cannot double jump. Force push can knock droids over an exposed edge.

Battlefields also have layered rock formations, industrial pipes and cranes, building façades, roots, ferns, fungi, crystal clusters, debris, scorch marks and detailed relay/uplink hardware. Graphics quality remains adjustable for laptops. A direction cue points toward the nearest objective or extraction even when it is behind you. Hit, shield and elimination notices, directional damage indicators, muzzle sparks and a returning recoil kick make combat easier to read.

## Rendering requirements

Frontlines requires WebGL 2 and a keyboard/mouse browser with pointer lock; hardware acceleration is recommended. Three.js is bundled locally. The characters, scenery and effects use original procedural low-poly geometry rather than film-quality models. The 3D and 2D modes keep separate records. Performance and combat balance still need broader hardware and player feedback.

## Campaigns and saves

Progress saves in the current browser. Export a save to keep a copy or move to another device. **New campaign** is available in the header, during missions and on result screens; confirmation replaces the current record.

Defeats and abandoned deployments remain recorded. Story has no life limit; other difficulties close the campaign when lives run out. Refreshing a deployed mission counts as abandonment. Cleared chapters stay cleared, choices remain committed and named casualties remain dead. Starting a new campaign resets the record. The current save format is version 2, stored under `outer-rim-campaign-v2`; older saves are normalized on load.

## Development

Start with [CONTRIBUTING.md](CONTRIBUTING.md), then [the architecture guide](docs/architecture.md). The [6.4 release notes](docs/release-6.4.md) list the ten development rounds and review limits. Earlier development notes are archived in [docs/history](docs/history).

```sh
npm run check
npm run format:check
```

The first command checks module syntax; the second checks formatting. Functional review still requires playing the affected screens and missions. The existing automated test suite was not run for this release; validation is detailed in the release notes.

## Artwork and credits

Portraits and landscapes are downloaded local files; arena characters, environments and effects are rendered by the game. The Holocron has an enlarged portrait viewer, full source-card views and a location gallery. The game makes no external asset requests while playing.

See [portrait credits](assets/portraits/CREDITS.md), [location credits](assets/locations/CREDITS.md) and their revision-pinned source manifests. Third-party artwork retains its owners' copyright; this project grants no licence to those images. Original SVG fallback artwork remains in `assets`.

This is an unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners. Local encounters and What If material are fan creations; canonical deaths and endings stay fixed.
