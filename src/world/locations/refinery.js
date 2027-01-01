import { THREE, material } from '../geometry/frontlines-primitives.js';
import { cloudMap } from '../environment/skylight.js';
import { noiseSeed } from '../environment/seeded-noise.js';

// The skyline, ductwork and bridge all sit beyond the rail apron. Reuse the
// existing batches for the larger beams and break up silhouettes with vents.
export function dressRefinery(root, steel, lamps, paint, animations) {
  const pipes = [],
    windows = [],
    stacks = [],
    random = noiseSeed(374);
  for (const side of [-1, 1]) {
    if (side === 1)
      for (const y of [13, 18, 25.8]) {
        steel.push([0, y, -52, 29, 1, 3.6]);
        for (let x = -12; x <= 12; x += 3) steel.push([x, y - 0.8, -51, 1.3, 2, 2]);
      }
    for (let i = 0; i < 5; i++) {
      const x = side * (1.6 + i * 2.65);
      steel.push([x, 22, -52.5, 2, 6, 0.7]);
      for (const y of [15, 16, 22]) windows.push([x, y, -51.7, 1.65, 0.36, 0.3]);
      if (i > 2) pipes.push([x, 7, -50.8, 0.58, 14]);
    }
    for (const x of [6, 14, 22, 30]) {
      steel.push([x * side, 10, -51, 6.5, 0.55, 6]);
      for (let j = 0; j < 5; j++) steel.push([x * side, 3 + j * 0.72, -48, 5, 0.26, 0.36]);
      for (const dx of [-2.5, 2.5]) pipes.push([x * side + dx, 5, -47.8, 0.24, 10]);
    }
    for (const z of [-35, -12, 11, 34]) {
      const x = side * 60;
      for (const y of [3, 14, 19.7]) pipes.push([x, y, z, 4.39, 0.75]);
      for (const offset of [-2, 0, 2]) pipes.push([x - side * 4, 10, z + offset, 0.4, 20]);
      windows.push([x - side * 4.55, 16, z, 0.3, 0.45, 4]);
    }
    for (let i = 0; i < 9; i++) {
      const x = side * (9 + i * 9),
        z = -65 - random() * 19;
      const h = 12 + random() * 24,
        r = 1.3 + random() * 2.3;
      pipes.push(
        [x, h * 0.5, z, r, h],
        [x, h - 1, z, r * 1.18, 1],
        [x, h * 0.58, z, r * 1.12, 1.1]
      );
      steel.push([x, h * 0.3, z, 10, h * 0.6, 10]);
      for (let k = 0; k < 3; k++) lamps.push([x + (k - 1) * 2, h * 0.5, z + 5, 0.9, 0.38, 0.4]);
      if (i % 3 === 1) {
        pipes.push([x, h + 3, z, 0.84, 6]);
        stacks.push([x, h + 6, z]);
        lamps.push([x, h + 5, z + 1, 0.6, 0.4, 0.5]);
      }
    }
    for (const z of [-30, -5, 20]) {
      steel.push([side * 40, 15, z, 9, 0.27, 2.2], [side * 49, 17, z, 1.7, 6, 1.8]);
      for (let j = 0; j < 8; j++) steel.push([side * (36 + j), 15.6, z + 1, 0.08, 1.2, 0.1]);
      steel.push([side * 39.5, 16.2, z + 1, 7.3, 0.11, 0.1]);
    }
    // Recessed edge markers and maintenance markings at deck level.
    for (let z = -39; z <= 33; z += 6) {
      steel.push([side * 16, 0.03, z, 0.54, 0.03, 5.8]);
      windows.push([side * 16, 0.062, z, 0.18, 0.025, 1.15]);
      paint.push([side * 17, 0.036, z, 0.55, 0.024, 0.12]);
    }
  }
  for (let i = 0; i < 9; i++) steel.push([0, 1.1 + i * 1.25, -52.32, 16, 0.94, 0.42]);
  for (let x = -34; x <= 34; x += 4) {
    steel.push([x, 11, -49, 0.3, 1.75, 0.32]);
    if (x % 8 === 2) windows.push([x, 10.3, -48, 0.75, 0.28, 0.2]);
  }
  steel.push([0, 11.8, -49, 70, 0.18, 0.25], [0, 10.1, -49, 70, 0.4, 2.3]);
  const pipeBatch = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 10),
    material('#805f48', { metalness: 0.61, roughness: 0.45 }),
    pipes.length
  );
  pipes.forEach(([x, y, z, r, h], i) =>
    pipeBatch.setMatrixAt(i, new THREE.Matrix4().makeScale(r, h, r).setPosition(x, y, z))
  );
  const lit = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#70d8ff').multiplyScalar(3.2),
    }),
    windows.length
  );
  windows.forEach(([x, y, z, w, h, d], i) =>
    lit.setMatrixAt(i, new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z))
  );
  root.add(pipeBatch, lit);
  const smoke = cloudMap();
  const plumes = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { noiseMap: { value: smoke }, clock: { value: 0 } },
      vertexShader: `varying vec2 v;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        v=uv;
        p.xy+=vec2(position.x*19.+uv.y*6.,uv.y*29.);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `uniform sampler2D noiseMap;uniform float clock;varying vec2 v;
      void main(){
        vec2 uv=v*vec2(.14,.21)-vec2(clock*.004,clock*.026);
        float n=texture2D(noiseMap,uv).r*.7+texture2D(noiseMap,uv*2.64).r*.3;
        float gap=abs(v.x-.5+(n-.5)*v.y*.65);
        float density=(1.-smoothstep(.0,.06+v.y*.48,gap))*(1.-v.y)*smoothstep(.08,.63,n);
        gl_FragColor=vec4(mix(vec3(.12,.09,.10),vec3(.63,.42,.29),n),density*.82);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    stacks.length
  );
  stacks.forEach(([x, y, z], i) =>
    plumes.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z))
  );
  plumes.frustumCulled = false;
  plumes.material.addEventListener('dispose', () => smoke.dispose());
  root.add(plumes);
  if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    animations.push({ kind: 'plumes', root: plumes });
}
