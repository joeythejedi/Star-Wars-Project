# Outer Rim

A laptop-first, single-player Clone Wars fan game built with JavaScript and Canvas 2D, with a separate Three.js third-person prototype. Nine characters have separate campaigns across 87 chapters. Plagueis belongs to a separate What If story.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open `http://localhost:3000`. Set `PORT` to use another port. There is no build step or external runtime service. The 3D prototype bundles Three.js locally. For development tools, run `npm ci`.

## Start playing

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

## Third-person Geonosis prototype

Choose **Launch 3D Geonosis** in the campaign lobby, or open `/geonosis.html` on the running server. This standalone prototype does not read or write campaign saves.

- **Anakin:** slash with a blue lightsaber, guard and aim reflected bolts, and use Force push. Disable three relays, defeat the MagnaGuard commander and return to the gunship.
- **Rex:** aim and fire a blaster, reload, and throw grenades. Defend and repair the Republic uplink through three waves, then extract.

WASD moves; the mouse turns the camera after clicking **Deploy**. Left click attacks; right click guards or aims. E uses the character ability, R reloads Rex's blaster, Space jumps, and holding F interacts while locking movement and guard. Esc pauses and releases the mouse. Click **Resume** to recapture it. Defeats allow unlimited retries. Use the graphics selector if your laptop needs a lighter rendering mode.

Requires WebGL 2 and a keyboard/mouse browser with pointer lock; hardware acceleration is recommended. The environment, animated characters and effects use original procedural geometry. This is an initial low-poly playable prototype, with two original battle scenarios inspired by the era rather than recreations of a specific episode. It has no campaign progression, voice acting or cinematic character assets yet.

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
