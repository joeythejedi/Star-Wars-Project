# Specialist characters and controls

Crosshair carries a slow, hard-hitting five-shot sniper rifle with a magnified aim view. Ricochet selects up to three distinct living enemies, including enemies behind him or behind cover; fewer enemies means fewer hits. Its visible path connects the selected targets. Giant armour gates remain intact in Kaiju Clash.

Delta Squad is one hero selection: Boss plus Fixer, Scorch and Sev. The three fragile squadmates follow the leader, aim with him and fire on accepted player shots. They can be hit and knocked down; E revives them. Kaiju area damage also threatens the squad. Their health belongs to the current attempt, not permanent story casualties. Opposing Delta squads start with fragile support and can revive it.

Durge is explicitly a Legends archive. His Gen’Dai resurgence lashes nearby opponents and visibly regrows tissue; fresh damage slows recovery. Bo-Katan uses paired pistols, wrist rockets and a jetpack-assisted double jump. Each new hero has a dedicated theatre, three operations, a boss finale, preparation/victory routines, a portrait and a full voice bank. Archives append to existing routes without changing previous chapter IDs.

Permanent ship upgrades are retired. The terminal and purchase flow are removed; legacy saved ranks remain readable but confer no combat bonus. Arena’s between-wave upgrades remain separate. Player-facing ability and mission descriptions use shorter language while simulation values remain explicit in code.

## USB controller

Use a modern browser that exposes the DualSense through the standard Gamepad API mapping, such as current desktop Chrome or Edge. Plug in the controller, open the game and press a controller button. A first mouse click/key may still be required by the browser to unlock audio. This adds support to the 3D modes and ship; legacy 2D routes retain their existing input system.

| Action | PlayStation control |
| --- | --- |
| Move | Left stick |
| Look | Right stick |
| Attack | R2 |
| Aim / guard / secondary | L2 |
| Ability | L1 |
| Interact | Triangle |
| Jump / double jump | Cross |
| Reload | Square |
| Sprint | L3 |
| Duel focus | R1 |
| Pause | Options |
| Reset stuck position | R3 |
| Tactical map | Create |

In menus use D-pad up/down to focus controls, left/right to change selectors, Cross to activate and Circle to return/resume. A detected standard controller switches screen instructions to controller labels. Disconnecting releases held movement and attack input. Hardware recognition depends on the browser/operating system; automated testing emulates the standard mapping and does not replace a physical DualSense check.

Two additional original exploration scores serve desert and city maps. Four new hero voice banks and additional enemy, civilian and wildlife calls retain the shared audio controls, captions and pause rules.

## Verification

The full automated suite passed 251 tests, including new ricochet, controller-mapping and Kaiju-squad tests. Syntax, formatting and the held-F/healing/pause/audio/laptop-layout presentation regression checks passed. Browser fixtures exercised the four abilities, sniper magnification/magazine, squad follow/fire/down/revival, all four dedicated map deployments, Kaiju squad revival, Delta defeat/retry and F locks, both ships without an upgrade terminal, and emulated controller movement/look/fire/ability/pause/disconnection plus menu navigation. All 37 revised/new voice banks and both new scores decoded with FFmpeg. These are controlled scenarios, not complete unaided playthroughs or a physical controller test.
