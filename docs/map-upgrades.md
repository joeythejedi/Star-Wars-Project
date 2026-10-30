# Map-by-map upgrade ledger

Every theatre has two playable landmarks and an individual visual treatment. Hold F near a control; amber rings warn before harmful effects. Utilities recharge, shortcuts remain open for the current attempt, and Retry restores the original state. These additions supplement each planet’s authored routes, cover, architecture and materials.

| Map | First playable landmark | Second playable landmark | Visual additions |
| --- | --- | --- | --- |
| geonosis | **Foundry blast shutter:** Hold F at the control to open a permanent shortcut through this barrier. | **Ore-loader drop:** Hold F to release the marked cargo drop. Keep clear of the warning ring. | Layered sandstone shutter supports; Suspended ore loader and amber work lights |
| felucia | **Spring-cap clearing:** Hold F to launch upward. Air steering works for every character. | **Irritant spore colony:** Hold F to release a slowing cloud that damages enemies. | Layered luminous mushroom shelves; Translucent seed pods and curling fronds |
| christophsis | **Crystal avenue shutters:** Hold F at the control to open a permanent shortcut through this barrier. | **Refractor prism:** Hold F to activate a short damaging beam field. It also breaks enemy shields. | Faceted prism towers; Blue street inlays and optical conduits |
| umbara | **Sensor-dark hollow:** Hold F to scramble distant enemy targeting for ten seconds. | **Repulsor vent:** Hold F to launch upward. Air steering works for every character. | Bioluminescent sensor reeds; Floating violet particles and vent rings |
| ryloth | **Village shelter:** Hold F to restore vitality. The station needs time to recharge. | **Canyon gust channel:** Watch the amber warning. Strong gusts push anyone standing in the marked area. | Sandstone shelter and woven awning; Windblown dust ribbons and stone fins |
| kashyyyk | **Wroshyr lift basket:** Hold F to launch upward. Air steering works for every character. | **Sticky sap basin:** Hold F to release a slowing cloud that damages enemies. | Rope-bound timber lift; Amber sap pools and buttress growth |
| dathomir | **Nightsister focus altar:** Hold F to replenish ability energy and ammunition. | **Green-flame sanctuary:** Green fire cycles through warning and active phases. It hurts allies and enemies. | Weathered runic altar stones; Green wisps and broken ritual arches |
| ilum | **Kyber resonance chamber:** Hold F to amplify your attacks for twelve seconds. | **Fracturing ice gallery:** Watch the amber warning; the discharge slows and damages units caught inside. | Layered crystal fans; Icicle curtains and cold crystal glints |
| serenno | **Archive garden portcullis:** Hold F at the control to open a permanent shortcut through this barrier. | **Palace fountain:** Hold F to restore vitality. The station needs time to recharge. | Carved pillars and bronze gates; Tiered fountain and clipped garden urns |
| muunilinst | **Bank vault partition:** Hold F at the control to open a permanent shortcut through this barrier. | **Security lattice:** Hold F to activate a short damaging beam field. It also breaks enemy shields. | Banking reliefs and vault rings; Green security emitters and marble bases |
| saleucami | **Homestead water well:** Hold F to restore vitality. The station needs time to recharge. | **Abandoned fuel hauler:** Hold F to prime the fuel charge. Leave the warning ring before detonation. | Stone well and homestead canopy; Dented fuel drums and amber warning lamps |
| anaxes | **Loading gantry:** Hold F to release the marked cargo drop. Keep clear of the warning ring. | **Republic supply station:** Hold F to replenish ability energy and ammunition. | Braced overhead cargo track; Republic-blue equipment crates and cabling |
| skako-minor | **Pressure relief valve:** Hold F to suppress environmental discharges and cool the refinery. | **Factory decoy transmitter:** Hold F to draw hostile units toward this landmark for ten seconds. | Linked pressure vessels and steam pipes; Rotating red signal dish and warning beacons |
| mandalore | **Sundari security partition:** Hold F at the control to open a permanent shortcut through this barrier. | **Civilian shelter emitter:** Hold F for a short protective field. | Angular civic gate and bronze trim; Mandalorian diamond reliefs and blue shelter dome |
| rishi | **Outpost alarm dish:** Hold F to draw hostile units toward this landmark for ten seconds. | **Emergency battery bank:** Hold F to replenish ability energy and ammunition. | Coastal antenna and red pulse rings; Outpost generator racks and floodlights |
| kamino | **Storm-deck service bridge:** Hold F to deploy an optional crossing. Your ordinary route remains open. | **Lightning collector:** Hold F to charge the mast. Its warned discharge damages nearby droids. | Retractable white bridge and cyan edge lights; Tall induction mast and branching electrical arcs |
| cato-neimoidia | **Banking-span shortcut:** Hold F to deploy an optional crossing. Your ordinary route remains open. | **Vault security shelter:** Hold F for a short protective field. | Hanging bridge struts and gilded joints; Pale-green vault columns and shield canopy |
| mygeeto | **Freight interchange span:** Hold F to deploy an optional crossing. Your ordinary route remains open. | **Frozen cooling discharge:** Watch the amber warning; the discharge slows and damages units caught inside. | Industrial truss and frosted deck plates; Crystalline exhaust stacks and drifting ice motes |
| teth | **Monastery cross-terrace:** Hold F to deploy an optional crossing. Your ordinary route remains open. | **Sanctuary signal bell:** Hold F to draw hostile units toward this landmark for ten seconds. | Stone-and-metal suspended footbridge; Bronze monastery bell and prayer-light columns |
| mustafar | **Ore-platform service crossing:** Hold F to deploy an optional crossing. Your ordinary route remains open. | **Refinery coolant purge:** Hold F to suppress environmental discharges and cool the refinery. | Suspended ore hoppers, moving skiffs and lavafalls; Pressurised coolant towers, sparks and glowing pipe seams |

## Mustafar

Mustafar uses a suspended refinery ring above an animated lava field. Basalt cones, lavafalls, glowing process vessels, overhead ore hoppers, distant moving skiffs, coolant towers, steam motes and embers frame the route. Amber deck edges mark safe footing. The optional service crossing shortens the central loop; the coolant purge suppresses thermal vents temporarily. Lava remains fatal, including while Force shelter is active.

The Obi-Wan chapter **The last crossing** stages a blue-saber duel against fallen Anakin. Winning records the established outcome rather than killing him or changing Padmé’s aftermath. Other hero deployments on the planet are labelled simulations.

## Implementation

`map-features.js` is the design ledger. `frontlines-features.js` owns placement, interaction, warnings, cooldowns and resets. `frontlines-landmarks.js` supplies the individual models; `frontlines-volcano.js` builds Mustafar’s moving environment. New stations avoid required objective sites, colliders and overhead solid geometry. Service bridges update both terrain queries and enemy navigation.


## Native wildlife

The existing map routes and wildlife are supplemented by small, non-blocking populations:

| Map | Addition | Behavior and visual detail |
| --- | --- | --- |
| Ryloth | Blurrg herd, including a smaller calf | Broad jaws, hind legs, vestigial arms, dorsal bumps and articulated tails; grazing head motion and a bounding escape gait. |
| Naboo | Peko-peko foraging flock | Blue plumage, pale crests, long beaks and feathered wings; pecking, folded resting wings and low startled flight. |
| Kashyyyk | Wyyyschokk hatchlings | Segmented green bodies, clustered eyes, fangs and eight jointed legs; alternating skitter gait and nearby-cover escapes. |
| Felucia | Nysillin sporewing moths | Broad patterned wings, antennae and a segmented abdomen; gentle hovering and faster wingbeats when startled. |
| Rodia | Bog hopper family | Bulging eyes, inflatable throat pouch and oversized hind legs; crouching, rhythmic throat motion and springing escape hops. |
| Ilum | Frost burrower colony | Pale crystal spines, feelers and six jointed legs; low skittering movement and cautious head scans. |
| Utapau | Young varactyls | Long necks, feathered crests and tails, four independently animated legs and startled bounding across supported gantries. |

These original procedural rigs need no downloaded assets. They flee the player or battle noise, remain on safe terrain, leave objective approaches clear and add no combat targets, physical barriers or progression rewards.
