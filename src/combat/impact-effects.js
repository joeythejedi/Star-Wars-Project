import { THREE } from '../world/geometry/frontlines-primitives.js';
import { cloudMap } from '../world/environment/skylight.js';
import { noiseSeed } from '../world/environment/seeded-noise.js';

// All motion uses simulation time so pause, slow motion and retries stay in sync.
// origin.w is birth time, flight.w is lifetime, tint.w is diameter in metres.
const vertexShader = `
attribute vec4 origin,flight,tint;
attribute float kind;
uniform float clock;
varying vec3 hue;
varying vec2 v;
varying float age,mode,seed;
void main(){
  float t=clock-origin.w;
  age=t/max(.001,flight.w);
  if(t<0. || age>=1. || flight.w<=0.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  seed=fract(float(gl_InstanceID)*.618);
  mode=kind;
  v=uv*2.-1.;
  hue=tint.rgb;
  vec3 center=origin.xyz;
  float size=tint.w;
  vec2 corner=position.xy;
  if(kind==1.){
    // Orient the hot trail along screen velocity, including the falling arc.
    center+=flight.xyz*t/(1.+t*.68);
    center.y-=7.*t*t;
    vec3 velocity=flight.xyz/pow(1.+t*.68,2.)-vec3(0.,14.*t,0.);
    vec2 projected=(mat3(viewMatrix)*velocity).xy;
    vec2 axis=normalize(projected+vec2(.0001));
    float lengthAlong=max(size,length(projected)*.048);
    corner=axis*(corner.x*lengthAlong)+vec2(-axis.y,axis.x)*corner.y*size;
  }else if(kind==4.){
    vec2 offset=position.xy*size*(.15+sqrt(age));
    center.xz+=vec2(offset.x,-offset.y);
    center.y+=.08;
    corner=vec2(0.);
  }else{
    center+=flight.xyz*t;
    size*=kind==2. ? .45+1.24*age : .56+sqrt(age);
    corner*=size;
  }
  vec4 eye=viewMatrix*vec4(center,1.);
  eye.xy+=corner;
  gl_Position=projectionMatrix*eye;
}`;
const fragmentShader = `
uniform sampler2D turbulence;
varying vec3 hue;
varying vec2 v;
varying float age,mode,seed;
void main(){
  float r=length(v);
  float fade=1.-age;
  vec3 c=hue;
  float alpha;
  if(mode==1.) {
    alpha=(1.-smoothstep(.12,1.,r))*fade;
    c*=4.+5.*fade;
  }else if(mode==4.) {
    float pulse=1.-smoothstep(.01,.12,abs(r-.79));
    alpha=(pulse*.68+(1.-smoothstep(.12,.98,r))*.95)*fade*fade;
    c*=2.1;
  }else if(mode==0.) {
    float core=exp(-r*r*21.);
    alpha=(1.-smoothstep(.05,1.,r))*fade*fade;
    c=(c+core*.76)*(.72+core*9.);
  }else{
    vec2 uv=v*.086+vec2(seed,seed-age*.084);
    float n=texture2D(turbulence,uv).r*.63+texture2D(turbulence,uv*2.9).r*.37;
    float body=(1.-smoothstep(.08,.98,r+.45*(.48-n)))*smoothstep(.05,.68,n);
    if(mode==2.){
      alpha=body*fade*.93*smoothstep(0.,.09,age);
      c*=.46+n+.2*v.y;
    }else{
      alpha=body*fade*.64;
      c=mix(vec3(1.,.046,.002),vec3(1.,.55,.085),smoothstep(.45,.99,n+.3*fade-.26*r))*(1.+3.4*fade);
    }
  }
  gl_FragColor=vec4(c,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// One fixed ring for translucent smoke and one for additive light. No new
// scene objects, draw calls or textures when several grenades go off together.
function layer(scene, uniforms, capacity, smoke) {
  const base = new THREE.PlaneGeometry();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(base.index);
  for (const key of ['position', 'uv']) geometry.setAttribute(key, base.attributes[key]);
  for (const key of ['origin', 'flight', 'tint', 'kind']) {
    const n = key === 'kind' ? 1 : 4;
    geometry.setAttribute(
      key,
      new THREE.InstancedBufferAttribute(new Float32Array(capacity * n), n).setUsage(
        THREE.DynamicDrawUsage
      )
    );
  }
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const root = new THREE.Mesh(geometry, mat);
  root.userData.noCombatCollision = root.userData.noCameraCollision = true;
  root.frustumCulled = false;
  root.renderOrder = smoke ? 11 : 12;
  root.visible = false;
  scene.add(root);
  const { origin, flight, tint, kind } = geometry.attributes;
  let cursor = 0,
    until = 0;
  geometry.instanceCount = 0;
  return {
    put(p, mode, color, size, life, x = 0, y = 0, z = 0, delay = 0) {
      const i = cursor,
        birth = uniforms.clock.value + delay;
      origin.setXYZW(i, p.x, p.y, p.z, birth);
      flight.setXYZW(i, x, y, z, life);
      tint.setXYZW(i, color.r, color.g, color.b, size);
      kind.setX(i, mode);
      origin.needsUpdate = flight.needsUpdate = tint.needsUpdate = kind.needsUpdate = true;
      cursor = (cursor + 1) % capacity;
      geometry.instanceCount = Math.min(capacity, geometry.instanceCount + 1);
      until = Math.max(until, birth + life);
      root.visible = true;
    },
    step() {
      if (uniforms.clock.value >= until) this.reset();
    },
    reset() {
      root.visible = false;
      cursor = geometry.instanceCount = until = 0;
    },
    dispose() {
      root.removeFromParent();
      geometry.dispose();
      mat.dispose();
    },
  };
}
export function createImpactEffects(scene) {
  const uniforms = { clock: { value: 0 }, turbulence: { value: cloudMap() } };
  const glow = layer(scene, uniforms, 384, false),
    smoke = layer(scene, uniforms, 64, true);
  const random = noiseSeed(167),
    tint = new THREE.Color(),
    hot = new THREE.Color('#ff9d38'),
    soot = new THREE.Color('#645548');
  function sparks(point, count, speed, direction) {
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2,
        s = speed * (0.22 + random());
      glow.put(
        point,
        1,
        hot,
        0.041 + s * 0.003,
        0.21 + random() * 0.46,
        Math.sin(angle) * s - (direction?.x || 0) * speed * 0.51,
        s * (random() * 1.08 + 0.08),
        Math.cos(angle) * s - (direction?.z || 0) * speed * 0.51
      );
    }
  }
  return {
    muzzle(point, color) {
      glow.put(point, 0, tint.set(color), 0.57, 0.105);
    },
    hit(point, color, direction) {
      glow.put(point, 0, tint.set(color), 0.94, 0.17);
      sparks(point, 9, 4.6, direction);
      smoke.put(point, 2, soot, 1.15, 0.72, 0.28, 0.89, 0);
    },
    blast(point, scale = 1) {
      glow.put(point, 0, hot, 6 * scale, 0.35, 0, 2, 0);
      glow.put(point, 4, hot, 10 * scale, 0.51);
      sparks(point, 54, 14 * scale);
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.4,
          speed = (0.7 + random() * 3) * scale;
        const x = Math.cos(angle) * speed,
          z = Math.sin(angle) * speed;
        glow.put(
          point,
          3,
          hot,
          (2.3 + random() * 1.55) * scale,
          0.36 + random() * 0.37,
          x,
          1 + random() * 3,
          z,
          i * 0.009
        );
        if (i % 2 === 0)
          smoke.put(
            point,
            2,
            soot,
            4.2 * scale,
            1.4 + random(),
            x * 0.32 + 0.58,
            1 + random() * 1.8,
            z * 0.32,
            0.05
          );
      }
    },
    update(dt) {
      uniforms.clock.value += dt;
      glow.step();
      smoke.step();
    },
    reset() {
      uniforms.clock.value = 0;
      glow.reset();
      smoke.reset();
    },
    dispose() {
      glow.dispose();
      smoke.dispose();
      uniforms.turbulence.value.dispose();
    },
  };
}
