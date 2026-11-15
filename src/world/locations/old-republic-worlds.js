import { eraCharacters } from '../../characters/definitions/old-republic-content.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildEraWorld(scene, planet, obstacles, layout) {
  const c = eraCharacters.find((c) => c.world === planet.id);
  if (!c) return false;
  const root = new THREE.Group();
  root.name = `archive-scenery-${c.id}`;
  scene.add(root);
  const stone = material(c.ground),
    metal = material('#556575', { metalness: 0.5 }),
    dark = material('#29343d'),
    gold = material('#b89e70'),
    glow = material(c.color, { emissive: c.color, emissiveIntensity: 0.8 });
  const soft = (o) => {
    o.userData.noMovementCollision = true;
    o.userData.noCombatCollision = true;
    return o;
  };
  const column = (x, z, h = 18) => {
    mesh(new THREE.CylinderGeometry(1, 1.4, h, 14), stone, root, x, h / 2, z);
    mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 14), gold, root, x, h, z);
  };
  if (['malgus', 'revan', 'satele'].includes(c.id)) {
    for (const x of [-30, 30])
      for (const z of [27, 6, -16, -42]) column(x, z, c.id === 'malgus' ? 26 : 16);
    for (const z of [29, -19, -52]) {
      const arch = mesh(new THREE.TorusGeometry(30, 0.7, 8, 40, Math.PI), stone, root, 0, 12, z);
      soft(arch);
    }
    if (c.id === 'malgus') {
      soft(box(root, dark, [77, 1, 105], [0, 44, -5]));
      soft(box(root, stone, [90, 31, 2], [0, 15.5, -54]));
      for (const x of [-12, -6, 0, 6, 12]) {
        soft(box(root, gold, [0.4, 18 - Math.abs(x) * 0.4, 0.2], [x, 18, -52.8]));
      }
      for (const z of [22, -2, -29]) {
        const carpet = soft(box(root, material('#6b5c57'), [12, 0.04, 17], [0, 0.03, z]));
      }
      for (let i = 0; i < 20; i++) {
        const p = soft(
          mesh(
            new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.2),
            stone,
            root,
            (i % 2 ? -1 : 1) * (34 + (i % 4)),
            0.2,
            27 - i * 4
          )
        );
        p.rotation.y = i;
      }
    } else if (c.id === 'revan') {
      for (const x of [-43, 43])
        for (const z of [18, -24]) {
          box(root, stone, [15, 10, 20], [x, 5, z]);
          soft(
            mesh(
              new THREE.SphereGeometry(10, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
              material('#638c79'),
              root,
              x,
              10,
              z
            )
          );
        }
      const seal = soft(
        mesh(new THREE.CylinderGeometry(9, 10, 0.15, 32), gold, root, 0, 0.05, -22)
      );
    } else {
      for (let i = 0; i < 28; i++) {
        const a = i * 2.399,
          r = 57 + (i % 5) * 3;
        mesh(
          new THREE.DodecahedronGeometry(5 + (i % 4)),
          stone,
          root,
          Math.sin(a) * r,
          3,
          Math.cos(a) * r
        );
      }
      for (const x of [-24, 24]) {
        box(root, stone, [7, 4, 6], [x, 2, -38]);
        soft(mesh(new THREE.OctahedronGeometry(2), glow, root, x, 6, -38));
      }
    }
  } else if (c.id === 'bastila') {
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = side * 46,
          z = 30 - i * 17,
          h = 22 + (i % 3) * 8;
        box(root, metal, [12, h, 11], [x, h / 2, z]);
        for (let y = 4; y < h; y += 4) soft(box(root, glow, [12.1, 0.15, 11.1], [x, y, z]));
      }
    for (const z of [24, -40]) {
      soft(box(root, metal, [90, 2, 9], [0, 23, z]));
      for (const x of [-30, 30]) column(x, z, 23);
    }
  } else if (c.id === 'hk47') {
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * 42,
          z = 27 - i * 18;
        box(root, dark, [9, 15 + (i % 3) * 5, 13], [x, 7.5, z]);
        soft(
          box(
            root,
            material(i % 2 ? '#815d9b' : '#568f98', {
              emissive: i % 2 ? '#815d9b' : '#568f98',
              emissiveIntensity: 0.8,
            }),
            [0.15, 4, 7],
            [x - side * 4.6, 10, z]
          )
        );
        for (const y of [3, 6, 9]) soft(box(root, metal, [9.2, 0.16, 13.2], [x, y, z]));
      }
    for (const z of [26, -20, -48]) soft(box(root, metal, [89, 1.5, 3], [0, 22, z]));
  } else {
    for (const side of [-1, 1])
      for (const z of [20, -2, -25, -45]) {
        mesh(new THREE.CylinderGeometry(3.2, 3.2, 22, 20), metal, root, side * 29, 11, z);
        soft(mesh(new THREE.CylinderGeometry(1.8, 1.8, 21, 20), glow, root, side * 29, 11, z));
        for (const y of [2, 9, 16, 22])
          mesh(new THREE.TorusGeometry(3.3, 0.3, 8, 24), gold, root, side * 29, y, z).rotation.x =
            Math.PI / 2;
      }
    for (const z of [30, -14, -50]) soft(box(root, dark, [70, 1, 5], [0, 25, z]));
  }
  dressEraLocation(root, c, { stone, metal, dark, gold, glow }, soft);
  registerScenery(root, obstacles, layout, { clearObjectives: true });
  consolidateRig(root);
  return true;
}

function dressEraLocation(root, c, m, soft) {
  const group = new THREE.Group();
  group.name = 'era-location-details-' + c.id;
  root.add(group);
  const b = (mat, size, p, name) => {
    const v = soft(box(group, mat, size, p));
    v.name = name;
    return v;
  };
  if (c.id === 'malgus')
    for (const side of [-1, 1])
      for (const z of [17, -8, -38]) {
        b(m.dark, [2, 8, 9], [side * 32, 4, z], 'temple-archive-shelf');
        for (let y = 1; y < 8; y += 1.2)
          for (let k = 0; k < 6; k++)
            b(
              k % 2 ? m.gold : m.stone,
              [0.3, 0.75, 0.55],
              [side * 30.85, y, z - 3.7 + k * 1.45],
              'archive-volume'
            );
      }
  if (c.id === 'revan')
    for (const side of [-1, 1])
      for (const z of [14, -24]) {
        b(m.stone, [5, 0.7, 10], [side * 30, 0.35, z], 'enclave-garden-rim');
        b(material('#486b40'), [4.4, 0.3, 9.4], [side * 30, 0.85, z], 'enclave-garden-bed');
        for (let k = 0; k < 5; k++)
          soft(
            mesh(
              new THREE.ConeGeometry(0.5, 1.4, 7),
              material('#71905a'),
              group,
              side * 30,
              1.5,
              z - 3 + k * 1.5
            )
          );
      }
  if (c.id === 'bastila')
    for (const side of [-1, 1])
      for (const z of [14, -30]) {
        b(m.dark, [4, 2.2, 0.3], [side * 31, 6, z], 'transit-departure-panel');
        for (let row = 0; row < 4; row++)
          b(
            m.glow,
            [2.8 - row * 0.35, 0.09, 0.04],
            [side * 31, 6.7 - row * 0.4, z - 0.18],
            'departure-row'
          );
        const sign = b(m.gold, [0.14, 1.4, 0.08], [side * 29, 5.9, z - 0.2], 'transit-arrow');
        sign.rotation.z = (side * Math.PI) / 4;
      }
  if (c.id === 'satele')
    for (const side of [-1, 1])
      for (const z of [24, 4, -19, -43]) {
        b(m.stone, [1.1, 3.2, 1], [side * 28, 1.6, z], 'ancient-forge-waystone');
        for (let j = 0; j < 3; j++) {
          const glyph = b(
            m.gold,
            [0.09, 0.45, 0.04],
            [side * 28 + (j - 1) * 0.2, 2, z - 0.52],
            'waystone-glyph'
          );
          glyph.rotation.z = (j - 1) * 0.3;
        }
      }
  if (c.id === 'hk47')
    for (const side of [-1, 1]) {
      b(m.metal, [1.2, 18, 1.2], [side * 33, 9, -19], 'cargo-crane-mast');
      b(m.metal, [16, 0.8, 0.8], [side * 26, 18, -19], 'cargo-crane-arm');
      b(m.dark, [0.09, 6, 0.09], [side * 20, 15, -19], 'cargo-hoist');
      b(m.gold, [3, 2.5, 3], [side * 20, 10.8, -19], 'suspended-cargo');
    }
  if (c.id === 'quigon')
    for (const side of [-1, 1]) {
      for (const z of [20, -2, -25, -45])
        for (const offset of [-5, 5]) {
          b(m.gold, [0.12, 2.1, 0.12], [side * 24, 1.05, z + offset], 'generator-safety-post');
          b(m.metal, [0.14, 0.12, 10], [side * 24, 1.8, z], 'generator-safety-rail');
        }
    }
  if (c.biome === 'interior') {
    if (c.id !== 'malgus') b(m.dark, [76, 1, 111], [0, 29, -8], 'interior-ceiling');
    for (const x of [-18, 18])
      for (const z of [21, -5, -34])
        b(m.glow, [0.22, 0.12, 12], [x, c.id === 'malgus' ? 28 : 26, z], 'interior-light-strip');
  }
}
