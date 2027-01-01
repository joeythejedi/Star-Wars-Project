import { groundLight } from './ground-light.js';
import { landscape } from './landscape.js';
import { THREE, material } from '../geometry/frontlines-primitives.js';
import { surfaceFinish } from './surface-finish.js';
import { cloudMap } from './skylight.js';

// Tile the surface scan at walking scale. Break the repetition with larger
// patches of dust, worn traffic lanes and damp metal using the original UVs.
export function battleSurface(planet, width, depth) {
  const depot = planet.theme === 'spice-depot';
  const style =
    planet.biome === 'ice'
      ? 'snow'
      : ['desert', 'badlands', 'tropical'].includes(planet.biome)
        ? 'gravel'
        : ['marsh', 'forest', 'jungle', 'grassland', 'fungal', 'garden', 'darkwood'].includes(
              planet.biome
            )
          ? 'moss'
          : ['volcanic', 'monastery', 'cave', 'lava', 'mesa'].includes(planet.biome)
            ? 'rock'
            : 'deck';
  const deck = style === 'deck';
  const finish = material(depot ? '#6d757b' : planet.ground, { metalness: deck ? 0.42 : 0 });
  surfaceFinish(finish, style, width / (deck ? 6 : 4), depth / (deck ? 6 : 4));
  if (!finish.map) return finish;
  if (depot) finish.roughness = 0.61;
  const noise = cloudMap();
  finish.addEventListener('dispose', () => noise.dispose());
  finish.defines = { USE_UV: 1 };
  finish.customProgramCacheKey = () => 'weathered-' + style + '-' + depot;
  finish.onBeforeCompile = (shader) => {
    shader.uniforms.weather = { value: noise };
    shader.uniforms.span = { value: new THREE.Vector2(width, depth) };
    shader.fragmentShader =
      'uniform sampler2D weather; uniform vec2 span;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        vec2 meters=(vUv-.5)*span;
        float patchiness=texture2D(weather,meters*.005).r*.6+texture2D(weather,meters*.027).r*.4;
        diffuseColor.rgb*=.46+.83*patchiness;
        ${
          depot
            ? `
          float lane=abs(meters.x);
          float tracks=min(abs(lane-1.7),abs(lane-5.));
          diffuseColor.rgb*=.66+.34*smoothstep(.0,.67,tracks);
          float paint=1.-smoothstep(.063,.105,abs(lane-6.));
          paint+=step(.66,fract(meters.y*.25))*(1.-smoothstep(.08,.13,abs(lane-5.7)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.45,.12),paint*smoothstep(.14,.62,patchiness));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.18,.06),smoothstep(.54,.96,patchiness)*.68);
        `
            : ''
        }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+(patchiness-.48)*.68,.24,1.);`
        );
  };
  return groundLight(finish, landscape(planet).kind);
}

// One draw for soft grounding under stationary cover, including when shadow
// maps are switched off. Never include these quads in camera or weapon tests.
export function coverShadows(scene, covers) {
  if (!covers.length) return;
  const shade = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
      void main(){vec2 q=max(abs(v)-.46,vec2(0.));gl_FragColor=vec4(.005,.009,.012,.66*(1.-smoothstep(.0,.54,length(q))));
      #include <colorspace_fragment>
      }`,
  });
  const plane = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
  const shadows = new THREE.InstancedMesh(plane, shade, covers.length);
  covers.forEach(([x, z, w, d], i) =>
    shadows.setMatrixAt(
      i,
      new THREE.Matrix4().makeScale(w * 1.63, 1, d * 1.63).setPosition(x, 0.022, z)
    )
  );
  shadows.userData.noCameraCollision = shadows.userData.noCombatCollision = true;
  scene.add(shadows);
}
