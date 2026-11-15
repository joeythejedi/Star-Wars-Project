# Starfighter Operations

The fighter hologram marks the separate terminal on the aft-left of both ships, near the transfer shuttle. The ship directory can guide you there. Choose a craft, operation and one of four combat difficulties. Your last setup is remembered.

## Operations

| Theatre | Opening | Second stage | Capital encounter |
| --- | --- | --- | --- |
| Rishi · Debris corridor | Clear the fighter screen | Escort an evacuation shuttle | Munificent blockade frigate |
| Geonosis · Foundry blockade | Destroy three relay platforms | Stop munitions transports before they jump | Lucrehulk ring carrier |
| Kamino · Storm evacuation | Recover three escape pods | Protect the medical shuttle | Captured Venator assault carrier |
| Ryloth · Relief corridor | Defend a relief station | Escort its supply ship | Munificent blockade frigate |
| Coruscant · Spearhead | Break an elite mixed screen | Intercept courier transports | Providence command dreadnought |

For pod recovery, brake near an unrecovered pod until its recovery completes. The blue diamond and bearing guide track the nearest required pod. The relief station must survive its defence countdown. Enemy transports move toward a jump point; letting one escape loses only the current stage. Escort ships wait when you are too far away and are safe once they reach extraction.

Each capital ship has three system tiers, with yellow health-bar thresholds and blue markers on currently exposed targets. Systems in the same tier can be destroyed in either order. Shots against shielded systems are rejected. Destroying a system silences its linked gun. Lucrehulk and Venator carriers begin launching physical fighter wings after their shields fall; disabling the hangars or drives stops launches. Providence heavy ion arrays lock a longer purple warning line before firing a larger projectile. Turn or boost out of committed tracer lines. The capital hulls and orbital debris are solid.

## Craft and powers

| Craft | Style | E power |
| --- | --- | --- |
| Fleet interceptor | Nimble all-round fighter | Countermeasures |
| Fleet strike fighter | Tougher frame and heavier cannons | Countermeasures |
| Delta-7 Aethersprite | Fast Jedi fighter | Brief cannon overdrive |
| Eta-2 Actis | Compact precision fighter | Nearby ion damage and fighter disruption |
| BTL-B Y-wing | Armoured bomber with more torpedoes | Locked proton barrage, using two torpedoes |
| Vulture droid | Light and agile | Buzz droids attach to one nearby selected target |
| Hyena bomber | Heavy droid frame | Three finite rear proximity charges |
| Belbullab-22 | Durable command fighter | Slow hull repair, interrupted by actual hits |

New ship powers use boost energy and have individual cooldowns. They respect cover, active capital tiers and pause. The original two craft retain their old E countermeasures; **T** is a universal countermeasure key for every craft. Countermeasures divert nearby hostile missiles, including missiles pursuing an allied ship or station. They have their own cooldown.

Mouse or WASD steers; the ship cruises forward. Space brakes strongly and Shift boosts. Boost recharges when released. Left click fires the actual wing cannons; the green pip shows laser lead for a moving target. F cycles targets. Keep a target ahead, within range and clear of cover until **LOCKED**, then press R for a finite homing torpedo. Shields recharge after avoiding damage; secured-stage resupply restores hull, shields and each craft’s normal torpedo supply.

Standard controllers use left/right sticks to steer, R2 to fire, × to brake, L3 or Circle to boost, Triangle to cycle targets, Square for torpedoes, L1 for ship power, R1 for universal countermeasures and Options to pause. Response settings and audio controls live in the pause panel. Losing focus, hiding the page, losing pointer lock or disconnecting an active controller pauses flight. Controller reviews use a virtual standard-mapped pad; physical-device behavior still needs testing on your hardware.

## Progress and presentation

Secured stages are saved before continuation. Defeat retries the current stage with a fresh fighter, retaining earlier stages. Reload reconstructs that stage rather than serializing live projectiles. Clears and best active time are separate by operation, ship faction, craft and difficulty. Existing Rishi saves and three-part record keys remain valid; new operations use their own record prefixes. Fleet stories, ground checkpoints and other simulations are untouched. Storage errors hold results for a save retry; newer tabs invalidate old save leases.

All craft, capital ships, orbital structures, escape pods, planet textures and effects are original project art. Music, voices and engine/combat audio use existing local assets and settings. The earlier 2D flight minigames remain separate. No multiplayer was added.

The moving laser and mine pools deliberately bypass cached frustum bounds. A first-stage bound is invalid once instances move across a new battle volume; retaining it could hide live projectiles while their simulation still hit enemies. The native rendering regression reproduces that condition and verifies an actual projectile draw in the escort stage.


## Further archive operations (6.51)

The flight catalogue now contains **18 craft, 21 operations and 12 capital classes**. V-wing supplies a nimble ion interceptor; the slower HMP escort gunship deploys proximity charges; D-5 Mantis offers interrupted field repair; Fury uses cannon overdrive. These expand the existing powers rather than creating another flight control scheme. All four are also selectable in online capital assault.

| Operation | Opening | Second stage | Capital |
| --- | --- | --- | --- |
| Ossus archive relief | Recover survey pods | Escort archive cargo | Hammerhead |
| Dromund Kaas interdiction | Break the screen | Intercept couriers | Terminus |
| Felucia convoy screen | Protect the station | Escort the convoy | Valor |
| Ambria survey recovery | Recover survey pods | Break relays | Thranta |
| Kamino records blockade | Intercept transports | Protect the station | Hammerhead |
| Coruscant diplomatic corridor | Break the screen | Escort the shuttle | Valor |
| Naboo royal relief | Protect the station | Intercept transports | Thranta |
| Bracca salvage passage | Break relays | Recover workers | Terminus |

These are original repeatable simulator assignments. The earlier eight expansion operations and all five original operations remain available, with their saved IDs and records intact.
