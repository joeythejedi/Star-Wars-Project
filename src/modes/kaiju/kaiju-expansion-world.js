import { buildWalkerArena } from './kaiju-walker-world.js';
import { buildQueenArena } from './kaiju-queen-world.js';
import { buildWildsArena, buildWildsProp } from './kaiju-wilds-world.js';
import { buildFrontierArena, buildFrontierProp } from './kaiju-frontier-world.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
const biomes = new Set(['scrapyard', 'cargo', 'maelstrom', 'canyon', 'sanctuary']);
export function buildExpansionArena(beast, parent) {
  if (buildWalkerArena(beast, parent)) return true;
  if (buildQueenArena(beast, parent)) return true;
  if (buildWildsArena(beast, parent)) return true;
  if (buildFrontierArena(beast, parent)) return true;
  if (!biomes.has(beast.biome)) return false;
  const r = beast.radius,
    stone = material(beast.ground),
    dark = material('#303942'),
    steel = material('#52606c', { metalness: 0.65 }),
    glow = material(beast.accent, { emissive: beast.accent, emissiveIntensity: 1 });
  const beam = (a, b, radius = 0.15, surface = steel) => {
    const av = new THREE.Vector3(...a),
      bv = new THREE.Vector3(...b),
      d = bv.clone().sub(av);
    const m = mesh(new THREE.CylinderGeometry(radius, radius, d.length(), 8), surface, parent);
    m.position.copy(av.add(bv).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  if (beast.biome === 'scrapyard') {
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = side * (r + 3),
          z = -28 + i * 18;
        box(parent, steel, [4, 19, 5], [x, 9, z]);
        box(parent, dark, [6, 1.8, 8], [x, 19, z]);
        beam([x, 18, z], [side * 10, 20, z], 0.35);
        beam([side * 10, 20, z], [side * 10, 15, z], 0.15);
        mesh(new THREE.TorusGeometry(0.7, 0.17, 8, 16), steel, parent, side * 10, 14.5, z);
        for (let j = 0; j < 4; j++) {
          const scrap = box(
            parent,
            j % 2 ? dark : stone,
            [4, 1.5, 3],
            [x + Math.sin(j) * 4, 0.5 + j * 0.8, z + Math.cos(j) * 4]
          );
          scrap.rotation.y = j;
        }
      }
    for (let i = 0; i < 9; i++) box(parent, dark, [1.8, 0.06, 60], [-24 + i * 6, 0.02, 0]);
    for (const side of [-1, 1]) box(parent, glow, [2, 0.1, 64], [side * (r + 9), -0.4, 0]);
  } else if (beast.biome === 'cargo') {
    box(parent, dark, [r * 2.4, 0.8, r * 2.4], [0, 16, 0]);
    for (let i = -2; i <= 2; i++) {
      box(parent, steel, [1, 0.65, r * 2.3], [i * 13, 15.2, 0]);
      box(parent, glow, [8, 0.1, 0.2], [i * 13, 14.8, -10]);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2,
        x = Math.sin(a) * (r + 4),
        z = Math.cos(a) * (r + 4),
        stack = new THREE.Group();
      parent.add(stack);
      stack.position.set(x, 0, z);
      stack.rotation.y = a;
      for (let tier = 0; tier < 3; tier++) {
        box(stack, tier % 2 ? stone : steel, [7, 3.6, 6], [0, 2 + tier * 3.7, 0]);
        for (let j = 0; j < 5; j++)
          box(stack, dark, [0.12, 3.3, 0.12], [-2.5 + j * 1.25, 2 + tier * 3.7, 3.05]);
      }
      box(stack, glow, [5, 0.12, 0.1], [0, 9, 3.12]);
    }
    for (let z = -24; z < 29; z += 6) {
      box(parent, steel, [48, 0.05, 0.1], [0, 0.04, z]);
      for (const side of [-1, 1]) box(parent, glow, [0.7, 0.05, 2], [side * 24, 0.04, z]);
    }
    for (const side of [-1, 1]) beam([side * (r + 3), 13, -r], [side * (r + 3), 13, r], 0.4);
  } else if (beast.biome === 'maelstrom') {
    for (let x = -36; x <= 36; x += 6)
      for (let z = -36; z <= 36; z += 6)
        if (Math.hypot(x, z) < r - 3) {
          const plate = mesh(
            new THREE.CylinderGeometry(3.3, 3.3, 0.1, 6),
            (Math.round(x / 6) + Math.round(z / 6)) % 2 ? steel : dark,
            parent,
            x,
            0.03,
            z
          );
          plate.rotation.y = Math.PI / 6;
        }
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996,
        d = r + 15 + (i % 4) * 7,
        rock = mesh(
          new THREE.DodecahedronGeometry(3 + (i % 4)),
          stone,
          parent,
          Math.sin(a) * d,
          -8 + (i % 7) * 5,
          Math.cos(a) * d
        );
      rock.rotation.set(i, i * 0.5, i * 0.7);
    }
    const haloMaterial = new THREE.MeshBasicMaterial({
      color: beast.accent,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const ring = mesh(
        new THREE.TorusGeometry(28 + i * 9, 0.18, 6, 100),
        haloMaterial,
        parent,
        0,
        15,
        -90 - i * 3
      );
      ring.rotation.z = i * 0.4;
      ring.scale.y = 0.6;
    }
    for (const side of [-1, 1]) {
      box(parent, steel, [7, 4, 9], [side * (r + 3), 1, 15]);
      beam([side * (r + 3), 4, 15], [side * (r + 3), 11, 15], 0.4);
      mesh(new THREE.OctahedronGeometry(1.2), glow, parent, side * (r + 3), 12, 15);
    }
  } else if (beast.biome === 'canyon') {
    for (let i = 0; i < 25; i++) {
      const a = (i / 25) * Math.PI * 2,
        x = Math.sin(a) * (r + 5),
        z = Math.cos(a) * (r + 5),
        h = 12 + (i % 6) * 2;
      const mesa = mesh(
        new THREE.CylinderGeometry(3 + (i % 3), 5, h, 5),
        stone,
        parent,
        x,
        h / 2 - 1,
        z
      );
      mesa.rotation.y = i;
      for (let j = 0; j < 4; j++) {
        const rim = mesh(
          new THREE.CylinderGeometry(3.6 + (i % 3), 3.6 + (i % 3), 0.35, 5),
          dark,
          parent,
          x,
          2 + (j * (h - 3)) / 4,
          z
        );
        rim.rotation.y = i;
      }
      if (i % 5 === 0) beam([x, 9, z], [x * 0.75, 14, z * 0.75], 0.8, stone);
    }
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        rock = mesh(
          new THREE.DodecahedronGeometry(1.1 + (i % 3) * 0.4),
          dark,
          parent,
          Math.sin(a) * (r - 0.5),
          0.6,
          Math.cos(a) * (r - 0.5)
        );
      rock.scale.y = 0.6;
    }
  } else if (beast.biome === 'sanctuary') {
    const water = material('#527a86', { roughness: 0.22, metalness: 0.35 });
    const sea = mesh(new THREE.RingGeometry(r + 1, 130, 96), water, parent, 0, -0.35, 0);
    sea.rotation.x = -Math.PI / 2;
    const wet = new THREE.MeshBasicMaterial({
      color: '#8ab8bc',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const film = mesh(new THREE.CircleGeometry(r - 1, 80), wet, parent, 0, 0.07, 0);
    film.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        x = Math.sin(a) * (r + 3),
        z = Math.cos(a) * (r + 3),
        arch = new THREE.Group();
      parent.add(arch);
      arch.position.set(x, 0, z);
      arch.rotation.y = a;
      box(arch, stone, [2.4, 13, 3], [-4, 6, 0]);
      box(arch, stone, [2.4, 10 + (i % 3), 3], [4, 5, 0]);
      box(arch, stone, [10, 2, 3], [0, 12, 0]);
      box(arch, glow, [0.1, 6, 0.1], [-2.7, 7, 1.55]);
    }
    for (let i = 0; i < 5; i++) {
      const disc = mesh(
        new THREE.RingGeometry(9 + i * 6, 9.14 + i * 6, 64),
        glow,
        parent,
        0,
        0.08,
        0
      );
      disc.rotation.x = -Math.PI / 2;
    }
    for (const side of [-1, 1]) beam([side * 7, 0, -r], [side * 10, 6, -r], 0.65, stone);
  }
  return true;
}
export function buildExpansionProp(state, target, group, { steel, glow, stone, rod, surface }) {
  if (buildWildsProp(state, target, group)) return true;
  if (buildFrontierProp(state, target, group)) return true;
  const m = state.beast.phases[state.phase].mechanic;
  if (m === 'shatter') {
    mesh(new THREE.ConeGeometry(1.5, 5.5, 5), stone, group, 0, 2.7, 0);
    for (let i = 0; i < 3; i++)
      rod(group, glow, [-0.7 + i * 0.6, 1, 1], [0.1 + i * 0.4, 3.2, 1], 0.045);
  } else if (m === 'tether') {
    box(group, steel, [2.8, 0.5, 2.8], [0, 0.25, 0]);
    const spool = mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.8, 12), steel, group, 0, 1.4, 0);
    spool.rotation.z = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.9, 0.15, 6, 20), glow, group, 0.92, 1.4, 0).rotation.y =
      Math.PI / 2;
    rod(group, steel, [0, 1.4, 0], [-target.x * 0.5, 0.5, (-7 - target.z) * 0.5], 0.12);
  } else if (['relay', 'overload', 'seal', 'vent'].includes(m)) {
    box(group, steel, [2.1, 1.5, 1.7], [0, 0.75, 0]);
    box(group, glow, [1.5, 0.08, 1], [0, 1.55, 0]);
    if (m === 'vent') {
      for (let i = 0; i < 5; i++) box(group, steel, [0.15, 0.2, 1.5], [-0.6 + i * 0.3, 0.3, 1.3]);
      const plume = mesh(
        new THREE.ConeGeometry(1.2, 4, 12),
        surface('#bb9dff', 0.13),
        group,
        0,
        3.8,
        0
      );
      plume.rotation.z = Math.PI;
    } else if (m === 'seal') {
      for (const side of [-1, 1]) box(group, steel, [0.5, 5, 0.7], [side * 1.6, 2.5, -1]);
      box(group, steel, [3.7, 0.5, 0.7], [0, 5, -1]);
    } else {
      rod(group, steel, [0, 1.5, 0], [0, 4.2, 0], 0.2);
      for (let i = 0; i < 3; i++)
        mesh(
          new THREE.TorusGeometry(0.65, 0.1, 6, 18),
          glow,
          group,
          0,
          2.1 + i * 0.55,
          0
        ).rotation.x = Math.PI / 2;
    }
  } else return false;
  return true;
}
