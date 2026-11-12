# Character art workflow

Open `art-studio.html` through `npm start`. The workshop previews original characters, their animation clips, three lighting arrangements and a skeleton overlay. Drag to orbit; scroll to zoom. Export a starting rig as a self-contained binary glTF (`.glb`), edit it in Blender, and import the result into the workshop to validate it before adding it to the game.

The standard workflow covers the humanoid hero rigs. Grievous retains a separate four-arm procedural rig; his workshop preview is available, but standard export and runtime replacement are intentionally unavailable for that specialised rig. Four original Blender-authored showcase models now ship for Anakin, Obi-Wan, Ahsoka and Maul. Rebuild them with `blender -b --python tools/art/build_showcase.py` (Blender 4.3), then update each manifest SHA-256. Their runtime scale is 1.22 to match existing gameplay proportions. This is stylised project art, not cinematic scans or television assets.

Each has tailored clothing, individual facial features, articulated fingers, Jaw/Eyelid joints and twelve distinct baked clips. Runtime hand-frame correction keeps real gameplay weapons attached; the existing performance, defeat, ability and F-working poses retarget by rest frames. Actual swing/reload progress owns clip time, preserving combat timing and repeated attacks. Original face amplitude/blink clocks drive imported facial joints. Instance skeletons and materials are independent; shared geometry remains owned by the bounded template cache. Close-camera fading affects only instance materials. Failed or missing imports retain the existing playable rig. No save IDs, damage values, collision volumes or controls change.

## Authoring contract

Use metres, Y up and forward toward negative Z in the exported glTF. Apply object transforms and place the feet at Y = 0. Preserve these unique bone names:

- `Root`, `Hips`, `Spine`, `Head`.
- `Shoulder_L`, `Forearm_L`, `Hand_L`, `UpperLeg_L`, `LowerLeg_L`, `Foot_L`.
- The same six limb names ending in `_R`.

Additional facial, cloth or accessory joints are allowed, up to 128 joints total. Keep proportions close to the reference character so the existing gameplay collision capsule and hand attachments remain appropriate. The broad validator accepts standing bounds of 1.6–3.4 metres; passing those bounds does not replace checking the actual hero in gameplay.

Preserve these animation names: `Idle`, `Walk`, `Run`, `Guard`, `Hit`, `Reload`, `Light1`, `Light2`, `Light3`, `Heavy`, `Jump`, `Fire`. Bake root-relative motion rather than translation across the scene; gameplay owns movement and collision. The supplied cyclic clips close their endpoints. Match attacks to the existing timing: light strikes last 0.38 seconds, heavy strikes 0.72 seconds, and the player reload lasts 1.65 seconds. The runtime blends clip changes over 0.12 seconds.

The game retains its gameplay weapon objects and attaches them to `Hand_L` and `Hand_R`. Reference weapons are named `Weapon_L` and `Weapon_R`; runtime replacement removes those exported reference meshes before attaching the gameplay weapons. Do not bake a second weapon into the body mesh. Do not include a floor, camera, light rig or contact-shadow plane in the final character asset.

Embed images and buffers in the GLB. External resource URLs are rejected. Aim for fewer than 35,000 triangles and 16 materials; the hard budgets are 80,000 triangles, 32 materials and a 12 MB file. The validator checks required joints/clips, unique joint names, finite transforms/keyframes, skin weights, joint indices, standing bounds and resource budgets.

## Add an approved model

1. Export the reference, refine it in Blender and preserve the joint/clip contract.
2. Import the GLB in the workshop. Review Idle, Run, each attack, Guard, Hit and Reload with and without the skeleton overlay. Check hands, feet and cloth through the whole motion, not only the first frame.
3. Save the approved file as `assets/models/anakin.glb` (or the appropriate hero ID).
4. Add the entry to `assets/models/manifest.json`:

   ```json
   {
     "version": 1,
     "characters": {
       "anakin": {
         "file": "assets/models/anakin.glb",
         "credit": "Artist name / original work"
       }
     }
   }
   ```

5. Record authorship, source and licence in `assets/models/CREDITS.md`.
6. Reload the game and check that hero in a real mission: attacks, double jump, guard, reload where applicable, cramped spaces, damage reactions and checkpoint retry. Restart the local server after updating `server.js` so its GLB MIME mapping is active.

An absent manifest entry keeps the original model. Invalid, missing or failed assets also retain the procedural fallback and log the reason in the browser console. The loader validates each template once, shares its geometry/materials across independently cloned skeletons, and retains at most four unused templates. Clip changes and resource cleanup remain separate from combat rules.
