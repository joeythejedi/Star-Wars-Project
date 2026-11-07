# Animation polish

This pass improves the existing procedural 3D rigs rather than replacing the game's character artwork. All forty playable heroes retain their weapons, abilities, speeds, damage, portraits, stories and saves.

- Movement styles distinguish agile fighters, heavy characters, military shooters, duelists and floating casters. Actual travel drives strides, sideways/backward motion shifts weight, feet settle on supported ground and toes release into the next step.
- Jump poses distinguish rising, falling and floating. Landing compression, body counterbalance, idle breathing and head turns layer onto existing combat. Harch/Besalisk auxiliary arms and Geonosian wings participate in locomotion and attack follow-through. Vader, Sidious, Plagueis and Vizsla keep their high non-flipping second jumps.
- Rifles have a supporting hand; reloads and abilities take priority when needed. Ability gestures yield to primary fire and guarding. Ship avatars have relaxed unarmed poses; crew idles and docking/departure paths blend smoothly.
- Cape/kama collars stay attached while hems trail movement, turn and float. Cosmetic cloth is excluded from collision.
- Defeated characters collapse or kneel, and ordinary casualties settle/fade before their existing removal time. Existing preparation/victory routines keep control of their joints.
- Background residents/wildlife blend idle, movement and alarm poses; birds maintain continuous flap phase. Kaiju strides reflect real travel and their large bodies turn with weight. Player/companion attacks in Kaiju Clash reflect actual combat events.

## Verification

Automated checks exercise all forty actual hero rigs, exact two-bone contact without stretching, unsupported-ground release, non-crossing sidesteps, slope alignment, pinned cloth and its body-space direction, weapon support/reload priority, float-jump poses, blocked wheels, pause clocks, defeat poses, dance ownership and ambient blending. Existing Kaiju checks still cover all 138 creature/attack combinations and all seventy-eight phase counters.

Controlled Chromium reviews cover native movement, strafing, jumps/landings, primary fire, interaction locks and pause for Rex, Cody, Vader, Ahsoka and Grievous, including Vader's second jump and Cody's reload. Both ship interiors exercise unarmed movement, crew idles, preparation and transfer callbacks. The Queen encounter exercises all three stages, a native F hold, handoffs, pause, a saved victory and retry. Reviews use 1366×768 and 1440×900. These are focused fixtures, not full unaided campaign playthroughs or a production hardware performance benchmark.

The remaining visual limits come from the established procedural art and skeleton proportions. This update adds no downloaded motion-capture clips, external model services, runtime dependencies or save-schema changes.
