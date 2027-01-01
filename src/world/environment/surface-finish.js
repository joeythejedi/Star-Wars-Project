import { terrainScan } from './terrain-scans.js';
import { THREE } from '../geometry/frontlines-primitives.js';

// Cache only the source pixels. Each world owns its sampler, scale and disposal.
const tiles = new Map();
function makeTile(style) {
  const canvas = document.createElement('canvas');
  const n = (canvas.width = canvas.height = 256);
  const ctx = canvas.getContext('2d');
  let seed = 3193;
  const sample = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const deck = style === 'deck';
  const pixels = ctx.createImageData(n, n);
  const heights = new Float32Array(n * n);
  // Periodic value noise gives the same slope on the edges of adjoining tiles.
  for (let cells = 4; cells <= 128; cells *= 2) {
    const field = Float32Array.from({ length: cells * cells }, () => sample() - 0.5);
    const strength = (deck ? 15 : 65) * Math.pow(4 / cells, 0.52);
    for (let y = 0, k = 0; y < n; y++) {
      const v = (y * cells) / n,
        j = Math.floor(v),
        f = (v - j) ** 2 * (3 - 2 * (v - j));
      const a = j * cells,
        b = ((j + 1) % cells) * cells;
      for (let x = 0; x < n; x++, k++) {
        const u = (x * cells) / n,
          i = Math.floor(u),
          l = (i + 1) % cells,
          t = (u - i) ** 2 * (3 - 2 * (u - i));
        heights[k] +=
          strength *
          ((1 - f) * (field[a + i] * (1 - t) + field[a + l] * t) +
            f * (field[b + i] * (1 - t) + field[b + l] * t));
      }
    }
  }
  for (let k = 0; k < heights.length; k++) {
    const grain = (sample() - 0.5) * (deck ? 13 : 36);
    const luminance = 211 + heights[k] + grain;
    pixels.data.fill(luminance, 4 * k, 4 * k + 3);
    pixels.data[4 * k + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  if (deck) {
    // Countersunk fasteners, inset inspection covers and slotted vents.
    for (const [x, y, w, h] of [
      [0, 0, 156, 128],
      [156, 0, 100, 128],
      [0, 128, 100, 128],
      [100, 128, 156, 128],
    ]) {
      ctx.strokeStyle = '#25272b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.strokeStyle = '#fbfcfd';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.strokeStyle = '#868890';
      ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
      ctx.fillStyle = '#45464c';
      for (const dx of [6, w - 7]) for (const dy of [6, h - 7]) ctx.fillRect(x + dx, y + dy, 2, 2);
      if (w > 100) {
        ctx.strokeRect(x + 19, y + 29, 63, 70);
        for (let i = 0; i < 10; i++) ctx.fillRect(x + 25, y + 35 + i * 6, 50, 3);
        for (let i = 0; i < 3; i++) ctx.fillRect(x + 108 + i * 8, y + 19, 4, 12);
      }
    }
  } else {
    for (let i = 0; i < 1450; i++) {
      ctx.fillStyle = i % 2 ? '#27221933' : '#fff8d944';
      const x = sample() * n,
        y = sample() * n;
      ctx.fillRect(x, y, sample() * 3, 1 + sample());
    }
  }
  return canvas;
}
export function tileTexture(style, width, depth) {
  const tileStyle = style === 'deck' ? style : 'rock';
  if (!tiles.has(tileStyle)) tiles.set(tileStyle, new THREE.CanvasTexture(makeTile(tileStyle)));
  const tex = tiles.get(tileStyle).clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(width, depth);
  tex.anisotropy = 4;
  return tex;
}
export function surfaceFinish(material, style, width, depth) {
  if (typeof document === 'undefined') return material;
  const tex = tileTexture(style, width, depth);
  material.map = tex;
  material.bumpMap = tex;
  material.bumpScale = style === 'deck' ? 0.026 : 0.082;
  material.roughness = style === 'deck' ? 0.49 : 0.91;
  return terrainScan(material, style === 'rock' ? 'stone' : style, width, depth);
}

// A grazing-angle scattering layer. No extra render target or blur pass.
export function planetLimb(scene, planet, color) {
  const layer = new THREE.Mesh(
    planet.geometry,
    new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(color) } },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec3 n;varying vec3 view;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       n=normalMatrix*normal; view=-p.xyz; gl_Position=projectionMatrix*p;
     }`,
      fragmentShader: `uniform vec3 tint;varying vec3 n;varying vec3 view;
     void main(){
       float edge=1.-clamp(dot(normalize(n),normalize(view)),0.,1.);
       float density=pow(edge,4.)*(1.-smoothstep(.87,1.,edge));
       gl_FragColor=vec4(tint,density*1.35);
       #include <colorspace_fragment>
     }`,
    })
  );
  layer.position.copy(planet.position);
  layer.scale.copy(planet.scale).multiplyScalar(1.025);
  scene.add(layer);
}
