# Model Lab studies

Use [Model Lab](https://joeythejedi.github.io/Star-Wars-Project/model-lab.html#droid) to evaluate the existing project rigs. Start in Compare, drag to a side view and change the build without changing the camera. Use Full view to check whether the shape still reads at combat distance. Play test opens Dawnwatch. Switch to Spar to face the selected model as a commando. These experiments leave ordinary matches and progression alone.

## Which build to use

1. **Profile** is the cheapest new version. Check the droid's head slope and the three distinct horn tips on the Reek. These features need to survive distance and motion. The droids use fewer cross sections, and skip the extra limb hardware. The Reek keeps its working jaw, two detachable side horns and a separate permanent nose horn.
2. **Detailed** adds geometry. Check the droid's neck lines, pivots and vents. On the Reek, inspect the shape of the cheeks, brow, teeth and eyelids. Switch from Side to Front while moving to catch parts that only look connected from one angle.
3. **Weathered** uses the Detailed mesh with baked vertex shading and material textures. Change the light to check where the metal catches a highlight. The hide has a separate pattern from the horn ridges. The surface pass costs setup time and texture memory.

| Visible triangles in the studio | Current | Profile | Detailed | Weathered |
| ------------------------------- | ------: | ------: | -------: | --------: |
| Battle droid                    |   2,638 |   3,294 |   10,726 |    10,726 |
| Sniper                          |   2,862 |   3,498 |   11,118 |    11,118 |
| Reek                            |  28,238 |  39,894 |   51,086 |    51,086 |

These are per-model counts from the visible geometry of the comparison viewer, including the ground contact mesh. Frame time also depends on draw calls, shadows, the map and hardware.

## Recommendations for a wider rollout

- **Infantry**. Keep the curved shell and eye positions consistent at every distance. Use Profile for groups and Detailed or Weathered near the camera. Bake the stationary shading once for each shared mesh before testing large waves. Measure the crowded case before switching normal matches over.
- **Creatures**. Start with side, front and three-quarter reference views of the project art. Mark the skull, shoulder, feet, jaw pivot and damage targets. Test the silhouette without textures and check the full stride. For close shots, sculpt a continuous body in Blender and bake the smaller folds to a normal map on a lower-density mesh. Keep the attack joints and detachable targets from the game rig.
- **Hero close-ups**. For the highest fidelity, use a hand-fitted Blender mesh built from supplied source art. Extend the project's [character art workflow](character-art.md) where necessary. Export a glTF test, compare the neutral pose and moving silhouette, then check hit reactions and attachments. This path takes the most manual work. The three current studies are procedural meshes.

## Research behind the choices

- [Sculpting, modeling and node tools in game art](https://video.blender.org/videos/watch/3aa352e5-584d-4cbd-bc54-5232cc9ff3ff) shows multiresolution modelling, repeated forms and mesh optimization. This suggested separating broad shape from the density of close-up geometry.
- [Continuing a Lie — Creatures!](https://video.blender.org/videos/watch/8fc5b377-4891-4f53-99b2-4f9dff378be4) shows creature studies and finished shots. Compare the untextured masses and the final material response in motion.
- [Building KIDDO](https://video.blender.org/videos/watch/7fd24bdd-18d2-4ccb-a0ed-23f330aaca97) shows mechanical surfacing and assembly. The droid study uses a single curved housing with separately placed joints and vents.
- [Three.js standard material](https://threejs.org/docs/pages/MeshStandardMaterial.html) documents the metalness and roughness workflow. [Khronos glTF](https://www.khronos.org/gltf/) and [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) describe the interchange path for a future hand-authored model.
