import { THREE, material, mesh } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
export const chronicleFaunaSpecies = [
  'loth-wolf',
  'iriaz',
  'ferrazid-hound',
  'krykna-hatchling',
  'shyrack',
  'tibidee',
  'fathier-foal',
];
export function buildChronicleFauna(scene, p, scale = 1) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group(),
    limbs = [];
  root.name = p.name;
  root.scale.setScalar(scale);
  root.add(body);
  body.add(head);
  scene.add(root);
  const skin = material(p.color),
    accent = material(p.accent),
    dark = material('#25231f');
  const oval = (g, m, s, v) => ellipsoid(g, m, s, v);
  const limb = (x, y, z, dx, dy, dz) => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    body.add(j);
    rod(j, skin, [0, 0, 0], [dx, dy, dz], 0.1, 0.055);
    rod(j, accent, [dx, dy, dz], [dx * 1.25, -y, dz * 1.2], 0.07, 0.04);
    limbs.push(j);
    return j;
  };
  if (p.species === 'tibidee') {
    oval(body, skin, [0.32, 0.35, 0.8], [0, 2.5, 0]);
    head.position.set(0, 2.6, -0.75);
    oval(head, accent, [0.26, 0.24, 0.28], [0, 0, 0]);
    const wingMat = material(p.accent, {
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const j = new THREE.Group();
        j.position.set(side * 0.2, 2.5, 0.25 - i * 0.55);
        body.add(j);
        const wing = mesh(new THREE.SphereGeometry(1, 12, 8), wingMat, j, side * 0.9, 0, 0.15);
        wing.scale.set(1.1, 0.045, 0.55 - i * 0.1);
        rod(j, skin, [0, 0, 0], [side * 1.7, 0, 0.25], 0.025, 0.008);
        limbs.push(j);
      }
      rod(head, skin, [side * 0.12, 0.12, -0.1], [side * 0.3, 0.75, -0.35], 0.025, 0.008);
      oval(head, dark, [0.08, 0.09, 0.05], [side * 0.19, 0.05, -0.24]);
    }
    rod(body, accent, [0, 2.5, 0.65], [0, 2.4, 1.5], 0.15, 0.02);
  } else if (p.species === 'fathier-foal') {
    oval(body, skin, [0.58, 0.8, 1.12], [0, 1.45, 0.1]);
    head.position.set(0, 2.85, -1);
    rod(body, skin, [0, 1.8, -0.7], [0, 2.8, -1], 0.32, 0.23);
    oval(head, skin, [0.3, 0.43, 0.52], [0, 0, 0]);
    oval(head, accent, [0.22, 0.21, 0.36], [0, -0.15, -0.35]);
    for (const side of [-1, 1]) {
      for (const z of [-0.6, 0.8]) {
        const leg = limb(side * 0.42, 1.2, z, side * 0.05, -0.65, 0.06);
        oval(leg, dark, [0.16, 0.13, 0.22], [side * 0.0625, -1.07, 0.072]);
      }
      const ear = oval(head, skin, [0.15, 0.57, 0.1], [side * 0.25, 0.47, 0.05]);
      ear.rotation.z = -side * 0.35;
      oval(head, dark, [0.05, 0.07, 0.035], [side * 0.26, 0.1, -0.3]);
    }
    rod(body, skin, [0, 1.85, 1], [0, 1.1, 1.7], 0.13, 0.035);
    for (let i = 0; i < 6; i++)
      rod(
        body,
        accent,
        [0, 2.65 - i * 0.13, -1 + i * 0.11],
        [0, 2.35 - i * 0.13, -0.9 + i * 0.11],
        0.07,
        0.025
      );
  } else if (p.species === 'krykna-hatchling') {
    oval(body, skin, [0.7, 0.45, 0.8], [0, 0.65, 0.25]);
    head.position.set(0, 0.65, -0.6);
    oval(head, accent, [0.42, 0.4, 0.28], [0, 0, 0]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        limb(side * 0.45, 0.8, -0.5 + i * 0.5, side * 0.8, 0.15, -0.2 + i * 0.15);
      for (let i = 0; i < 2; i++)
        oval(head, dark, [0.085, 0.085, 0.06], [side * (0.12 + i * 0.15), 0.12, -0.24]);
    }
  } else if (['shyrack', 'tibidee'].includes(p.species)) {
    oval(body, skin, [0.3, 0.4, 0.65], [0, 1.5, 0]);
    head.position.set(0, 1.6, -0.6);
    oval(head, accent, [0.22, 0.25, 0.3], [0, 0, 0]);
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.2, 1.6, 0);
      body.add(wing);
      const g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([0, 0, 0, side * 1.7, 0.1, 0.3, side * 0.8, 0, 1], 3)
      );
      g.computeVertexNormals();
      const membrane = material(p.color, { side: THREE.DoubleSide });
      mesh(g, membrane, wing);
      rod(wing, accent, [0, 0, 0], [side * 1.7, 0.1, 0.3], 0.045, 0.02);
      limbs.push(wing);
      rod(head, accent, [side * 0.12, 0.1, 0], [side * 0.2, 0.5, 0.1], 0.06, 0.01);
    }
  } else {
    const deer = p.species === 'iriaz',
      wolf = p.species === 'loth-wolf';
    oval(
      body,
      skin,
      [deer ? 0.46 : 0.48, deer ? 0.6 : 0.43, deer ? 0.9 : 0.85],
      [0, deer ? 1.45 : 1.05, 0]
    );
    head.position.set(0, deer ? 2.08 : 1.35, -0.85);
    oval(head, skin, [0.28, 0.35, 0.4], [0, 0, 0]);
    oval(head, accent, [0.2, 0.2, 0.34], [0, -0.1, -0.32]);
    for (const side of [-1, 1]) {
      for (const z of [-0.58, 0.58]) limb(side * 0.32, deer ? 1.1 : 0.8, z, side * 0.04, -0.4, 0);
      const ear = mesh(
        new THREE.ConeGeometry(wolf ? 0.14 : 0.12, wolf ? 0.4 : 0.35, 5),
        skin,
        head,
        side * 0.2,
        0.4,
        0
      );
      ear.rotation.z = side * 0.25;
      oval(head, dark, [0.055, 0.055, 0.04], [side * 0.23, 0.08, -0.28]);
      if (deer) {
        rod(head, accent, [side * 0.15, 0.2, 0.1], [side * 0.32, 1, 0.15], 0.055, 0.015);
        rod(head, accent, [side * 0.25, 0.65, 0.14], [side * 0.65, 0.8, 0.2], 0.04, 0.01);
      }
      if (!wolf && !deer) {
        for (let i = 0; i < 4; i++)
          rod(
            body,
            accent,
            [0, 1.25, -0.2 + i * 0.25],
            [0, 1.8 - i * 0.06, -0.3 + i * 0.25],
            0.1,
            0.02
          );
      }
    }
    rod(
      body,
      skin,
      [0, deer ? 1.5 : 1.1, 0.75],
      [0, deer ? 1.15 : 0.7, wolf ? 1.65 : 1.3],
      wolf ? 0.16 : 0.08,
      0.025
    );
    if (wolf) oval(body, accent, [0.55, 0.53, 0.42], [0, 1.2, -0.45]);
  }
  const rest = limbs.map((l) => l.quaternion.clone());
  consolidateRig(root);
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  return {
    root,
    body,
    legs: limbs,
    resetAnimation() {
      limbs.forEach((l, i) => l.quaternion.copy(rest[i]));
      body.position.y = 0;
      head.rotation.set(0, 0, 0);
    },
    animate({ time, phase, moving, mood }) {
      limbs.forEach((l, i) => {
        l.quaternion.copy(rest[i]);
        if (['shyrack', 'tibidee'].includes(p.species))
          l.rotation.z = Math.sin(time * 6) * (i ? -0.4 : 0.4);
        else l.rotation.x = moving ? Math.sin(phase + i * Math.PI) * 0.3 : 0;
      });
      body.position.y = ['shyrack', 'tibidee'].includes(p.species)
        ? Math.sin(time * 3) * 0.12
        : moving
          ? Math.abs(Math.sin(phase)) * 0.04
          : 0;
      head.rotation.y = Math.sin(time * 0.7) * 0.1;
      head.rotation.x = mood === 'fleeing' ? -0.1 : 0;
    },
  };
}
