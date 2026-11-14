# Online · Two players

Play at **https://star-wars-project-g1qf.onrender.com/**. After deploying this update, use the Online station on the right side of either ship. You can also go directly to `/online.html`.

1. Enter your name, then choose **Create private room**.
2. Use **Copy invite link** and send it to your friend. The link includes the server address and room code, never your reconnect token.
3. Choose Co-op Arena, a ground 1v1 or Starfighter capital duel, a map and (for Arena) difficulty. Both players choose **Ready**; the creator chooses **Start match**.
4. After a duel/run, both players can vote for a rematch. The host can return the room to the lobby to change heroes, map or mode.

## Controls

WASD moves; click the arena to capture your mouse, then move the mouse to aim. Left click attacks. Right click guards with a saber or aims a blaster. E uses the hero's online power. Space jumps; saber/Force heroes can jump twice, and Vader retains his floaty second jump. Shift evades; R reloads. Esc opens pause/help. This first online edition uses keyboard/mouse controls.

**Co-op:** no friendly fire. Hold F within reach of a downed teammate for three uninterrupted seconds. F locks movement, jumping and attacks. Leaving reach, releasing F or taking damage interrupts the rescue. Downed players have 25 seconds before becoming spectators until the next cleared wave. Both heroes going down ends the run. A cleared wave restores some health, brings your teammate back and offers each player one capped upgrade. Both choose before the next wave; after 45 seconds the server chooses an offered upgrade for anyone who hasn't picked. The first giant arrives alone on wave 6 (Medium and above) or wave 14 (Easy); the HUD shows the milestone. Later waves mix troops, elite hero enemies and Rancor/Wampa/Gundark Arena giants; their online attacks are simpler than the full Kaiju Clash encounters. Jump over the continuous expanding shockwave and stay outside giant bodies.

**Duels:** first to two round wins. Equal starting health and full supplies each round. Power damage/control has dedicated online limits. There are no wave upgrades or revives in 1v1. A simultaneous defeat gives neither player a round win.

## Current online roster

All 55 current playable heroes and all 13 Arena stadiums are selectable. Hero art, guard eligibility, directional flips, float jumps, signatures, costs and cooldowns read the shared character modules. Damage/starting health have online balance values. Powers are server-controlled adaptations to multiplayer targets.

**Starfighter:** choose one of eight current craft after both players join. Mouse steers; W boosts, S slows, click fires cannons, R launches a torpedo after keeping a target in sights for a lock, E uses the craft's personal ability. Destroy your opponent's capital ship first. A destroyed fighter respawns after ten simulation seconds; the capital keeps its damage. Shared pause/reconnect freezes respawn clocks. Simultaneous capital destruction draws. Both players vote for a rematch.

Online matches never modify either laptop's story, fleet, upgrades or simulator records. There is no shared campaign or persistent online ranking.

## Pauses, disconnects and latency

Either player's Esc/pause or hidden tab pauses the shared match. Each paused player must choose Resume; the other player sees why the match is waiting. Losing focus clears controls. A disconnected player's seat is reserved for 30 seconds; reconnect automatically tries within that window, or use **Reconnect to my room** after refreshing the same tab. Resumed matches stay paused until the returning player resumes. The server restores the same health, wave and ability/input counters; it never trusts a laptop's claimed damage/position. If reconnection expires or someone explicitly leaves, the remaining player's match ends without awarding a fake victory.

The HUD shows round-trip ping. Wired/Wi-Fi quality and server region matter: high ping delays confirmed hits. The client smooths remote movement and predicts only its own horizontal movement; it does not promise shooter-style rewind compensation. Two geographically separate laptops should be playtested before claiming internet balance. Server restarts/deployments discard active rooms, so finish a match before updating.

## Free hosting

The repository's existing `render.yaml` selects a **free** Node web service. No new paid service, database, TURN relay or AI API is needed. `npm ci --omit=dev` installs the single WebSocket dependency; `npm start` serves both the game and `/online-socket`. Render supplies HTTPS/WSS on the usual public game address. Each laptop connects out over HTTPS, so you do not need router port forwarding.

For the existing Render service, deploy the latest `main` commit (automatically if auto-deploy is enabled, otherwise **Manual Deploy → Deploy latest commit** in Render). Keep its instance type **Free**, start command `npm start`, build command `npm ci --omit=dev`, and health path `/api/health`. Don't add disks, databases or paid instances. Visit `/api/health`: a deployed online server reports `"online":{"protocol":2,"enabled":true,...}`. An older server that reports only `{"ok":true}` still needs this update deployed.

Free Render allowances/availability are set by Render and may change. Free instances can sleep when unused, take a minute to wake and stop when an allowance is exhausted. This code does not buy upgrades or guarantee unlimited free uptime. One running instance is supported; do not enable multiple replicas. Default limits are 16 temporary rooms / 64 sockets, two players per room, 20 Hz simulation and 10 Hz snapshots. For you and one friend this should be a small workload, but the provider's account limits still apply.

GitHub Pages can serve the game files but cannot run WebSockets. Its online page defaults to the existing Render address; both players connect to that server automatically. Other static origins need their exact HTTPS origin added to the server's comma-separated `ONLINE_ORIGINS` environment variable. Use invite links only with people you want in your two-player room; there are no public match listings or accounts.

For local development use `npm ci`, `PORT=3100 npm start`, then two browser tabs at `http://localhost:3100/online.html`. These local tabs are a test; distant laptops need the public Render URL.


## Room setup update

The game selects its server automatically; no editable server field is shown. Create or join a room first. Hero selection and host mode/map/difficulty controls appear only when both players are connected, then both players choose Ready. Invite links carry routing information automatically when needed. Obi-Wan uses timed Soresu rather than Force Push. The original eight authoritative online map layouts remain compatible; the five newer coliseums are now also selectable online. See [the source guide](project-structure.md) for shared hero and flight ownership.

Balanced graphics uses soft pooled contact shadows and a capped pixel ratio for online laptop play. High restores detailed dynamic shadows; Performance lowers resolution further. Network/server lag and rendering cost are separate. Sidious and Plagueis share the current branching lightning art and casting pose across ground, Kaiju and online; co-op retains their canonical lightning damage/range and forward-cone contacts, while duels have multiplayer damage limits.
