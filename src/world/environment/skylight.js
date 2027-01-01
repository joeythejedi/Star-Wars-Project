import { createNoise4D } from '../../../vendor/simplex-noise/simplex-noise.js';
import { noiseSeed } from './seeded-noise.js';
import { THREE } from '../geometry/frontlines-primitives.js';

// Camera-relative sky. Sample one seamless texture at multiple frequencies
// instead of evaluating noise per pixel or adding transparent cloud meshes.
let source;
export function cloudMap() {
  if (!source) {
    // Sample two circles in 4D so both edges wrap without a seam. Bake once,
    // then reuse the pixels across skies and particle systems.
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
export function skylight(upper, horizon, cover, solar, moon = false) {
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
      moon: { value: moon },
      drift: { value: 0 },
    },
    vertexShader: `varying vec3 d;
     void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 d;
    uniform vec3 upper,horizon;
    uniform float cover,solar,drift;
    uniform bool moon;
    uniform sampler2D noiseMap;
    float field(vec2 p){return texture2D(noiseMap,p).r;}
    void main(){
      vec3 dir=normalize(d);
      float h=max(0.,dir.y);
      vec3 sun=normalize(vec3(.45,.33,-.86));
      float a=distance(dir,sun);
      vec3 fire=vec3(1.,.56,.23)*solar;
      vec3 c=mix(upper,horizon,exp(-h*6.));
      // A moon behind the high cloud layer. Reconstruct its normal from the
      // line of sight so the limb and terminator hold up during camera pans.
      if(moon){
        vec3 center=normalize(vec3(-.47,.43,-.88));
        vec3 r=(dir-center)*5.3;
        float radius=length(r);
        float edge=smoothstep(.97,1.,radius);
        vec3 normal=normalize(r-center*sqrt(max(0.,1.-radius*radius)));
        float light=max(0.,dot(normal,normalize(vec3(.84,.16,-.48))));
        float bands=field(vec2(r.x*.03,r.y*.25+r.x*.08));
        c=mix(c,c*.69+vec3(1.,.71,.44)*(.48+bands*.32)*light,(1.-edge)*.82);
        c+=vec3(.54,.66,.75)*exp(-abs(radius-1.)*33.)*.20;
      }
      vec2 uv=dir.xz/(.13+h)*vec2(.073,.096)+vec2(drift,0.);
      float mass=field(uv)*.56+field(uv*2.93+drift)*.27+field(uv*7.31)*.12+field(uv*15.1)*.05;
      float cloud=smoothstep(.40,.70,mass)*min(1.,cover*1.5)*smoothstep(.0,.16,h);
      float rim=clamp(.6+4.*(mass-field(uv+.006*sun.xz)),0.,1.);
      vec3 vapour=mix(upper*.5,horizon*(.56+rim*.58),1.-smoothstep(.43,.69,mass));
      c=mix(c,vapour,cloud);
      c+=fire*((.70+.4*rim)*exp(-a*3.9)+2.3*exp(-a*18.))*(1.-.62*cloud);
      c+=vec3(1.,.82,.51)*solar*6.*(1.-smoothstep(.029,.033,a))*(1.-cloud*.62);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  shader.addEventListener('dispose', () => noise.dispose());
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), shader);
  if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    const start = performance.now();
    sky.onBeforeRender = () => {
      shader.uniforms.drift.value = (performance.now() - start) * 0.0000016;
    };
  }
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  sky.userData.noCombatCollision = true;
  return sky;
}
