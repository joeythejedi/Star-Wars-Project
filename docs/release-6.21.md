# 6.21 — The fortress archive

Darth Vader joins the 3D roster with a heavy red saber, slower combinations, frontal saber defence and an 18-metre Force choke. Choke damages visible targets in a forward cone and briefly suspends surviving ordinary ground enemies; bosses resist suspension and repeated hit stagger. His original helmet, mask, chest controls, cape and portrait are project-created procedural/vector artwork, not production assets.

Fortress Vader is a new Mustafar theatre: a narrow arrival causeway, lava beneath unsupported edges, connected courtyard decks, two security walls, three conduit sites, split citadel towers and maintenance droids. Geometry reserves objective approaches. The molten surface shares the existing Mustafar shader through `lava-material.js`. Vader has three operations and a security-boss finale across four different theatres; these are explicitly Imperial-era original encounters.

The fixed dark-side dossier now follows twelve characters once each on twelve distinct maps: Plagueis → Jango → Embo → Dooku → Grievous → Ventress → Talzin → Savage → Maul → Cad Bane → Sidious → Vader. Plagueis remains an alternate-history prologue; Jango remains pre-war, the central chapters are Clone Wars perspectives, and Vader closes the archive years later. The Republic branch and individual four-part stories remain available.

Fleet deck version 3 tracks completed characters. Migration reads the old route order before selecting unfinished entries in the new order, preserving credits, upgrades, branch lives and progress. Already completed characters are skipped, including those now later in the route. An unfinished old-route deployment can settle safely. Starting a new operation clears that branch’s completion list.

## Review performed

- Syntax check: 163 modules. Prettier and whitespace checks passed.
- Content checks confirmed nineteen heroes, 76 main chapters, 179 total chapters, twelve unique dark-route heroes/maps and four different Vader arc maps.
- Migration fixtures covered old route steps 0, 1, 2, 5, 9 and 11, plus an active old-route Ventress mission. Each remaining chapter rewarded once, preserving the Republic branch and finite-life difficulty.
- Chromium at 1366×768: loaded Vader’s portrait and four Freeplay entries, deployed, recorded a defeat and returned to the appropriate ship. Launched the assigned Vader story finale from the hub, operated all three conduits and final authorization, extracted and returned to the completed-story briefing with a single reward.
- Controlled combat review checked solid spawn, supported routes to every objective/extraction, unsupported lava, saber guard, F ability lock, choke cost/range setup, actual enemy lift/landing, boss resistance and wall occlusion. No page errors were observed.

Browser mission review used controlled enemy state and completed field-challenge flags to exercise the objective and return controllers. It was not a full manual combat playthrough or a hardware performance benchmark. These changes have not been published to GitHub Pages yet.
