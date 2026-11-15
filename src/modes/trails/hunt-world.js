import { hunts } from './hunt-content.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { registerScenery } from '../../world/geometry/frontlines-collision.js';
export function buildHuntWorld(scene, planet, obstacles, layout) {
  const h = hunts.find((h) => h.world === planet.id);
  if (!h) return false;
  const root = new THREE.Group();
  root.name = 'hunt-landscape';
  scene.add(root);
  const stone = material(h.ground),
    dark = material(h.biome === 'ice' ? '#7e9eae' : '#6d5e48'),
    timber = material('#66533c');
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = side * 42,
        z = -45 + i * 15;
      if (h.biome === 'forest') {
        const b = mesh(new THREE.DodecahedronGeometry(1, 0), stone, root, x, 5, z);
        b.scale.set(5, 8 + (i % 3), 5);
        const trunk = mesh(
          new THREE.CylinderGeometry(0.65, 1, 16, 9),
          timber,
          root,
          x - side * 6,
          8,
          z + 3
        );
        const crown = mesh(
          new THREE.SphereGeometry(5, 10, 8),
          material('#3b5941'),
          root,
          trunk.position.x,
          16,
          z + 3
        );
        crown.scale.y = 0.7;
        const fallen = box(root, timber, [1, 1, 13], [x - side * 5, 2, z]);
        fallen.rotation.z = side * 0.22;
        fallen.rotation.y = side * 0.3;
      } else if (h.biome === 'ice') {
        const b = mesh(new THREE.ConeGeometry(5, 12 + (i % 3) * 3, 5), stone, root, x, 5, z);
        b.scale.z = 1.4;
        box(root, dark, [8, 0.6, 7], [x - side * 5, 1, z]);
      } else {
        mesh(new THREE.CylinderGeometry(2, 5, 9 + (i % 2) * 3, 7), stone, root, x, 4, z);
        const rib = mesh(
          new THREE.TorusGeometry(2.5, 0.18, 6, 12, Math.PI),
          dark,
          root,
          x - side * 6,
          1,
          z
        );
        rib.rotation.y = Math.PI / 2;
      }
    }
  // The staging camp is outside the survey lanes and gives the return point a recognisable silhouette.
  const x = h.layout.exit[0],
    z = h.layout.exit[1];
  for (const side of [-1, 1]) box(root, dark, [0.3, 4, 0.3], [x + side * 5, 2, z]);
  box(root, material(h.color), [10, 0.2, 3], [x, 4, z]);
  registerScenery(root, obstacles, layout);
  consolidateRig(root);
  return true;
}
