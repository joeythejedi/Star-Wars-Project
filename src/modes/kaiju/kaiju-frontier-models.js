import { THREE, box, mesh } from '../../world/geometry/frontlines-primitives.js';
export const frontierCreatureIds = new Set(['oggdo', 'terentatek', 'drexl', 'colo', 'fambaa']);
export function buildFrontierCreature(beast, r) {
  const {
    body,
    mats: m,
    joint,
    ellipsoid: e,
    segment,
    spike,
    mouth,
    eyes,
    footLeg,
    longArm,
    heads,
    arms,
    tails,
  } = r;
  let head, jaw;
  const ball = (parent, at, size, mat = m.skin) => e(parent, mat, at, size);
  if (beast.id === 'oggdo') {
    ball(body, [0, 3, 0], [4.5, 2.8, 4.1]);
    ball(body, [0, 2.1, 2.7], [3.7, 1.3, 2.3], m.light);
    head = joint(body, [0, 4, 2]);
    heads.push(head);
    ball(head, [0, 0, 0], [3.7, 2.2, 2.9]);
    jaw = mouth(head, m, [0, -0.7, 2.3], 3, 1.1, 18);
    eyes(head, m, 1.4, 1.9, 2, 0.37);
    ball(head, [0, 2.05, 1.2], [0.55, 0.55, 0.4], m.dark);
    ball(head, [0, 2.08, 1.53], [0.37, 0.37, 0.16], m.eye);
    for (const side of [-1, 1]) {
      footLeg(side, 2.4, 2.2, 3, -1, 1.15);
      segment(body, m.skin, [side * 3, 3, 1], [side * 4, 0.7, 4], 0.5);
      for (let i = 0; i < 4; i++)
        ball(body, [side * (1.4 + i * 0.6), 4.8 - i * 0.15, -1], [0.35, 0.4, 0.38], m.shade);
    }
    const tongue = joint(body, [0, 2.5, 4.5]);
    tongue.name = 'oggdo-tongue';
    segment(tongue, m.flesh, [0, 0, 0], [0, -0.7, 3], 0.35, 0.18);
    tails.push(tongue);
    for (const side of [-1, 1]) {
      ball(body, [side * 1.2, 2.4, 5], [0.32, 0.26, 0.34], m.flesh);
      segment(body, m.flesh, [side * 0.7, 2.2, 4.3], [side * 1.5, 1.1, 5], 0.22);
    }
  } else if (beast.id === 'terentatek') {
    ball(body, [0, 6, 0], [3.9, 4.5, 2.9]);
    ball(body, [0, 5, 2], [2.4, 3, 0.7], m.light);
    for (const side of [-1, 1]) {
      footLeg(side, 3, 2.8, 2.2, 0, 1.15);
      longArm(side, 9, 8.1, 1.1, 3.5);
      for (let i = 0; i < 4; i++)
        spike(
          body,
          m.bone,
          [side * (2 + i * 0.25), 8.4 + i * 0.7, -1.4],
          [0.5, 2.3, 0.6],
          [0, 0, -side * 0.5]
        );
      ball(body, [side * 3.5, 1.3, 1], [0.6, 0.6, 0.7], m.flesh);
    }
    for (let i = 0; i < 4; i++)
      spike(body, m.bone, [0, 8 + i * 0.7, -2.4], [0.65, 2.5, 0.65], [-0.6, 0, 0]);
    head = joint(body, [0, 10.2, 1.2]);
    heads.push(head);
    ball(head, [0, 0, 0], [2.4, 2.1, 2]);
    jaw = mouth(head, m, [0, -0.6, 1.7], 1.8, 1, 14);
    eyes(head, m, 0.5, 1.7, 1.15, 0.22);
    for (const side of [-1, 1]) {
      segment(head, m.bone, [side * 1.6, -1, 1.6], [side * 2, 1.5, 2.4], 0.3, 0.04);
      spike(head, m.bone, [side * 1.5, 1.5, -0.5], [0.5, 2.1, 0.5], [0, 0, -side * 0.3]);
    }
  } else if (beast.id === 'drexl') {
    ball(body, [0, 5, 0], [2.3, 4.2, 2.5]);
    ball(body, [0, 2, 2.6], [1.6, 1.6, 1.4], m.light);
    head = joint(body, [0, 10, 1.8]);
    heads.push(head);
    ball(head, [0, 0, 0], [1.65, 2.1, 2]);
    segment(head, m.bone, [0, -0.4, 1.5], [0, -1, 4], 0.7, 0.15);
    jaw = mouth(head, m, [0, -0.5, 2], 1.3, 0.75, 12);
    eyes(head, m, 0.55, 1.7, 0.9, 0.22);
    for (const side of [-1, 1]) {
      footLeg(side, 3, 2.6, 1.7, -1, 0.65);
      const wing = joint(body, [side * 2, 8, 0]);
      arms.push(wing);
      wing.name = 'drexl-wing';
      const points = [
        [0, 0, 0],
        [side * 10, 1, -1],
        [side * 4, -6.8, 2],
      ];
      const geometry = new THREE.BufferGeometry().setFromPoints(
        points.map((p) => new THREE.Vector3(...p))
      );
      geometry.setIndex([0, 1, 2]);
      geometry.computeVertexNormals();
      mesh(
        geometry,
        new THREE.MeshStandardMaterial({
          color: beast.color,
          side: THREE.DoubleSide,
          roughness: 0.9,
        }),
        wing
      );
      segment(wing, m.bone, points[0], points[1], 0.2, 0.06);
      segment(wing, m.bone, points[1], points[2], 0.16, 0.05);
      segment(wing, m.skin, points[0], points[2], 0.3, 0.12);
      ball(body, [side * 6, 1.2, 2], [0.65, 0.6, 0.65], m.flesh);
      for (const x of [5, 8])
        ball(body, [side * x, x === 5 ? 8 : 6, x === 5 ? 2 : 0], [0.65, 0.7, 0.6], m.light);
    }
    const tail = joint(body, [0, 3, -2]);
    tails.push(tail);
    segment(tail, m.skin, [0, 0, 0], [0, 0, -7], 0.6, 0.05);
  } else if (beast.id === 'colo') {
    const curve = [
      [0, 2, -16],
      [-4, 3, -11],
      [0, 6, -5],
      [0, 10, 1],
      [0, 15, 4],
    ];
    for (let i = 0; i < curve.length - 1; i++)
      segment(body, m.skin, curve[i], curve[i + 1], 3.3 - i * 0.4, 3 - i * 0.35);
    for (let i = 0; i < 7; i++)
      spike(body, m.light, [0, 4 + i * 1.6, -10 + i * 2], [0.25, 2.3, 1.6], [-0.3, 0, 0]);
    head = joint(body, [0, 15, 4]);
    heads.push(head);
    ball(head, [0, 0, 0], [2.1, 2.7, 2.5]);
    jaw = mouth(head, m, [0, -0.8, 2], 1.6, 1.5, 18);
    eyes(head, m, 0.7, 2, 1.25, 0.3);
    for (const side of [-1, 1]) {
      const claw = joint(body, [side * 3, 9, 2]);
      arms.push(claw);
      segment(claw, m.skin, [0, 0, 0], [side * 3, -7.4, 5], 0.7, 0.4);
      ball(claw, [side * 3, -7.4, 5], [0.9, 0.8, 1.4]);
      for (const j of [-1, 1])
        segment(
          claw,
          m.bone,
          [side * 3 + j * 0.45, -7.4, 5],
          [side * 3 + j * 0.8, -6.9, 7],
          0.25,
          0.04
        );
      for (let i = 0; i < 4; i++)
        box(body, m.shade, [0.08, 0.8, 0.45], [side * 1.9, 9 + i * 0.7, 3.7]);
      segment(body, m.light, [side * 2, 7, -2], [side * 7, 5, -7], 0.5, 0.025);
    }
  } else if (beast.id === 'fambaa') {
    ball(body, [0, 7, -1], [4.8, 3.6, 6]);
    ball(body, [0, 7, 5], [2.4, 2.6, 3]);
    head = joint(body, [0, 11, 6]);
    heads.push(head);
    ball(head, [0, 0, 0], [2.2, 2.3, 2.8]);
    ball(head, [0, -0.7, 2], [2.5, 1.2, 1.6], m.light);
    eyes(head, m, 0.5, 2.3, 1.5, 0.25);
    jaw = mouth(head, m, [0, -1.3, 2.6], 1.6, 0.35, 8);
    for (const side of [-1, 1]) for (const z of [-4, 3]) footLeg(side, 5, 4.6, 3.2, z, 1.25);
    box(body, m.metal, [7.4, 1.3, 9], [0, 10.4, -1]);
    for (const x of [-3, 3])
      for (const z of [-3, 1]) {
        box(body, m.metal, [1.5, 2, 1.5], [x, 9, z]);
        ball(body, [x, 9, z + 0.8], [0.4, 0.5, 0.12], m.eye);
      }
    for (const side of [-1, 1]) {
      segment(body, m.dark, [side * 3, 10, 1], [side * 4, 1.3, 2], 0.18);
      ball(body, [side * 4, 1.3, 2], [0.6, 0.6, 0.6], m.metal);
    }
    const shield = mesh(new THREE.TorusGeometry(2.3, 0.24, 8, 32), m.metal, body, 0, 12.5, -1);
    shield.rotation.x = Math.PI / 2;
    shield.name = 'fambaa-generator';
    segment(body, m.dark, [0, 10, 3], [0, 1.8, 7], 0.2);
    ball(body, [0, 1.8, 7], [0.7, 0.6, 0.5], m.metal);
    const tail = joint(body, [0, 7, -6]);
    tails.push(tail);
    segment(tail, m.skin, [0, 0, 0], [0, -1, -6], 0.9, 0.08);
  }
  return { head, jaw };
}
export function animateFrontierCreature(rig, s) {
  const id = rig.beast.id;
  if (!frontierCreatureIds.has(id)) return;
  if (id === 'oggdo') {
    const tongue = rig.tails[0];
    tongue.scale.z =
      s.attack?.name === 'tongue-lash'
        ? 1 + Math.sin(Math.min(1, s.attack.age / s.attack.duration) * Math.PI) * 3
        : 0.3;
  }
  if (id === 'drexl')
    rig.arms.forEach((w, i) => {
      w.rotation.z = Math.sin(s.time * 3) * (s.phase === 1 ? 0.025 : 0.12) * (i % 2 ? 1 : -1);
    });
  if (id === 'colo') rig.body.rotation.z = Math.sin(s.time * 0.9) * 0.035;
  if (id === 'fambaa') {
    const g = rig.body.getObjectByName('fambaa-generator');
    if (g) {
      g.rotation.z = s.time * 0.6;
      g.visible = s.phase === 0;
    }
  }
  if (s.status === 'won' && id === 'colo')
    rig.body.position.y -= Math.min(1, rig.defeatTime / 3) * 8;
}
