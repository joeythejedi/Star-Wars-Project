# Arena graphics and performance plan

## Implemented changes

- The wave countdown prepares the next giant off stage in two idle callbacks. A small offscreen render uploads the rig and warms the shader programs. Restart and round cleanup release unused rigs. If preparation is missed, spawning still works.
- Indexed rigid and skinned meshes preserve shared vertices. Instanced geometry stays separate during batching. Character surfaces share texture uploads, and stationary cover uses a single draw for soft contact shade.
- The outdoor light probe samples the local sky and ground. It updates when the map loads. It cannot reflect moving characters. Sky movement, terrain detail, the Kessel refinery and the stadium surround use local assets and procedural geometry.
- Weapon impacts use two bounded particle buffers. Sparks follow gravity, fire fades into rising smoke and the effect clock follows play. Character weight shifts, braking, landings and recoil affect the pose while the collision root stays fixed.
- High uses edge-directed antialiasing, a highlight threshold for bloom, split-tone grading and an adaptive offscreen resolution. Scale ranges from 70 to 100 percent of the capped render size. Ground shadows shrink during sustained overload. The UI and saved preset stay unchanged. Film Creator uses a fixed scale for capture.

## Measuring a run

Add `renderStats=1` to the gameplay URL and open the browser console. Every 120 visible frame intervals, **Render stats** reports median, 95th percentile and worst interval in milliseconds, internal render size and recent draw, triangle and texture counts. This is local diagnostic output. The game sends no telemetry. Run the same route and quality preset on each device.

These fixed-resolution review captures compared commit `9dbcdfe` with the updated scene. The camera looked down the lane at four droids, then a Gorog arrived. Counts include shadows and post-processing on High at 480 × 270. The screenshots used 960 × 540.

| Scene | Draw calls before → after | Triangles before → after | Textures before → after |
| --- | ---: | ---: | ---: |
| Kessel | 299 → 219 | 77,656 → 83,006 | 29 → 18 |
| Kessel with Gorog | 355 → 275 | 149,872 → 118,804 | 31 → 20 |
| Geonosis | 263 → 226 | 100,596 → 77,520 | 32 → 20 |
| Geonosis with Gorog | 319 → 282 | 172,812 → 113,318 | 34 → 22 |

The Kessel run in Chromium with SwiftShader took 187 ms to construct a cold giant and 14 ms to activate a prepared one. Preparation cost another 348 ms during countdown. The first visible frame took 1,218 ms before and 1,233 ms after, with GPU completion forced by a pixel readback. Median steady frame time in a five-frame High sample rose from 386 to 628 ms. Software rendering varied substantially between runs. Hardware frame rates and the 50 ms spawn target remain unverified. Four consecutive spawn and cleanup cycles returned to the same 102 geometries and 12 textures in the browser lifecycle check.

## Hardware follow-up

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
