import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { consolidateRig } from './frontlines-models.js';
export function buildSurvivalArenaWorld(scene, planet) {
  const root = new THREE.Group();
  root.name = 'arena-stadium-' + planet.id;
  scene.add(root);
  const natural = [
    'geonosis',
    'ryloth',
    'geonosis-spire-court',
    'dantooine-outpost',
    'felucia',
  ].includes(planet.id);
  const stone = material(natural ? planet.ground : '#6c7b84', {
      roughness: 0.87,
      metalness: natural ? 0.05 : 0.45,
    }),
    dark = material('#28343e', { roughness: 0.7 }),
    accent = material(planet.id === 'geonosis' ? '#a65535' : '#508d9c', { roughness: 0.6 }),
    light = new THREE.MeshBasicMaterial({ color: planet.id === 'felucia' ? '#b0e4ab' : '#d9bb79' });
  const fans = [];
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      x = Math.sin(a) * 68,
      z = -5 + Math.cos(a) * 68;
    if (i % 8 !== 0) {
      const wall = box(root, stone, [13.5, 13, 4], [x, 6.5, z]);
      wall.rotation.y = a;
    }
    const post = mesh(new THREE.CylinderGeometry(1.3, 2, 19, 8), dark, root, x, 9.5, z);
    post.rotation.y = a;
    box(root, light, [0.25, 3, 0.2], [Math.sin(a) * 65, 7, -5 + Math.cos(a) * 65]);
  }
  for (let i = 0; i < 4; i++) {
    const r = 69 + i * 3,
      y = 4 + i * 2;
    const tier = mesh(new THREE.RingGeometry(r, r + 3, 64), stone, root, 0, y, -5);
    tier.rotation.x = -Math.PI / 2;
    const riser = mesh(new THREE.CylinderGeometry(r, r, 2, 64, 1, true), dark, root, 0, y - 1, -5);
    riser.material.side = THREE.DoubleSide;
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      g = new THREE.Group();
    g.position.set(Math.sin(a) * 67, 0, -5 + Math.cos(a) * 67);
    g.rotation.y = a;
    root.add(g);
    for (const side of [-1, 1]) box(g, stone, [3, 15, 5], [side * 7, 7.5, 0]);
    const arch = mesh(new THREE.TorusGeometry(6, 0.9, 8, 32, Math.PI), stone, g, 0, 9, 0);
    box(g, dark, [11, 13, 0.5], [0, 6.5, -1]);
    for (let k = -4; k <= 4; k++) box(g, accent, [0.16, 11, 0.3], [k, 5.5, -0.6]);
    for (const side of [-1, 1]) box(g, accent, [2.2, 6, 0.15], [side * 7, 10, 2.6]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.25,
      x = Math.sin(a) * 84,
      z = -5 + Math.cos(a) * 84;
    if (planet.id === 'christophsis') {
      for (let k = 0; k < 3; k++) {
        const c = mesh(
          new THREE.ConeGeometry(5, 28 + k * 7, 5),
          material(k % 2 ? '#84a5bc' : '#456c8b', { metalness: 0.35, roughness: 0.3 }),
          root,
          x + k * 3,
          14 + k * 3,
          z
        );
        c.rotation.z = (k - 1) * 0.2;
      }
    } else if (planet.id === 'felucia') {
      for (let k = 0; k < 3; k++) {
        mesh(
          new THREE.CylinderGeometry(0.9, 1.8, 12 + k * 4, 10),
          stone,
          root,
          x + k * 4,
          6 + k * 2,
          z
        );
        const cap = mesh(
          new THREE.SphereGeometry(7 + k, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          material(k % 2 ? '#9fa577' : '#ab7d94', { roughness: 0.8 }),
          root,
          x + k * 4,
          12 + k * 4,
          z
        );
        const gill = mesh(
          new THREE.TorusGeometry(6 + k, 0.15, 6, 32),
          light,
          root,
          x + k * 4,
          12 + k * 4,
          z
        );
        gill.rotation.x = Math.PI / 2;
      }
    } else if (planet.id === 'dantooine-outpost') {
      mesh(new THREE.CylinderGeometry(2.5, 4, 22, 12), stone, root, x, 11, z);
      const fan = new THREE.Group();
      fan.position.set(x, 23, z - 3);
      root.add(fan);
      for (let k = 0; k < 4; k++) {
        const blade = box(fan, accent, [1.4, 10, 0.3], [0, 5, 0]);
        const pivot = new THREE.Group();
        fan.add(pivot);
        pivot.add(blade);
        pivot.rotation.z = (k * Math.PI) / 2;
      }
      fans.push(fan);
    } else if (planet.id === 'anaxes') {
      box(root, dark, [10, 24, 10], [x, 12, z]);
      for (const side of [-1, 1])
        mesh(new THREE.CylinderGeometry(2, 2.5, 28, 12), stone, root, x + side * 6, 14, z);
      box(root, accent, [24, 2, 7], [x, 25, z]);
    } else if (planet.id === 'mandalore') {
      const tower = box(root, stone, [9, 34 + (i % 3) * 8, 10], [x, 17 + (i % 3) * 4, z]);
      tower.rotation.y = a;
      for (let k = 0; k < 5; k++) box(root, light, [0.4, 1.4, 0.1], [x - 2 + k, 22, z - 5.1]);
    } else {
      const height = planet.id === 'geonosis-spire-court' ? 35 : planet.id === 'ryloth' ? 23 : 28;
      const spire = mesh(
        new THREE.CylinderGeometry(2, 6, height, 7),
        stone,
        root,
        x,
        height / 2,
        z
      );
      spire.rotation.z = Math.sin(i) * 0.15;
      if (planet.id === 'geonosis-spire-court')
        mesh(new THREE.ConeGeometry(4, 10, 7), dark, root, x, height + 4, z);
    }
  }
  // Simulator floor has a readable boundary; every fight lane remains clear in the centre.
  const ring = mesh(new THREE.RingGeometry(44, 44.12, 80), light, root, 0, 0.015, -5);
  ring.rotation.x = -Math.PI / 2;
  consolidateRig(root);
  // Merging creates new meshes: apply collision exclusions to the final scenery too.
  root.traverse((o) => {
    o.userData.noMoveCollision = true;
    o.userData.noCombatCollision = true;
  });
  root.userData.fans = fans;
  scene.userData.arenaScenery = root;
  return true;
}
export function animateSurvivalArenaWorld(scene, time) {
  for (const fan of scene.userData.arenaScenery?.userData.fans || []) fan.rotation.z = time * 0.22;
}
