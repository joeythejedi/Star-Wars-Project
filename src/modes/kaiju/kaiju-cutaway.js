import { THREE } from '../../world/geometry/frontlines-primitives.js';
// Foreground architecture must not hide the fighter or the warning at their feet.
// Clip only the camera-facing half of tall static scenery; floors and creature rigs stay solid.
export function installKaijuCutaway(arena, camera, player) {
  const focus = { value: new THREE.Vector3(player.x, 1.4, player.z) };
  const materials = new Set();
  arena.traverse((object) => {
    if (object.material?.isMeshStandardMaterial) materials.add(object.material);
  });
  for (const material of materials) {
    const finish = material.onBeforeCompile,
      key = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      finish.call(material, shader, renderer);
      shader.uniforms.kaijuFocus = focus;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        '#include <common>\nvarying vec3 kaijuWorld;'
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nkaijuWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nuniform vec3 kaijuFocus;\nvarying vec3 kaijuWorld;'
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `#include <alphatest_fragment>
        vec3 cameraBearing = normalize(vec3(cameraPosition.x - kaijuFocus.x, 0.0, cameraPosition.z - kaijuFocus.z));
        float foreground = dot(kaijuWorld - kaijuFocus, cameraBearing);
        if (foreground > 1.5 && kaijuWorld.y > 1.6) discard;
      `
      );
    };
    material.customProgramCacheKey = () => 'kaiju-static-cutaway-v2-' + key;
    material.needsUpdate = true;
  }
  return (target = player) => focus.value.set(target.x, 1.4, target.z);
}
