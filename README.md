# whilst you wait for battlefront 3

This is the main link https://joeythejedi.github.io/Star-Wars-Project/

The rest of this is written by AI because I didn't want to write a read me (you've been warned)

A free browser action game with Clone Wars stories, 65 playable heroes, Starfighter Operations, Arena, Frontline Assault, Boss Battle, Hunger Games, Kaiju Clash and two-player online modes.

**[Play the game](https://star-wars-project-g1qf.onrender.com/)** · **[Watch the trailer](https://star-wars-project-g1qf.onrender.com/trailer.html)** · [Online play](online.html)

[Contribution guide](CONTRIBUTING.md) · [Code structure](docs/project-structure.md) · [Architecture](docs/architecture.md)

This repository contains the browser game, its playable trailer and developer documentation. Game modes and controls are explained at the ship's terminals.

## Online · Two players

Walk to the **Online · Two players** station on the right side of either ship, or open [online play](online.html). Create a private room and send the invite link to your friend. Both players choose Ready; the room creator starts.

**Co-op Arena** shares enemy waves, individual upgrades and teammate revives. Hold F beside a downed teammate; damage interrupts rescue, and both players going down ends the run. **1v1** is a best-of-three duel with rematch voting. **Starfighter 1v1** pits two current selectable craft against each other’s capital ships, with ten-second fighter respawns. Online uses all 65 current heroes and 44 Arena maps, sharing character art, traversal, guard rules and signature definitions.

Both laptops use the same Render server: <https://star-wars-project-g1qf.onrender.com/>. The existing free Node service handles room codes and authoritative combat over secure WebSockets; no router setup, database or paid API is needed. GitHub Pages alone cannot run the server. Free Render services can sleep, restart and exhaust free allowances; temporary matches end on a server restart. Read [online controls, hosting and limits](docs/online.md).

## Frontline Assault

Walk to the three-flag station on either ship. Pick any hero, one of six dedicated battlefields and a difficulty. Capture a forward post, escort and repair a vulnerable hover carrier, then defeat the opposing commander and secure their position. Allies fight alongside you; bounded flanking squads contest the route. Losing keeps secured sectors, and pause lets you return to the ship and resume. Repairs use finite supplies and energy. Simulation records stay separate from story progress; the authored Theed relief assignment can also appear in the fleet story.

## Starfighter Operations

Walk to the **Starfighter Operations** terminal on the aft-left of either ship, near the transfer shuttle, or follow the ship directory. Choose from eighteen craft, including V-wing, HMP gunship, D-5 Mantis and Fury. Twenty-one three-stage operations cover existing and new theatres: dogfights, escape-pod recovery, relay strikes, convoy interception, station defence, shuttle escorts and capital-ship assaults. Fight mixed interceptors, bombers and aces, plus twelve capital classes, including Hammerhead, Thranta, Terminus and Valor. Carriers launch reinforcements until their launch systems are disabled; heavy ion guns warn before firing.

Mouse or WASD steers; Space brakes and Shift boosts. Left click fires twin cannons, F cycles targets, R launches a locked torpedo, **E uses the chosen ship’s power**, and **T always releases countermeasures**. The original two craft keep their familiar E countermeasures. New powers include cannon overdrive, an ion pulse, a proton barrage, buzz droids, proximity charges and interrupted field repair. Standard controller prompts and pause settings are supported. Secured stages survive defeat, reload and ship visits; old Rishi saves and records remain valid. See [space operations](docs/space.md).

## Familiar locations and story variety

Eight new fleet assignments extend the existing light/dark routes without moving or replacing saved chapters. Escort Ilum's caretaker, hold the Lars homestead, recover a cipher from the Chancellor's office, bring shield cells through Otoh Gunga, raise Theed's signal banners and defend the royal hangar. A Theed Frontline operation and Ryloth Starfighter sortie also settle their own story chapters. Find them in Story or Freeplay. Existing Fortress Vader remains on Mustafar.

Durge now fights with melee tendril lashes. Crosshair has a first-person scope and a travelling shot that bounces through up to three targets.

## Character field assignments

The separate Hunt mode has been retired. Its tracking maps now host three character story assignments: Hunter follows a gundark trail to free a pinned scout on Vanqor; Barriss follows a Hoth sled route to stabilise a wounded medic with her own healing ability or F; Bossk tracks a poacher captain through Tatooine dragon furrows. Each finishes on its own ground map with normal extraction, rather than switching to Kaiju Clash.

Find **Character field assignments** at the ship’s Story briefing, or select them in Freeplay. They also extend the completed light/dark story routes. Existing required chronicles, progress and historical Hunt records remain intact. See [field assignments](docs/hunt.md).

## Film Creator

Open **Film Creator** on either ship, from the title directory or at [film-creator.html](film-creator.html). Press Play to watch *The Last Relay*, or choose **New**, paste an English story and select **Generate film**. Films use WebGL 2. The story reader runs in the browser using word patterns. It builds stylised 3D scenes with custom performers and models from the game, so expect to adjust ambiguous dialogue and complex action.

```text
EXT. Forest — Mist
Vale entered the forest. A soldier raised his blaster.
Soldier: Who sent you?
“I came alone,” Vale whispered.

INT. Temple — Night
Vale knelt by the gate.
```

- **Script** accepts prose or a screenplay. Scene headings, named speakers and short action sentences work best. Long sentences stay in one shot while shorter subtitle cues advance. For longer stories, work chapter by chapter. Use **Review cast** before playback to remove or merge proposed roles. Expand the first mention to see source lines and add aliases. Unbalanced quotes trigger a repair suggestion.
- Use straight or curly double quotes for dialogue. The reader checks names and speech tags across the story. **Direction** flags inferred speakers so you can confirm or correct them. **Next inferred speaker** jumps between uncertain lines.
- **Cast** lets you adjust species, height, costumes, colours and voices. Introduce a character with a description like `Renn, a Bith, entered the cavern.` Choose a species manually when the text gives no description. Use **Name & aliases** to correct a cast list across the film. Merging keeps the destination character’s appearance and voice.
- **Remove** immediately takes the selected role out of the film and changes its dialogue to narration. The story text stays intact. Use **Undo remove** before making other cast or shot edits. Removed names are skipped when regenerating that film.
- In **Cast**, use **Choose game model** to keep a role’s name and voice while changing its appearance. **+ Game character** adds a performer to the current shot. The searchable picker includes 26 models. New roles with matching full names use those models automatically.
- Automatic speech uses local device voices. Selecting an online voice can send that role’s lines to the browser’s speech provider. Subtitles also work without speech.
- **Find** jumps to a line, actor or scene. **Batch** changes several shots together. Loop one shot or a scene from the shot list. In **Direction**, use **Review uncertain lines** to confirm or correct inferred roles together.
- In **Direction**, choose **Action** and drag **Preview pose** to see the movement. Try `Mira lay down. Orin crouched beside her. Mira sat up and shook her head. She rose to her feet.` Actors keep their positions and poses through dialogue within a scene. Choose **Hold pose** to leave a stance unchanged or **Rise** to return to standing.
- Choose **Area** to change rooms within the same location. For example, `INT. Starship — Quarters — Night`, `Mira entered the corridor.` and `Mira walked into the reactor room.` use three different sets with the same station lighting.
- **Timing & cuts** adjusts duration, silent pauses and up to four consecutive actions. Click between words to split, or join neighbouring lines with the same actor and delivery in one scene. Detach voice files before splitting or joining.
- In **Stage**, tick up to four actors, or leave a speaker off camera. Choose a reaction, fight partner or prop. Drag A and B on the plan to direct a movement. Changes in position and prop ownership carry through the scene. Use **Room layout** to share a named set across scenes. Lighting, weather and transitions are per scene.
- **Save** stores projects with recordings in this browser’s IndexedDB, shared across players on this site. **My films** offers **Save a copy**, **Use cast** and a portable **.film** backup. Imported projects get a new ID. Select voices again on the destination device.
- When generating again, review matching shots and fresh lines. Matching uses scene heading, speaker, source text and occurrence order. Changes to headings, attribution or repeated lines can affect matching. Make a copy before rewriting a chapter.
- **Pronunciation & takes** accepts one spelling rule per line, such as `Mira = Mee rah`. Attach individual takes in Direction or import numbered files like `001.wav` and `Shot 2.mp3`. Mouth movement follows recording volume on compatible faces.
- **Export** offers a 12-second preview, a separate SRT and 720p WebM with optional subtitles. Only attached takes for enabled dialogue and narration can be recorded. Use real-time recording or fixed 24 fps on browsers with suitable WebCodecs support. Keep the tab visible. Rendering long films can require substantial memory. Fixed-frame WebM packaging uses webm-muxer 5.1.4 ([MIT licence](vendor/webm-muxer/LICENSE)).

## Arena survival

Walk to the Arena station on the forward-left side of either ship, or press Esc and choose Arena setup. Pick any hero, one of thirty-two dedicated locations, and one of four difficulties. Survive escalating infantry, rival heroes and mixed multi-Kaiju waves; choose one of three perks every three waves. Optional encounter rules offer additional wave variety. Survival has no fixed wave ending. Best cleared-wave records are saved separately from story progress. See [Arena](docs/arena.md).

Audio, graphics and combat-effects controls are now inside the pause menu. Talzin channels weak green lightning with right click and floats after her second jump; Plo Koon uses yellow Force Judgment, and Echo calls the Bad Batch for five seconds.

## Character preparations and victory dances

All sixty-five characters have two authored routines: a battle-preparation entrance and a victory celebration. Preparations play on deployment; victories play after Boss Battle wins and successful ship returns. Enter skips battle films, and movement cancels ship performances. See [all 130 routines](docs/character-performances.md).

## Boss Battle aboard both ships

Choose your fighter, any AI-controlled player character, a named map theatre and difficulty—or randomise any choice. Play a single duel or best of three/five, with quicker character-based attacks, erratic movement, interruptible healing, weaker support troops, ten difficulty tiers, weapon-filtered random choices and optional Volatile/Chaos arenas. Portrait scores, quick rematches and separate matchup records remain available. Story progress and fleet credits are untouched. Open Boss Battle at the orange simulator station on either ship; walk up and press F. See [the mode guide](docs/boss-battle.md).

## Hunger Games

The new Hunger Games terminal launches a staged 3D simulation with familiar hero models, a character spinner, a single open plain and tree-lined outskirts. Viewers can write one or multiple events, predict the winner, and inspect health and fight statistics. Characters take calculated paths, play out AI-versus-AI duels, and pause for the next command. Gemini can add narration and event suggestions when `GEMINI_HUNGER_GAMES_API_KEY` is configured on Render; game state and fight outcomes remain local. See [Hunger Games setup and hosting](docs/hunger-games.md).

## Kaiju Clash

Creatures have anatomy-specific weight and stride, planted-foot movement on grounded rigs, articulated Krykna knees and directional reactions to real weak-point damage. Wear accumulates during a fight; attack timing and phase rules stay the same.

Walk up to the green simulator opposite Boss Battle on either ship. Pair a saber hero with a blaster hero and face twenty-seven unique giant encounters, including the AT-ST siege walker, Gorog, rancor, Zillo Beast, exogorth, Roggwart, Rathtar, Summa-verminoth, Gundark and Mythosaur. Each has a dedicated arena, three phases, warned attacks and environmental counters; the lead hero switches with the phase. Training through Nightmare, partner assists, individual hero abilities, pause/retry and separate clear/best-time records support the mode without changing campaign saves. See [the encounter guide](docs/kaiju-clash.md).

## Forty-character story roster

Quinlan Vos, Adi Gallia, Saesee Tiin, Commander Wolffe and Echo add five Republic perspectives. Pong Krell, Hondo Ohnaka, Bossk, Wat Tambor and Poggle the Lesser add five shadow/independent perspectives. Each has a dedicated theatre, distinct gear and signature ability, a detailed portrait and four original missions with a boss finale. The fleet has twenty perspectives per side and forty distinct assignment maps. New archives append without resetting existing saves or changing established character fates.

See [the full archive guide](docs/clone-wars-roster.md) for maps, mechanics and story context.

## Earlier thirty-character story expansion

Seven new light-side characters join the roster: Mace Windu, Aayla Secura, Kit Fisto, Ki-Adi-Mundi, Luminara Unduli, Shaak Ti and Commander Cody. Three new shadow perspectives add Aurra Sing, Pre Vizsla and Admiral Trench. Each has an original procedural model, a detailed portrait, distinct weapon/signature action, four authored missions and a dedicated theatre with a boss finale. That release established fifteen perspectives per side; the expansion above increases this to twenty per side.

See [the character and theatre guide](docs/clone-wars-roster.md) for abilities, maps, bosses, wildlife and save compatibility. New archives append to existing routes, and established character fates remain unchanged.

## Mother Talzin, Embo and two new theatres

Talzin casts aimed green ichor orbs instead of using a saber. Her magick ward spends energy to absorb damage. E places a five-second, five-metre spirit snare within 18 m: ordinary enemies are restrained and damaged, while bosses retain their movement. Solid scenery blocks its damage and it cannot reach a different floor more than three metres away.

Embo fires a slower, harder-hitting bowcaster. Aiming with the hat available reduces frontal damage by 65%, using energy. E sends the hat out and back for 85 base damage; defence is unavailable until it returns after 1.1 seconds. Both characters retain the F interaction lock. They have original procedural models, local illustrated portraits, four separate-map chapters each, boss finales and return gestures.

**Dathomir · Nightsister sanctuary** has a central ichor basin, crescent burial gallery, open arches, ritual relics, restoration brazier and focus shrine. **Felucia · farmers’ refuge** has round homesteads, crop cover, irrigation lanes, fungal windbreaks, a cistern and a fuel-cache opportunity. Embo’s local defence is inspired by _The Clone Wars_, S2 E17, “Bounty Hunters”; it does not replace that episode’s events.

The two fleet chapters are appended as archive epilogues, preserving all existing chapter indices and rewards. Talzin’s story precedes her established death; her own finale records that fate in the original chronicle. Freeplay remains a simulation.

## Fleet command

The game opens directly aboard the 3D **Venator Dawnwatch**, with Yoda leading the first story chapter. Walk with **WASD / arrows**, run with **Shift**, drag the deck to turn the camera, and press **F** beside a station. **Escape** opens the controls/audio menu, or returns from a panel to the deck. On a fresh visit, Players & saves lets you continue your player or create another player without overwriting existing progress. There is no starting character selector.

- **Next mission:** continue the ship’s fixed story. The Venator has twenty-three chapters and the dreadnought twenty-one, one per side’s playable character. Each route keeps its own progress and difficulty. The dark route explicitly separates Plagueis’s What If prologue and Jango’s pre-war contract from the Clone Wars. Story difficulty can be changed between deployments or from the mission pause menu; deployment goes straight into the mission introduction.
- **Freeplay:** filter all characters and missions by character, boss/field mission, search text and difficulty. Choose a route before departure. Simulations do not advance the fixed story. Dark-side characters return to the **Separatist dreadnought Obsidian**. The transfer shuttle also changes decks.
- **Mission advisers:** a mission-lead hologram changes to the character leading your next story assignment. Yularen and Satine remain; their briefings now follow its location and objective. The four background NPCs—Rook, Tala Venn, Commander Varo and Nima Sorel—have been removed from both ships. AI conversations and typed chat have been removed. No provider keys or crew passwords are used.

Ship departures lead into the mission’s existing planet introduction. On return, the transport docks and the selected character performs a brief success celebration or disappointed shuffle; movement interrupts it. Fleet results settle before the return animation, so skipping or revisiting the hub cannot award the result twice. A pending deployment can be resumed, or explicitly withdrawn at the briefing table. Every difficulty has unlimited retries. Defeat never resets completed fleet chapters; difficulty adjusts combat rather than lives.

Fleet progress uses a separate `outer-rim-fleet-v1` browser save. Existing character-story chronicles and permanent consequences remain independent. Starting a new fleet operation resets its chapters after an explicit in-game confirmation, retaining legacy saved credits and ranks. Players & saves provides up to six independent player slots, including separate checkpoints and existing character chronicles. Saves are local to this browser and site; they do not sync across devices.

**Yoda** joins the roster with four 3D chapters, a small original rig, green saber, agile movement and **Force Heal**: E restores 20% of maximum health, without damaging or stunning enemies. The new **Jedi Temple** map has a processional colonnade, twin archive galleries, bronze floor inlays, five-spire skyline and civilian archivists. Pillars, shelves and cover have matching collision bounds; objective approaches stay open.

### Hosting

Render serves the game with `npm start`; no AI API keys or crew code are required. `GET /api/health` is a small health check. While a game page remains open, it pings the host every five minutes and when returning to the tab. This makes no provider requests. Browser suspension or closing the game stops reliable pings; the free Render instance may still sleep when unused.

## Mission presentation

3D missions show objective notices for five seconds and a stage tracker for three seconds on each new stage. Health, Force and the E ability/cooldown remain visible together at bottom left; the lightsaber stance box is removed. controls are available through Esc. A blue diamond hovers above the next required objective, including the required escort. Beyond 15 metres it remains visible through walls. Its direction box stays visible even nearby and directly ahead; optional rescues and activities do not take over the diamond. Missions also show brief, skippable camera cutaways when objectives change, relays are secured, reinforcements advance or a boss enters its critical phase. Combat and mission timers pause during these shots; **Enter** or the continue button returns control. Tutorials retain their teaching flow, and checkpoint retries bypass the arrival film.

Relay lights have a consistent meaning: **amber** is ready, **red** is locked and **green** is secured. Completed relays flash green before settling into a steady glow. Regular relay missions progress in order, then require a final extraction authorization. Defence and elimination missions also have a final transmission or corridor confirmation; authored squad operations and boss encounters retain their own stages.

Winning a 3D mission records its result before a short evacuation sequence: nearby survivors board an outdoor transport, followed by a ship departure over the planet. Interior missions cut from their secured position to the orbital departure. Older 2D, starfighter and specialist missions have shorter arrival and departure scenes. All films can be skipped without changing the recorded result. Legacy Freeplay chapters remain selectable independently of main-story unlocks and never change campaign saves.

## Living battlefields and squad operations

Three additional native wildlife groups share the existing maps: **Ryloth blurrgs** graze in small herds with a calf and bound away from fighting; **Naboo peko-peko flocks** peck, fold their feathered wings and lift off when startled; **Kashyyyk wyyyschokk hatchlings** scuttle on eight articulated legs and retreat to nearby cover. They are shy non-combatants, with original locally generated models. Existing wildlife and villagers remain. The additions do not block movement, absorb shots or grant rescue supplies; their placement and escape paths respect supported ground and objective space.

Freeplay lists nine squad operations above the chapter library: **Iron Rain (Anaxes)**, **Prism Watch (Ilum)**, **Dead Stop (Ord Mantell train)**, **Sundown (Ryloth)**, **Timberfall (Kashyyyk)**, **Ghost Signal (Umbara)**, **Breakwater (Kamino)**, **Green Lantern (Felucia)** and **Last Watch (Venator)**. Choose a Republic hero and combat difficulty in the briefing. These original operations also replace the standard objective loop on those maps for Republic heroes in non-boss story chapters. Other factions and boss finales keep their existing missions.

Each operation has four connected stages, a field minigame, two optional stranded clones who can join your squad, and an extraction. Kamino restores storm power and holds a landing beacon; Felucia recovers antidote records and breaks a crab-droid cordon; Venator releases a lockdown, isolates the reactor feed and defends launch control. Hold **F** beside a marked survivor for two seconds to recruit them. Their health, casualties and recruitment survive mission checkpoints. **1** rallies, **2** holds position and **3** focuses your aimed target. Downed squadmates have five seconds for you to start holding F nearby. A shrinking green-to-red ring shows the deadline. Keep holding for 2.5 seconds to revive them at half health; releasing F resumes their countdown. Expired casualties remain lost through checkpoint retries.

Three further operations add different controls. **Iron Rain** uses the live 3D reticle: aim at an armored unit and hold F for 1.5 seconds to designate an artillery strike. The impact follows after 1.2 seconds, so moving targets can escape; the battery reloads between calls. **Prism Watch** asks you to tap and release F beside three crystal relays, matching gold directional arms to blue floor sockets, then clear their guardian. **Dead Stop** requires brake circuits in locomotive → rear carriage → middle carriage order; wrong circuits cost eight seconds. Its countdown scales with difficulty, an engineer adds ten seconds, and the passing scenery slows to a stop as the brakes recover. Partial puzzle, brake, armor and pending-strike state persists through checkpoints.

Every fresh 3D deployment now has a **4½-second skippable opening**: a procedural orbital view of the destination, then a landing or insertion shot that settles behind the hero. Republic teams use a gunship, other factions use an original shuttle, and cave/command-deck interiors use an entry shot. Combat and mission timers wait for the opening to finish. Press **Enter** or the skip button to take control immediately. Checkpoint retries skip the opening; Furnace Nine retains its original cinematic without a second introduction.

The earlier three expanded operations have distinct finales. Sundown escorts Medic Patch along a supported route: he waits if you go more than 12 m away or enemies get within 7 m. Enemy bolts and melee can injure him; his death loses the operation. Route ambushes occur once each, and checkpoints preserve his health and position. Timberfall requires three charges, then starts a visible escape countdown (115 / 100 / 85 / 70 seconds on Easy / Medium / Hard / Nightmare); missing extraction loses the mission. Ghost Signal distributes three shield transmitters across the map. The commander’s shield regenerates until all three are disabled, then stays down for the final fight. Partial transmitter and charge progress survives checkpoints.

Rescued specialists retain their own models and weapons. Heavies have 150 base health before difficulty scaling and stronger fire; marksmen fire stronger shots more slowly. A medic treats living squadmates within 8 m for 18 health and the nearby player for 8, with a ten-second cooldown. A living engineer reduces charge-planting and transmitter-disable time to 1.4 seconds and adds 20 seconds to the demolition escape. Recruitment, specialty, health and casualties survive checkpoints.

Outdoor habitats have original stylized grazers, beetles, gelagrubs or gliders. Nearby shots and enemies send inhabitants along supported routes toward cover; they wait for ten quiet seconds before returning. Quiet non-combatants can be secured with F for a one-time medical resupply. They remain non-hostile and cannot be targeted by friendly fire. Scorch marks, wreckage and debris remain through the mission and checkpoints; smoke and cosmetic geometry have bounded budgets and never block objectives or movement.

Shutter breaches use the selected hero: Force lifting or motor overload costs energy and bypasses the alarm; Rex and Padmé slice a real field challenge; hunters cut quickly but alert reinforcements. Enemy weapon attachments and charge lights distinguish marksmen, ordnance, support and command roles. Victories commit the result before a skippable extraction/secured-position scene. Press Enter to see the field report immediately; its consequences describe completed rescues and the actual breach outcome.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open `http://localhost:3000`. Set `PORT` to use another port. No build step or external runtime service is required. Three.js and image assets are local. Run `npm ci` for development tools.

## Continue the story

Choose **Story → character → difficulty → Play story**. Play leads directly into the next 3D mission. Each character has three operations followed by a named boss, with no repeated map within that character’s four-mission arc. Victory offers the next mission; the finale leads to a story completion screen. These original local encounters preserve established character endings; Plagueis is explicitly What If.

Holding F at selected objectives opens a short field challenge: droid slicing, a tracking needle, a maze, a circuit puzzle, a starfighter interception or a 2D duel. The 3D battle pauses while the challenge is open. Success completes the interaction; failure leaves it available for another attempt and costs health. Abort returns without completing it. Defence missions begin their hold timer after the uplink challenge succeeds. See [the story mission list](docs/3d-chapters.md).

Regular main-story missions now have an insertion, an approach fight, the existing field objective and a timed extraction. Sabotage operations add a physical shutter breach. Hold F to use the hero’s breach method; the shutter’s collision follows its opening. Once the objective is complete, incoming strikes show amber warning circles. Reach the transport and hold F to board before its window closes. Boss finales remain separate encounters.

The optional **planet-hopping tutorial** is available below Story and Freeplay on the home screen. Seven exercises switch between Rex, Anakin, Obi-Wan and Ahsoka across Geonosis, Kamino, Ryloth, Anaxes, Felucia and Utapau. Checklists teach the controls through play. The final **No trooper left behind** drill lets Rex practise the real five-second casualty deadline and 2.5-second held revival without hostile waves. Start it directly with **Practise squad rescue** in the Freeplay library; the timer starts only when you approach the partner and hold F. Pause to skip an exercise; Retry repeats it. Tutorial results use their own browser record and never change campaign progress or lives.

3D victory clears that existing chapter, awards its existing reward and unlocks the next part of the same story. Cleared chapters cannot be replayed for more rewards. Named deaths and route consequences remain in the chronicle. Story difficulty has unlimited lives; other difficulties keep their finite life limits in both 2D and 3D. Reloading or leaving a deployed story mission records one defeat. Pausing is safe while the page stays open. Finishing the same result twice cannot award the chapter twice.

## Combat and mission checkpoints

Blaster hits follow body capsules; high hits on unshielded targets deal a precision bonus. Saber damage lands during the swing and solid cover blocks the strike. Bolts cannot start beyond cover that the firing weapon clips into. Standard troops telegraph their shots, reload after six rounds, and alternate covering advances. Close passing friendly shots suppress them. The target readout identifies wind-ups, suppression and reload openings. Press **V** to swap camera shoulder; the camera pulls in immediately when scenery obstructs it. Objective markers stay at the screen edge when the next destination is behind you and label objectives above or below your floor.

Regular missions save checkpoints at operation stages, completed objectives and defence waves. **Retry from checkpoint** preserves cleared relays, living enemy health and positions, squad casualties, destroyed cover, terminal hacks and reinforcement timing. A retry restores at least half health, 50 energy and a full magazine. **Restart from beginning** clears the checkpoint. Checkpoints persist in this browser. Use **Resume saved checkpoint** in the briefing, or the checkpoint link on the main menu. Leaving or reloading a deployed story mission still records a defeat; completed progress remains available at every difficulty. Checkpoints match the hero, mission, route, combat difficulty, layout and campaign, so new chronicles and different mission variants cannot reuse them. Bosses and tutorial exercises restart their authored encounters. Retries are unlimited at every difficulty.

Coruscant follows an ordered rooftop signal trail and ends with an upload on the east roof. The freight train follows coupling, cargo and governor consoles before a held-F emergency decoupling. Venator operations release fighters and end with a flight-control perimeter defence. Radio captions report stages, objectives and critical health without adding sound. Distant battle traffic is decorative. The Venator has cooler bay lighting, machinery barriers, deck markings, maintenance grates, bay signs and a holographic control table. High graphics is the default; Balanced and Performance remain available.

## Controls, preferences and debriefs

Pause and open **Remap keyboard controls** to change movement, jump, sprint, interaction, abilities, reload, map, camera shoulder and squad commands. Choose an action and press a key; occupied keys swap assignments. Escape cancels a pending binding, and **Restore default keys** resets them. Gameplay hints follow the selected keys. Mouse attack/aim and Escape remain fixed.

The pause menu also has mouse sensitivity, inverted vertical look and **Reduce camera motion**. Camera comfort disables impact shake and sprint field-of-view changes while keeping aiming zoom and combat timing. It defaults to the system reduced-motion preference when no saved setting exists. These settings and the graphics preset are saved in this browser with the active player. The post-mission field report shows time, objectives, vitality, hostiles neutralised, damage taken, parries, precision hits and blaster accuracy. Accuracy counts direct player-fired bolts, excluding squad fire, Force attacks and reflected shots.

## 3D controls and heroes

WASD moves; hold Shift to sprint with smooth acceleration. Aiming, attacking, reloading or interacting stops sprinting. Mouse looks; left click attacks; right click guards or aims. Space jumps; Force users can jump a second time with a front flip. The animation turns around the waist without rotating the collision root or camera. Hold Space for height or release it for a short hop. E uses the selected hero’s ability. F interacts and locks movement, attacks and guarding. R reloads a blaster. When a squad is present, 1 rallies it, 2 holds its current position and 3 focuses a visible aimed enemy. Begin holding F near a downed squadmate within five seconds, then keep holding for 2.5 seconds to revive them. Hold right click with a lightsaber to deflect frontal blaster bolts toward the reticle. Press just before impact for a timed parry, a stronger returned bolt or a stagger against a nearby melee attacker. Plagueis guards with a Force barrier. M expands the tactical map. Esc pauses and releases the mouse. Controls for 2D, flight and specialist levels appear in their own briefings.

- **Plo Koon:** blue saber, placed Force shelter, a four-mission Wolfpack story and fixed Cato Neimoidia ending. His 2D rally heals nearby allies; shelter extension supports patient rescue play.
- **Anakin:** powerful blue saber; 3D E pulls enemies into saber range.
- **Grievous:** four sabers, a strongly protective whirling defense, one jump and a four-mission Separatist story ending at Utapau.
- **Obi-Wan:** defensive saber style and a 13-metre Force push.
- **Ahsoka:** paired green sabers and an acrobatic crossing.
- **Rex:** aimed blaster fire and grenades; helmet filtration reduces gas damage.
- **Maul:** a double-bladed red saber and returning saber throw.
- **Dooku:** precise red-saber strikes and forward Force lightning.
- **Ventress:** paired red blades and a close predator counter that restores vitality.
- **Plagueis:** forward lightning, a Force barrier, passive healing and a draining Force circle; no dark projectiles. What If only.
- **Cad Bane:** alternating dual pistols and a one-second aerial rocket boost; a Clone Wars bounty story.
- **Jango Fett:** dual WESTAR blasters and six-second jetpack flight. Hold Space to climb, release to descend. His campaign is explicitly pre-war.
- **Savage Opress:** a heavy double saber and a shield-breaking seismic slam; his Mandalore ending remains fixed.
- **Sidious:** long-range lightning and a lethal close-range saber whirlwind.
- **Padmé:** blaster and stun grenade; no saber or Force powers.

Hero training improves 3D vitality and primary damage. Campaign difficulty scales incoming damage, enemy durability, movement and mission deadlines. Changing heroes in the campaign preserves each character’s separate chapter path.

## Planet presentation

Every world now has two playable landmarks and a distinct visual treatment. See the [map-by-map upgrade ledger](docs/map-upgrades.md) for the authored landmarks and the specific changes on each planet. Shutters open real gaps in barriers; service bridges update walkable surfaces and enemy routes. Other landmarks include spring caps, sap traps, healing shelters, fountains, pressure valves, cargo drops, signal decoys, security beams and warned natural hazards. Utilities recharge; Retry restores all temporary state.

**Mustafar** offers: an animated lava field, basalt skyline, lavafalls, suspended refinery decks, ore hoppers, distant moving skiffs, coolant vessels, warm process lighting and embers. Its service crossing and coolant purge offer tactical choices. Falling into lava is fatal. Obi-Wan’s final chapter stages the confrontation with fallen Anakin and records the established aftermath. Other deployments there remain simulations.

Eight additional 3D opponents add repair, command, camouflage, charged sniping, pincer charges, sonic fans, thermal cutters and a counterguard duel. Read their briefing intel and [enemy counterplay](docs/enemy-variants.md).

The 3D scenes are original stylized interpretations of the Star Wars locations, with planet-specific silhouettes and materials. Felucia uses giant blue/orange pitcher and umbrella plants, veined fronds, buttress roots, leaf litter and a layered canopy. Geonosis has terracotta hives and stone arches; Christophsis has faceted emerald crystal towers; Kashyyyk has towering wroshyr trees and buttress roots; Umbara has luminous dark vegetation; Dathomir has red mist, dead trees and sanctuary ruins. Ilum, Serenno and Muunilinst add ice caverns, palace courts and banking colonnades. Other theatres retain their own architecture, coastlines, plants and industrial landmarks.

Kamino, Cato Neimoidia, Teth and Mygeeto have raised walkways and fatal open edges. Follow the deck lights and bridges. Amber rings warn before lightning, ion discharges, toxic vents or spore clouds activate. Move clear: guarding does not stop environmental damage. Droidekas roll unshielded before deploying; rocket troopers mark impact areas; STAPs and probes can cross gaps. Story encounters choose opposition that fits their chapter rather than blindly using a planet’s simulator enemy pool.

## Playable map layouts

Named theatres have their own playable footprint, objective sites and encounter positions in `frontlines-layout.js`. Ground maps use canyon forks, root lanes, city blocks, switchbacks, garden courts, refinery alleys and loading corridors. Kamino uses round pads and deck spokes; Cato Neimoidia uses a suspended zigzag; Mygeeto has twin bridge crossings; Teth follows the monastery perimeter. Named objective sites and an M-key tactical map help navigation. Junctions stay open for characters without Force jumps.

Story layouts use stable seeds. Freeplay launches supply a seed which varies cover placement, lane widths, ground objective placement and mirrored orientation. The same URL and Retry keep the same arrangement; launching again from the mission library makes a fresh variation. These are authored maps with seeded variations, rather than unrestricted procedural worlds.

## Freeplay

Open **Freeplay** from the campaign hub or `freeplay.html`. All 279 chapters are available regardless of story progress. Filter by hero and mission type (3D ground, 2D ground, starfighter, specialist or squad operations), or search across hero names, planets, routes and objectives. Only matching routes are offered. Filters stay in the library URL for reloads and return visits. Use **☆ Save** on chapters or squad operations, then **Favourites only** to find them again; favourites belong to the active local player. Choose a route, choose the mission difficulty, then launch. The selected combat rules apply in both 2D and 3D; Freeplay attempts remain replayable at every difficulty. Each route retains its assigned 3D, 2D, flight or specialist gameplay. Freeplay uses disposable sessions and never settles an active campaign deployment, changes campaign lives, awards campaign rewards or writes story consequences. Return to the library to replay any mission.

## Optional battle simulator

`geonosis.html` without a chapter parameter is a standalone simulator with the full shared hero roster and named theatres. Its browser completion summaries use `outer-rim-3d-record`; they do not unlock or rewrite campaign chapters. Use the simulator for free practice. Plagueis is explicitly marked What If there too.

The 3D renderer requires WebGL 2 and keyboard/mouse pointer lock. Hardware acceleration is recommended; Balanced and Performance settings are available for laptops. The environments and most models remain procedural art, with locally generated skies and reflection lighting. Broader hardware and combat balancing still need player feedback.

## Campaigns and saves

Progress saves in the current browser. Export a save to keep a copy or move to another device. **New campaign** is available in the header, during missions and on result screens; confirmation replaces the current record.

Defeats and abandoned deployments remain recorded. Every difficulty has unlimited retries; defeats do not close or reset the campaign. Refreshing a deployed mission counts as abandonment. Cleared chapters stay cleared, choices remain committed and named casualties remain dead. Starting a new campaign resets the record. The current save format is version 2, stored under `outer-rim-campaign-v2`; older saves are normalized on load.

## Development

Start with [CONTRIBUTING.md](CONTRIBUTING.md), then [the architecture guide](docs/architecture.md). The [6.6 story and field challenge notes](docs/release-6.6.md), [6.5 combat and worlds notes](docs/release-6.5.md) and [Frontlines expansion notes](docs/release-frontlines.md) cover the current map, enemy and character changes. The older [6.4 notes](docs/release-6.4.md) document the earlier 2D work. Earlier development notes are archived in [docs/history](docs/history).

```sh
npm run check
npm run format:check
```

The first command checks module syntax; the second checks formatting. Functional review still requires playing the affected screens and missions. The existing automated test suite was not run for this release; validation is detailed in the release notes.

## Artwork and credits

The original twelve heroes use sourced local portraits, including a 960 × 960 live-action Plo Koon portrait. Most landscapes are sourced local files; Mustafar uses an original in-game scene capture; arena characters, environments and effects are rendered by the game. The Holocron has an enlarged portrait viewer, full source-card views and a location gallery. The game makes no external asset requests while playing.

See [portrait credits](assets/portraits/CREDITS.md), [location credits](assets/locations/CREDITS.md) and their revision-pinned source manifests. Third-party artwork retains its owners' copyright; this project grants no licence to those images. Original SVG fallback artwork remains in `assets`.

This is an unofficial fan project, not affiliated with Lucasfilm or Disney. Star Wars characters and settings belong to their respective owners. Local encounters and What If material are fan creations; canonical deaths and endings stay fixed.

3D deployment briefings offer Easy (4× health, 1.5× damage), Medium (1.5× health, normal damage), Hard (normal health and damage), and Nightmare (0.5× health, 0.8× damage). The selection is remembered locally and applies to all 3D missions; story progress is retained on defeat and minigames retain their own rules.

The 3D roster replaces Rishi with Rodia and adds Utapau, Naboo and Malastare. Kashyyyk uses suspended Wookiee walkways and enterable huts. Dooku, Grievous and simulator Ventress fight ten specialist clone variants; Ventress’s authored Dathomir defense still faces Grievous’s droids.

The Invisible Hand adds a flagship command deck for Anakin and Dooku’s finales. Every map has ambient civilians, workers or wildlife. The first gunshot sends the entire ambient population fleeing to safe escape routes; departed actors stay away through checkpoint reloads. A full restart restores them. Mission escorts and squadmates retain their authored roles. Solid scenery uses height-aware collision, including overhead structures; decorative Anaxes factories sit outside the playable lanes.

Combat presentation adds blade-following saber ribbons, brief enemy impact flashes and distinct shield/hit/defeat confirmations. A small top-right target readout shows visible enemy health and shield status without revealing enemies through scenery. Health, Force and the E ability countdown stay together at the bottom left; holding Interact on a timed objective shows seconds remaining and a progress bar at the top centre. The bar follows remapped controls and hides on release or pause.

Republic commanders and Padmé receive clone escorts in regular missions: up to three on Easy, two on Medium and one on Hard/Nightmare. Ally health and damage scale to 100%/85%/70%/50% respectively; rescued troops can expand the squad. Dooku and Grievous lead droid details. Maul, Ventress, Plagueis and Sidious operate alone. Named boss finales are solo. Squads shoot, take damage and can be incapacitated; their temporary status does not rewrite named character fates. A persistent corner alert shows the two earliest rescue deadlines, casualty distances and held revival progress. It clears when those allies recover or are lost. Defence missions keep uplink integrity visible at the top, with a critical warning at 25% and a reminder that nearby held-F repairs consume ability energy.

Ranged enemies use cover, peek, flank and retreat when badly hurt or shaken by nearby losses. Damaged mechanical troops spark and may lose an arm. Locomotion adds sprint lean, turning weight, airborne leg poses, landing compression and three alternating saber swings. Boss patterns now include Grievous’s climb/pounce, Maul’s follow-up sweeps, Dooku’s counterguard, Obi-Wan’s push, Anakin’s pull/heavy strike, Sidious’s repeated lightning impacts, tactical-droid escorts and security blast zones. Their HUD identifies recovery windows and counterplay.

See [6.7 adventure notes](docs/release-6.7.md) for the new systems and validation.

## Reinforcements and frontier theatres

Opening enemies are separated into a nearby approach group and patrols around the objective areas. Further arrivals are delayed, individually signalled and selected away from the player and recent spawn sites. Objective captures trigger responses from different locations. Difficulty changes both the opening group and pressure:

| Combat difficulty | Opening group | Active cap | Objective response |
| ----------------- | ------------- | ---------- | ------------------ |
| Easy              | 4             | 7          | 2                  |
| Medium            | 5             | 10         | 3                  |
| Hard              | 6             | 13         | 4                  |
| Nightmare         | 8             | 17         | 5                  |

Defence waves also arrive in stages; named bosses and tutorials retain authored deployments. Successful field challenges reduce queued reinforcements and suppress the next response for 25 seconds. Failed challenges raise an alarm and bring an additional response; Abort leaves the objective unfinished without raising that alarm.

Coruscant has upper relay roofs eight metres above the lower terraces and animated traffic below. The Venator hangar has six-metre service galleries, a solid hangar ceiling and fighters that launch as objectives are secured. Hold F at a service lift to ride between floors; release F before using it again. Nearby following squadmates travel with you. Jango can also fly directly to upper platforms.

The Ord Mantell freight express uses five separate cars, narrow couplings, moving scenery and periodic tunnel sections. Gaps and open edges remain dangerous. Freeplay’s **Custom 3D battle** lets any hero visit all three new theatres; Jango, Bane and Savage also introduce them through their own stories.

Where there is safe room, terrain adds shootable cover, explosive barrels and hackable terminals. Destroyed cover stops blocking movement and shots. Capturing a terminal disrupts reinforcements and authorizes a short support window; on Geonosis, Anaxes, Ryloth and Felucia, a visible six-legged support walker fires its cannon. Other theatres receive supporting fire from above. Cad Bane, Jango, Savage and Yoda have locally stored sourced portraits and distinct procedural models, alongside additional costume and face details across the roster.

See [6.8 frontier notes](docs/release-6.8.md) for module ownership and validation.

## Furnace Nine and combat update

Anakin’s first story operation now enters Geonosis’s Furnace Nine. Freeplay also offers the operation with Rex. Breach the blast door, stop the assembly presses through a slicing challenge, cross a collapsing bridge, defeat the IG-100 guardian and reach the gunship before the evacuation deadline. Moving presses, doors, coolant equipment and the bridge change actual collision and support surfaces.

Lightsaber users have three-hit light chains; the third strike deals extra guard pressure. Hold right mouse and move the mouse left, right or upward to match a melee attack’s guard direction. Combos, flanking and directional parries break enemy posture; exhausting your own posture briefly breaks your guard. Existing custom control bindings remain supported.

Most humanoids now use original sixteen-bone skinned geometry with articulated wrists, ankles, torso and pelvis. Grievous retains his separate four-arm rig. Coordinated escorts cover wounded leaders; outdoor reinforcement waves can arrive aboard visible transports. Cinematic staging, animated molten metal and impact camera motion complete the foundry presentation. No audio was added.

Cad Bane’s rocket boots provide one second of fast forward/upward thrust, followed by gravity and a normal landing. Troops leave cover after four seconds and spend three seconds exposed. Ordinary enemies that neither engage nor close distance for twenty seconds recover onto a supported, clear approach when one is available, retaining their health. Boss choreography and the foundry’s gated encounters are excluded from relocation.

The refinement pass adds buffered saber inputs, distinct wind-up/cut/recovery poses, distance-driven footfalls, alternating pistol recoil, finite retreat orders and droideka-supported flanking. Furnace Nine’s doors now rise physically, its bridge fails during traversal and falls in pieces, and the guardian’s second-phase ground slam can be jumped. A more detailed shared gunship, factory surface textures and a five-stage operation display complete this pass. The models remain original procedural art.

## Battle craft update

Lightsaber characters can press **T** for optional duel focus and use the mouse wheel to switch visible opponents. Camera clearance accounts for its width, and nearby threats behind the player receive a directional warning. Ordinary infantry injuries can impair movement or shooting.

Furnace Nine now offers optional dispatch jamming, a trooper rescue and power sabotage before the central console slice. Each changes the guardian encounter; the field report records preparation. Retry returns to a safe stage entrance with a short protection window and preserves support choices, cleared objectives, terrain and enemy health. Standard mission objectives also provide difficulty-scaled recovery windows before unannounced reserves arrive.

Developers can open [the character workshop](art-studio.html) to preview rigs, export GLBs and validate edited character art. See [the authoring workflow](docs/character-art.md). Anakin, Obi-Wan, Ahsoka and Maul now use original Blender-authored showcase meshes and twelve baked animation clips, including working facial/hand joints. Other heroes retain their procedural rigs; unavailable imports fall back safely. The editable Blender source is included.

Tarfful is a Republic-allied Wookiee chieftain with a heavy bowcaster. His E roar lasts six seconds: 40% less weapon damage received, 50% stronger personal shots, and 35% stronger allied fire within 12 m. It briefly staggers visible ordinary enemies within 8 m; bosses resist it. He has no Force powers or double jump. Four original wartime relief missions visit Kashyyyk, Felucia, a Venator and Anaxes. His Kashyyyk defence also follows Plo Koon in the fixed Republic dossier; older completed Republic saves can continue without losing credits or upgrades. His later assistance to Yoda remains unchanged.

## Field droid slicing

The 3D **Droid slicing** challenge now routes an actual signal from IN to OUT through several circuit layers. Arrows select a tile; Space or a mouse click rotates it; Enter submits a connected layer. The solved rotations are not shown. Easy has two 4×3 layers, Medium has three, Hard has three 5×4 layers, and Nightmare has four 5×4 layers. Training uses one gentler layer. Each board is guaranteed solvable and starts disconnected. Broken submissions cost time; the existing timeout and safe-abort rules remain in force.

The ship’s permanent upgrade terminal has been retired. Legacy ranks remain readable but no longer affect combat; Arena upgrades still belong to each run. USB controllers using the browser’s standard mapping are supported in the 3D ship, missions, Boss Battle, Kaiju Clash and Arena. See [specialist update](docs/specialist-update.md).

Controller movement is analog. Pause and open **Controller** to adjust stick drift, look speed, precision response, inversion and steadier L2 aiming. These settings are separate from mouse look. Disconnecting or leaving the window releases attacks; release the triggers before reconnecting or returning. Use the D-pad for menus, × to confirm and ○ to return. Ground squad orders use D-pad ↑/←/→; ↓ swaps camera shoulder. Prompts switch to PlayStation labels. Verification uses a simulated standard controller; physical DualSense hardware has not been tested here.

Fives joins the playable archives with ARC reconnaissance, a quarantine-records investigation and four original missions. His evidence review compares conflicting records without health penalties for a mistaken answer; established events and existing saved heroes remain intact.

Barriss Offee’s original earlier archive takes place in **Felucia · Medical grove**: stabilize three visible patients in any order, disable a false quarantine, protect an evacuation, then defeat its sentinel. Her field triage helps a nearby wounded organic ally or mends a small part of her own health; it cannot resurrect a lost squadmate. Her later canonical fate remains unchanged.

Tech’s original earlier archive takes place in **Daro · Relay maintenance yard**. Turn each coupler’s beam toward its tall receiver, reconnect the grid, cut a tracking circuit and defend the evacuation relay before facing its warden. His four-pulse engineering probe rechecks aim and cover, disrupts ordinary droids and can remotely reconnect one nearby coupler. His established later fate is preserved.

Durge’s Gen’Dai resurgence rewards finding cover: damage briefly stops healing, and sustained hits can rupture the channel. The same counterplay applies to his Boss Battle rival. Curved living tendrils and clear recovery/suppression messages show what is happening; the power retains its original short duration and resource cost.

Spoken heroes now use event-specific delivery pacing, with faster combat exertions and calmer ship dialogue, while keeping their original stock voice assignments. Embo’s mission speech uses fifteen distinct articulated phrases. Bossk has a restrained rasp and Trench has original mandible clicks around intelligible speech. Subtitles retain the authored words; these are synthetic performances, not the television actors.

Wrecker joins the earlier Clone Force 99 archives with a dedicated Bracca breaker yard. His demolition throw lifts a heavy charge, follows an aimed arc and scatters foes on impact. In his opening mission, hold F to plant charges or throw one at a marked barrier; three trapped engineers escape through the cleared gates. Completed breaches reconstruct from checkpoints. His later chapters disable automated gate locks, defend evacuation and face the breaker foreman.

Earlier-era archives add Malgus, Revan, Bastila Shan, Satele Shan, HK-47 and Qui-Gon Jinn, each with a dedicated location and four-part story. Malgus’s first mission is a deliberately overpowered three-hall Jedi Temple assault. Old Republic Legends and pre–Phantom Menace records are labelled independently from the Clone Wars. Existing saved route indices are retained.

## Second content expansion · 6.51

[100 more additions](docs/content-expansion-200.md) expand the existing game: Sifo-Dyas, Jocasta Nu, Darth Zannah and Darth Marr each bring an original four-chapter archive, personal power, portrait, paired dances and complete synthetic voice bank. Six locations range from Felucia’s Nysillin terraces to an Ossus library and a Dromund Kaas service court. Eight articulated wildlife types, twelve enemy variants, twenty discoveries, twelve hero voice extensions, twelve duel finishers and ten animated background scenes enrich existing systems. Four flyable craft, eight operations and four capital classes expand flight.

All 32 Arena locations are selectable in solo and co-op Arena. The five older Arena-only stadiums now also appear in Boss Battle and online duels, using their stadium geometry rather than the default map. Bespoke Kaiju Clash encounters and flight theatres keep their appropriate separate maps. See [verification and limitations](docs/release-6.51.md) and [how shared hero code works](docs/project-structure.md).

## Personal duel finishers · 6.52

Every character now has three named personal finisher definitions, with movement tailored to their style. The 39 duel-capable heroes randomly use one of their three on each cinematic duel win. The authority selects the variant once and shares it with both online clients. Heavy fighters brace/pivot, agile fighters vault, and staff/paired fighters use broader exchanges. Existing eligibility, impact damage and battle freezes are preserved. See [all personal routines](docs/character-finishers.md) and [shared hero ownership](docs/project-structure.md).

## Shared hero controls · 6.53

Story, Kaiju and online use shared hero-runtime policies for continuous primaries and directional second jumps. Online release matching now rejects old client/server combinations with a reload message. Deploy the same release to Render and reload both laptops. See [runtime ownership](docs/project-structure.md) and [verification/limits](docs/release-6.53.md).

### Echo’s assembly-annex assignment

In Freeplay, choose Echo and **The assembly line falls silent**, or continue the appended Republic fleet assignments. Clear and disable three working fabricators in any order, then extract. Active lines produce reinforcements; each shutdown checkpoints immediately. The Geonosis assembly annex also joins both Arena and duel map catalogues.

### Rex’s downed-pilot assignment

Freeplay → Rex → **Blue Seven is still transmitting** adds a courier rescue on Ryloth. Recover the ejected recorder, stabilise the sheltered pilot, then protect Blue Seven through an interception patrol. The recorder, rescue and interception stages checkpoint; wounded health is preserved. The mission also appends to the Republic fleet route.

Freeplay → Cody → **The relief stores must hold** adds an Anaxes supply defence. Protect ammunition, medical supplies and power cells against separate raids. Repair damaged stores with F using ability energy; each secured stage checkpoints, then extract.

Freeplay → Wolffe → **Two relays, one opening** adds an Umbara shield assault. Isolate two relay installations in either order, clear the generator counterattack, overload its exposed core with F, then extract. Relay completion checkpoints.

Naboo and the Theed palace grounds now have small Nuna flocks in background habitat. The articulated ground birds peck, look around and run from combat without blocking objectives or shots.

Mandalorian grapple hunters join the shared Arena troop pool and Mandalore forge roster. Their orange wrist cable warns before a short pull. Sidestep, jump, block with a saber or break line of sight; rifle bursts alternate with hooks.

The [Hero field guide](hero-guide.html) supports faction and combat-style filters, shared setup favourites, bookmarkable searches and direct hero-card links. Press / to search, Escape to clear the query or Enter to focus the first safe-practice result. Browsing the guide leaves Story progress unchanged.
