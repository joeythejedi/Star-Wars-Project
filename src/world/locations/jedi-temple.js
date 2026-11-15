import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';

// All playable columns and shelves have matching movement bounds. Holograms do not.
export function buildJediTemple(scene, obstacles, layout) {
  const root = new THREE.Group();
  root.name = 'JediTemple';
  scene.add(root);
  const stone = material('#c7b696', { roughness: 0.65 }),
    bronze = material('#927347', { metalness: 0.55 }),
    dark = material('#4d4840');
  const blue = material('#8bd5ef', { emissive: '#4a9ecb', emissiveIntensity: 1.3 });
  const reserved = [layout.spawn, layout.exit, layout.uplink, ...layout.nodes];
  function solid(x, z, w, d, h, surface = stone) {
    if (reserved.some(([a, b]) => Math.abs(a - x) < w / 2 + 5 && Math.abs(b - z) < d / 2 + 5))
      return;
    box(root, surface, [w, h, d], [x, h / 2, z]);
    obstacles.push({ x, z, w: w / 2, d: d / 2, h });
  }
  box(root, stone, [104, 0.14, 112], [0, -0.04, -5]);
  for (let x = -48; x <= 48; x += 6) box(root, bronze, [0.045, 0.016, 108], [x, 0.04, -5]);
  for (let z = -56; z <= 48; z += 6) box(root, bronze, [100, 0.016, 0.045], [0, 0.04, z]);
  for (const side of [-1, 1]) {
    for (let z = -48; z <= 30; z += 13) {
      const x = side * 9;
      if (reserved.some(([a, b]) => Math.hypot(a - x, b - z) < 7)) continue;
      mesh(new THREE.CylinderGeometry(1.0, 1.3, 18, 12), stone, root, x, 9, z);
      obstacles.push({ x, z, w: 1.3, d: 1.3, h: 18 });
      box(root, bronze, [2.8, 0.3, 2.8], [x, 1, z]);
      box(root, bronze, [2.6, 0.3, 2.6], [x, 16.8, z]);
      // High crossbeams leave the full walking and jumping volume clear.
      if (side === -1) {
        const beam = box(root, stone, [18, 1.1, 1.8], [0, 18, z]);
        beam.userData.noCombatCollision = true;
      }
    }
    for (let z = -46; z < 30; z += 9) {
      solid(side * 44, z, 2, 6, 5, dark);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 8; j++)
          box(root, blue, [0.09, 0.55, 0.14], [side * 42.94, 0.8 + i * 0.8, z - 2.5 + j * 0.7]);
    }
    for (let i = 0; i < 12; i++) {
      const height = 15 + (i % 5) * 7;
      const tower = box(
        root,
        material(i % 2 ? '#777d84' : '#939393'),
        [7, height, 8],
        [side * (62 + (i % 3) * 12), height / 2, -65 + i * 13]
      );
      tower.userData.noCombatCollision = true;
    }
    for (let z = -52; z <= 34; z += 40) {
      solid(side * 49, z, 2, 3, 20);
      const light = new THREE.PointLight('#eec98c', 20, 23, 1.5);
      light.position.set(side * 21, 10, z);
      root.add(light);
    }
  }
  // The five-spire silhouette remains visible above the open central nave.
  for (const [x, z, h] of [
    [0, -85, 64],
    [-22, -78, 43],
    [22, -78, 43],
    [-30, -98, 40],
    [30, -98, 40],
  ]) {
    const tower = mesh(new THREE.CylinderGeometry(1.2, 3.4, h, 8), stone, root, x, h / 2, z);
    tower.userData.noCombatCollision = true;
    const tip = mesh(new THREE.ConeGeometry(1.4, 8, 8), bronze, root, x, h + 4, z);
    tip.userData.noCombatCollision = true;
  }
  const medallion = mesh(new THREE.RingGeometry(5, 5.12, 64), bronze, root, 0, 0.05, -42);
  medallion.rotation.x = -Math.PI / 2;
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) solid(side * (9 + i * 1.6), -53, 1.1, 1.1, 1.6, dark);
  consolidateRig(root);
  return true;
}
