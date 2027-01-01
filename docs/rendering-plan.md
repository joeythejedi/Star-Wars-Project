# Arena graphics and performance plan

The first benchmark is the same run on Kessel, captured once at Balanced and once at High. Use a fixed camera route, the same wave, and a forced Gorog spawn in a local review build. Repeat on Geonosis and a busy Frontline Assault map before rolling changes out. Capture the actual WebGL device, resolution and browser with each result.

## 1. Measure a busy minute

Record the first spawn separately from repeated spawns. Log frame intervals, the slowest frame, 95th percentile frame time, JavaScript time spent building the rig, draw calls, triangles and live textures. Use a browser performance trace to separate shader compilation, texture uploads, simulation and scene drawing. Repeat over three runs and compare medians. Headless software rendering can test correctness but cannot predict a player's frame rate.

Aim for a 16.7 ms frame budget on a 60 Hz desktop and 33.3 ms on lower-power hardware. Target no spawn frame over 50 ms on the reference desktop after loading. Count geometry and textures again after a retry to catch leaks.

## 2. Address the measured bottleneck

- **Spawn spikes.** The wave director already knows the incoming giant. Build its textures during countdown and precompile its materials before the warning ends if compilation dominates. Keep at most the next rig and release it on restart.
- **Many draw calls.** Batch repeated stationary scenery by material. Preserve separate collision data. Simplify distant armour, teeth and particles while preserving silhouettes, attack warnings and hitboxes.
- **High pixel cost.** Scale the offscreen scene and bloom buffers in small steps during sustained slow frames. Keep the HUD at native resolution. Recover quality gradually and leave the player's saved preset alone.
- **CPU pressure.** Profile visibility rays and navigation field rebuilds before caching. Invalidate affected entries when cover changes. Keep combat and movement on the same simulation clock.

## 3. Use Kessel as the visual benchmark

Match the camera, weather and exposure for before/after shots. Give rails, stone and painted metal distinct roughness and normal detail. Add local wear along wheel paths, grime beneath machinery and warm lighting at the mine entrance. Use low-cost dust layers to separate the skyline from the playable floor. Keep enemy silhouettes readable against both.

The current renderer already has environment lighting, contact shading and a bloom pass. Tune those first. Test shadow stability during a camera pan. Add antialiasing on High if thin rails shimmer. Only trial temporal accumulation after measuring the cost of motion vectors and checking trails behind fast weapons. Keep motion blur optional.

## 4. Roll out by environment

Compare the pilot against the original using identical captures and frame-time measurements. Promote improvements to shared materials, then test one forest, ice field, interior and volcanic arena. Regenerate affected map previews. Check visual quality on mobile and desktop, including reduced motion, before enabling new effects by default.
