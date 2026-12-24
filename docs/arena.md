# Arena survival

Walk to the Arena station on the ship's forward-left side, press F, then configure the run once. Confirming the form deploys directly. It is also available through Esc → Arena setup. Pick any of the sixty-three heroes, one of thirty-two arenas (or random), and Easy, Medium, Hard or Nightmare. Arena uses the regular third-person controls, personal abilities, guard rules and traversal. Esc pauses and opens audio/display settings; P finds nearby safe ground.

The arenas have dedicated combat layouts and stadium scenery: Geonosis execution grounds, Christophsis crystal streets, Ryloth canyon proving ground, Anaxes foundry yard, Mandalore combat dome, Dantooine windbreak outpost, Geonosian spire court and Felucian fungal clearing. The centre remains open for giants, while low cover and side lanes support infantry combat. Story map IDs/layouts are unchanged.

## Waves and upgrades

The opening waves introduce ordinary infantry. Rivals enter the wave pool from wave four and land-based Kaiju from wave six. Later rounds combine troops, rival heroes and up to three giants. All sixty-three rival heroes and the infantry variant roster are available; twenty-two land-compatible Kaiju use their existing three-stage attack choreography. Giant stages change at two-thirds and one-third health. Arena giants take direct damage: the apparatus/counter objectives remain in Kaiju Clash. Aquatic/void encounters stay in Kaiju Clash rather than appearing on dry stadium floors.

Incoming units have a two-second warning. Wave populations are bounded; enemy health and damage have firm ceilings. Rotating repair screens, hunter packs, crossfire teams and medical escorts add tactical variety. Rival and giant arrivals mix into the infantry wave; each wave avoids duplicate rival or giant picks. New waves begin with a short countdown.

Every third cleared wave, choose one of three distinct perks. Solo and co-op use the same rules. Each player recovers some health and energy every wave and has an independent reward schedule. Perks last for one run.

The base draw weights are Common (grey) 50, Uncommon (green) 27, Rare (blue) 15, Epic (purple) 6 and Legendary (gold) 2. Each card rolls among tiers with eligible perks left, then favours your hero's specialty within that tier. Loaded dice doubles Epic and Legendary weights. Fast track changes your interval to two waves. Legendary airdrop adds a bonus choice after the very next wave with at least one Legendary card, keeping your regular picks on schedule.

Upgrades belong to the current run. Defeat/retry starts a fresh build. Best cleared-wave records are saved per hero, map and difficulty in the current player's browser save slot. At a reward break, choose **Save run & return to ship** to suspend the run. Arena setup then offers **Resume saved run**. This restores the same reward choice, build, health/resources, cooldowns, squad condition and report without another wave-clear heal. Temporary power effects end. Un-suspended combat cannot be restored after reloading. Arena does not award or spend campaign credits, alter story progress, or record story casualties. Difficulty is selected before a run; changing it requires a new run so records remain comparable.

## Implementation and review

- `survival-arena-rules.js` owns bounded wave plans, upgrade offers/stack caps and isolated records.
- `survival-arena-layouts.js` / `survival-arena-world.js` own the eight dedicated layouts and stadium architecture.
- `survival-arena-director.js` owns countdowns, warned arrivals, wave completion and upgrade breaks.
- `survival-arena-giant.js` adapts existing Kaiju simulation, animation, pooled attack effects and positional audio to regular combat.
- `geonosis.js` supplies the existing combat/input/HUD callbacks; the story path is unchanged when `arena=1` is absent.

Pure tests cover escalation, population/stack bounds, records, all arrival routes and all stadium builds. Browser review additionally exercises configuration, actual combat controls, reward choices, pause/retry and simultaneous Kaiju. Controlled progression fixtures are not a claim of an unassisted late-wave survival run.

### Verification for this addition

247 automated tests passed, including all eight layout arrival routes, capped upgrades, isolated records, character actions and giant contact damage. The syntax, formatting and presentation regression checks passed. Browser fixtures exercised Talzin's secondary/float jump, Plo's forward yellow lightning, Echo's four helpers and five-second expiry, paused settings, ship-to-Arena configuration, sixteen cleared waves with actual upgrade selections, defeat and native retry back to wave one, saved-record reload, and three simultaneous giants across all three attack stages. Progression used controlled enemy defeats; it was not an unaided sixteen-wave balance playthrough. The updated Plo/Echo voice banks also decoded successfully.

Reward cards show their build family and prioritise choices relevant to the current hero. Saber builds can reward parries and improve guard efficiency; blaster builds reward a carefully aimed first round; squad builds strengthen fragile helpers or extend temporary support. These upgrades reset between runs.

The final run report separates troop, hero rival and Kaiju defeats, waves reached/cleared, actual enemy health damage, accuracy, parries and final upgrade stacks. Damage totals exclude overkill. An emergency safeguard prevents one lethal hit per wave, leaving one HP; it does not grant immunity. Salvaged magazine reloads after every third defeat in that wave. Both perks have a single stack and reset on retry.

## Optional encounters

Standard encounters retain their existing record keys. Rival Patrols puts a champion into each wave from wave two; Beast Country introduces a giant each wave from wave three. These replace a troop slot, retain durability/population caps and keep separate records. Setup remembers the chosen rule.

The six-wave expedition has been retired. Existing saved reward breaks resume as endless Arena, preserving the hero, resources, build and reward choices. Old record keys remain intact. Historical `expedition=1` links start ordinary endless Arena.

## Safe combat practice

Open Combat practice from ship help or a character's Hero field guide card. Choose any hero and a passive or reactive droid, droideka or Maul target. Targets respawn, incoming damage leaves at least one HP, and diagnostics count health damage, shots, parries and damage received. Esc offers a drill reset and return to ship. Practice writes neither Arena records nor campaign outcomes.


Easy standard waves use a shared threat budget: fewer ordinary troops at the start, later specialist and shielded troops, first rival on wave eight and first giant on wave fourteen. Strong enemies replace part of the troop budget. Medium, Hard and Nightmare retain their previous pace; Rival Patrols and Beast Country retain their named encounters. The first rival and first giant wave are each solo introductions; later encounters mix enemies as before.

Arena beasts take direct damage across their visible bodies, without armour switches or weak-point requirements. Species have different health pools; a rancor is less durable than a Zillo Beast. Health thirds change their attack patterns without pausing or playing a cutscene. These rules apply only to Arena.


## Coliseums and fighting pits

Geonosis now has a large circular Petranaki-style enclosure, viewing box, tiered stands and three execution posts. All arenas have a real oval or circular movement perimeter, with matching arrival lanes and clear central fighting space. Spectators use one instanced audience rather than simulated background NPCs. Sizes vary; story map geometry and IDs remain separate.

Five additional arenas are available: the Hutt gladiator coliseum inspired by *The Mandalorian & Grogu*, Bespin's compact carbon-freezing ring, Mustafar's crucible, Kamino's training amphitheatre and Naboo's royal tournament court. The new arenas range from 72 × 66 metres to 90 × 76 metres; Geonosis is 92 metres across.

Enemy target information, rival names and Kaiju health appear at the top right. Combat tactic cutaways do not run in Arena, including when a rival drops below half health. Boss attack phases continue without pausing. Arena setup and post-run configuration use the same ship terminal panel, and ship returns keep the last played hero.

Guarding stops blockable incoming projectiles across a wide forward cone, independently of muzzle height. Green Geonosian sonic rings can be blocked but never reflected. B2 scatter sentries carry the blockable spread shot. Obi-Wan's Soresu grants a brief all-direction perfect defence without holding guard; Kit Fisto now uses a directional, cover-aware Force Push.


The second content pack adds six shared locations: Felucian Nysillin terraces, Kamino archive rotunda, Coruscant diplomatic transit hangar, Ossus library cloister, Ambria survey outpost and the Dromund Kaas citadel service court. Solo Arena and online co-op read the same 32-map list. All are available for duels too; the five older Arena-only stadiums now resolve their own geometry there. Giant-compatible clear centres, perimeter cover and background-only residents remain in place.
