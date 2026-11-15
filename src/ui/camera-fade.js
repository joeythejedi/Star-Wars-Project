import { THREE } from '../world/geometry/frontlines-primitives.js';
export function cameraVisibility(distance) {
  return Math.max(0, Math.min(1, (distance - 0.8) / 2.4));
}
// Screen-door fading keeps the depth buffer and ordinary material sorting intact.
export function createCameraFade() {
  let owner = null;
  const materials = new Map(),
    visibility = { value: 1 },
    focus = new THREE.Vector3();
  function clear() {
    for (const [material, saved] of materials) {
      material.onBeforeCompile = saved.compile;
      material.customProgramCacheKey = saved.cache;
      material.needsUpdate = true;
    }
    materials.clear();
    owner = null;
    visibility.value = 1;
  }
  return {
    update(actor, camera, dt) {
      if (owner !== actor.root) {
        clear();
        owner = actor.root;
      }
      actor.root.traverse((o) => {
        // Templates share geometry; only instance-owned materials may receive fade shaders.
        if (!o.isMesh || (o.userData.sharedArt && !o.userData.instanceMaterial)) return;
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
          if (
            !material ||
            material.transparent ||
            materials.has(material) ||
            !material.isMeshStandardMaterial
          )
            continue;
          const compile = material.onBeforeCompile,
            cache = material.customProgramCacheKey,
            key = cache.call(material);
          materials.set(material, { compile, cache });
          material.onBeforeCompile = function (shader, ...rest) {
            compile.call(this, shader, ...rest);
            shader.uniforms.playerVisibility = visibility;
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <common>',
              '#include <common>\nuniform float playerVisibility;'
            );
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <dithering_fragment>',
              `#include <dithering_fragment>
              vec2 fadeLow=mod(floor(gl_FragCoord.xy),2.0);
              vec2 fadeHigh=mod(floor(gl_FragCoord.xy/2.0),2.0);
              float fadeA=fadeLow.x*2.0+fadeLow.y*3.0-fadeLow.x*fadeLow.y*4.0;
              float fadeB=fadeHigh.x*2.0+fadeHigh.y*3.0-fadeHigh.x*fadeHigh.y*4.0;
              if((fadeA*4.0+fadeB+0.5)/16.0>playerVisibility)discard;`
            );
          };
          material.customProgramCacheKey = () => key + '|camera-fade-v1';
          material.needsUpdate = true;
        }
      });
      focus.copy(actor.root.position);
      focus.y += actor.kind === 'yoda' ? 1.05 : 1.45;
      const target = cameraVisibility(camera.position.distanceTo(focus));
      visibility.value += (target - visibility.value) * (1 - Math.exp(-Math.max(0, dt) * 16));
    },
    get visibility() {
      return visibility.value;
    },
    dispose: clear,
  };
}
