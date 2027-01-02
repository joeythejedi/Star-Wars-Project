# Model Lab

From Home, select [Model lab](https://joeythejedi.github.io/Star-Wars-Project/model-lab.html).
The shortcut launches a single combat practice duel on Dawnwatch with Anakin against
Obi-Wan and Mace. The usual camera, attacks, abilities, movement and pause menu apply.
Press Esc to restart the duel or return to the menu. The lab has no score or unlocks.

The lab supplies three alternate GLBs to the normal actor loader for this match only.
All three have to pass the game’s model checks before the first frame. Their skeletons
and motion clips come from the existing Blender rig. MPFB supplies the head, neck,
eyes, brows, facial textures and base hairstyles. The fitted garments are specific
to this experiment. See [model credits](../assets/models/CREDITS.md).

## Rebuilding the three models

1. Use Blender 4.3 with the MPFB extension enabled. The trial used the
   [MPFB 2 source](https://github.com/makehumancommunity/mpfb2) with version 2.0.19
   in the extension manifest.
2. Extract the [CC0 MakeHuman system asset pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)
   outside the game. The directory passed to Blender should contain the skins, eyes,
   eyebrows and hair directories.
3. Run the following from the repository root.

```sh
blender -b --python-exit-code 1 -P tools/art/build_mpfb_lab.py -- /path/to/extracted/pack
```

Only the three files matching `assets/models/lab-*.glb` are exported. The regular
character manifest and the showcase GLBs stay unchanged. Blender and MPFB are
offline build tools. Players need only a WebGL 2 browser.
