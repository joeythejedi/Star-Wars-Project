import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export function buildWalkerArena(beast, parent) {
  if (beast.id !== 'atst') return false;
  const steel = material('#768386'),
    dark = material('#344336'),
    mark = material('#c2b674'),
    bark = material('#53493a'),
    leaves = material('#355d3a');
  box(parent, steel, [56, 0.1, 54], [0, -0.06, -5]);
  for (const x of [-14, 14]) box(parent, mark, [0.13, 0.015, 54], [x, 0.015, -5]);
  for (let i = 0; i < 8; i++) {
    box(parent, dark, [2, 0.02, 0.4], [-5 + i * 1.5, 0.025, 24]);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (beast.radius + 5 + (i % 3) * 3),
        z = -34 + i * 8;
      mesh(new THREE.CylinderGeometry(2, 4, 50, 10), bark, parent, x, 12, z);
      for (let n = 0; n < 3; n++)
        mesh(new THREE.SphereGeometry(7, 12, 8), leaves, parent, x, 31 + n * 5, z);
    }
    box(parent, dark, [8, 7, 18], [side * 43, 3.5, -5]);
    box(parent, steel, [5, 1, 15], [side * 43, 7.5, -5]);
  }
  box(parent, dark, [24, 10, 12], [0, 5, -beast.radius - 9]);
  box(parent, steel, [12, 7, 0.2], [0, 3.5, -beast.radius - 2.9]);
  for (const x of [-5, 5]) box(parent, mark, [0.2, 6, 0.15], [x, 3, -beast.radius - 2.7]);
  return true;
}
