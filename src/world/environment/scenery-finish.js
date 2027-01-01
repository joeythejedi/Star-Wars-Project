import { groundLight } from './ground-light.js';
import { THREE } from '../geometry/frontlines-primitives.js';
import { cloudMap } from './skylight.js';
import { tileTexture } from './surface-finish.js';

// World projection keeps panels and weathering at a consistent scale even on
// scenery merged into a single mesh with a separate UV island for each box.
export function finishScenery(root, kind) {
  if (typeof document === 'undefined') return;
  const metal = ['skyline', 'works', 'storm', 'hangar', 'orbit', 'submerged', 'depot'].includes(
    kind
  );
  const selected = new Set();
  root.traverse((o) => {
    const m = o.material;
    if (
      !o.isMesh ||
      o.isSkinnedMesh ||
      o.isInstancedMesh ||
      !m?.isMeshStandardMaterial ||
      m.transparent ||
      m.map ||
      m.vertexColors ||
      m.emissive.getHex() ||
      m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ||
      !o.geometry.attributes.normal ||
      o.userData.dynamic
    )
      return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius >= 3) selected.add(m);
  });
  if (!selected.size) return;
  const grain = cloudMap();
  const plate = metal ? tileTexture('deck', 1, 1) : null;
  let remaining = selected.size;
  for (const m of selected) {
    m.addEventListener('dispose', function release() {
      m.removeEventListener('dispose', release);
      if (!--remaining) {
        grain.dispose();
        plate?.dispose();
      }
    });
    m.customProgramCacheKey = () => 'scenery-' + (metal ? 'alloy' : 'stone');
    m.onBeforeCompile = (shader) => {
      shader.uniforms.wearMap = { value: grain };
      if (plate) shader.uniforms.panels = { value: plate };
      shader.vertexShader =
        'varying vec3 worldCoord;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        worldCoord=(modelMatrix*vec4(transformed,1.)).xyz;`
        );
      shader.fragmentShader =
        'varying vec3 worldCoord;uniform sampler2D wearMap, panels;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
          vec3 face=abs(cross(dFdx(worldCoord),dFdy(worldCoord)));
          vec2 uvWall=face.y>max(face.x,face.z)?worldCoord.xz:(face.x>face.z?worldCoord.zy:worldCoord.xy);
          float wear=texture2D(wearMap,uvWall*.012).r*.68+texture2D(wearMap,uvWall*.086).r*.32;
          float foot=smoothstep(-.25,1.4,worldCoord.y);
          diffuseColor.rgb*=(.76+.24*foot)*(.59+.78*wear);
          ${
            metal
              ? `diffuseColor.rgb*=texture2D(panels,uvWall/6.).rgb*1.22;`
              : `float strata=texture2D(wearMap,vec2(dot(worldCoord.xz,vec2(.016)),worldCoord.y*.12+wear*.17)).r;
          diffuseColor.rgb*=.62+.7*strata;`
          }`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+(wear-.5)*.58-${metal ? '.18' : '.04'},.21,1.);`
          );
    };
    if (kind === 'submerged' || kind === 'glacier' || kind === 'cavern')
      groundLight(m, kind === 'cavern' ? 'glacier' : kind);
  }
}
