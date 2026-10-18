# Outer Rim Operations

A cinematic, responsive Star Wars mission-planning game. Explore six worlds, assemble a two-person crew, choose an approach, and earn credits for the Rebel Alliance. Includes planet intel, mission outcomes, a persistent 50-mission archive, keyboard-accessible dialogs, and reduced-motion support.

## Run

Requires Node.js 20 or newer. No dependencies or installation step.

```sh
npm start
```

The server listens on port 3000 (override with `PORT`). Open the served site in a browser. Google Fonts are optional; system fonts work offline. All game assets are drawn with CSS and SVG, with no external images or API keys.

## Play

Select a world, read its briefing, and click **Prepare mission**. Choose two crew members and an approach. A relevant specialist or the right approach completes the mission; matching both earns a 50-credit bonus. Otherwise, the team retreats with 40 salvage credits. Missions are replayable; the most recent 50 and their credits persist in local browser storage. No random rolls, accounts, or backend data storage.

## Validate

```sh
npm test
```

Tests cover every destination's precision reward, fallback success, retreat, and invalid crews. The UI uses native ES modules, so serve it over HTTP rather than opening the HTML directly.

Unofficial fan project. Star Wars and related characters and locations belong to their respective owners. This project is not affiliated with or endorsed by Lucasfilm or Disney.
