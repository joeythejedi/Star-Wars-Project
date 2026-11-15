import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
export const secondFaunaSpecies = [
  'gelagrub',
  'kamino-skate',
  'mouse-droid-beetle',
  'convoree',
  'neek',
  'vine-snake',
  'puffer-pig',
  'scrap-crab',
];
export function buildSecondFauna(scene, p, scale = 1) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group(),
    tail = new THREE.Group(),
    legs = [],
    wings = [],
    segments = [];
  root.name = p.name;
  root.add(body);
  body.add(head, tail);
  root.scale.setScalar(scale);
  scene.add(root);
  const skin = material(p.color),
    accent = material(p.accent),
    dark = material('#303a34'),
    eye = material('#ebdba2');
  const oval = (g, m, s, v) => ellipsoid(g, m, s, v);
  const eyes = (x, y, z, r = 0.05) => {
    for (const s of [-1, 1]) {
      oval(head, dark, [r * 1.4, r * 1.4, r], [s * x, y, z]);
      oval(head, eye, [r * 0.5, r * 0.6, r * 0.3], [s * x, y, z - r]);
    }
  };
  const foot = (x, y, z, len, spread = 0.1) => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    body.add(j);
    rod(j, skin, [0, 0, 0], [Math.sign(x) * spread, -len * 0.5, 0], 0.045);
    rod(
      j,
      accent,
      [Math.sign(x) * spread, -len * 0.5, 0],
      [Math.sign(x) * spread, -len, -0.12],
      0.035,
      0.01
    );
    legs.push(j);
    return j;
  };
  const wing = (s, span, depth, y) => {
    const j = new THREE.Group();
    j.position.set(s * 0.2, y, 0.08);
    body.add(j);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(s * span, -0.3);
    shape.lineTo(s * span * 0.8, depth * 0.5);
    shape.lineTo(s * 0.3, depth);
    shape.closePath();
    const mat = skin.clone();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
    m.rotation.x = -Math.PI / 2;
    j.add(m);
    for (let i = 0; i < 3; i++)
      rod(
        j,
        accent,
        [0, 0, 0],
        [s * span * (1 - i * 0.3), 0, depth * (i * 0.3 - 0.2)],
        0.03,
        0.008
      );
    wings.push(j);
  };
  if (p.species === 'gelagrub') {
    for (let i = 0; i < 6; i++) {
      const j = new THREE.Group();
      j.position.set(0, 0.45, -0.65 + i * 0.28);
      body.add(j);
      oval(j, i % 2 ? skin : accent, [0.39 - i * 0.02, 0.3, 0.25], [0, 0, 0]);
      segments.push(j);
      for (const s of [-1, 1]) foot(s * 0.31, 0.35, -0.65 + i * 0.28, 0.29, 0.12);
    }
    head.position.set(0, 0.54, -0.83);
    oval(head, skin, [0.29, 0.27, 0.25], [0, 0, 0]);
    eyes(0.19, 0.08, -0.2);
    for (const s of [-1, 1])
      rod(head, dark, [s * 0.12, 0.16, 0], [s * 0.18, 0.43, -0.12], 0.025, 0.006);
  } else if (p.species === 'kamino-skate') {
    oval(body, skin, [0.45, 0.14, 0.65], [0, 1.2, 0]);
    head.position.set(0, 1.22, -0.4);
    oval(head, accent, [0.3, 0.12, 0.28], [0, 0, 0]);
    eyes(0.2, 0.08, -0.15);
    for (const s of [-1, 1]) wing(s, 1.25, 0.9, 1.22);
    tail.position.set(0, 1.2, 0.55);
    rod(tail, skin, [0, 0, 0], [0, -0.1, 1.35], 0.09, 0.008);
  } else if (p.species === 'mouse-droid-beetle') {
    oval(body, skin, [0.29, 0.16, 0.4], [0, 0.26, 0.05]);
    oval(body, accent, [0.025, 0.17, 0.35], [0, 0.29, 0.07]);
    head.position.set(0, 0.25, -0.32);
    oval(head, dark, [0.18, 0.12, 0.14], [0, 0, 0]);
    eyes(0.11, 0.04, -0.11, 0.035);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) foot(s * 0.22, 0.22, -0.24 + i * 0.22, 0.17, 0.15);
      rod(head, accent, [s * 0.09, 0.04, -0.1], [s * 0.26, 0.14, -0.35], 0.012);
    }
  } else if (p.species === 'convoree') {
    oval(body, skin, [0.25, 0.34, 0.29], [0, 0.57, 0]);
    head.position.set(0, 0.88, -0.12);
    oval(head, accent, [0.3, 0.28, 0.23], [0, 0, 0]);
    eyes(0.16, 0.02, -0.2, 0.09);
    rod(head, dark, [0, -0.02, -0.2], [0, -0.13, -0.35], 0.055, 0.008);
    for (const s of [-1, 1]) {
      wing(s, 0.48, 0.36, 0.67);
      foot(s * 0.12, 0.28, 0.02, 0.22, 0.02);
      rod(head, skin, [s * 0.2, 0.14, 0], [s * 0.3, 0.38, 0.06], 0.08, 0.008);
    }
    tail.position.set(0, 0.45, 0.27);
    for (const s of [-1, 0, 1]) rod(tail, skin, [0, 0, 0], [s * 0.1, -0.1, 0.48], 0.06, 0.008);
  } else if (p.species === 'neek') {
    oval(body, skin, [0.27, 0.29, 0.45], [0, 0.42, 0.05]);
    head.position.set(0, 0.62, -0.34);
    oval(head, skin, [0.2, 0.21, 0.25], [0, 0, 0]);
    eyes(0.15, 0.07, -0.2, 0.05);
    oval(head, accent, [0.12, 0.1, 0.18], [0, -0.05, -0.21]);
    for (const s of [-1, 1]) {
      oval(head, skin, [0.065, 0.23, 0.06], [s * 0.14, 0.28, 0.03]);
      for (const z of [-0.2, 0.3]) foot(s * 0.16, 0.31, z, 0.25, 0.03);
    }
    tail.position.set(0, 0.45, 0.44);
    rod(tail, accent, [0, 0, 0], [0, 0.1, 0.55], 0.045, 0.008);
  } else if (p.species === 'vine-snake') {
    for (let i = 0; i < 12; i++) {
      const j = new THREE.Group();
      j.position.set(0, 0.15, -0.85 + i * 0.15);
      body.add(j);
      oval(j, i % 2 ? skin : accent, [0.13 * (1 - i * 0.045), 0.12, 0.14], [0, 0, 0]);
      segments.push(j);
    }
    head.position.set(0, 0.18, -0.94);
    oval(head, skin, [0.18, 0.12, 0.23], [0, 0, 0]);
    eyes(0.13, 0.04, -0.16, 0.035);
  } else if (p.species === 'puffer-pig') {
    oval(body, skin, [0.51, 0.46, 0.65], [0, 0.7, 0.04]);
    head.position.set(0, 0.83, -0.48);
    oval(head, skin, [0.32, 0.29, 0.31], [0, 0, 0]);
    oval(head, accent, [0.19, 0.13, 0.12], [0, -0.07, -0.3]);
    eyes(0.22, 0.07, -0.23, 0.05);
    for (const s of [-1, 1]) {
      for (const z of [-0.33, 0.4]) foot(s * 0.34, 0.4, z, 0.32, 0.02);
      rod(head, skin, [s * 0.2, 0.18, 0.03], [s * 0.3, 0.41, 0.1], 0.1, 0.005);
      oval(head, dark, [0.025, 0.025, 0.02], [s * 0.07, -0.06, -0.42]);
    }
    tail.position.set(0, 0.8, 0.6);
    rod(tail, accent, [0, 0, 0], [0, 0.13, 0.25], 0.04, 0.015);
  } else {
    oval(body, skin, [0.43, 0.2, 0.4], [0, 0.32, 0.05]);
    head.position.set(0, 0.33, -0.28);
    oval(head, accent, [0.28, 0.15, 0.18], [0, 0, 0]);
    for (const s of [-1, 1]) {
      rod(head, accent, [s * 0.17, 0.06, -0.04], [s * 0.2, 0.27, -0.1], 0.025);
      oval(head, dark, [0.055, 0.06, 0.04], [s * 0.2, 0.28, -0.13]);
      for (let i = 0; i < 3; i++) foot(s * 0.32, 0.28, -0.22 + i * 0.25, 0.22, 0.27);
      const j = foot(s * 0.3, 0.35, -0.33, 0.08, 0.32);
      oval(j, accent, [0.16, 0.12, 0.22], [s * 0.31, -0.02, -0.2]);
      rod(j, dark, [s * 0.3, 0.02, -0.32], [s * 0.41, 0.07, -0.48], 0.045, 0.008);
    }
  }
  consolidateRig(body);
  root.userData.dynamic = true;
  root.traverse((o) => {
    o.userData.noMovementCollision = true;
    o.userData.noCombatCollision = true;
  });
  const animated = [body, head, tail, ...legs, ...wings, ...segments],
    rest = animated.map((j) => [j, j.position.clone(), j.quaternion.clone(), j.scale.clone()]);
  return {
    root,
    body,
    legs,
    resetAnimation() {
      for (const [j, v, q, s] of rest) {
        j.position.copy(v);
        j.quaternion.copy(q);
        j.scale.copy(s);
      }
    },
    animate({ time, phase, moving, mood }) {
      legs.forEach(
        (j, i) => (j.rotation.x = moving ? Math.sin(phase + (i % 2) * Math.PI) * 0.32 : 0)
      );
      tail.rotation.y = Math.sin(time * 1.6) * 0.2;
      head.rotation.y = Math.sin(time * 0.8) * 0.08;
      wings.forEach(
        (j, i) =>
          (j.rotation.z =
            (i ? 1 : -1) *
            Math.sin(time * (p.species === 'convoree' ? 9 : 3)) *
            (mood === 'fleeing' ? 0.5 : 0.14))
      );
      segments.forEach((j, i) => {
        if (p.species === 'vine-snake') {
          j.position.x = Math.sin(time * 3 - i * 0.5) * 0.12;
          j.rotation.y = Math.sin(time * 3 - i * 0.5) * 0.18;
        } else j.position.y = 0.45 + Math.sin(phase - i * 0.4) * (moving ? 0.055 : 0.01);
      });
      if (p.species === 'puffer-pig') {
        const f = mood === 'fleeing' ? 1.13 : 1;
        body.scale.setScalar(f + Math.sin(time * 2) * 0.01);
      } else
        body.position.y = wings.length
          ? Math.sin(time * 2) * 0.08
          : moving
            ? Math.abs(Math.sin(phase)) * 0.035
            : 0;
    },
  };
}
