# 6.11 — Furnace Nine

The new Geonosis operation connects a landing assault, blast-door breach, playable assembly-control slice, collapsing bridge, IG-100 guardian and timed evacuation. It is Anakin’s opening story mission and an Anakin/Rex Freeplay operation. The foundry has an authored footprint, animated machinery, physical gates, coolant counterplay, molten-metal shader and cinematic introduction.

Combat adds light chains, heavy strikes, separate guard posture, directional timed parries and enemy guard breaks. Original humanoid geometry now uses sixteen-bone skinning; Grievous keeps his four-arm animation system. Leaders receive escorts and wounded-unit cover, and suitable outdoor reinforcement arrivals have visible transports.

Cad Bane’s rocket boots now propel him forward and upward for one second, followed by a gravity-driven landing. Troop cover is limited to four seconds followed by three seconds exposed. Ordinary inactive enemies recover to clear supported approaches after twenty seconds without attacking, taking damage or making progress, preserving health and identity. Authored foundry encounters and bosses retain their placement.

Validation uses syntax and formatting checks plus temporary browser drivers for hero rig geometry, combat, the full foundry sequence, minigame completion, movement and inactivity recovery. Audio remains deferred. These are original procedural character models rather than imported film models.

## Refinement pass

- Attack input buffers the final 320 ms of recovery. Interacting and pausing discard buffered attacks. Wind-up, cut and recovery poses distinguish the light chain from heavy attacks, with brief bounded impact pauses. Perfect parries can break enemy guard.
- Footfalls follow actual horizontal travel, stopping when a character is blocked. Revised knee/ankle motion, smaller facial features, sculpted fingers and independent left/right pistol recoil improve the existing original models. Muzzle flashes now follow the pistol that fired and stay off during reloads.
- Wounded leaders retreat to fixed, supported destinations for a limited time. Droidekas with clear sight hold fire lanes while nearby troops flank; regroup manoeuvres also expire.
- Foundry blast doors physically rise while their colliders follow. Piston rods extend with each press. The catwalk countdown starts during traversal, and detached bridge pieces fall after support disappears. The guardian’s second phase adds a signalled ground slam avoided by jumping. Extraction vents use predictable fixed locations.
- A shared original gunship model has an open troop bay, tandem cockpit, swept wings, paired engines, gun pods and landing gear. Factory deck/panel textures, a curved intro camera, contextual subtitles and a five-stage progress display strengthen the mission’s presentation.
- Laptop layouts separate radio, interaction, stance and ability displays. Foundry dialogue is no longer overwritten by generic objective announcements. Escape checkpoint restoration puts the gunship back at its correct pickup position.

The character art remains procedural, not externally authored production character assets. This is a substantial refinement of the current game rather than a claim of film-quality models or a finished commercial production.
