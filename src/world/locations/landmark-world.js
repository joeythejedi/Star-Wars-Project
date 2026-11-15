import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { landmarkById } from '../catalog/landmark-content.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';

// Recognisable architecture lives around open encounter lanes; scenery cannot seal objective anchors.
export function buildLandmarkWorld(scene, planet, obstacles, layout, landmark = planet.id) {
  if (!landmarkById(landmark)) return false;
  const root = new THREE.Group();
  root.name = landmark;
  scene.add(root);
  const stone = material(planet.ground),
    ivory = material('#d1c6ab'),
    dark = material('#303943'),
    gold = material('#c6a65c', { metalness: 0.65, roughness: 0.28 }),
    glass = material('#6dd4e9', {
      emissive: '#2489ac',
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
  const soft = (o) => {
    o.userData.noMovementCollision = true;
    o.userData.noCombatCollision = true;
    return o;
  };
  const column = (x, z, height = 13, surface = ivory) => {
    mesh(new THREE.CylinderGeometry(0.9, 1.15, height, 12), surface, root, x, height / 2, z);
    mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.45, 12), gold, root, x, height, z);
  };
  const arch = (x, z, radius, surface = ivory) => {
    const a = mesh(new THREE.TorusGeometry(radius, 0.75, 8, 28, Math.PI), surface, root, x, 8, z);
    a.rotation.z = 0;
    column(x - radius, z, 8, surface);
    column(x + radius, z, 8, surface);
  };
  if (landmark === 'ilum-jedi-sanctuary') {
    soft(box(root, stone, [74, 2, 100], [0, 38, -7]));
    soft(box(root, stone, [10, 30, 3], [-36, 15, -51]));
    soft(box(root, stone, [10, 30, 3], [36, 15, -51]));
    for (const x of [-4, -2, 0, 2, 4])
      soft(mesh(new THREE.ConeGeometry(0.25, 9 - Math.abs(x), 5), gold, root, x, 12, -51));
    for (const x of [-29, 29]) for (const z of [21, -1, -23, -46]) column(x, z, 17, stone);
    for (const z of [24, -25, -50]) arch(0, z, 29, stone);
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? -1 : 1,
        z = 26 - Math.floor(i / 2) * 9;
      const crystal = mesh(
        new THREE.ConeGeometry(0.7 + (i % 3) * 0.15, 4 + (i % 4), 5),
        material('#8de5ff', { emissive: '#58a1c2', emissiveIntensity: 0.8 }),
        root,
        side * (38 + (i % 3)),
        2,
        z
      );
      crystal.rotation.z = side * 0.25;
    }
    const crest = mesh(new THREE.TorusGeometry(5, 0.15, 6, 48), gold, root, 0, 11, -51);
    soft(crest);
    for (const x of [-3, 0, 3]) soft(box(root, glass, [0.16, 6, 0.12], [x, 11, -51]));
  } else if (landmark === 'tatooine-lars-homestead') {
    const dome = (x, z, r, h) => {
      const d = mesh(
        new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        ivory,
        root,
        x,
        0,
        z
      );
      d.scale.y = h / r;
      box(root, dark, [2.5, 2.6, 0.2], [x, 1.3, z + r * 0.92]);
      arch(x, z + r * 0.94, 2, ivory);
    };
    dome(-36, -34, 9, 5);
    dome(36, -34, 11, 5.5);
    // A walled courtyard shows the sunken farm without introducing an inescapable hole.
    for (const x of [-7, 7]) soft(box(root, ivory, [1, 1.1, 15], [x, 0.55, -45]));
    soft(box(root, dark, [13, 0.03, 14], [0, 0.025, -45]));
    for (let i = 0; i < 12; i++) {
      const x = (i % 2 ? -1 : 1) * (38 + (i % 3) * 2),
        z = 26 - Math.floor(i / 2) * 11;
      mesh(new THREE.CylinderGeometry(0.22, 0.3, 6, 8), ivory, root, x, 3, z);
      for (const y of [2.5, 4, 5.5]) box(root, ivory, [2.4, 0.18, 0.6], [x, y, z]);
      mesh(new THREE.ConeGeometry(0.45, 1.2, 8), dark, root, x, 6.5, z);
    }
  } else if (landmark === 'coruscant-chancellor-office') {
    soft(box(root, dark, [76, 1, 105], [0, 27, -5]));
    const carpet = soft(
      mesh(new THREE.CircleGeometry(31, 64), material('#63353c'), root, 0, 0.04, -8)
    );
    carpet.rotation.x = -Math.PI / 2;
    for (const x of [-23, 23]) soft(box(root, gold, [0.7, 0.05, 86], [x, 26.4, -6]));
    for (const x of [-33, 33])
      for (const z of [20, -4, -28, -48]) column(x, z, 19, material('#813d42'));
    soft(box(root, glass, [64, 24, 0.15], [0, 13, -54]));
    for (let i = -4; i <= 4; i++) soft(box(root, dark, [0.45, 25, 0.4], [i * 8, 12.5, -53.7]));
    for (let i = 0; i < 30; i++) {
      const h = 16 + ((i * 17) % 43);
      soft(
        box(
          root,
          material(i % 2 ? '#5b657f' : '#454657'),
          [5 + (i % 3), h, 8],
          [-85 + i * 6, h / 2 - 12, -88 - (i % 5) * 9]
        )
      );
    }
    const desk = box(root, material('#633232'), [10, 1.8, 3.8], [0, 0.9, -46]);
    desk.rotation.y = 0.06;
    box(root, gold, [10.3, 0.14, 4], [0, 1.86, -46]);
    for (const x of [-28, 28]) {
      box(root, dark, [5, 1, 3], [x, 0.5, 12]);
      box(root, material('#984a4d'), [5, 2, 0.5], [x, 1.4, 13.3]);
    }
  } else if (landmark === 'naboo-otoh-gunga') {
    const shelter = soft(
      mesh(
        new THREE.SphereGeometry(66, 36, 24),
        material('#498d9b', {
          transparent: true,
          opacity: 0.065,
          side: THREE.BackSide,
          depthWrite: false,
        }),
        root,
        0,
        -12,
        -5
      )
    );
    shelter.scale.y = 0.8;
    for (const rotation of [0, Math.PI / 3, -Math.PI / 3]) {
      const rib = soft(mesh(new THREE.TorusGeometry(66, 0.22, 6, 72), gold, root, 0, -12, -5));
      rib.rotation.y = rotation;
      rib.scale.y = 0.8;
    }
    for (const [x, z, r] of [
      [-46, -6, 16],
      [46, -21, 20],
      [0, -68, 25],
      [-52, -56, 18],
      [54, 30, 15],
    ]) {
      const bubble = soft(mesh(new THREE.SphereGeometry(r, 28, 18), glass, root, x, r * 0.25, z));
      bubble.scale.y = 0.8;
      for (let i = 0; i < 6; i++) {
        const rib = soft(mesh(new THREE.TorusGeometry(r, 0.15, 5, 48), gold, root, x, r * 0.25, z));
        rib.rotation.y = (i * Math.PI) / 6;
        rib.scale.y = 0.8;
      }
      soft(mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.7, 0.8, 24), gold, root, x, 0, z));
    }
    for (let i = 0; i < 30; i++) {
      const a = i * 2.399,
        r = 57 + (i % 5) * 4;
      const stalk = soft(
        mesh(
          new THREE.ConeGeometry(0.7, 9 + (i % 5), 5),
          material('#547c75'),
          root,
          Math.sin(a) * r,
          3,
          Math.cos(a) * r
        )
      );
      stalk.rotation.z = Math.sin(i) * 0.4;
    }
    for (const z of [20, -23]) arch(0, z, 33, gold);
  } else if (landmark === 'naboo-theed-palace') {
    for (const x of [-30, 30]) for (const z of [23, 1, -21, -45]) column(x, z, 18);
    for (const z of [25, -48]) arch(0, z, 30);
    for (const x of [-44, 44]) {
      box(root, ivory, [15, 22, 85], [x, 11, -10]);
      mesh(
        new THREE.SphereGeometry(10, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        material('#568b7d'),
        root,
        x,
        23,
        -36
      );
      for (const z of [-36, -12, 12])
        box(root, dark, [0.15, 8, 3], [x - Math.sign(x) * 7.6, 12, z]);
    }
    for (const x of [-24, 24]) {
      mesh(new THREE.CylinderGeometry(3, 3.5, 0.7, 24), ivory, root, x, 0.35, 19);
      soft(mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.05, 24), glass, root, x, 0.74, 19));
      soft(mesh(new THREE.ConeGeometry(0.22, 2.5, 8), glass, root, x, 1.9, 19));
    }
  } else if (landmark === 'naboo-palace-hangar') {
    for (const x of [-33, 33]) for (const z of [21, 0, -21, -44]) column(x, z, 18);
    for (const z of [25, 0, -25, -51]) arch(0, z, 34);
    box(root, dark, [72, 1, 102], [0, 31, -5]);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const fighter = new THREE.Group();
        root.add(fighter);
        fighter.position.set(side * 29, 1.7, 15 - i * 23);
        fighter.rotation.y = (side * Math.PI) / 2;
        const yellow = material('#d8af3e', { metalness: 0.6 }),
          chrome = material('#becbd1', { metalness: 0.9, roughness: 0.15 });
        mesh(new THREE.ConeGeometry(0.8, 9, 12), yellow, fighter, 0, 0, 0).rotation.x =
          -Math.PI / 2;
        box(fighter, yellow, [10, 0.2, 2], [0, 0, -0.3]);
        for (const x of [-4.4, 4.4]) {
          mesh(new THREE.CylinderGeometry(0.35, 0.6, 7, 10), chrome, fighter, x, 0, 0).rotation.x =
            Math.PI / 2;
          mesh(new THREE.ConeGeometry(0.35, 4, 10), chrome, fighter, x, 0, -5).rotation.x =
            -Math.PI / 2;
        }
        mesh(new THREE.SphereGeometry(0.7, 12, 8), dark, fighter, 0, 0.5, 0.2).scale.set(
          0.7,
          0.5,
          1.3
        );
      }
    for (const x of [-18, 18]) soft(box(root, gold, [0.15, 0.03, 85], [x, 0.03, -5]));
  }
  registerScenery(root, obstacles, layout, { clearObjectives: true });
  consolidateRig(root);
  return true;
}
