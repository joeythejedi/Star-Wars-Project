# Character model credits

Four original production GLBs (`showcase-anakin`, `showcase-obiwan`, `showcase-ahsoka`, `showcase-maul`) are built from the editable Blender source in `tools/art/build_showcase.py`. Project-authored meshes, smooth deformation weights, 29-joint facial/hand rigs and twelve motion clips were created for this game; no downloaded meshes, scans, textures or reference-rig exports were used. The source and generated files are project contributions under the repository terms. Star Wars character designs remain the property of their respective rights holders.

The workshop exports the game's original procedural geometry and baked animation as an editable starting point. Exporting does not turn that reference art into a new production model.

Add the artist, original source, licence and any required attribution here when adding an authored model. Star Wars characters and designs belong to their respective rights holders. The Three.js loader, exporter and utilities are MIT-licensed; see `vendor/three/LICENSE`.

The shared cloth weave and tailored seams in `character-surfaces.js` are original procedural art. Archive costumes and Vader's cape use a subtle woven map/bump response; Mace, Obi-Wan, Dooku and Vader have additional tailored details. These remain procedural rigs, not downloaded or newly sculpted production GLBs.

`kaiju-hatchlings.js` contains four original procedural juvenile designs: three-eyed six-legged Acklay, tentacled Rathtar, segmented K'lor'slug and membrane-winged Mynock. They use independent proportions and articulated limbs rather than adult model scale copies. No external models or textures were used.

`space-world.js` builds the original faction-painted interceptor/strike craft, evacuation shuttle and articulated blockade frigate for Starfighter Operations. Its starfield, planet texture, asteroids, bolts and bursts are generated locally from project-authored geometry and functions. No external spacecraft meshes, film images or downloaded textures were used.

The Starfighter expansion’s Delta-7, Eta-2, Y-wing, Vulture, Hyena and Belbullab shapes and Lucrehulk, Venator and Providence silhouettes are original stylised project geometry in `space-expanded-art.js`. Orbital relays, cargo transports, relief stations, escape pods, buzz-droid shapes and power effects are original geometry in `space-mission-art.js`. Orbital textures are generated locally. No downloaded spacecraft meshes or film images were used; Star Wars designs remain owned by their respective rights holders.

## MPFB trial

The three `lab-*.glb` files adapt this project's existing rig and character designs.
They include derived head and neck geometry from the [MPFB base mesh and targets](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.ASSETS.md)
and fitted eyes, brows, hair and textures from the [MakeHuman system assets CC0 pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html).
These core assets are [CC0](https://static.makehumancommunity.org/about/license.html).
The MPFB add-on runs in Blender during export. Its code is not distributed with the game.
Trial source and [build instructions](../../docs/model-lab-studies.md) are included.
