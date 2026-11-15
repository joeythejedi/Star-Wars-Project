import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export function dressExpansionHero(kind, head, body, arms, weapon) {
  if (!['depa', 'yaddle', 'bane', 'traya'].includes(kind)) return false;
  const hair = material(kind === 'yaddle' ? '#985d36' : kind === 'traya' ? '#bbb6ae' : '#30221f'),
    dark = material('#302c31'),
    gold = material('#b8a078', { metalness: 0.6 });
  const oval = (parent, m, s, p) => {
    const o = mesh(new THREE.SphereGeometry(1, 16, 12), m, parent, ...p);
    o.scale.set(...s);
    return o;
  };
  if (kind === 'depa') {
    oval(head, hair, [0.28, 0.22, 0.25], [0, 0.19, 0.035]);
    for (const side of [-1, 1]) {
      oval(head, hair, [0.11, 0.24, 0.12], [side * 0.22, -0.06, 0.15]);
      oval(head, gold, [0.075, 0.075, 0.035], [side * 0.23, -0.08, -0.02]);
      const tabard = box(body, material('#bb9b77'), [0.2, 1.15, 0.06], [side * 0.17, 1.12, -0.25]);
      tabard.rotation.z = side * 0.06;
    }
    for (const y of [0.09, 0.18])
      oval(head, material('#d9ae70'), [0.035, 0.028, 0.012], [0, y, -0.252]);
    box(body, material('#614632'), [0.65, 0.16, 0.43], [0, 1.08, 0]);
    for (const arm of arms) box(arm, material('#a98361'), [0.23, 0.28, 0.23], [0, -0.17, 0]);
    box(weapon, gold, [0.12, 0.18, 0.12], [0, -0.04, 0]);
  } else if (kind === 'yaddle') {
    // Uses the shared small-species anatomy; auburn hair and garments distinguish her from Yoda.
    oval(head, hair, [0.27, 0.17, 0.23], [0, 0.22, 0.06]);
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI) / 5;
      oval(
        head,
        hair,
        [0.055, 0.2, 0.07],
        [Math.cos(a) * 0.21, -0.02, Math.max(0.08, Math.sin(a) * 0.2)]
      );
    }
    oval(head, hair, [0.2, 0.24, 0.14], [0, -0.08, 0.18]);
    for (const side of [-1, 1]) {
      box(body, material('#c1aa87'), [0.18, 0.73, 0.04], [side * 0.15, 1.35, -0.23]);
      oval(arms[side < 0 ? 0 : 1], material('#b69b76'), [0.17, 0.15, 0.17], [0, -0.02, 0]);
    }
  } else if (kind === 'bane') {
    for (const child of [...head.children]) child.removeFromParent();
    const skin = material('#c1ad91'),
      steel = material('#343940', { metalness: 0.65 });
    oval(head, skin, [0.28, 0.35, 0.27], [0, 0, 0]);
    for (const s of [-1, 1]) {
      oval(head, dark, [0.085, 0.027, 0.035], [s * 0.11, 0.045, -0.245]);
      oval(head, material('#e8bb66'), [0.025, 0.019, 0.015], [s * 0.11, 0.044, -0.275]);
      box(head, dark, [0.07, 0.02, 0.02], [s * 0.13, 0.1, -0.25]);
    }
    oval(head, skin, [0.07, 0.12, 0.08], [0, -0.06, -0.27]);
    box(head, dark, [0.18, 0.018, 0.018], [0, -0.19, -0.24]);
    box(body, steel, [0.77, 0.62, 0.42], [0, 1.53, -0.05]);
    for (let i = 0; i < 5; i++)
      box(body, gold, [0.59 - i * 0.035, 0.025, 0.025], [0, 1.72 - i * 0.09, -0.28]);
    for (const arm of arms) {
      oval(arm, steel, [0.31, 0.2, 0.28], [0, 0.03, 0]);
      for (let i = 0; i < 3; i++) box(arm, gold, [0.26, 0.025, 0.03], [0, -0.15 - i * 0.07, -0.14]);
    }
    body.scale.set(1.12, 1.08, 1.1);
  } else {
    for (const child of [...head.children]) child.removeFromParent();
    const skin = material('#c4bdb0'),
      robe = material('#594e4b');
    oval(head, skin, [0.25, 0.32, 0.24], [0, 0, 0]);
    oval(head, hair, [0.28, 0.2, 0.26], [0, 0.2, 0.05]);
    oval(head, hair, [0.25, 0.34, 0.15], [0, -0.12, 0.18]);
    for (const s of [-1, 1]) {
      oval(head, material('#a9a49b'), [0.065, 0.024, 0.025], [s * 0.105, 0.04, -0.225]);
      box(head, dark, [0.08, 0.015, 0.018], [s * 0.105, 0.09, -0.23]);
      oval(head, hair, [0.06, 0.31, 0.08], [s * 0.23, -0.06, 0.08]);
    }
    oval(head, skin, [0.045, 0.1, 0.065], [0, -0.06, -0.245]);
    box(head, dark, [0.12, 0.012, 0.012], [0, -0.18, -0.22]);
    for (const s of [-1, 1]) {
      const tabard = box(body, robe, [0.28, 1.3, 0.12], [s * 0.17, 1.03, -0.21]);
      tabard.rotation.z = s * 0.08;
    }
    const floating = new THREE.Group();
    floating.name = 'Traya_suspended_blades';
    body.add(floating);
    for (let i = 0; i < 3; i++) {
      const saber = new THREE.Group();
      saber.position.set((i - 1) * 0.6, 2.35 + Math.abs(i - 1) * 0.1, 0.45);
      saber.rotation.z = (i - 1) * 0.4;
      floating.add(saber);
      mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8), gold, saber, 0, 0, 0);
      const blade = mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8),
        material('#bd83e8', { emissive: '#a64ae3', emissiveIntensity: 2 }),
        saber,
        0,
        0.52,
        0
      );
      blade.userData.noCombatCollision = true;
    }
    box(weapon, gold, [0.11, 0.2, 0.11], [0, 0, 0]);
  }
  return true;
}
