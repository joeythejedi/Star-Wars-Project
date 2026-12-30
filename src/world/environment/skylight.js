import { createNoise4D } from '../../../vendor/simplex-noise/simplex-noise.js';
import { noiseSeed } from './seeded-noise.js';
import { THREE } from '../geometry/frontlines-primitives.js';

// Camera-relative sky. Sample one seamless cloud texture at three frequencies
// instead of evaluating noise per pixel or adding transparent cloud meshes.
let source;
function cloudMap() {
  if (!source) {
    // Sample two circles in 4D so both edges wrap without a seam. Bake once,
    // keeping the same texture size and three shader samples on every frame.
    const noise4D = createNoise4D(noiseSeed(8511));
    const ring = Array.from({ length: 128 }, (_, i) => {
      const angle = (i * Math.PI) / 64;
      return [Math.cos(angle) * 6.5, Math.sin(angle) * 6.5];
    });
    source = new Uint8Array(128 * 128);
    let i = 0;
    for (const [u, v] of ring)
      for (const [x, y] of ring) {
        const density = 0.5 + 0.92 * noise4D(x, y, u, v);
        source[i++] = Math.round(Math.min(1, Math.max(0, density)) * 255);
      }
  }
  const noise = new THREE.DataTexture(source, 128, 128, THREE.RedFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}
export function skylight(upper, horizon, cover, solar) {
  const noise = cloudMap();
  const shader = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      upper: { value: upper },
      horizon: { value: horizon },
      cover: { value: cover },
      noiseMap: { value: noise },
      solar: { value: solar },
    },
    vertexShader: `varying vec3 d;
     void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 d;uniform vec3 upper,horizon;uniform float cover,solar;uniform sampler2D noiseMap;
    void main(){
      vec3 dir=normalize(d);
      float h=max(0.,dir.y);
      vec2 uv=dir.xz/(.2+h)*vec2(.065,.098);
      float clouds=texture2D(noiseMap,uv).r*.56+texture2D(noiseMap,uv*2.93).r*.28+texture2D(noiseMap,uv*7.31).r*.16;
      float a=distance(dir,normalize(vec3(.45,.24,-.86)));
      vec3 c=mix(horizon,upper,smoothstep(0.,.72,pow(h,.7)));
      c=mix(c,horizon*1.36,smoothstep(.39,.72,clouds)*cover*smoothstep(.0,.12,h));
      c+=vec3(1.,.74,.39)*solar*(.56*exp(-a*4.)+.83*exp(-a*20.)+1.8*(1.-smoothstep(.038,.04,a)));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  shader.addEventListener('dispose', () => noise.dispose());
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), shader);
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  sky.userData.noCombatCollision = true;
  return sky;
}
