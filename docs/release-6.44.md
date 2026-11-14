# Release 6.44 · Earlier-era archives

Six playable heroes are added: Darth Malgus, Revan, Bastila Shan, Satele Shan, HK-47 and Qui-Gon Jinn. Each has a distinct articulated design, portrait, primary weapon, personal power, two authored performances, a 52-cue voice bank and a four-part story on a dedicated location. The game now has 55 heroes and 220 core story chapters. Old Republic Legends and pre–Phantom Menace archives carry explicit era labels; existing saved route entries remain at their original indices.

Malgus’s opening chapter reconstructs the Sacking of Coruscant as an overwhelming three-hall Jedi Temple assault. Twelve finite defender groups guard successive halls, with Jedi duellists, sentinels, guardians, consulars, wardens and Republic troops. Clearing a hall raises its decorated seal and invalidates its collision/navigation state. The inner sanctum ends the mission. Extra health and damage belong only to this authored chapter. Ordinary Malgus remains balanced for other modes. Old corpses retire between groups, and cleared halls survive checkpoints.

The other theatres are Dantooine’s enclave courts, Taris’s upper-city transit court, Tython’s forge approach, Nar Shaddaa’s contract docks and Naboo’s generator galleries. They have their own architecture and peripheral decoration, with era-appropriate residents. Seventeen new troop variants and six boss finales expand the opponent catalogue. New attacks have committed warnings, cover checks, recovery windows, delayed rifle volleys and interruptible casts. Vanguard shields recover after quiet time and can be flanked.

Personal powers remain distinct in ground missions and have explicit Kaiju/rival adaptations: Malgus’s armoured advance, Revan’s guard breach, Bastila’s meditation, Satele’s repulse, HK’s three-target protocol and Qui-Gon’s Living Force focus. New cosmetic pools never become camera or shot cover. The original twelve-hero online roster remains unchanged. A dedicated browser CI batch runs the Hard era review and all six finales and retains screenshots.

All [50 focused quality refinements](era-quality-pass.md) are implemented. The list covers mission continuity, enemy readability, animation, character and location detail, voice reactions, UI, save compatibility and camera safety.

## Verification

448 Node tests pass, including the pre-expansion fleet-index fixture, all new voice assets, roster/chronicle settlement, world connectivity, all boss phases, Kaiju fidelity and focused era mechanics. Syntax checks cover 434 root modules; Prettier and diff checks pass. Ten offline Python voice-direction/performance tests pass.

Native Chrome reviews pass for all six initial deployments and personal E/F controls, Easy/Hard temple progression and persisted reload, all six Hard boss finales through second phase and extraction, Bastila’s unordered transit capture and extraction, and ordinary Malgus defeat/retry without the story boost. Screenshots were inspected for the six locations, characters, portraits, temple seals and final commanders.

Shared native regression reviews pass for presentation/positional audio and laptop HUDs, the full story-field assignments, Arena lifecycle, all thirteen Arena maps, direct terminals, controller controls, three story trails and Frontline lifecycle. Their controlled fixtures include pause, F locks, saves/reloads, defeat/retry, extraction, ship return and isolated progression.

Initial integration failures from stale roster/cue totals and incomplete new assets were corrected; no outstanding automated failures remain. Browser review also caught and fixed Malgus’s cosmetic armour acting as camera cover. There is no claim of a pre-change baseline run or live hosted deployment verification.

The audio audit decodes 104 banks / 3,564 cues and 175 sound/music assets with zero technical issues and zero spelled exertions. Five stock spoken hero banks, one original processed droid bank and four enemy faction banks add 392 cues. These are synthetic stock performances, not actor recordings or clones. Signal checks do not establish professional acting or individual human listening to every cue.

Native browser reviews use controlled defeats, travel, clocks and protective fixtures where documented. They verify real controls, rendering and persistence; they are not unaided balance playthroughs, physical-controller tests, live Render deployment checks or geographically separate multiplayer tests. Existing art remains stylised procedural game art, with five new generated portraits and an original in-game-rig portrait for Qui-Gon.
