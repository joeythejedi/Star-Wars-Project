import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod } from '../../characters/models/frontlines-models.js';
export function buildOrderedLocation(root, p) {
  if (!p.orderedPack) return;
  const metal = material('#4b5358'),
    stone = material('#7b5941'),
    trim = material('#a38a63'),
    dark = material('#20292d'),
    glow = material('#ed9c48', { emissive: '#e0782b', emissiveIntensity: 0.8 });
  for (const side of [-1, 1]) {
    const x = side * 56;
    box(root, stone, [12, 22, 114], [x, 11, -5]);
    for (let z = -45; z <= 35; z += 20) {
      box(root, metal, [3, 21, 4], [side * 49, 10.5, z]);
      box(root, glow, [0.15, 9, 2], [side * 47.4, 8, z]);
      mesh(new THREE.CylinderGeometry(2.2, 2.6, 12, 10), metal, root, side * 55, 27, z);
      rod(root, trim, [side * 49, 18, z], [side * 56, 22, z], 0.28);
    }
  }
  box(root, dark, [116, 22, 8], [0, 11, -61]);
  for (let i = -3; i <= 3; i++) {
    box(root, metal, [9, 12, 1], [i * 15, 7, -56.5]);
    box(root, glow, [7, 1, 1.1], [i * 15, 11, -56]);
  }
  for (let x = -45; x <= 45; x += 15) {
    box(root, trim, [0.08, 0.02, 89], [x, 0.03, -5]);
    box(root, metal, [2, 1.2, 4], [x, 0.6, 43]);
  }
  for (const z of [-49, 39])
    for (const side of [-1, 1]) {
      box(root, metal, [2, 24, 2], [side * 49, 12, z]);
      rod(root, metal, [-49, 23, z], [49, 23, z], 0.45);
      for (let x = -36; x <= 36; x += 24) box(root, glow, [6, 0.2, 2], [x, 22.5, z]);
    }
}
