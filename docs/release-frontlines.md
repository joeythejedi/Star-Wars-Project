# Frontlines expansion

The campaign now has ten playable heroes and 97 chapters. Twenty worlds use distinct playable layouts, and each has two additional landmarks with an authored visual treatment. Mustafar is the twentieth world; Plo Koon is the tenth hero.

## Playing

- Story: mode → character → difficulty → next chapter. The chapter archive and optional management systems remain behind the campaign-tools button.
- Freeplay: any character/mission/route → difficulty → deploy. It uses disposable progress and leaves the chronicle unchanged.
- Force users perform a front flip on their second jump. The visual pivot does not rotate the camera or collision body.
- Saber users can aim returned bolts and time a parry. Interaction still prevents ordinary movement and guard.
- M expands the tactical map. Gold marks objectives; cyan marks tactical landmarks.

## Map changes

The [map-by-map ledger](map-upgrades.md) lists all forty additions. Shutters open passages through collision walls, optional bridges add walkable surfaces and refresh enemy routes, and warned fields create tactical risks. Lift caps, supply points, rescue shelters, fountains, signal decoys, cargo drops, security beams and other landmarks give each route additional decisions. Retry resets temporary map state.

The visual models are authored by planet: organic growth, ritual stones, kyber galleries, palace masonry, banking machinery, civic architecture, clone-era equipment and volcanic refinery hardware. Mustafar adds animated lava, lavafalls, basalt cones, ore hoppers, distant ore skiffs, coolant vessels, warm lighting and ember effects. Its mission-card landscape is an original capture of the actual scene.

## Enemies and hero

Eight additional [enemy variants](enemy-variants.md) add interruptible command/repair casts, cloaked melee pressure, charged droideka shots, crab charges, sonic fans, thermal cutters and a counterguard duel against fallen Anakin. Appropriate variants appear in existing authored 3D chapters as well as simulator encounters.

Plo Koon has nine Wolfpack chapters, including five 3D missions, two flights, a refugee escort and recorder slicing. His mask, goggles, blue saber, portrait, 2D appearance, Force shelter, rally, shelter extension, disciplines, techniques, training and Holocron entry are integrated. The final patrol records his fixed Order 66 death. Obi-Wan's new Mustafar chapter records Anakin's survival as Darth Vader rather than changing the established aftermath.

## Review and limits

- Reviewed required routes, spawn/extraction sites, landmark access, interactions and reset state across all twenty maps and four seeds (80 layouts).
- Captured and inspected both landmarks on every map (40 scene views), with no page errors in the completed review.
- Exercised all eight new enemy constructors and behaviours, including repair/rally resolution, warned attacks, charges and sonic fire.
- Checked Plo's 2D shelter/extension, flight and slicing states, nine-chapter progression, persistent final fate and completed-chapter lock.
- Checked live 3D shelter absorption/environmental damage, Mustafar bridge deployment/reset, coolant suppression, fatal lava, story save updates and the Mustafar duel outcome.
- Syntax and formatting checks pass. The existing automated test suite was not run.

These remain original procedural game environments. The review does not replace full playthroughs of every route or hardware and difficulty balancing with players. Existing chronicles retain save format version 2 and are not reset by the expansion.

## 6.43 field locations

Frontline Assault now has six operations. Theed liberation uses royal arcades and palace courts; Ilum sanctuary relief crosses the crystal-temple approach; Gungan bubble defence follows Otoh Gunga's shield-cell causeway. Each has its own supply path, cover positions and command post. Their original three counterparts remain unchanged.

Touching the carrier no longer triggers a three-metre escort stop. If the moving carrier overlaps a player, outward/sideways movement can escape its footprint while other walls still block travel. Holding F still stops travel for repairs.
