import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { cloneWarsCharacters } from '../../characters/definitions/clone-wars-roster.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
const ids = new Set([
  'quinlan',
  'gallia',
  'saesee',
  'wolffe',
  'echo',
  'krell',
  'hondo',
  'bossk',
  'tambor',
  'poggle',
]);
export function buildReinforcementWorld(scene, planet, obstacles, layout) {
  const c = cloneWarsCharacters.find((c) => c.world === planet.id && ids.has(c.id));
  if (!c) return false;
  const group = new THREE.Group();
  group.name = `archive-scenery-${c.id}`;
  scene.add(group);
  const stone = material(c.ground),
    metal = material('#8c999a', { metalness: 0.55 }),
    dark = material('#343b3e'),
    wood = material('#746247');
  const glow = material(c.color, { emissive: c.color, emissiveIntensity: 0.7 });
  const soft = (o) => {
    o.traverse((p) => {
      p.userData.noMovementCollision = true;
      p.userData.noCombatCollision = true;
    });
    return o;
  };
  const cyl = (x, z, r, h, mat = stone, y = h / 2) =>
    mesh(new THREE.CylinderGeometry(r, r * 1.12, h, 12), mat, group, x, y, z);
  const arch = (x, z, w, h, mat = stone) => {
    for (const s of [-1, 1]) box(group, mat, [1.1, h, 1.6], [x + (s * w) / 2, h / 2, z]);
    box(group, mat, [w + 1.1, 0.9, 1.6], [x, h, z]);
  };
  if (c.id === 'quinlan') {
    // Shallow canal strips flank dry towpaths, keeping the ordinary ground controls intact.
    for (const s of [-1, 1]) {
      const water = mesh(
        new THREE.PlaneGeometry(8, 91),
        material('#47685e', { metalness: 0.3, roughness: 0.25 }),
        group,
        s * 38,
        -0.07,
        -5
      );
      water.rotation.x = -Math.PI / 2;
      soft(water);
      for (const z of [-43, -21, 1, 23]) {
        box(group, wood, [7, 0.7, 5], [s * 37, 0.35, z]);
        cyl(s * 42, z, 1.2, 6, wood);
        box(group, dark, [5, 3, 4], [s * 44, 1.5, z - 6]);
      }
      for (let i = 0; i < 5; i++) {
        const z = -45 + i * 18;
        cyl(s * 29, z, 0.4, 2.5, metal);
        box(group, glow, [0.6, 0.1, 0.6], [s * 29, 2.5, z]);
      }
    }
    arch(0, -51, 15, 7, wood);
    for (const s of [-1, 1]) box(group, stone, [5, 2, 7], [s * 24, 1, 17]);
  } else if (c.id === 'gallia') {
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const x = s * (40 + (i % 3) * 3),
          z = -52 + i * 13,
          h = 7 + (i % 4) * 3;
        const p = cyl(x, z, 2, h, stone);
        p.rotation.z = s * 0.07;
        if (i % 2 === 0) {
          cyl(x - s * 4, z + 4, 1.3, 2, dark);
          soft(
            mesh(
              new THREE.ConeGeometry(0.7, 6, 8),
              material('#b4a7a0', { transparent: true, opacity: 0.24 }),
              group,
              x - s * 4,
              4.5,
              z + 4
            )
          );
        }
      }
    for (const [x, z] of [
      [-34, 12],
      [35, 8],
      [-34, -33],
      [34, -40],
    ]) {
      cyl(x, z, 2, 3, metal);
      box(group, glow, [1.4, 0.15, 0.1], [x, 2, z + 2.2]);
    }
    arch(0, -51, 16, 8, metal);
    for (const z of [18, -29])
      for (const s of [-1, 1]) box(group, metal, [6, 1.1, 4], [s * 23, 0.55, z]);
  } else if (c.id === 'saesee') {
    for (const [x, z] of [
      [-37, 12],
      [37, 4],
      [-37, -35],
      [37, -40],
      [0, -51],
    ]) {
      cyl(x, z, 2, 5, metal);
      const dish = mesh(
        new THREE.SphereGeometry(3.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        metal,
        group,
        x,
        5.4,
        z
      );
      dish.rotation.x = Math.PI * 0.65;
      box(group, glow, [0.12, 3, 0.12], [x, 7, z]);
    }
    for (const s of [-1, 1])
      for (const z of [-20, 23]) {
        arch(s * 33, z, 6, 7, stone);
        box(group, dark, [4, 1.5, 3], [s * 34, 0.75, z + 6]);
      }
    arch(0, -51, 16, 8, metal);
  } else if (c.id === 'wolffe') {
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = s * (42 + (i % 2) * 3),
          z = -50 + i * 15;
        const rock = mesh(new THREE.DodecahedronGeometry(4, 0), stone, group, x, 4, z);
        rock.scale.y = 2 + (i % 3);
      }
    for (const [x, z] of [
      [-34, 17],
      [34, 13],
      [-35, -34],
      [35, -40],
    ]) {
      box(group, material('#c2bda5'), [6, 3.6, 6], [x, 1.8, z]);
      mesh(new THREE.ConeGeometry(4.5, 2, 4), wood, group, x, 4.6, z).rotation.y = Math.PI / 4;
      box(group, dark, [1.3, 2.4, 0.1], [x, 1.2, z + 3.1]);
      box(group, glow, [1.3, 0.6, 0.1], [x, 3, z + 3.15]);
    }
    for (const s of [-1, 1])
      for (const z of [-17, 24]) box(group, wood, [5, 0.7, 4], [s * 23, 0.35, z]);
    arch(0, -51, 15, 6, wood);
  } else if (c.id === 'echo') {
    box(group, dark, [87, 1, 99], [0, 12.5, -4]);
    for (const z of [-53, 45]) box(group, metal, [87, 12, 1], [0, 6, z]);
    for (const s of [-1, 1]) {
      box(group, metal, [1.5, 10, 95], [s * 42, 5, -5]);
      for (const z of [-43, -26, -9, 8, 25]) {
        box(group, dark, [4, 5, 6], [s * 35, 2.5, z]);
        for (let n = 0; n < 6; n++)
          box(group, glow, [0.12, 0.06, 3], [s * 32.9, 0.7 + n * 0.65, z]);
        box(group, metal, [5, 0.7, 6], [s * 35, 5.3, z]);
      }
    }
    for (const z of [-39, -15, 10, 30]) {
      arch(0, z, 27, 10, metal);
      soft(box(group, glow, [20, 0.06, 0.18], [0, 9.45, z]));
    }
  } else if (c.id === 'krell') {
    const root = material('#4c4d65'),
      leaf = material('#65768f');
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = s * (40 + (i % 3) * 2),
          z = -50 + i * 15;
        const trunk = cyl(x, z, 1.3, 11 + (i % 3) * 2, root);
        trunk.rotation.z = s * 0.18;
        for (let n = 0; n < 3; n++) {
          const cap = mesh(
            new THREE.SphereGeometry(3.2, 12, 8),
            leaf,
            group,
            x + s * n,
            8 + n * 2,
            z
          );
          cap.scale.y = 0.3;
          soft(cap);
        }
        soft(mesh(new THREE.SphereGeometry(0.23, 8, 6), glow, group, x - s * 2, 1.8, z + 2));
      }
    for (const z of [20, -9, -37]) arch(0, z, 28, 9, root);
    for (const s of [-1, 1]) for (const z of [-35, 8]) box(group, dark, [5, 2, 4], [s * 33, 1, z]);
  } else if (c.id === 'hondo') {
    for (const [x, z] of [
      [-37, 10],
      [37, 17],
      [-37, -36],
      [37, -41],
    ]) {
      box(group, wood, [7, 4, 9], [x, 2, z]);
      box(group, metal, [8, 0.6, 10], [x, 4.3, z]);
      box(group, dark, [1.4, 2.4, 0.1], [x, 1.2, z + 4.6]);
      const flag = soft(box(group, material('#963f35'), [3, 2, 0.05], [x + 3, 7, z]));
      flag.rotation.z = 0.1;
      cyl(x + 1, z, 0.12, 8, metal);
    }
    for (const s of [-1, 1])
      for (const z of [-24, 5, 28]) {
        cyl(s * 31, z, 1.3, 1.8, metal);
        box(group, wood, [3.5, 1.3, 3], [s * 24, 0.65, z - 5]);
      }
    arch(0, -51, 16, 6, metal);
  } else if (c.id === 'bossk') {
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = s * (41 + (i % 2) * 3),
          z = -50 + i * 14;
        cyl(x, z, 1.6, 15 + (i % 3) * 3, wood);
        const crown = soft(
          mesh(
            new THREE.SphereGeometry(6, 14, 8),
            material('#46634d'),
            group,
            x,
            15 + (i % 3) * 3,
            z
          )
        );
        crown.scale.y = 0.45;
        for (let n = 0; n < 2; n++)
          soft(
            mesh(
              new THREE.ConeGeometry(0.8, 3, 7),
              material('#729269'),
              group,
              x - s * (3 + n),
              1.5,
              z + 3
            )
          );
      }
    for (const [x, z] of [
      [-34, 12],
      [34, 6],
      [-34, -36],
      [34, -41],
    ]) {
      box(group, wood, [5, 2.6, 5], [x, 1.3, z]);
      mesh(new THREE.ConeGeometry(4, 2, 4), material('#655d44'), group, x, 3.6, z).rotation.y =
        Math.PI / 4;
      box(group, dark, [1, 2, 0.1], [x, 1, z + 2.6]);
    }
    for (const s of [-1, 1]) {
      const log = mesh(new THREE.CylinderGeometry(0.8, 0.8, 9, 10), wood, group, s * 23, 0.8, -10);
      log.rotation.z = Math.PI / 2;
    }
    arch(0, -51, 16, 7, wood);
  } else if (c.id === 'tambor') {
    for (const s of [-1, 1])
      for (const z of [-44, -20, 4, 27]) {
        cyl(s * 36, z, 2.8, 7, metal);
        cyl(s * 36, z, 2.4, 1, dark, 7.5);
        for (let n = 0; n < 3; n++) box(group, glow, [0.1, 0.8, 0.1], [s * 33.1, 2 + n * 1.3, z]);
        box(group, dark, [6, 1.2, 6], [s * 36, 0.6, z]);
      }
    for (const z of [22, -33]) arch(0, z, 28, 11, metal);
    cyl(0, -24, 4, 0.6, metal);
    soft(mesh(new THREE.TorusGeometry(2.6, 0.07, 8, 32), glow, group, 0, 3, -24));
    for (const s of [-1, 1]) box(group, metal, [2, 12, 96], [s * 44, 6, -5]);
  } else if (c.id === 'poggle') {
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = s * (40 + (i % 2) * 3),
          z = -51 + i * 15,
          h = 10 + (i % 3) * 5;
        mesh(new THREE.ConeGeometry(3.6, h, 7), stone, group, x, h / 2, z);
        cyl(x, z, 4, 1.3, dark);
      }
    for (const z of [20, -10, -39]) {
      arch(0, z, 27, 8, stone);
      for (const s of [-1, 1])
        box(group, material('#ac8a56'), [0.3, 2, 0.3], [s * 13.5, 7, z - 0.9]);
    }
    for (const s of [-1, 1])
      for (const z of [-33, 10]) {
        cyl(s * 32, z, 2.8, 2, stone);
        box(group, glow, [1, 0.2, 0.1], [s * 32, 1.8, z + 3]);
      }
    arch(0, -51, 15, 9, stone);
  }
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  consolidateRig(group);
  return true;
}
