import { registerArm } from './kaiju-choreography.js';
import { THREE, box, mesh, material } from '../../world/geometry/frontlines-primitives.js';
export const wildsCreatureIds = new Set(['krykna', 'mudhorn', 'gorax', 'klorslug', 'mynock']);
export function buildWildsCreature(beast, r) {
  const {
    body,
    mats: m,
    joint,
    ellipsoid: e,
    segment,
    spike,
    tube,
    mouth,
    eyes,
    footLeg,
    longArm,
    heads,
    arms,
    legs,
    tails,
  } = r;
  const ball = (parent, at, size, mat = m.skin) => e(parent, mat, at, size);
  let head, jaw;
  if (beast.id === 'krykna') {
    ball(body, [0, 6.5, 0], [4.2, 3.9, 4.8]);
    ball(body, [0, 2.3, 5], [1.9, 1.4, 1.3], m.flesh);
    head = joint(body, [0, 8.5, 3.4]);
    heads.push(head);
    ball(head, [0, 0, 0], [2.7, 2.6, 2.3], m.bone);
    jaw = mouth(head, m, [0, -1.1, 1.8], 1.8, 1, 14);
    eyes(head, m, 0.45, 1.9, 1.3, 0.19, true);
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = 3 - i * 2,
          root = joint(body, [side * 3.1, 7.1, z]);
        legs.push(root);
        const x = i === 0 ? 8 : 10,
          zFoot = i === 0 ? 2 : i === 2 ? -3 : z + 1;
        segment(root, m.shade, [0, 0, 0], [side * 5, 0.5, 0], 0.55, 0.4);
        const knee = joint(root, [side * 5, 0.5, 0]);
        const footAt = [side * (x - 8.1), -6.3, zFoot - z];
        segment(knee, m.skin, [0, 0, 0], footAt, 0.4, 0.15);
        const tip = joint(knee, footAt);
        ball(tip, [0, 0, 0], [0.4, 0.45, 0.4], m.flesh);
        spike(tip, m.bone, [0, -0.9, 0], [0.2, 1, 0.2]);
        registerArm(root, knee, tip);
      }
    for (let i = 0; i < 6; i++)
      spike(
        body,
        m.bone,
        [(i % 2 ? 1 : -1) * 2.2, 9 + i * 0.25, -1 - i * 0.45],
        [0.35, 1.5, 0.4],
        [0, 0, (i % 2 ? 1 : -1) * 0.3]
      );
  } else if (beast.id === 'mudhorn') {
    ball(body, [0, 6, -1], [4.6, 3.5, 6.2]);
    ball(body, [0, 5.7, 4.7], [3.7, 3.6, 3.6], m.shade);
    for (const side of [-1, 1]) for (const z of [-4, 2]) footLeg(side, 4.5, 4.1, 3.6, z, 1.1);
    head = joint(body, [0, 6, 5.5]);
    heads.push(head);
    ball(head, [0, 0, 0], [2.8, 2.6, 3]);
    ball(head, [0, -0.7, 2.3], [2.5, 1.3, 2], m.light);
    eyes(head, m, 0.65, 2.4, 1.9, 0.22);
    jaw = mouth(head, m, [0, -1.6, 2.9], 1.5, 0.35, 8);
    const horn = mesh(new THREE.ConeGeometry(0.95, 5.5, 12), m.bone, head, 0, 2, 3.2);
    horn.rotation.x = 0.6;
    for (let i = 0; i < 5; i++) {
      ball(body, [0, 8.2, -4 + i * 1.7], [3.9, 0.6, 0.6], m.shade);
      ball(body, [0, 8, 4 - i * 0.3], [1.4, 0.13, 0.3], m.light);
    }
    for (const side of [-1, 1]) {
      ball(body, [side * 4, 1.3, 2], [0.6, 0.6, 0.7], m.flesh);
      spike(head, m.skin, [side * 2.6, 1.1, 0], [0.6, 1.6, 0.5], [0, 0, -side * 0.5]);
    }
    const tail = joint(body, [0, 6, -7]);
    tails.push(tail);
    segment(tail, m.skin, [0, 0, 0], [0, -2, -2.5], 0.3, 0.06);
  } else if (beast.id === 'gorax') {
    ball(body, [0, 15, 0], [5, 7.8, 3.2]);
    ball(body, [0, 23, 0.6], [2.5, 3.8, 2.2]);
    ball(body, [0, 13, 2.7], [3.6, 5, 0.8], m.light);
    for (const side of [-1, 1]) {
      footLeg(side, 9, 8.6, 3.2, 0, 1.7);
      const arm = longArm(side, 22, 22, 1.6, 5);
      if (side === 1) {
        const club = joint(arm.hand, [0, 0, 0]);
        club.name = 'gorax-club';
        segment(club, m.shade, [0, 0, 0], [0, -1, 11], 1.1, 1.8);
        for (let j = 0; j < 4; j++) {
          const band = mesh(
            new THREE.TorusGeometry(1.2 + j * 0.15, 0.16, 6, 12),
            m.dark,
            club,
            0,
            -j * 0.25,
            3 + j * 2
          );
          band.rotation.x = Math.PI / 2;
        }
      }
      const cuff = mesh(
        new THREE.TorusGeometry(1.7, 0.18, 8, 18),
        m.metal,
        body,
        side * 3.2,
        1.2,
        0
      );
      cuff.rotation.x = Math.PI / 2;
    }
    head = joint(body, [0, 27, 1]);
    heads.push(head);
    ball(head, [0, 0, 0], [3.3, 3.6, 2.7]);
    ball(head, [0, -0.7, 2.2], [2.4, 1.6, 1.2], m.light);
    jaw = mouth(head, m, [0, -1, 2.9], 2.3, 1.1, 14);
    eyes(head, m, 0.8, 2.5, 1.7, 0.3);
    for (const side of [-1, 1]) {
      ball(head, [side * 3.2, 0.3, 0], [0.8, 1.3, 0.5], m.shade);
      for (let i = 0; i < 5; i++)
        spike(
          body,
          m.shade,
          [side * (3.3 + i * 0.23), 20 - i * 0.7, -1.7],
          [0.6, 2, 0.6],
          [0, 0, -side * 0.4]
        );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      spike(
        head,
        m.dark,
        [Math.sin(a) * 2.3, 2.7, Math.cos(a) * 1.7],
        [0.55, 1.6, 0.55],
        [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.3]
      );
    }
  } else if (beast.id === 'klorslug') {
    for (let i = 0; i < 7; i++) {
      const z = -9 + i * 2.7,
        y = 4.8 + Math.sin(i * 0.6) * 0.6;
      ball(body, [0, y, z], [3.8, 3.5, 2.2]);
      ball(body, [0, y + 2.7, z], [3.3, 1.2, 2.2], m.shade);
      for (const side of [-1, 1]) {
        const l = joint(body, [side * 3, 3, z]);
        legs.push(l);
        segment(l, m.skin, [0, 0, 0], [side * 2, -2.6, 0.5], 0.4, 0.08);
        spike(body, m.bone, [side * 2.8, y + 2.5, z], [0.3, 1.4, 0.4], [0, 0, -side * 0.4]);
      }
    }
    head = joint(body, [0, 7.6, 8]);
    heads.push(head);
    ball(head, [0, 0, 0], [3.6, 2.8, 3]);
    jaw = mouth(body, m, [0, 2, 6.5], 2.4, 1.2, 18);
    eyes(head, m, 0.5, 2.6, 1.8, 0.3);
    for (const side of [-1, 1]) {
      tube(
        body,
        m.bone,
        [
          [side * 2, 7, 7],
          [side * 4.6, 4.4, 9],
          [side * 4, 1.3, 6],
        ],
        0.45
      );
      ball(body, [side * 4, 1.3, 6], [0.6, 0.6, 0.6], m.flesh);
      segment(head, m.skin, [side * 1.5, 2, 0], [side * 2.6, 5, 2], 0.17, 0.04);
    }
    for (const [i, at] of [
      [-3, 9, 0],
      [3, 9, 0],
      [-3, 8, -5],
      [3, 8, -5],
    ].entries()) {
      const plate = joint(body, at);
      plate.name = `klor-plate-${i}`;
      ball(plate, [0, 0, 0], [0.7, 0.9, 1.2], m.bone);
    }
  } else if (beast.id === 'mynock') {
    ball(body, [0, 6.4, 0], [3.1, 4, 2.5]);
    ball(body, [0, 2.2, 3.4], [1.7, 1.6, 1.2], m.flesh);
    head = joint(body, [0, 9, 2.2]);
    heads.push(head);
    ball(head, [0, 0, 0], [2.1, 2.3, 2.1]);
    jaw = mouth(head, m, [0, -0.6, 2.1], 1.65, 1.65, 16);
    eyes(head, m, 0.8, 1.7, 1.4, 0.23);
    for (const side of [-1, 1]) {
      segment(head, m.shade, [side * 1.6, 1.3, 0], [side * 2.6, 3.6, 1], 0.4, 0.04);
      const wing = joint(body, [side * 2, 7, 0]);
      wing.name = 'mynock-wing';
      arms.push(wing);
      const points = [
        [0, 0, 0],
        [side * 10, 2, 0],
        [side * 8, -2, 4],
        [side * 3, -5.7, 3],
      ];
      const g = new THREE.BufferGeometry().setFromPoints(
        points.map((p) => new THREE.Vector3(...p))
      );
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      mesh(
        g,
        new THREE.MeshStandardMaterial({
          color: beast.color,
          side: THREE.DoubleSide,
          roughness: 0.9,
          map: m.skin.map,
        }),
        wing
      );
      for (let i = 1; i < points.length; i++)
        segment(wing, m.light, points[0], points[i], 0.15, 0.045);
      ball(body, [side * 5, 1.3, 3], [0.6, 0.5, 0.7], m.flesh);
    }
    const charge = material(beast.accent, { emissive: beast.accent, emissiveIntensity: 0.5 });
    for (const at of [
      [-3, 8, 2],
      [3, 8, 2],
      [0, 10, 3],
    ])
      ball(body, at, [0.7, 0.8, 0.6], charge);
    const tail = joint(body, [0, 5, -2]);
    tails.push(tail);
    segment(tail, m.skin, [0, 0, 0], [0, -1, -6], 0.7, 0.06);
  }
  return { head, jaw };
}
export function animateWildsCreature(rig, s) {
  const id = rig.beast.id;
  if (!wildsCreatureIds.has(id)) return;
  if (id === 'krykna')
    rig.legs.forEach((l, i) => (l.rotation.z = Math.sin(s.time * 2 + i) * 0.025));
  if (id === 'mudhorn' && s.attack?.name === 'mud-fling')
    rig.heads[0].rotation.y = Math.sin(s.attack.age * 9) * 0.25;
  if (id === 'gorax') {
    const club = rig.body.getObjectByName('gorax-club');
    if (club)
      club.rotation.x =
        s.attack?.name === 'timber-slam'
          ? -Math.sin(Math.min(1, s.attack.age / s.attack.duration) * Math.PI) * 1.1
          : 0;
  }
  if (id === 'klorslug')
    for (let i = 0; i < 4; i++) {
      const p = rig.body.getObjectByName(`klor-plate-${i}`);
      if (p) {
        p.rotation.z = s.attack?.name === 'molt' ? Math.sin(s.time * 7 + i) * 0.18 : 0;
      }
    }
  if (id === 'mynock')
    rig.arms.forEach(
      (a, i) =>
        (a.rotation.z = Math.sin(s.time * 2.4) * (i % 2 ? 1 : -1) * (s.phase === 1 ? 0.025 : 0.12))
    );
}
