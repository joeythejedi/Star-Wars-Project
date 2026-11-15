# 6.53 · Shared hero control policies and matching online releases

A shared character catalogue and model factory do not by themselves prevent mode-specific behavior from drifting. The current checkout already had continuous Plagueis lightning and directional flips online. This change centralizes their policy decisions and adds a specific two-client 1v1 regression check, rather than claiming the historical deployed build has been identified or every future difference is impossible.

- `hero-runtime.js` references each of the 63 canonical hero/power definitions and exposes primary/traversal traits. Shared policies now choose when a held primary channels and whether a second jump flips or floats in ground Story/Boss Battle/Arena, Kaiju and online. Per-mode copies of these hero-ID decisions are removed.
- Shared stream geometry and directional flip animation stay in their existing reusable modules. Damage, range, energy and traversal balance remain; Plagueis retains his float jump. Anakin is the backwards somersault regression case.
- Online compatibility includes the game release (`3:6.53.0`). Old clients and newer servers, or newer clients and old servers, reject incompatible handshakes. The existing error explains that both laptops should reload after the server updates. Release metadata has a consistency test.
- Node-served HTML, CSS, JavaScript and JSON use `Cache-Control: no-cache` so navigation revalidates code. MP3 caching and byte ranges are retained.

The runtime is a reusable character-kit foundation. Some ability execution/targeting still has mode adapters, and those need parity tests. This release does not claim that every character behavior has become one universal controller or that future updates cannot introduce bugs. Existing save IDs and progress are retained.

## Verification

- Complete automated suite: **514 passed, zero failed**.
- Focused runtime/client/server tests passed. Actual 1v1 tests cover Plagueis channeling across damage ticks, damage and release without legacy beam events; all four directional second jumps use the common recipe, and float heroes do not somersault.
- Two native clients passed actual Plagueis held lightning/damage/release and Anakin backwards double-jump input in **1v1**, with stream/flip geometry visible to both clients and save isolation. Clear placement, high target HP and briefly pausing through room authority to inspect an already-observed jump are controlled fixtures.
- Local HTTP checks confirmed revalidation headers on the online entry page, hero runtime and version module.

The full shared online native gate passed movement/real shots, F revive and interaction lock, shared pause/resume, held Jango/Sidious controls, capital assault/respawn/rematch, ground duel outcomes and both ship stations. The full terminal gate passed direct mode deployments, native backwards/left/right ground flips with upright landings, ground/Kaiju held-flight and connected lightning across 30 consecutive frames, release and countdown clocks. Fixtures control placement, selected health and combat clocks; these are local native reviews, not an unaided cross-country session. Syntax (494 modules), formatting and whitespace checks passed.

Live Render verification is blocked from this execution environment: the HTTPS CONNECT proxy returned 403. This does not establish a Render application failure or identify the version the user previously played. Both the server and clients need the same deployed release; publishing source is not live deployment verification.
