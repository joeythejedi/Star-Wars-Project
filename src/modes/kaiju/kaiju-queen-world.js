import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export function buildQueenArena(beast, parent) {
  if (beast.id !== 'geonosian-queen') return false;
  const stone = material('#80553d'),
    dark = material('#4b3529'),
    resin = material('#bc9250', { roughness: 0.3 }),
    egg = material('#e1cda8');
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI * 2) / 18,
      r = beast.radius + 5;
    const pillar = mesh(
      new THREE.CylinderGeometry(1.4, 4, 23 + (i % 4) * 3, 6),
      stone,
      parent,
      Math.sin(a) * r,
      11,
      Math.cos(a) * r
    );
    pillar.rotation.z = Math.sin(a) * 0.1;
    for (let j = 0; j < 4; j++) {
      const cell = mesh(
        new THREE.TorusGeometry(2.2, 0.5, 6, 6),
        resin,
        parent,
        Math.sin(a) * (r - 1),
        3 + j * 5,
        Math.cos(a) * (r - 1)
      );
      cell.rotation.y = a;
      const cocoon = mesh(
        new THREE.SphereGeometry(1.2, 12, 8),
        egg,
        parent,
        Math.sin(a + 0.035) * (r - 2),
        0.8 + j * 0.3,
        Math.cos(a + 0.035) * (r - 2)
      );
      cocoon.scale.y = 1.5;
    }
  }
  // A vaulted nursery at the rear frames the huge egg-laying abdomen without blocking routes.
  for (let i = 0; i < 7; i++) {
    const rib = mesh(
      new THREE.TorusGeometry(17 + i * 0.4, 0.65, 8, 36, Math.PI),
      dark,
      parent,
      0,
      7,
      -32 + i * 2
    );
    rib.rotation.z = 0;
  }
  for (const side of [-1, 1]) box(parent, dark, [5, 8, 7], [side * 17, 4, -31]);
  return true;
}
export function buildQueenCreature(beast, h) {
  const {
    body,
    mats: m,
    joint,
    ellipsoid: ball,
    segment,
    mouth,
    eyes,
    longArm,
    legs,
    heads,
    tails,
  } = h;
  // Pale, segmented reproductive abdomen contrasts with the upright insectile thorax.
  for (let i = 0; i < 8; i++) {
    ball(body, m.skin, [0, 7.5 + Math.sin(i * 0.4), -3 - i * 2], [6 - i * 0.25, 5 - i * 0.15, 2.4]);
    const band = mesh(
      new THREE.TorusGeometry(4.8 - i * 0.17, 0.18, 8, 28),
      m.shade,
      body,
      0,
      7.4,
      -3 - i * 2
    );
    band.scale.x = 1.2;
  }
  ball(body, m.shade, [0, 9, 1], [3.2, 5.5, 3]);
  ball(body, m.light, [0, 10, 3.1], [2, 3.5, 0.7]);
  const chitin = material('#896442', { roughness: 0.82, map: m.skin.map, bumpMap: m.skin.bumpMap }),
    compound = material('#8ea34f', {
      emissive: '#566928',
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
  const head = joint(body, [0, 14, 4]);
  heads.push(head);
  ball(head, chitin, [0, 0, 0], [2.3, 3.2, 1.7]);
  for (const side of [-1, 1]) {
    ball(head, m.skin, [side * 2.1, 0.4, 0.5], [1.2, 1.8, 1]);
    segment(head, m.bone, [side * 1.2, 2, 0], [side * 2.6, 6, -1], 0.25, 0.05);
    const eye = ball(head, compound, [side * 1.45, 0.6, 1.8], [0.8, 1, 0.45]);
    eye.rotation.z = side * 0.3;
    segment(head, m.bone, [side * 1.4, -1, 1.5], [side * 0.6, -2.7, 2.8], 0.3, 0.07);
    longArm(side, 12, 11.5, 0.85, 2.7);
    for (let i = 0; i < 3; i++) {
      const leg = joint(body, [side * 3, 6, -2 - i * 4]);
      legs.push(leg);
      segment(leg, m.shade, [0, 0, 0], [side * 4, 1, 1], 0.55, 0.3);
      segment(leg, m.skin, [side * 4, 1, 1], [side * 5, -5, 3], 0.3, 0.08);
    }
    const wing = mesh(
      new THREE.CircleGeometry(3, 6),
      new THREE.MeshStandardMaterial({
        color: '#b9a283',
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      }),
      body,
      side * 3,
      12,
      -1
    );
    wing.scale.set(0.7, 1.8, 1);
    wing.rotation.y = side * 0.6;
  }
  const jaw = mouth(head, m, [0, -1.2, 1.7], 1.2, 0.8, 10);
  for (const side of [-1, 1]) {
    const cord = joint(body, [side * 4, 3, -1]);
    tails.push(cord);
    segment(cord, m.flesh, [0, 0, 0], [side * 4, -1.7, 4], 0.45, 0.2);
  }
  const cord = joint(body, [0, 3, 3]);
  tails.push(cord);
  segment(cord, m.flesh, [0, 0, 0], [0, -1.7, 7], 0.5, 0.2);
  return { head, jaw };
}
export function animateQueen(rig, s) {
  if (rig.beast.id !== 'geonosian-queen') return;
  const head = rig.heads[0];
  head.position.set(0, s.phase === 1 ? 3.3 : 14, s.phase === 1 ? 6 : 4);
  rig.tails.forEach((cord, i) => {
    cord.visible = s.phase !== 1 || !s.targets[i]?.done;
    cord.scale.y = 1 + Math.sin(s.time * 2 + i) * 0.03;
  });
  rig.body.scale.z = 1 + Math.sin(s.time * 1.2) * 0.015;
}
export function buildQueenGuard(scene) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    limbs = [];
  scene.add(root);
  root.add(body);
  const shell = material('#927450'),
    dark = material('#4a3929'),
    eye = material('#b0cc67', { emissive: '#627b32', emissiveIntensity: 0.5 });
  const torso = mesh(new THREE.SphereGeometry(1, 12, 8), shell, body, 0, 1.4, 0);
  torso.scale.set(0.45, 0.65, 0.3);
  const head = mesh(new THREE.SphereGeometry(1, 10, 8), shell, body, 0, 2.1, 0.2);
  head.scale.set(0.34, 0.5, 0.35);
  for (const side of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(1, 8, 6), eye, body, side * 0.27, 2.2, 0.42);
    e.scale.set(0.17, 0.27, 0.1);
    for (const [y, x, length] of [
      [1.7, 0.4, 0.9],
      [0.9, 0.23, 0.85],
    ]) {
      const limb = new THREE.Group();
      body.add(limb);
      limb.position.set(side * x, y, 0);
      limbs.push(limb);
      const bone = mesh(
        new THREE.CylinderGeometry(0.07, 0.1, length, 8),
        dark,
        limb,
        0,
        -length / 2,
        0.05
      );
      bone.rotation.z = side * 0.1;
    }
    const wing = mesh(
      new THREE.CircleGeometry(0.75, 5),
      new THREE.MeshStandardMaterial({
        color: '#b0ac8c',
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
      }),
      body,
      side * 0.4,
      1.65,
      -0.2
    );
    wing.scale.set(0.5, 1.2, 1);
    wing.rotation.y = side * 0.4;
  }
  return { root, body, limbs, queenGuard: true };
}
export function animateQueenGuard(rig, s, m) {
  rig.root.position.set(m.x, m.warning > 0 ? -Math.max(0, m.warning - 0.5) : 0, m.z);
  rig.root.rotation.y = Math.atan2(s.player.x - m.x, s.player.z - m.z);
  rig.limbs.forEach(
    (l, i) =>
      (l.rotation.x = m.windup > 0 ? (i < 2 ? -1.2 : 0.1) : Math.sin(s.time * 9 + i * 2) * 0.45)
  );
  rig.body.rotation.x = m.windup > 0 ? -0.2 : 0;
}
