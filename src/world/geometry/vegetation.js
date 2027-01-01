import { THREE } from './frontlines-primitives.js';
// Overlapping, uneven boughs share one draw call per crown so the camera
// can fade the entire tree as a unit when a duel moves behind it.
export function evergreen(seed) {
  const positions = [],
    colors = [];
  for (let tier = 0; tier < 6; tier++) {
    const y = -0.43 + tier * 0.15;
    const radius = 1 - tier * 0.138;
    const apex = [0, y + 0.46, 0];
    const tips = [];
    for (let j = 0; j < 20; j++) {
      const angle = (j * Math.PI) / 10 + tier * 0.45;
      const variance = Math.sin(j * 32 + tier * 47 + seed);
      const r = radius * (j % 2 ? 0.66 : 1.08 + variance * 0.14);
      tips.push([
        r * Math.sin(angle),
        y + (j % 2 ? 0.05 : -0.045 + variance * 0.065),
        r * Math.cos(angle),
      ]);
    }
    for (let j = 0; j < 20; j++) {
      const a = tips[j],
        b = tips[(j + 1) % 20];
      positions.push(...a, ...b, ...apex, ...b, ...a, 0, y + 0.05, 0);
      for (const light of [0.61, 0.68, 1.1, 0.46, 0.46, 0.25]) {
        const tone = light + tier * 0.05;
        colors.push(tone, tone, tone * 0.95);
      }
    }
  }
  const tree = new THREE.BufferGeometry();
  tree.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tree.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  tree.computeVertexNormals();
  return tree;
}

// One crossed tuft repeated around the clearing. Dark roots and bent tips
// give blades a readable silhouette without transparency or per-blade meshes.
export function grassTuft() {
  const vertices = [],
    colors = [];
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4,
      x = Math.sin(angle),
      z = Math.cos(angle);
    const r = 0.06 + 0.055 * (i % 5);
    const baseX = x * r,
      baseZ = z * r;
    vertices.push(
      baseX - z * 0.034,
      0,
      baseZ + x * 0.034,
      baseX + z * 0.034,
      0,
      baseZ - x * 0.034,
      baseX * 2.1,
      0.4 + 0.08 * (i % 6),
      baseZ * 2.1
    );
    colors.push(0.23, 0.26, 0.19, 0.28, 0.31, 0.24, 1.6, 1.35, 0.88);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}
