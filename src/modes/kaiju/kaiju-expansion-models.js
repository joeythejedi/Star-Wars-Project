import { THREE, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export const expandedCreatureIds = new Set([
  'roggwart',
  'rathtar',
  'summa',
  'gundark',
  'mythosaur',
]);
export function buildExpandedCreature(beast, rig) {
  const {
    body,
    mats,
    arms,
    legs,
    tails,
    heads,
    joint,
    ellipsoid,
    segment,
    spike,
    tube,
    mouth,
    eyes,
    longArm,
    footLeg,
    hand,
    tail,
  } = rig;
  let head, jaw;
  if (beast.id === 'roggwart') {
    ellipsoid(body, mats.skin, [0, 7, 0], [3, 4, 2.4]);
    footLeg(-1, 4.3, 4.2, 1.9, 0, 1.1);
    footLeg(1, 4.3, 4.2, 1.9, 0, 1.1);
    for (const side of [-1, 1]) {
      const arm = longArm(side, 10, 7.6, 1.1, 3);
      box(arm.shoulder, mats.metal, [2.6, 2, 2.6], [0, 0.3, 0]);
      segment(body, mats.metal, [side * 2.5, 4.3, -0.6], [side * 2.4, 0.6, 0.4], 0.28);
      for (let i = 0; i < 3; i++) box(body, mats.metal, [1.5, 0.45, 1.4], [side * 2, 1.2 + i, 0]);
      tube(
        body,
        mats.dark,
        [
          [side * 2.3, 9, -1],
          [side * 3.2, 6, -1.8],
          [side * 2.1, 3.3, -1],
        ],
        0.22
      );
    }
    for (let i = 0; i < 4; i++) box(body, mats.metal, [4.4, 0.85, 0.5], [0, 5.5 + i * 1.1, 2.1]);
    head = joint(body, [0, 12, 1.5]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [2.3, 2.1, 2]);
    ellipsoid(head, mats.metal, [0, 0.8, -0.3], [2.45, 1.6, 1.9]);
    jaw = mouth(head, mats, [0, -0.6, 1.8], 1.8, 1.05, 14);
    eyes(head, mats, 0.5, 1.6, 1.1, 0.24);
    for (const side of [-1, 1]) {
      tube(
        head,
        mats.bone,
        [
          [side * 1.5, -1, 1.5],
          [side * 2, -0.1, 2.2],
          [side * 1.6, 1, 2.1],
        ],
        0.23
      );
      spike(head, mats.metal, [side * 1.7, 1.7, -0.4], [0.4, 2, 0.4], [0, 0, -side * 0.35]);
    }
    const t = tail(
      [
        [0, 4, -2],
        [3, 3, -6],
        [6, 5, -8],
        [5, 8, -7],
      ],
      0.7
    );
    for (let i = 0; i < 6; i++) {
      const link = mesh(
        new THREE.TorusGeometry(0.8, 0.12, 6, 12),
        mats.metal,
        t,
        i * 0.6,
        -1 + i * 0.5,
        -2 - i * 0.7
      );
      link.rotation.x = 0.7;
    }
    spike(t, mats.bone, [5, 4, -5], [0.55, 2.2, 0.55], [0.8, 0, 0]);
  } else if (beast.id === 'rathtar') {
    ellipsoid(body, mats.skin, [0, 5, 0], [5.2, 4.8, 4.8]);
    ellipsoid(body, mats.shade, [0, 5.1, 3], [4.5, 4, 2]);
    head = joint(body, [0, 5, 4]);
    heads.push(head);
    jaw = mouth(head, mats, [0, 0, 0], 3.8, 3.1, 22);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ellipsoid(body, mats.dark, [Math.sin(a) * 3.8, 6 + Math.cos(a) * 2, 3.8], [0.55, 0.55, 0.5]);
      ellipsoid(body, mats.eye, [Math.sin(a) * 3.8, 6 + Math.cos(a) * 2, 4.1], [0.32, 0.32, 0.25]);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2,
        t = joint(body, [Math.sin(a) * 3.6, 3 + Math.cos(a) * 1.4, Math.cos(a) * 3.6]);
      tails.push(t);
      tube(
        t,
        mats.skin,
        [
          [0, 0, 0],
          [Math.sin(a) * 3, -1.6, Math.cos(a) * 3],
          [Math.sin(a) * 7, -2.1, Math.cos(a) * 7],
          [Math.sin(a) * 9, 1 + (i % 3), Math.cos(a) * 8],
        ],
        0.55
      );
      for (let j = 0; j < 5; j++)
        ellipsoid(
          t,
          mats.flesh,
          [Math.sin(a) * (j + 1), -1.6, Math.cos(a) * (j + 1)],
          [0.3, 0.2, 0.35]
        );
      spike(
        t,
        mats.bone,
        [Math.sin(a) * 9, 1 + (i % 3), Math.cos(a) * 8],
        [0.3, 1.2, 0.3],
        [0, 0, a]
      );
    }
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4;
      ellipsoid(
        body,
        mats.shade,
        [Math.sin(a) * 4.6, 3 + (i % 8) * 0.7, Math.cos(a) * 4.2],
        [0.5, 0.35, 0.45]
      );
    }
  } else if (beast.id === 'summa') {
    ellipsoid(body, mats.skin, [0, 18, -3], [8, 10, 6.5]);
    ellipsoid(body, mats.shade, [0, 25, -4], [6, 6, 5]);
    head = joint(body, [0, 19, 2]);
    heads.push(head);
    jaw = mouth(head, mats, [0, -2, 3], 4, 3.2, 20);
    eyes(head, mats, 2, 2.7, 3.3, 0.65, true);
    for (const side of [-1, 1]) {
      spike(body, mats.shade, [side * 5, 27, -3], [2.8, 6, 1.5], [0, 0, -side * 0.3]);
      for (let i = 0; i < 5; i++)
        ellipsoid(body, mats.light, [side * (5.5 - i * 0.6), 15 + i * 2, -1], [1.2, 0.5, 4.7]);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        t = joint(body, [Math.sin(a) * 6, 12 + (i % 3) * 1.5, Math.cos(a) * 4 - 2]);
      tails.push(t);
      tube(
        t,
        mats.skin,
        [
          [0, 0, 0],
          [Math.sin(a) * 5, -4, Math.cos(a) * 5],
          [Math.sin(a) * 11, -10, Math.cos(a) * 11],
          [Math.sin(a) * 15, -11, Math.cos(a) * 15],
          [Math.sin(a) * 17, -8, Math.cos(a) * 17],
        ],
        0.65
      );
      for (let j = 0; j < 7; j++)
        ellipsoid(
          t,
          mats.flesh,
          [Math.sin(a) * (2 + j * 1.6), -2 - j * 1.2, Math.cos(a) * (2 + j * 1.6)],
          [0.5, 0.3, 0.6]
        );
    }
    for (const side of [-1, 1])
      tube(
        body,
        mats.skin,
        [
          [side * 3, 8, 3],
          [side * 8, 3, 6],
          [side * 11, 1, 7],
        ],
        0.85
      );
    tube(
      body,
      mats.skin,
      [
        [0, 7, 5],
        [2, 3, 9],
        [0, 1, 13],
      ],
      1
    );
  } else if (beast.id === 'gundark') {
    ellipsoid(body, mats.skin, [0, 7, 0], [3, 4, 2.2]);
    ellipsoid(body, mats.light, [0, 7, 1.7], [2, 2.8, 0.6]);
    footLeg(-1, 3.4, 3.3, 1.7, 0, 1.05);
    footLeg(1, 3.4, 3.3, 1.7, 0, 1.05);
    for (const side of [-1, 1]) {
      longArm(side, 9.8, 7.2, 1, 2.7);
      longArm(side, 7.4, 5.1, 0.85, 2.6);
    }
    head = joint(body, [0, 11.5, 1]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [2.2, 2, 1.8]);
    ellipsoid(head, mats.shade, [0, -0.2, 1.5], [1.5, 1.1, 0.8]);
    jaw = mouth(head, mats, [0, -0.7, 1.9], 1.5, 0.9, 12);
    eyes(head, mats, 0.6, 1.5, 1, 0.23);
    for (const side of [-1, 1]) {
      const ear = ellipsoid(head, mats.skin, [side * 2.6, 0.8, -0.1], [1.3, 2, 0.25]);
      ear.rotation.z = -side * 0.5;
      const inner = ellipsoid(head, mats.flesh, [side * 2.65, 0.8, 0.12], [0.8, 1.4, 0.12]);
      inner.rotation.z = -side * 0.5;
      spike(head, mats.bone, [side * 0.9, -0.7, 2.1], [0.24, 1.2, 0.25]);
    }
    tail(
      [
        [0, 4, -2],
        [3, 2, -6],
        [5, 1, -9],
        [3, 1, -11],
      ],
      0.5
    );
    for (let i = 0; i < 55; i++) {
      const a = i * 2.4;
      spike(
        body,
        mats.shade,
        [Math.sin(a) * 2.8, 4.3 + (i % 12) * 0.5, Math.cos(a) * 2],
        [0.2, 0.65, 0.2],
        [0, a, 2.8]
      );
    }
  } else if (beast.id === 'mythosaur') {
    ellipsoid(body, mats.skin, [0, 6, -2], [5.5, 4.6, 10]);
    ellipsoid(body, mats.light, [0, 4, 0], [4, 2.1, 8]);
    for (const side of [-1, 1])
      for (let i = 0; i < 2; i++) footLeg(side, 5, 4.8, 4, -6 + i * 11, 1.45);
    segment(body, mats.skin, [0, 7, 5], [0, 8, 10], 3, 2.6);
    head = joint(body, [0, 8, 10]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [3, 3.5, 3.6]);
    ellipsoid(head, mats.bone, [0, 1.2, 0.4], [2.4, 2.3, 3]);
    jaw = mouth(head, mats, [0, -1.1, 3], 2.1, 1, 14);
    eyes(head, mats, 0.7, 2.3, 2, 0.3);
    for (const side of [-1, 1]) {
      tube(
        head,
        mats.bone,
        [
          [side * 2.2, 1, 1],
          [side * 4.6, 2.2, 2],
          [side * 5.6, 1, 4],
          [side * 5, -1.2, 5],
          [side * 3.6, -2, 4.5],
        ],
        0.55
      );
      for (let i = 0; i < 4; i++)
        ellipsoid(head, mats.shade, [side * 2.4, -0.8 + i * 0.8, 0.8], [0.6, 0.4, 2.6]);
    }
    for (let i = 0; i < 9; i++) {
      const z = -10 + i * 2;
      spike(body, mats.shade, [0, 9.3, z], [1.3, 3 + (i % 3) * 0.5, 1], [0, 0, 0]);
    }
    tail(
      [
        [0, 5, -10],
        [4, 3, -17],
        [9, 1.4, -22],
        [15, 1, -23],
      ],
      1.35
    );
    for (let i = 0; i < 10; i++)
      ellipsoid(body, mats.shade, [Math.sin(i * 2.4) * 4.8, 7.5, -9 + i * 1.8], [1.1, 0.5, 1.2]);
  }
  return { head, jaw };
}
export function animateExpandedCreature(rig, state, dt) {
  const id = rig.beast.id,
    t = state.time,
    a = state.attack;
  if (id === 'rathtar') {
    const roll = a?.name === 'roll' ? -Math.PI * 4 * Math.min(1, a.age / a.duration) : 0;
    rig.body.rotation.x = a?.name === 'roll' ? roll : Math.sin(t * 1.5) * 0.08;
    // Roll around the creature's mass, not its feet, so the sphere cannot sink through the deck.
    rig.body.position.y += 5 * (1 - Math.cos(roll));
    rig.body.position.z = -5 * Math.sin(roll);
    rig.tails.forEach((tail, i) => {
      tail.scale.setScalar(a?.name === 'roll' ? 0.32 : 1);
      tail.rotation.y = Math.sin(t * 3 + i) * 0.24;
      tail.rotation.x = Math.sin(t * 2 + i) * 0.12;
    });
  }
  if (id === 'gundark')
    rig.arms.forEach((arm, i) => {
      if (i % 2 === 0) arm.rotation.z += (i < 2 ? -1 : 1) * 0.28;
      else arm.rotation.x -= 0.28;
    });
  if (id === 'gundark' && a?.name === 'four-arm')
    rig.arms.forEach((arm, i) => {
      const beat = a.age / state.difficulty.tempo - i * 0.28;
      arm.rotation.x =
        beat < 1.25 ? -Math.max(0, beat) * 1.1 : Math.min(0.3, -1.35 + (beat - 1.25) * 6);
    });
  if (id === 'mythosaur' && a?.name === 'breach')
    rig.body.position.y += Math.sin(Math.min(1, a.age / a.duration) * Math.PI) * 4;
  if (id === 'summa')
    rig.tails.forEach((tail, i) => {
      tail.rotation.y = Math.sin(t * 0.75 + i) * 0.16;
      tail.rotation.x = Math.sin(t * 0.8 + i) * 0.08;
    });
  if (id === 'roggwart')
    rig.tails.forEach((tail) => {
      tail.rotation.y = Math.sin(t * 1.8) * (a?.name === 'tail' ? 0.8 : 0.12);
    });
  if (state.status === 'won') {
    const fall = Math.min(1, rig.defeatTime / 3);
    if (id === 'summa') {
      rig.body.position.y -= fall * 12;
      rig.body.rotation.x = -fall * 0.25;
    }
    if (id === 'rathtar') {
      rig.body.scale.y = 1 - fall * 0.45;
      rig.tails.forEach((t) => (t.rotation.x += fall * 0.3));
    }
    if (id === 'mythosaur') {
      rig.body.position.y -= fall * 5;
      rig.body.rotation.z = 0;
    }
  }
}
