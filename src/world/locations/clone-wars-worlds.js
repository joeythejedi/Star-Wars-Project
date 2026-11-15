import { buildEraWorld } from './old-republic-worlds.js';
import { buildReinforcementWorld } from './clone-wars-reinforcement-worlds.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { cloneWarsCharacters } from '../../characters/definitions/clone-wars-roster.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';

// Authored scenery sits outside the objective lanes. Collision is registered before batching.
export function buildCloneWarsWorld(scene, planet, obstacles, layout) {
  if (buildEraWorld(scene, planet, obstacles, layout)) return true;
  if (buildReinforcementWorld(scene, planet, obstacles, layout)) return true;
  const c = cloneWarsCharacters.find((c) => c.world === planet.id);
  if (!c) return false;
  const group = new THREE.Group();
  group.name = `archive-scenery-${c.id}`;
  scene.add(group);
  const stone = material(c.ground),
    dark = material('#343b40'),
    metal = material('#8a969c', { metalness: 0.5 }),
    wood = material('#756349');
  const glow = material(c.color, { emissive: c.color, emissiveIntensity: 0.7 });
  const cyl = (x, z, r, h, mat = stone, y = h / 2) =>
    mesh(new THREE.CylinderGeometry(r, r * 1.12, h, 12), mat, group, x, y, z);
  const arch = (x, z, w, h, mat = stone) => {
    for (const s of [-1, 1]) box(group, mat, [1.2, h, 1.8], [x + (s * w) / 2, h / 2, z]);
    box(group, mat, [w + 1.2, 1, 1.8], [x, h, z]);
  };
  const soft = (part) => {
    part.traverse((o) => {
      o.userData.noMovementCollision = true;
      o.userData.noCombat = true;
    });
    return part;
  };
  if (['kit', 'shaakti', 'trench', 'fives'].includes(c.id)) {
    // A real roof and end bulkheads make these dry interiors readable at eye level.
    const roof = box(group, dark, [87, 1, 99], [0, 12.5, -4]);
    roof.name = 'archive-roof';
    for (const z of [-53, 45]) box(group, metal, [87, 12, 1], [0, 6, z]);
    for (const z of [-42, -20, 2, 24]) {
      box(group, metal, [84, 0.35, 0.7], [0, 11.6, z]);
      const strip = box(group, glow, [24, 0.06, 0.22], [0, 11.35, z]);
      soft(strip);
    }
  }
  switch (c.id) {
    case 'wrecker': {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const x = side * 41,
            z = 30 - i * 17;
          box(group, dark, [6, 2.8, 11], [x, 1.4, z]);
          for (const dx of [-2, 2]) box(group, stone, [1.1, 5.5, 9], [x + dx, 3, z]);
          const hull = mesh(
            new THREE.CylinderGeometry(3, 4, 10, 8, 1, true),
            metal,
            group,
            x,
            6,
            z
          );
          hull.rotation.x = Math.PI / 2;
        }
        box(group, metal, [1.4, 14, 1.4], [side * 31, 7, -46]);
      }
      box(group, metal, [64, 1.2, 2], [0, 14, -46]);
      for (const x of [-20, 20]) {
        cyl(x, 37, 2, 3, wood);
        box(group, glow, [2.5, 0.12, 0.12], [x, 2.5, 34.95]);
      }
      arch(0, -50, 14, 10, metal);
      break;
    }
    case 'tech': {
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = side * 40,
            z = -43 + i * 15;
          cyl(x, z, 1, 13 + (i % 3), wood);
          const crown = mesh(
            new THREE.SphereGeometry(1, 10, 8),
            material('#3c624b'),
            group,
            x,
            13 + (i % 3),
            z
          );
          crown.scale.set(6, 3, 6);
        }
      for (const x of [-20, 20]) {
        box(group, metal, [7, 4, 5], [x, 2, 35]);
        for (let j = 0; j < 3; j++) box(group, glow, [0.2, 2, 0.1], [x - 2 + j * 2, 2, 32.45]);
      }
      for (const z of [-48, 42]) arch(0, z, 12, 8, metal);
      break;
    }
    case 'barriss': {
      const cap = material('#b9a3cb'),
        stalk = material('#899d75');
      for (const side of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = side * (37 + (i % 2) * 5),
            z = -45 + i * 13;
          cyl(x, z, 0.8, 7 + (i % 3), stalk);
          const crown = mesh(new THREE.SphereGeometry(1, 16, 8), cap, group, x, 7 + (i % 3), z);
          crown.scale.set(4.5, 1.3, 4.5);
          for (let j = 0; j < 3; j++)
            soft(box(group, glow, [0.12, 0.7, 0.12], [x + (j - 1) * 1.6, 6 + (i % 3), z - 2]));
        }
      for (const x of [-18, 18]) {
        box(group, metal, [4, 1.3, 2.5], [x, 0.65, 37]);
        box(group, glow, [0.6, 0.15, 0.05], [x, 0.9, 35.72]);
        box(group, glow, [0.15, 0.6, 0.05], [x, 0.9, 35.71]);
      }
      break;
    }
    case 'hunter': {
      const leaves = material('#344b35');
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = side * 40,
            z = -44 + i * 15;
          cyl(x, z, 1.2, 17 + (i % 3), wood);
          for (let j = 0; j < 3; j++) {
            const crown = mesh(
              new THREE.SphereGeometry(1, 10, 8),
              leaves,
              group,
              x + side * j,
              15 + j * 2,
              z
            );
            crown.scale.set(7, 3, 7);
          }
          const brace = box(group, wood, [0.7, 6, 0.8], [x - side * 2, 2, z]);
          brace.rotation.z = side * 0.65;
        }
      for (const z of [-48, 40]) {
        box(group, wood, [12, 0.8, 4], [0, 0.4, z]);
        for (const x of [-5, 5]) cyl(x, z, 0.3, 5, wood);
      }
      break;
    }
    case 'fives': {
      const white = material('#c4d6dc'),
        glass = material('#72b7cb', { transparent: true, opacity: 0.3, roughness: 0.2 });
      for (const side of [-1, 1]) {
        box(group, white, [1.2, 11, 96], [side * 43, 5.5, -4]);
        for (const z of [-40, -20, 0, 20]) {
          box(group, white, [5, 1, 7], [side * 36, 0.5, z]);
          cyl(side * 36, z, 1.5, 4.5, glass, 3.25);
          cyl(side * 36, z, 1.6, 0.3, metal, 5.65);
          box(group, glow, [0.15, 2, 1.2], [side * 32.9, 2.5, z]);
          box(group, dark, [0.8, 1.5, 1.8], [side * 32.3, 0.75, z]);
        }
      }
      arch(0, -51, 15, 8, white);
      break;
    }

    case 'crosshair':
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          box(group, metal, [6, 3 + (i % 2), 8], [side * 37, 1.5, -35 + i * 15]);
          box(group, dark, [1, 12, 1], [side * 40, 6, -35 + i * 15]);
          box(group, metal, [10, 0.6, 1], [side * 36, 11, -35 + i * 15]);
        }
      for (const z of [-18, 8]) box(group, metal, [10, 1.1, 2], [0, 0.55, z]);
      break;
    case 'commandos':
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          box(group, stone, [7, 5, 9], [side * 38, 2.5, -39 + i * 16]);
          cyl(side * 31, -39 + i * 16, 1.5, 5, metal);
        }
      for (const x of [-8, 8]) box(group, metal, [3, 1.2, 3], [x, 0.6, 7]);
      break;
    case 'durge':
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          cyl(side * 37, -43 + i * 14, 1.8, 7 + (i % 3), stone);
          box(group, stone, [8, 0.7, 3], [side * 37, 7 + (i % 3), -43 + i * 14]);
        }
      break;
    case 'bokatan':
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          box(group, stone, [9, 9 + (i % 3) * 4, 10], [side * 40, 4.5 + (i % 3) * 2, -40 + i * 15]);
          for (let y = 2; y < 9; y += 3)
            box(group, metal, [9.1, 0.3, 10.1], [side * 40, y, -40 + i * 15]);
        }
      for (const x of [-8, 8]) box(group, metal, [2, 1.2, 5], [x, 0.6, 4]);
      break;

    case 'mace':
      for (const [x, z] of [
        [-39, 12],
        [38, -24],
        [-35, -42],
      ]) {
        cyl(x, z, 2.1, 8, wood);
        mesh(new THREE.ConeGeometry(2.8, 2.3, 12), wood, group, x, 9, z);
        for (let i = 0; i < 4; i++) {
          const sail = box(group, material('#d2c4a2'), [0.75, 6, 0.15], [x, 7, z + 2.4]);
          sail.rotation.z = (i * Math.PI) / 2;
        }
      }
      for (const x of [-22, 22])
        for (const z of [10, -30]) {
          box(group, wood, [9, 0.45, 7], [x, 0.225, z]);
          for (let i = 0; i < 9; i++)
            soft(
              mesh(
                new THREE.ConeGeometry(0.22, 1.3, 5),
                material('#c4b576'),
                group,
                x - 3.6 + i * 0.9,
                0.95,
                z
              )
            );
        }
      arch(0, -49, 13, 5, wood);
      break;
    case 'aayla':
      for (const [x, z] of [
        [-39, 8],
        [38, 12],
        [-39, -34],
        [36, -40],
        [0, -51],
      ]) {
        cyl(x, z, 3.2, 4, wood);
        mesh(new THREE.ConeGeometry(4.3, 3, 16), material('#9b955e'), group, x, 5.5, z);
        box(group, dark, [1, 2, 0.12], [x, 1, z + 3.25]);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 15; i++) {
          const x = s * (43 + (i % 3)),
            z = -51 + i * 6;
          const stem = mesh(
            new THREE.CylinderGeometry(0.08, 0.17, 8 + (i % 4), 6),
            wood,
            group,
            x,
            4,
            z
          );
          stem.rotation.z = s * 0.15;
          soft(mesh(new THREE.ConeGeometry(0.8, 4, 6), material('#b7ac72'), group, x, 8, z));
        }
      for (const x of [-34, 34]) cyl(x, 29, 2, 1.6, stone);
      break;
    case 'kit':
      // Sealed pressure windows are beyond the walkable floor, with reef silhouettes outside.
      for (const s of [-1, 1]) {
        box(group, metal, [1, 9, 94], [s * 42, 4.5, -5]);
        for (let i = 0; i < 7; i++) {
          const z = -45 + i * 13;
          box(group, glow, [0.2, 5, 9], [s * 41.4, 4, z]);
          const coral = mesh(
            new THREE.ConeGeometry(3, 11, 7),
            material(i % 2 ? '#ac829e' : '#628e9a'),
            group,
            s * 49,
            4,
            z
          );
          soft(coral);
          for (const branch of [-1, 1]) {
            const arm = mesh(
              new THREE.ConeGeometry(0.75, 5, 7),
              material('#a98da7'),
              group,
              s * 49 + branch * 1.2,
              5,
              z + branch * 1.1
            );
            arm.rotation.z = branch * 0.5;
            soft(arm);
          }
        }
      }
      for (const z of [21, -30]) arch(0, z, 30, 10, metal);
      for (const s of [-1, 1])
        for (const z of [-27, 8]) {
          cyl(s * 35, z, 2.3, 4, metal);
          box(group, glow, [0.2, 2, 0.1], [s * 35, 2, z + 2.4]);
        }
      break;
    case 'kiadi':
      for (const x of [-5, 5]) box(group, metal, [0.2, 0.04, 88], [x, 0.03, -5]);
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = s * (36 + (i % 2) * 3),
            z = -46 + i * 15;
          cyl(x, z, 1.8, 1.2, metal);
          const crystal = mesh(
            new THREE.OctahedronGeometry(2.7, 0),
            material('#bfd6dc', { metalness: 0.25 }),
            group,
            x,
            4,
            z
          );
          crystal.scale.y = 1.9;
        }
      arch(0, -51, 17, 9, metal);
      for (const x of [-34, 34]) box(group, dark, [6, 3, 5], [x, 1.5, 23]);
      break;
    case 'luminara':
      for (const z of [23, 0, -25, -49]) {
        for (const s of [-1, 1]) {
          const rib = cyl(s * 35, z, 2, 11, stone);
          rib.rotation.z = s * 0.25;
          const upper = box(group, stone, [18, 1.3, 2], [s * 27, 10, z]);
          upper.rotation.z = -s * 0.25;
        }
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          box(group, dark, [4, 2.3, 5], [s * 41, 1.15, -42 + i * 16]);
          box(group, glow, [0.15, 0.8, 0.15], [s * 38.8, 2, -42 + i * 16]);
        }
      arch(0, -51, 14, 8, stone);
      break;
    case 'shaakti':
      for (const s of [-1, 1]) {
        box(group, material('#d4dce0'), [2, 8, 95], [s * 42, 4, -5]);
        for (const z of [-40, -20, 0, 20]) {
          box(group, glow, [0.1, 3, 7], [s * 40.8, 4, z]);
          cyl(s * 34, z, 1.8, 2, metal);
          const target = mesh(
            new THREE.TorusGeometry(0.65, 0.08, 8, 24),
            glow,
            group,
            s * 34,
            3.5,
            z
          );
          soft(target);
        }
      }
      arch(0, 20, 29, 9, material('#dce3df'));
      arch(0, -51, 17, 8, metal);
      for (const s of [-1, 1]) box(group, dark, [5, 2, 5], [s * 26, 1, -35]);
      break;
    case 'cody':
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) {
          const x = s * (43 + (i % 3) * 2),
            z = -52 + i * 12;
          const rock = mesh(
            new THREE.CylinderGeometry(3.6, 5, 22 + (i % 3) * 6, 7),
            stone,
            group,
            x,
            8,
            z
          );
          rock.rotation.z = s * 0.08;
        }
      for (const [x, z] of [
        [-35, 17],
        [35, 7],
        [-35, -36],
        [34, -43],
      ]) {
        box(group, metal, [6, 1.4, 6], [x, 0.7, z]);
        arch(x, z, 5, 5, wood);
      }
      for (const x of [-8, 8]) box(group, glow, [0.15, 0.04, 12], [x, 0.04, 26]);
      break;
    case 'aurra':
      for (const [x, z, a] of [
        [-37, 9, 0.3],
        [37, 16, -0.4],
        [-38, -35, -0.2],
        [36, -39, 0.35],
      ]) {
        const hull = box(group, material('#846c56', { metalness: 0.5 }), [7, 5, 13], [x, 2.5, z]);
        hull.rotation.y = a;
        for (let i = 0; i < 3; i++) box(group, dark, [2, 2, 2], [x + (i - 1) * 2, 6, z]);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const boom = box(group, metal, [1, 14, 1], [s * 44, 7, -45 + i * 20]);
          boom.rotation.z = s * 0.24;
        }
      arch(0, -51, 16, 6, metal);
      break;
    case 'vizsla':
      for (const s of [-1, 1])
        for (const z of [15, -14, -43]) {
          cyl(s * 36, z, 3.1, 8, dark);
          cyl(s * 36, z, 2.1, 2, metal, 9);
          box(
            group,
            material('#bd733d', { emissive: '#ac4421', emissiveIntensity: 0.8 }),
            [1.7, 2, 0.12],
            [s * 36, 3, z + 3.3]
          );
        }
      for (const z of [23, -34]) {
        arch(0, z, 28, 11, metal);
        box(group, dark, [27, 1, 2], [0, 10, z]);
      }
      arch(0, -51, 14, 8, metal);
      break;
    case 'trench':
      for (const s of [-1, 1]) {
        box(group, dark, [2, 9, 94], [s * 42, 4.5, -5]);
        for (let i = 0; i < 5; i++) {
          const z = -43 + i * 17;
          box(group, metal, [3, 2, 5], [s * 35, 1, z]);
          box(group, glow, [0.15, 1, 3], [s * 33.4, 2, z]);
          box(group, glow, [0.1, 4, 9], [s * 40.8, 4, z]);
        }
      }
      cyl(0, -26, 5, 0.5, metal);
      soft(
        mesh(
          new THREE.IcosahedronGeometry(2.3, 1),
          new THREE.MeshBasicMaterial({ color: '#8eaee5', wireframe: true }),
          group,
          0,
          3,
          -26
        )
      );
      arch(0, -51, 16, 8, metal);
      break;
  }
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  consolidateRig(group);
  return true;
}
