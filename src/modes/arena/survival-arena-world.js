import { surfaceFinish } from '../../world/environment/surface-finish.js';
import { buildFlightDeck } from './flight-deck.js';
import {
  buildExpansionWorld,
  animateExpansionWorld,
} from '../../world/locations/expansion-world.js';
import { buildHazardArenaWorld } from './hazard-arena-world.js';
import { dressArena } from './arena-dressing.js';
import { arenaProfile } from './arena-content.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildSurvivalArenaWorld(scene, planet, { legacy = false } = {}) {
  if (buildExpansionWorld(scene, planet, { arena: true })) return true;
  if (buildHazardArenaWorld(scene, planet)) return true;
  const root = new THREE.Group();
  const profile = legacy
    ? { ...arenaProfile(planet.id), rx: 66, rz: 66, height: 13 }
    : arenaProfile(planet.id);
  if (profile.theme === 'hangar') return buildFlightDeck(scene, planet, profile);
  root.name = 'arena-stadium-' + planet.id;
  root.position.z = -5;
  root.scale.set(profile.rx / 44, profile.height / 13, profile.rz / 44);
  scene.add(root);
  const natural = [
    'geonosis',
    'ryloth',
    'geonosis-spire-court',
    'dantooine-outpost',
    'felucia',
    'arena-hutt-coliseum',
    'arena-naboo-court',
  ].includes(planet.id);
  const stone = material(natural ? planet.ground : '#6c7b84', {
      roughness: 0.87,
      metalness: natural ? 0.05 : 0.45,
    }),
    dark = material('#28343e', { roughness: 0.7 }),
    accent = material(planet.id === 'geonosis' ? '#a65535' : '#508d9c', { roughness: 0.6 }),
    light = new THREE.MeshBasicMaterial({
      color: new THREE.Color(planet.id === 'felucia' ? '#b0e4ab' : '#ffbe79').multiplyScalar(2.25),
    });
  surfaceFinish(stone, natural ? 'rock' : 'deck', 2, 3);
  surfaceFinish(dark, natural ? 'rock' : 'deck', 3, 3);
  if (!legacy) {
    const dressing = new THREE.Group();
    root.add(dressing);
    dressArena(dressing, planet, profile.theme);
  }
  const fans = [];
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      x = Math.sin(a) * 46,
      z = Math.cos(a) * 46;
    if (i % 8 !== 0) {
      const wall = box(root, stone, [9.2, 13, 3], [x, 6.5, z]);
      wall.rotation.y = a;
      for (const height of [1.2, 10.7, 12.75]) {
        const lip = box(
          root,
          accent,
          [9.3, height === 10.7 ? 0.25 : 0.64, 1.1],
          [Math.sin(a) * 44.7, height, Math.cos(a) * 44.7]
        );
        lip.rotation.y = a;
      }
    }
    if (i % 8 === 0) continue;
    const post = mesh(new THREE.CylinderGeometry(1.3, 2, 19, 8), dark, root, x, 9.5, z);
    post.rotation.y = a;
    box(root, light, [0.19, 2.25, 0.2], [Math.sin(a) * 44.13, 7, Math.cos(a) * 44.13]).rotation.y =
      a;
    for (const y of [2, 11])
      mesh(new THREE.CylinderGeometry(2.04, 2.16, 0.56, 8), accent, root, x, y, z);
  }
  for (let i = 0; i < 4; i++) {
    const r = 47 + i * 2.5,
      y = 13 + i * 2;
    const tier = mesh(new THREE.RingGeometry(r, r + 3, 64), stone, root, 0, y, 0);
    tier.rotation.x = -Math.PI / 2;
    const riser = mesh(new THREE.CylinderGeometry(r, r, 2, 64, 1, true), dark, root, 0, y - 1, 0);
    riser.material.side = THREE.DoubleSide;
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      g = new THREE.Group();
    g.position.set(Math.sin(a) * 45.5, 0, Math.cos(a) * 45.5);
    g.rotation.y = a + Math.PI;
    root.add(g);
    for (const side of [-1, 1]) box(g, stone, [3, 15, 5], [side * 7, 7.5, 0]);
    mesh(new THREE.TorusGeometry(6, 0.9, 6, 24, Math.PI), stone, g, 0, 9, 0);
    mesh(new THREE.TorusGeometry(5.15, 0.1, 4, 24, Math.PI), light, g, 0, 9, 0.14);
    for (const side of [-1, 1]) box(g, light, [0.18, 9, 0.24], [side * 5.15, 4.5, 0.14]);
    box(g, dark, [11, 13, 0.5], [0, 6.5, -1]);
    for (let k = -4; k <= 4; k++) box(g, accent, [0.16, 11, 0.3], [k, 5.5, -0.6]);
    for (const side of [-1, 1]) box(g, accent, [2.2, 6, 0.15], [side * 7, 10, 2.6]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.25,
      x = Math.sin(a) * 65,
      z = Math.cos(a) * 65;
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
  const gold = material('#a98948', { metalness: 0.65, roughness: 0.4 });
  const energy = new THREE.MeshBasicMaterial({
    color:
      profile.theme === 'crucible' ? '#ff6b21' : profile.theme === 'hutt' ? '#c28de2' : '#8cdef2',
  });
  if (profile.theme === 'execution') {
    // The three execution posts and high viewing box evoke Petranaki's silhouette.
    if (planet.id === 'geonosis' && !legacy)
      for (const x of [-11, 0, 11]) {
        mesh(
          new THREE.CylinderGeometry(0.8, 1, (10 * 13) / profile.height, 12),
          stone,
          root,
          x,
          (5 * 13) / profile.height,
          -23
        );
        for (const y of [0.5, 5, 9.5])
          mesh(
            new THREE.TorusGeometry(0.85, 0.1, 6, 16),
            gold,
            root,
            x,
            (y * 13) / profile.height,
            -23
          ).rotation.x = Math.PI / 2;
      }
    box(root, stone, [16, 6, 8], [0, 15, -49]);
    for (const x of [-6, -3, 0, 3, 6]) box(root, dark, [0.5, 6, 0.5], [x, 19, -45]);
    box(root, stone, [18, 1, 9], [0, 22, -49]);
  }
  if (profile.theme === 'hutt') {
    const throne = new THREE.Group();
    root.add(throne);
    throne.position.set(0, 14, -49);
    box(throne, stone, [23, 2, 10], [0, 0, 0]);
    box(throne, dark, [21, 6, 2], [0, 3, -4]);
    for (const x of [-10, 10])
      mesh(new THREE.CylinderGeometry(0.7, 1, 10, 10), gold, throne, x, 5, 3);
    box(throne, gold, [25, 1, 12], [0, 10, 0]);
    for (const x of [-6, 0, 6]) {
      box(throne, material('#65503a'), [4, 1.5, 3], [x, 1.6, 0]);
      mesh(new THREE.SphereGeometry(1.1, 10, 6), gold, throne, x, 2.3, -1);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        g = new THREE.Group();
      root.add(g);
      g.position.set(Math.sin(a) * 46, 0, Math.cos(a) * 46);
      g.rotation.y = a;
      for (let x = -3; x <= 3; x++) box(g, dark, [0.16, 7, 0.2], [x, 3.5, -1]);
      box(g, gold, [8, 0.5, 2], [0, 8, 0]);
      const banner = box(g, material(i % 2 ? '#5d3d64' : '#5e4e35'), [2, 5, 0.12], [5, 10, 0]);
      mesh(new THREE.TorusGeometry(0.5, 0.1, 6, 16), gold, g, 5, 10, 0.12);
    }
  }
  if (profile.theme === 'carbon' || profile.theme === 'crucible') {
    const channel = mesh(new THREE.RingGeometry(44.2, 46, 64), energy, root, 0, 0.04, 0);
    channel.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        x = Math.sin(a) * 48,
        z = Math.cos(a) * 48;
      mesh(new THREE.CylinderGeometry(1.3, 1.3, 14, 10), dark, root, x, 7, z);
      for (const y of [2, 9])
        mesh(new THREE.TorusGeometry(1.4, 0.15, 6, 16), gold, root, x, y, z).rotation.x =
          Math.PI / 2;
      box(root, energy, [0.2, 8, 0.2], [x, 8, z]);
    }
  }
  if (profile.theme === 'training' || profile.theme === 'dome') {
    for (let i = 0; i < 8; i++) {
      const arch = mesh(new THREE.TorusGeometry(48, 0.45, 6, 48, Math.PI), light, root, 0, 12, 0);
      arch.rotation.y = (i * Math.PI) / 8;
    }
    const strip = mesh(new THREE.RingGeometry(43.4, 43.65, 64), energy, root, 0, 0.03, 0);
    strip.rotation.x = -Math.PI / 2;
  }
  if (profile.theme === 'royal') {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        g = new THREE.Group();
      root.add(g);
      g.position.set(Math.sin(a) * 47, 0, Math.cos(a) * 47);
      g.rotation.y = a;
      for (const side of [-1, 1])
        mesh(new THREE.CylinderGeometry(0.5, 0.7, 11, 12), stone, g, side * 4, 5.5, 0);
      mesh(new THREE.TorusGeometry(4, 0.55, 6, 24, Math.PI), stone, g, 0, 11, 0);
      box(g, material('#435d86'), [2, 5, 0.12], [0, 9, 0.4]);
      box(g, gold, [0.3, 3, 0.15], [0, 9, 0.5]);
    }
  }
  // A single instanced audience adds life without hundreds of independently animated actors.
  const crowd = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.205, 0.16, 0.75, 5, 1, true),
    material('#a39c8d'),
    192
  );
  const heads = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.18, 0),
    material('#ad8e70'),
    192
  );
  const cheering = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.55, 4, 1, true),
    material('#787469'),
    96
  );
  const audience = [];
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 192; i++) {
    const tier = i % 3,
      a = (Math.floor(i / 3) * Math.PI) / 32,
      r = 47.55 + tier * 2.5;
    matrix.makeScale(0.8 + (i % 3) * 0.15, 1 + (i % 4) * 0.08, 0.9);
    matrix.setPosition(Math.sin(a) * r, 14 + tier * 2, Math.cos(a) * r);
    audience.push({ x: Math.sin(a) * r, y: 14 + tier * 2, z: Math.cos(a) * r, angle: a });
    crowd.setMatrixAt(i, matrix);
    matrix.setPosition(Math.sin(a) * r, 14.52 + tier * 2, Math.cos(a) * r);
    heads.setMatrixAt(i, matrix);
    heads.setColorAt(i, new THREE.Color(['#b79373', '#88735c', '#648482', '#aa9673'][i % 4]));
    crowd.setColorAt(i, new THREE.Color(['#67594d', '#81705b', '#47535b', '#7a6944'][i % 4]));
  }
  crowd.castShadow = false;
  root.add(crowd, heads, cheering);
  for (const o of [crowd, heads, cheering]) o.userData.dynamic = true;
  root.userData.audience = { people: audience, arms: cheering, last: -1 };
  // Simulator floor has a readable boundary; every fight lane remains clear in the centre.
  const ring = mesh(
    new THREE.RingGeometry(legacy ? 29.33 : 44, legacy ? 29.41 : 44.12, 80),
    light,
    root,
    0,
    0.015,
    0
  );
  ring.rotation.x = -Math.PI / 2;
  consolidateRig(root);
  // Merging creates new meshes: apply collision exclusions to the final scenery too.
  root.traverse((o) => {
    if (o.material?.isMeshBasicMaterial || o.isInstancedMesh) o.castShadow = false;
    o.userData.noMoveCollision = true;
    o.userData.noCombatCollision = true;
  });
  root.userData.fans = fans;
  scene.userData.arenaScenery = root;
  return true;
}
export function animateSurvivalArenaWorld(scene, time, expansionTime = time) {
  animateExpansionWorld(scene, expansionTime);
  const molten = scene.userData.arenaScenery?.userData.lavaMaterial;
  const flow = scene.userData.arenaScenery?.userData.lavaFlow;
  if (flow) flow.uniforms.time.value = time;
  if (molten) molten.emissiveIntensity = 1 + Math.sin(time * 1.4) * 0.15;
  const crowd = scene.userData.arenaScenery?.userData.audience;
  if (crowd && time - crowd.last > 0.18) {
    crowd.last = time;
    const pose = new THREE.Object3D();
    for (let i = 0; i < 96; i++) {
      const p = crowd.people[i * 2],
        side = i % 2 ? -1 : 1;
      pose.position.set(p.x + side * 0.23, p.y + 0.32, p.z);
      pose.rotation.set(0.15, p.angle, side * (0.55 + Math.sin(time * 1.5 + i) * 0.45));
      pose.updateMatrix();
      crowd.arms.setMatrixAt(i, pose.matrix);
    }
    crowd.arms.instanceMatrix.needsUpdate = true;
  }
  for (const fan of scene.userData.arenaScenery?.userData.fans || []) fan.rotation.z = time * 0.22;
}
