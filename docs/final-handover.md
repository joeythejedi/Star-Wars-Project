# Keeping the game after development stops

The game remains playable without Codex. Keep your GitHub repository and hosting account; retain a local copy of this release as well.

## Keep two different backups

**Your game progress:** aboard the ship, open **Players & saves → Download all saves**. Keep the JSON file on your computer and another location you trust. It contains all player slots and the current player's live game records. It does not contain the game's source code or a temporary online match.

To move to another browser, computer or game website, open Players & saves there, choose the JSON file and review the preview, then click **Restore this backup**. Restoring replaces the player slots in that browser, so download its current saves first if you want to retain them. Merely choosing a file makes no changes. Malformed backups are rejected; a failed write attempts to restore the previous data. Storage must be enabled and have enough free space.

**The project itself:** keep the provided source ZIP or clone the GitHub repository. The source archive includes runtime assets, but not browser saves, installed Node dependencies or Git history. Run `npm ci` after extracting it. You do not need the offline voice-generation models to play: the recordings are already included.

Browser saves belong to a website's origin. Render, GitHub Pages and localhost have separate storage. An incognito window or cleared browser data can remove local progress; the JSON backup is the way to carry it across.

## Run locally

1. Install Node.js 22 or newer.
2. Extract the source ZIP and open a terminal in the project directory.
3. Run `npm ci`, then `npm start`.
4. Open `http://localhost:3000`.
5. Stop the server with Ctrl+C when finished.

The main Story and offline simulators do not require an external account or paid API. Two remote players need the shared online server.

## Hosting

The public server address is <https://star-wars-project-g1qf.onrender.com/>. `render.yaml` describes a free Node web service, installs runtime dependencies with `npm ci --omit=dev`, starts it with `npm start`, and checks `/api/health`.

After a push, verify the newest Render deployment is Live, open the public title screen, and check `/api/health` and the release in `/src/game/game-version.js`. A local test and a successful Git push do not prove the hosted deployment has completed.

Free hosting has idle/sleep and usage limits. Online rooms are temporary and end if the server restarts; persistent Story progress is in the player's browser. GitHub Pages can host the static client, but cannot run the WebSocket server. Keep both friends on the same current server release.

GitHub Actions workflows are not required and have been removed at the owner's request. If you independently created scheduled Codex jobs, manage or disable them in your account; the game does not need those jobs to run.

## Finding your way around the source

Read [START-HERE](../START-HERE.md), [project structure](project-structure.md) and [architecture](architecture.md). New ship UI is split into focused modules under `src/ui/ship/`. Save data and backup validation stay under `src/story/`. Shared hero definitions remain shared across modes.

Some ground orchestration is still concentrated in the large `src/game/geonosis.js` file. The project has substantial shared systems, but this handover is not a claim that every older subsystem is fully refactored.

## Trailer

The MP4 uses staged captures from the actual game renderer and the project's original score. Capture setup can move actors, extend a take and seed an existing flight checkpoint; the footage is not a claim of an unaided clear or a recording of a cross-country multiplayer session. Its credits retain the project's audio attribution. No commercial Star Wars soundtrack is used.

The source capture command is `CHROME_BIN=/usr/bin/chromium node tools/capture-game-trailer.mjs`; it requires local Chromium and Node.js 22+. `TRAILER_DRAFT=1` captures one frame per shot for a quick composition review. Encoding requires FFmpeg; see the trailer tool's companion instructions.

## Continuing development later

The repository can be handed to another developer or reopened later. Keep stable save IDs, use the shared character/map definitions, and run the local checks and affected browser reviews from [CONTRIBUTING](../CONTRIBUTING.md). The thirty-batch log is [here](small-improvement-batches.md).
