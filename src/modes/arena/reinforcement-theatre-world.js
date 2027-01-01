import { waterSurface } from '../../world/environment/water-surface.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { rod, ellipsoid, consolidateRig } from '../../characters/models/frontlines-models.js';
import { reinforcementArenaLayout } from './reinforcement-theatres.js';
export function buildReinforcementTheatre(scene, planet) {
  const l = reinforcementArenaLayout(planet.id);
  if (!l) return false;
  const root = new THREE.Group();
  root.name = 'arena-stadium-' + planet.id;
  scene.add(root);
  const tree = planet.id === 'arena-kashyyyk-canopy',
    deck = material(tree ? '#897052' : '#879397'),
    dark = material(tree ? '#443d32' : '#354b56'),
    trim = material(tree ? '#b1a37a' : '#c0a963'),
    green = material('#426b44');
  for (const d of l.decks) {
    box(root, deck, [d.w, 0.7, d.d], [d.x, -0.35, d.z]);
    for (let z = d.z - d.d / 2 + 0.5; z < d.z + d.d / 2; z += 1.5)
      box(root, dark, [d.w, 0.015, 0.035], [d.x, 0.012, z]);
    for (const side of [-1, 1]) {
      box(root, trim, [0.12, 0.1, d.d], [d.x + side * (d.w / 2 - 0.1), 0.06, d.z]);
    }
  }
  // The scenery below the platforms never supplies a hidden walkable floor.
  const below = mesh(
    new THREE.PlaneGeometry(380, 380, tree ? 1 : 56, tree ? 1 : 56),
    tree ? material('#163d29') : waterSurface(),
    root,
    0,
    -18,
    -5
  );
  below.rotation.x = -Math.PI / 2;
  if (tree) {
    for (const side of [-1, 1])
      for (const z of [-52, -5, 42]) {
        const x = side * 53;
        mesh(new THREE.CylinderGeometry(4, 7, 70, 12), dark, root, x, 5, z);
        for (let i = 0; i < 4; i++) ellipsoid(root, green, [15, 5, 12], [x, 27 + i * 7, z]);
        rod(root, trim, [x, 18, z], [side * 27, 13, z], 0.12);
      }
    for (const z of [-36, 26]) {
      const villageZ = z === 26 ? 46 : -57;
      mesh(new THREE.CylinderGeometry(2.4, 4, 44, 10), dark, root, 0, -20, villageZ);
      box(root, deck, [14, 0.6, 12], [0, 0.7, villageZ]);
      box(root, dark, [10, 6, 7], [0, 4, villageZ]);
      mesh(new THREE.ConeGeometry(8, 4, 6), deck, root, 0, 9, villageZ);
    }
  } else {
    for (const side of [-1, 1]) {
      const x = side * 55;
      for (const z of [-36, 26]) {
        box(root, dark, [5, 26, 5], [x, 7, z]);
        rod(root, trim, [x, 20, z], [side * 51, 20, z], 0.5);
        rod(root, dark, [side * 51, 20, z], [side * 51, 8, z], 0.06);
        box(root, deck, [6, 6, 6], [side * 51, 5, z]);
      }
    }
    for (let i = 0; i < 10; i++) {
      const x = -100 + i * 22;
      box(root, dark, [10, 20 + (i % 3) * 7, 10], [x, 10, -85]);
      box(root, trim, [8, 0.4, 10], [x, 17, -85]);
    }
  }
  consolidateRig(root);
  root.traverse((o) => {
    o.userData.noMoveCollision = true;
    o.userData.noCombatCollision = true;
  });
  scene.userData.arenaScenery = root;
  return true;
}
