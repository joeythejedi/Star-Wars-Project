# Outer Rim — Shadows of the Clone Wars

A browser action game with 15 unique story chapters across Anakin Skywalker’s and Maul’s separate Clone Wars timelines. Fight in real time, sabotage relays, survive extraction holdouts, and duel stronger opponents. Original SVG character art and canvas arenas; no dependencies, external assets, accounts, or API keys.

## Play locally

Node.js 20 or newer:

```sh
npm start
```

Open the server on port 3000 (override with `PORT`). No installation step. Alternatively, publish the repository root with GitHub Pages; the game itself is entirely static.

Choose a character, read the next briefing, deploy, then press the deployment button to begin. Anakin has higher vitality; Maul deals more damage.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD / arrows | Hold direction buttons |
| Aim | Mouse, or automatic nearest-enemy aim without mouse | Automatic |
| Saber / debris | Space / left click | Hold SABER / DEBRIS |
| Block / reflect | Shift / right click | Hold BLOCK |
| Dash | Q | DASH |
| Force pulse | E; costs 55 energy | FORCE |
| Disable relay | Hold F nearby | Hold USE nearby |
| Pause | P / Escape / button | Pause button |

Enemies telegraph attacks with red rings. Blocks face your aim direction and reflect blaster bolts. Dash briefly prevents damage. Force pulses damage and push nearby enemies. Green pickups restore vitality and energy. Maul has no saber during his final escape; he uses debris instead.

Assaults end when all designated enemies fall; holdouts require 45 seconds of survival; sabotage requires disabling all three relays and reaching the green extraction marker. Defeats can be retried, but completed chapters cannot be replayed or farmed. First victories earn training points for vitality and damage upgrades.

## Story and saves

Anakin’s path has eight chapters; Maul’s has seven. There are twelve distinct named settings and multiple arena layouts. Briefings distinguish original encounters from canonical events. Named deaths and the concluding events of Revenge of the Sith are permanent in the story record. The final chronicle unlocks after both paths are complete. No pre-war or Rebel-era characters are placed into playable Clone Wars encounters.

Progress saves in localStorage under `outer-rim-campaign-v2`. Active encounters restart on refresh; completed chapters, training, and final consequences persist. Export/import a version 2 JSON save to change browsers or devices. Browser storage restrictions are reported in the UI. Old mission-console saves are left untouched; this new campaign has its own save format.

## Validate

```sh
npm test
```

Node tests exercise combat movement and collision, saber range, reflected projectiles, dash protection, energy use, sabotage extraction, survival timers, defeat, all mission setups, one-time rewards, separate chronology, save validation, upgrades, and persistent deaths. No build step.

Files: `campaign.js` owns content and progression; `arena.js` owns the simulation; `arena-view.js` renders and handles input; `campaign-ui.js` connects the campaign and combat screens; `app.js` handles navigation and the lore archive.

Original fan encounters are inspired by the films, The Clone Wars series/film, and Darth Maul—Son of Dathomir. This is an unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners.
