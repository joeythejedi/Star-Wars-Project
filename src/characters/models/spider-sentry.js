import { THREE, mesh, box, material } from '../../world/geometry/frontlines-primitives.js';
import { rod, ellipsoid } from './frontlines-models.js';
import { plate } from './sculpted-forms.js';

// Unwrap the plating around the hull. The same height field shades the
// recessed seams, fasteners and vents without adding a mesh per rivet.
let hullMap;
function plating() {
  if (hullMap) return hullMap.clone();
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const field = ctx.createImageData(1024, 512);
  let seed = 43;
  for (let i = 0; i < field.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = 216 + (seed % 29);
    field.data[i] = field.data[i + 1] = field.data[i + 2] = v;
    field.data[i + 3] = 255;
  }
  ctx.putImageData(field, 0, 0);
  for (const y of [70, 194, 233, 294, 359, 432]) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, y, 1024, 4);
    ctx.fillStyle = '#565656';
    ctx.fillRect(0, y, 1024, 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 128 - 64;
    for (const off of [0, 1024]) {
      const left = x + off;
      ctx.fillStyle = '#646464';
      ctx.fillRect(left, 71, 2, 123);
      ctx.fillRect(left + 32, 294, 2, 138);
      ctx.fillStyle = '#fefefe';
      ctx.fillRect(left + 2, 72, 2, 120);
      for (const y of [86, 180, 211, 318]) {
        ctx.fillStyle = '#595959';
        ctx.beginPath();
        ctx.arc(left + 10, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eeeeee';
        ctx.fillRect(left + 9, y - 2, 2, 2);
      }
      if (i % 2 === 0) {
        for (let j = 0; j < 10; j++) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(left + 24 + j * 8, 208, 5, 14);
          ctx.fillStyle = '#434343';
          ctx.fillRect(left + 24 + j * 8, 206, 5, 14);
        }
      }
    }
  }
  hullMap = new THREE.CanvasTexture(canvas);
  hullMap.colorSpace = THREE.SRGBColorSpace;
  hullMap.wrapS = THREE.RepeatWrapping;
  return hullMap.clone();
}

function strut(body, side, front, steel, dark) {
  const hip = new THREE.Group(),
    leg = new THREE.Group();
  hip.position.set(0.55 * side, 0.95, 0.45 * front);
  body.add(hip);
  hip.add(leg);
  leg.rotation.y = Math.atan2(-front * 0.55, side * 0.95);
  rod(leg, dark, [0, 0, 0], [0.75, 0.21, 0], 0.123, 0.089);
  rod(leg, steel, [0.12, 0.061, 0], [0.58, 0.19, 0], 0.133, 0.099);
  rod(leg, steel, [0.11, -0.093, 0], [0.71, 0.086, 0], 0.031);
  rod(leg, steel, [0.737, 0.2, 0], [1.1, -0.84, 0], 0.095, 0.06);
  rod(leg, dark, [0.764, 0.126, 0], [0.982, -0.484, 0], 0.115, 0.082);
  rod(leg, dark, [0.602, 0.096, 0], [0.944, -0.707, 0], 0.043);
  rod(leg, steel, [0.586, 0.087, 0], [0.794, -0.396, 0], 0.064);
  for (const [x, y, r] of [
    [0.732, 0.19, 0.174],
    [1.084, -0.788, 0.101],
  ]) {
    rod(leg, dark, [x, y, -0.151], [x, y, 0.151], r);
    rod(leg, steel, [x, y, -0.172], [x, y, 0.172], r * 0.761);
    rod(leg, dark, [x, y, -0.18], [x, y, 0.18], r * 0.42);
  }
  plate(
    leg,
    steel,
    [0, 0, 0],
    [
      [0.916, -0.93],
      [0.966, -0.816],
      [1.131, -0.774],
      [1.273, -0.93],
    ],
    0.226,
    0.014
  );
  box(leg, dark, [0.388, 0.035, 0.285], [1.103, -0.93, 0]);
  return hip;
}

export function buildSentry(body, legs, { dark, steel, red }) {
  const map = plating();
  const hull = material('#798994', {
    map,
    bumpMap: map,
    bumpScale: 0.018,
    metalness: 0.59,
    roughness: 0.435,
  });
  const lens = material('#64080a', {
    metalness: 0.45,
    roughness: 0.153,
    emissive: '#f31304',
    emissiveIntensity: 0.55,
  });
  ellipsoid(body, hull, [0.83, 0.659, 0.726], [0, 1.05, 0], 36);
  for (const [y, r, m] of [
    [1.043, 0.051, dark],
    [1.093, 0.014, steel],
    [0.976, 0.012, steel],
  ]) {
    const belt = mesh(new THREE.TorusGeometry(0.732, r, 6, 36), m, body, 0, y, 0);
    belt.scale.x = 1.135;
    belt.rotation.x = Math.PI / 2;
  }
  for (const [r, z, m] of [
    [0.218, -0.711, dark],
    [0.19, -0.739, steel],
    [0.164, -0.757, dark],
    [0.124, -0.777, lens],
  ])
    rod(body, m, [0, 1.282, -0.526], [0, 1.282, z], r);
  mesh(new THREE.TorusGeometry(0.113, 0.01, 6, 24), red, body, 0, 1.282, -0.783);
  ellipsoid(body, red, [0.067, 0.067, 0.026], [0, 1.282, -0.785]);
  for (const side of [-1, 1]) {
    for (const front of [-1, 1]) legs.push(strut(body, side, front, steel, dark));
    const pod = box(body, dark, [0.254, 0.234, 0.163], [side * 0.322, 1.113, 0.631]);
    pod.rotation.y = side * 0.39;
    for (let i = 0; i < 4; i++)
      box(body, steel, [0.207, 0.023, 0.046], [side * 0.359, 1.04 + 0.049 * i, 0.707]).rotation.y =
        pod.rotation.y;
  }
  rod(body, dark, [0, 1.641, 0.15], [0, 1.774, 0.15], 0.142, 0.091);
  rod(body, steel, [0, 1.774, 0.15], [0, 2.482, 0.15], 0.033, 0.017);
  rod(body, dark, [0, 1.768, 0.15], [0, 1.923, 0.15], 0.054, 0.04);
  ellipsoid(body, dark, [0.132, 0.047, 0.132], [0, 2.498, 0.15]);
  rod(body, steel, [0, 2.507, 0.15], [0, 2.54, 0.15], 0.08);
  rod(body, dark, [0, 0.941, -0.566], [0, 0.941, -1.692], 0.116, 0.081);
  rod(body, steel, [0, 0.941, -0.683], [0, 0.941, -1.029], 0.165, 0.143);
  for (let i = 0; i < 4; i++)
    rod(body, dark, [0, 0.941, -0.798 - i * 0.072], [0, 0.941, -0.824 - i * 0.072], 0.167);
  rod(body, steel, [0, 0.941, -1.191], [0, 0.941, -1.579], 0.109);
  rod(body, dark, [0, 0.941, -1.493], [0, 0.941, -1.663], 0.131);
  rod(body, steel, [0, 0.941, -1.645], [0, 0.941, -1.674], 0.135);
  rod(body, lens, [0, 0.941, -1.684], [0, 0.941, -1.697], 0.052);
}
