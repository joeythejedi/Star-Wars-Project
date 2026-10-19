> Publication note: this development pass is included in release 6.2. References below to local or unpushed work describe its review before publication. The later downloaded-portrait update is documented in `assets/portraits/CREDITS.md`.

# Combat and mission depth — local 6.2

This pass is unpushed. The chapter count remains 87. No sound changes were made.

## Character actions

B changes ground combat style or spends a character resource. Flight retains its afterburner action.

| Hero | B action |
| --- | --- |
| Maul | Toggle wide double-bladed sweeps and precise extended reach while armed |
| Anakin | Convert accumulated aggression into controlled defensive resolve |
| Padmé | Cycle E between stun grenade, smoke and tripwire |
| Rex | Toggle assault and squad support, trading pistol speed for squad damage |
| Obi-Wan | Spend a primed parry opening on defensive focus |
| Ventress | Mark prey for bonus damage and focused healing |
| Ahsoka | Convert three successive hits into a brief flowing attack rhythm |
| Dooku | Choose measured reach damage or faster pressure attacks |
| Plagueis | Toggle efficient frontal lightning and stronger energy-consuming lightning |

Holding F continues to lock movement and guard. Smoke conceals the player and interrupts distant enemy targeting. Tripwires stun approaching enemies.

## Encounters and routes

Commanders telegraph flanking orders; shield units screen vulnerable specialists. Breaking the guardian exposes its protected ally. Difficulty limits simultaneous incoming attack windups.

Three selectable routes add an ordered-control cruiser escape with fire lanes and hull tilt; a collapsing skybridge requiring dashes; and worker evacuation onto a moving shuttle with timed ramp openings and a manifest-for-truce choice. These are original local events around the existing story, preserving established canon outcomes.

Dooku has interactable lightning couplers, Grievous and Vizsla have coolant hazards, and Sidious has protective grounding rods. Boss phase changes provide warnings and recovery openings. Boss health and stagger recovery prevent continuous guard-breaking from holding bosses helpless. Maul can be exposed when a returning saber strikes cover.

## Persistent consequences

Ordered cruiser and bridge controls persist as retry checkpoints. Retries retain the selected route. Rewards are awarded for chapter completion rather than intermediate controls. Failed connected stages retain their stage and choice, without awarding stage metrics or advancing. Named casualties remain dead. An optional rescue closes as permanently failed if too few survivors remain; other paths continue. Defeat still costs a campaign life.

## Review evidence and limits

JavaScript syntax and whitespace checks, browser exploration, and temporary local simulation drivers were used. Automated test suites were not run, as requested.

The Story review completed Anakin’s eight core chapters plus the optional cruiser route, Maul’s seven core chapters, and Padmé’s three core chapters using ordinary simulated controls, earned upgrades and paid equipment. Each retained all five Story lives. This does not establish balance at harder difficulties or completion of all 87 chapters.

The browser review exercised the nine style actions and opened all three new routes plus the Grievous and Dooku arenas without page errors. Direct save-state inspection confirmed that an impossible named rescue remains at its stage, retains casualties, costs one life, and remains closed after save cleaning. Other inspection covered smoke, bridge checkpoint restoration and falling recovery, and Dooku’s two lightning couplers. These transition inspections are not full mission playthroughs.

## Artwork provenance and blocked upgrade

The existing SVGs are original project vector illustrations. They contain no embedded photos or linked film stills. No replacement portraits were installed in this pass. Two attempts to generate a higher-quality portrait sheet were rejected by the image generator’s safety system without a specific reason. The existing SVGs remain unchanged; a photorealistic asset upgrade is not complete.
