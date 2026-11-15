import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
const biomes = new Set(['aqueduct', 'tomb', 'rookery', 'observatory', 'caravan']);
export function buildFrontierArena(beast, parent) {
  if (!biomes.has(beast.biome)) return false;
  const stone = material(beast.ground),
    dark = material('#303b3b'),
    steel = material('#758b8d', { metalness: 0.6 }),
    glow = material(beast.accent, { emissive: beast.accent, emissiveIntensity: 0.8 }),
    r = beast.radius;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2,
      x = Math.sin(a) * (r + 4),
      z = Math.cos(a) * (r + 4);
    if (beast.biome === 'aqueduct') {
      const h = 8 + (i % 3) * 3;
      box(parent, stone, [3, h, 3], [x, h / 2, z]);
      if (i % 2 === 0) box(parent, stone, [12, 1.2, 4], [x, h + 0.6, z]).rotation.y = -a;
      if (i % 4 === 0)
        box(
          parent,
          material('#6fa6ab', { transparent: true, opacity: 0.4 }),
          [0.5, h, 1.5],
          [x, h / 2, z - 1]
        );
    } else if (beast.biome === 'tomb') {
      const obelisk = mesh(new THREE.ConeGeometry(3, 18, 4), stone, parent, x, 9, z);
      obelisk.rotation.y = a;
      for (let j = 0; j < 4; j++) box(parent, glow, [0.15, 0.6, 1.2], [x, 4 + j * 2, z - 2]);
      if (i % 5 === 0) {
        box(parent, dark, [8, 14, 6], [x * 1.15, 7, z * 1.15]);
        mesh(new THREE.OctahedronGeometry(2), glow, parent, x * 1.15, 16, z * 1.15);
      }
    } else if (beast.biome === 'rookery') {
      const height = 20 + (i % 4) * 5;
      const spire = mesh(
        new THREE.CylinderGeometry(2, 5, height, 5),
        stone,
        parent,
        x,
        height / 2,
        z
      );
      spire.rotation.z = Math.sin(i) * 0.12;
      if (i % 3 === 0) {
        box(parent, stone, [9, 0.4, 9], [x, height, z]);
        const nest = mesh(new THREE.TorusGeometry(4, 0.6, 6, 14), dark, parent, x, height + 0.5, z);
        nest.rotation.x = Math.PI / 2;
        for (let j = 0; j < 3; j++)
          mesh(
            new THREE.SphereGeometry(0.8, 8, 6),
            material('#c8b79a'),
            parent,
            x + j - 1,
            height + 0.8,
            z
          );
      }
    } else if (beast.biome === 'observatory') {
      box(parent, steel, [1, 24, 2], [x, 11, z]);
      const glass = box(
        parent,
        material('#4e99b3', { transparent: true, opacity: 0.14, side: THREE.DoubleSide }),
        [12, 23, 0.2],
        [x, 11, z]
      );
      glass.rotation.y = -a;
      const strip = box(parent, glow, [6, 0.07, 1], [x * 0.9, 0.02, z * 0.9]);
      strip.rotation.y = -a;
      if (i % 4 === 0) {
        const sub = new THREE.Group();
        parent.add(sub);
        sub.position.set(x * 1.65, 10 + (i % 3) * 6, z * 1.65);
        mesh(new THREE.CapsuleGeometry(1.5, 5, 4, 8), dark, sub).rotation.z = Math.PI / 2;
        mesh(new THREE.ConeGeometry(2, 2, 3), steel, sub, 4, 0, 0).rotation.z = -Math.PI / 2;
      }
    } else {
      if (i % 2 === 0) {
        const cart = new THREE.Group();
        parent.add(cart);
        cart.position.set(x, 0, z);
        cart.rotation.y = a;
        box(cart, steel, [8, 2, 5], [0, 2, 0]);
        box(cart, dark, [5, 3, 4], [0, 4, 0]);
        for (const s of [-1, 1])
          mesh(new THREE.CylinderGeometry(1.5, 1.5, 2, 8), steel, cart, s * 4, 1, 0).rotation.z =
            Math.PI / 2;
      } else {
        box(parent, stone, [3, 8, 3], [x, 4, z]);
        box(parent, glow, [0.4, 5, 0.4], [x, 6, z]);
      }
    }
  }
  if (beast.biome === 'observatory') {
    const pool = mesh(
      new THREE.CircleGeometry(9, 64),
      material('#123c52', { metalness: 0.35, roughness: 0.2 }),
      parent,
      0,
      0.012,
      -7
    );
    pool.rotation.x = -Math.PI / 2;
    const rim = mesh(new THREE.TorusGeometry(9, 0.3, 8, 64), steel, parent, 0, 0.04, -7);
    rim.rotation.x = Math.PI / 2;
  }
  if (beast.biome === 'tomb') {
    const seal = mesh(new THREE.RingGeometry(16, 16.2, 8), glow, parent, 0, 0.03, 0);
    seal.rotation.x = -Math.PI / 2;
  }
  return true;
}
export function buildFrontierProp(state, target, group) {
  const m = state.beast.phases[state.phase].mechanic;
  if (!['tongue-lock', 'rune', 'drain', 'ward', 'ground', 'pressure'].includes(m)) return false;
  const steel = material('#66787e', { metalness: 0.65 }),
    dark = material('#29353a'),
    glow = material(state.beast.accent, { emissive: state.beast.accent, emissiveIntensity: 0.8 });
  if (m === 'rune' || m === 'ward') {
    const slab = mesh(new THREE.OctahedronGeometry(1), dark, group, 0, 1.1, 0);
    slab.scale.set(0.75, 1.5, 0.4);
    for (let i = 0; i < 3; i++)
      box(group, glow, [0.16, 0.2, 0.08], [(i - 1) * 0.28, 1.15 + (i % 2) * 0.3, 0.42]);
  } else if (m === 'tongue-lock') {
    mesh(new THREE.SphereGeometry(0.6, 10, 8), material('#b56f6e'), group, 0, 1, 0);
    const ring = mesh(new THREE.TorusGeometry(0.7, 0.07, 6, 16), glow, group, 0, 1, 0.1);
    ring.rotation.x = Math.PI / 2;
  } else if (m === 'ground') {
    box(group, dark, [2, 0.5, 2], [0, 0.25, 0]);
    const barrel = box(group, steel, [0.45, 0.45, 2.5], [0, 1.2, -0.1]);
    barrel.rotation.x = -0.5;
    const crank = mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 16), glow, group, 0.8, 0.9, 0);
    crank.rotation.y = Math.PI / 2;
  } else {
    mesh(new THREE.CylinderGeometry(0.6, 0.8, 1.2, 10), steel, group, 0, 0.6, 0);
    const wheel = mesh(new THREE.TorusGeometry(0.65, 0.09, 6, 16), glow, group, 0, 1.4, 0);
    wheel.rotation.x = Math.PI / 2;
    box(group, dark, [1.5, 0.3, 1.5], [0, 0.15, 0]);
    box(group, glow, [0.25, 0.3, 0.1], [0, 0.8, 0.65]);
  }
  return true;
}

export function createFrontierSetpieces(scene, state) {
  const root = new THREE.Group();
  scene.add(root);
  const material = new THREE.LineBasicMaterial({
    color: state.beast.accent,
    transparent: true,
    opacity: 0.65,
  });
  const lines = Array.from({ length: 4 }, () => {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      material
    );
    root.add(line);
    line.visible = false;
    return line;
  });
  const dome = mesh(
    new THREE.SphereGeometry(8.5, 20, 12),
    new THREE.MeshBasicMaterial({
      color: '#8dbdf0',
      wireframe: true,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    }),
    root
  );
  dome.scale.set(1.1, 1, 1.35);
  dome.visible = false;
  return {
    update() {
      for (const l of lines) l.visible = false;
      dome.visible =
        state.beast.id === 'fambaa' &&
        state.phase === 0 &&
        state.completed < state.targets.length &&
        state.status !== 'won';
      dome.position.set(state.boss.x, 7, state.boss.z);
      if (
        (state.beast.id === 'drexl' && state.phase === 0) ||
        (state.beast.id === 'terentatek' && state.phase === 0)
      ) {
        state.targets.forEach((t, i) => {
          const l = lines[i];
          if (!l) return;
          const cable = state.beast.id === 'drexl';
          l.visible = cable ? t.done : !t.done;
          if (!l.visible) return;
          const a = l.geometry.attributes.position;
          a.setXYZ(0, t.x, 1.3, t.z);
          a.setXYZ(1, state.boss.x, cable ? 8 : 10, state.boss.z + 2);
          a.needsUpdate = true;
        });
      }
    },
  };
}
