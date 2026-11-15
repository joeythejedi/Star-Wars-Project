import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
const supported = new Set(['acklay', 'rathtar', 'klorslug', 'mynock']);
export function buildHatchling(beast, scene) {
  if (!supported.has(beast.id)) return null;
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  root.name = beast.id + '-juvenile';
  const skin = material(beast.color, { roughness: 0.83 }),
    dark = material('#302d31'),
    ivory = material('#d8c9a3'),
    eye = material('#c6b953', { emissive: '#605715' });
  const limbs = [],
    wings = [],
    feelers = [];
  const oval = (parent, mat, scale, pos) => {
    const o = mesh(new THREE.SphereGeometry(1, 16, 10), mat, parent, ...pos);
    o.scale.set(...scale);
    return o;
  };
  const limb = (side, z, length) => {
    const joint = new THREE.Group();
    joint.position.set(side * 0.3, 0.75, z);
    body.add(joint);
    const upper = mesh(
      new THREE.CylinderGeometry(0.07, 0.11, length, 10),
      skin,
      joint,
      side * length * 0.45,
      0,
      0
    );
    upper.rotation.z = -side * (Math.PI / 2 - 0.3);
    oval(joint, skin, [0.13, 0.12, 0.13], [side * length * 0.85, -0.03, 0]);
    const lower = mesh(
      new THREE.ConeGeometry(0.09, 0.8, 7),
      dark,
      joint,
      side * length * 0.85,
      -0.35,
      0
    );
    lower.rotation.z = side * 0.2 + Math.PI;
    limbs.push({ joint, side, z });
  };
  if (beast.id === 'acklay') {
    oval(body, skin, [0.48, 0.3, 0.65], [0, 0.95, 0]);
    oval(body, skin, [0.4, 0.36, 0.42], [0, 1.12, 0.52]);
    for (const side of [-1, 1]) for (const z of [-0.4, 0.08, 0.5]) limb(side, z, 0.85);
    for (const side of [-1, 1]) {
      oval(body, eye, [0.07, 0.085, 0.07], [side * 0.19, 1.25, 0.86]);
      const claw = mesh(new THREE.ConeGeometry(0.1, 0.32, 8), ivory, body, side * 0.2, 0.91, 0.88);
      claw.rotation.x = -0.7;
    }
    oval(body, eye, [0.065, 0.075, 0.065], [0, 1.39, 0.78]);
    for (const side of [-1, 0, 1]) {
      const crest = mesh(new THREE.ConeGeometry(0.11, 0.38, 8), skin, body, side * 0.2, 1.43, 0.38);
      crest.rotation.z = -side * 0.35;
    }
  } else if (beast.id === 'rathtar') {
    oval(body, skin, [0.58, 0.53, 0.6], [0, 0.67, 0]);
    oval(body, dark, [0.28, 0.27, 0.08], [0, 0.68, 0.56]);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const joint = new THREE.Group();
      joint.position.set(Math.sin(a) * 0.35, 0.55, Math.cos(a) * 0.35);
      body.add(joint);
      const points = [
        [0, 0, 0],
        [Math.sin(a) * 0.5, -0.22, Math.cos(a) * 0.5],
        [Math.sin(a) * 0.75, -0.35, Math.cos(a) * 0.75],
      ];
      mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
          12,
          0.075,
          7,
          false
        ),
        skin,
        joint
      );
      feelers.push(joint);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const tooth = mesh(
        new THREE.ConeGeometry(0.045, 0.13, 6),
        ivory,
        body,
        Math.sin(a) * 0.2,
        0.68 + Math.cos(a) * 0.2,
        0.64
      );
      tooth.rotation.z = -a;
    }
  } else if (beast.id === 'klorslug') {
    for (let i = 0; i < 4; i++)
      oval(
        body,
        i % 2 ? skin : dark,
        [0.43 - i * 0.045, 0.33 - i * 0.025, 0.35],
        [0, 0.55, -i * 0.4]
      );
    oval(body, skin, [0.48, 0.4, 0.36], [0, 0.65, 0.3]);
    for (const side of [-1, 1]) {
      for (const z of [0, -0.45, -0.9]) limb(side, z, 0.42);
      oval(body, eye, [0.06, 0.06, 0.045], [side * 0.22, 0.8, 0.62]);
      const jaw = mesh(
        new THREE.TorusGeometry(0.23, 0.065, 7, 12, Math.PI),
        ivory,
        body,
        side * 0.18,
        0.5,
        0.65
      );
      jaw.rotation.z = (side * Math.PI) / 2;
    }
  } else {
    oval(body, skin, [0.3, 0.25, 0.56], [0, 0.95, 0]);
    oval(body, dark, [0.2, 0.12, 0.14], [0, 0.9, 0.55]);
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.18, 1, 0);
      body.add(wing);
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.3);
      shape.lineTo(side * 1.1, -0.12);
      shape.lineTo(side * 0.75, -0.45);
      shape.lineTo(0, -0.2);
      shape.closePath();
      const membrane = mesh(
        new THREE.ShapeGeometry(shape),
        material(beast.accent, { side: THREE.DoubleSide, roughness: 0.9 }),
        wing
      );
      membrane.rotation.x = Math.PI / 2;
      for (const edge of [-0.45, -0.12]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.01, 0.3),
          new THREE.Vector3(side * 0.55, 0.01, edge * 0.5),
          new THREE.Vector3(side * (edge < -0.2 ? 0.75 : 1.1), 0.01, edge),
        ]);
        mesh(new THREE.TubeGeometry(curve, 10, 0.017, 6, false), skin, wing);
      }
      wings.push({ joint: wing, side });
      const ear = mesh(new THREE.ConeGeometry(0.12, 0.4, 8), skin, body, side * 0.16, 1.27, 0.3);
      ear.rotation.z = side * 0.3;
      oval(body, eye, [0.055, 0.055, 0.05], [side * 0.15, 1.03, 0.47]);
    }
  }
  return {
    root,
    body,
    hatchling: true,
    kind: beast.id,
    limbs,
    wings,
    feelers,
    healthHeight: beast.id === 'mynock' ? 1.9 : 1.75,
    last: null,
    travel: 0,
  };
}
export function animateHatchling(rig, state, m, dt) {
  const distance = rig.last ? Math.hypot(m.x - rig.last.x, m.z - rig.last.z) : 0;
  if (distance < 3) rig.travel += distance;
  rig.last = { x: m.x, z: m.z };
  rig.root.position.set(m.x, 0, m.z);
  const phase = rig.travel * 7;
  for (const { joint, side, z } of rig.limbs) {
    joint.rotation.y = Math.sin(phase + z * 4 + (side < 0 ? Math.PI : 0)) * 0.24;
    joint.rotation.x = Math.cos(phase + z * 4) * 0.12;
  }
  for (const { joint, side } of rig.wings)
    joint.rotation.z = side * (0.12 + Math.sin(state.time * 10) * 0.32);
  for (const [i, joint] of rig.feelers.entries()) {
    joint.rotation.x = Math.sin(phase * 0.7 + i) * 0.16;
    joint.rotation.y = Math.sin(state.time * 2 + i) * 0.12;
  }
  rig.body.position.y =
    rig.kind === 'mynock'
      ? Math.sin(state.time * 4) * 0.1
      : Math.sin(phase * 2) * Math.min(0.035, distance * 2);
  rig.body.scale.z = m.windup > 0 ? 1 + 0.15 * Math.sin(Math.PI * Math.min(1, m.windup / 0.7)) : 1;
}
