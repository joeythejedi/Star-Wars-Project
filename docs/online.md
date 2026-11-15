# Online · Two players

Play at **https://star-wars-project-g1qf.onrender.com/**. After deploying this update, use the Online station on the right side of either ship. You can also go directly to `/online.html`.

1. Enter your name, then choose **Create private room**.
2. Use **Copy invite link** and send it to your friend. The link includes the server address and room code, never your reconnect token.
3. Choose Co-op Arena, a ground 1v1 or Starfighter capital duel, a map and (for Arena) difficulty. Both players choose **Ready**; the creator chooses **Start match**.
4. After a duel/run, both players can vote for a rematch. The host can return the room to the lobby to change heroes, map or mode.

## Controls

WASD moves; click the arena to capture your mouse, then move the mouse to aim. Left click attacks. Right click guards with a saber or aims a blaster. E uses the hero's online power. Space jumps; saber/Force heroes can jump twice, and Vader retains his floaty second jump. Shift evades; R reloads. Esc opens pause/help. This first online edition uses keyboard/mouse controls.

**Co-op Arena:** the same thirteen layouts and stadium art, wave plans, encounter modifiers, troop/rival/creature catalogue, difficulty health/damage and upgrade catalogue as solo Arena. Arrivals use multiple clear gates, keep away from both players and warn for two seconds. Giants use the same three-phase Arena controllers, articulated attacks and whole-body damage; there are no armour puzzles or phase cutscenes. Each player chooses one of six relevant upgrades before the next wave. The game waits for both choices. The first rival and first giant arrive alone, just as in solo Arena.

There is no friendly fire. Hold F within reach of a downed teammate for three uninterrupted seconds. F locks movement, jumping and attacks. Leaving reach, releasing F or taking damage interrupts rescue. Downed players have 25 seconds before becoming spectators until the next cleared wave; both heroes going down ends the run. Clearing a wave restores some health/energy and brings a fallen teammate back. Online runs remain temporary and do not write solo records.

**Boss Battle · player vs player:** both fighters are human-controlled. Choose from the complete Boss Battle planet/location catalogue, best of one/three/five and calm/volatile/chaos arena hazards. Character health, weapons, guards, personal powers, models and jump styles use the current shared definitions. There are no Arena upgrades or revives. A simultaneous defeat awards neither fighter a round win. Both fighters reset at valid, connected Boss Battle arrivals each round.

## Current online roster

All 63 heroes, 32 Arena locations, 106 Boss Battle locations and eighteen starfighters are selectable. Shared specialist/rival AI controllers run without a renderer on the server; the browser uses the same character and monster art. The network simulation owns hit checks and multiplayer targeting at 20 Hz; its mode adapters are still distinct from the single-player encounter coordinator.

**Starfighter · capital assault:** mouse steers; W boosts, S brakes for precise entry, A/D strafe, click fires cannons, R launches a locked torpedo and E uses the craft's personal ability.

1. Break the enemy capital's blue shields. Hull damage cannot bypass shields.
2. Follow **ENTER BLUE HANGAR** to the luminous doorway as its blast doors slide open.
3. Fly inside and attack the exposed reactor. Firing from outside cannot damage it. Each opening permits limited hull damage, so surviving repeated sorties matters.
4. **EVACUATE** shows a countdown; floor arrows reverse towards the exit. Leave before the doors seal. Trapped pilots die, shields recharge and hull damage persists.

Destroy the enemy reactor to win. Fighters respawn after ten simulation seconds. Shared pause/reconnect freezes phase and respawn clocks. Simultaneous capital destruction draws; both players vote for rematch.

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

The game selects its server automatically; no editable server field is shown. Create or join a room first. Hero selection and host mode/map/difficulty controls appear only when both players are connected, then both players choose Ready. Invite links carry routing information automatically when needed. Obi-Wan uses timed Soresu rather than Force Push. All thirteen coliseums reuse the solo layout factory; online maps no longer have a separate cover layout. See [the source guide](project-structure.md) for shared hero and flight ownership.

Balanced graphics uses soft pooled contact shadows and a capped pixel ratio for online laptop play. High restores detailed dynamic shadows; Performance lowers resolution further. Network/server lag and rendering cost are separate. Sidious and Plagueis share the current branching lightning art and casting pose across ground, Kaiju and online; primary lightning reads canonical damage/range and forward-cone contacts.


## Current shared content (6.51)

Both ground modes offer all 63 heroes through the same catalogue. Co-op Arena uses all 32 solo Arena locations, shared waves, infantry and land-compatible creatures. Duels expose all 106 ground simulator locations, including the five previously omitted Arena-only stadiums; Story’s ordered 101-world bank is unchanged apart from the six appended optional locations. Online flight offers all 18 craft and the shared capital-assault rules. The 21 authored three-stage flight operations remain a solo mode; a flight operation is not a co-op Arena map. Kaiju Clash keeps its bespoke encounter rules.

Publishing this version does not itself verify the running Render deployment; both clients and the room server need the same deployed checkout.


## Matching game releases (6.53)

The handshake checks the game release as well as the wire protocol. An old tab or older server is rejected with a version/reload message instead of quietly running mismatched character behavior. After a Render deployment, reload both laptops. A GitHub Pages client and a Render server must be on the same release. Node-served game modules revalidate on navigation; hosting outside Node controls its own HTTP headers.

The shared hero runtime now supplies primary-channel and directional second-jump policies to Story, Kaiju and online. A focused two-client 1v1 review covers Plagueis's modern held lightning and Anakin's backwards double jump. This complements shared stats/abilities tests; future adapter changes still require verification.
