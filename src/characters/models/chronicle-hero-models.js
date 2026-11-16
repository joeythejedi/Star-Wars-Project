import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { ellipsoid, rod } from './frontlines-models.js';
export function dressChronicleHero(id, head, body, arms, weapon) {
  if (!['sabine', 'nihilus'].includes(id)) return false;
  for (const child of [...head.children]) child.removeFromParent();
  const dark = material('#20232c'),
    bone = material('#d9d4c6'),
    steel = material('#67747b', { metalness: 0.6 });
  if (id === 'sabine') {
    const purple = material('#735aa3'),
      pink = material('#d66c9c'),
      orange = material('#d7954f');
    ellipsoid(head, purple, [0.29, 0.34, 0.28], [0, 0, 0]);
    box(head, dark, [0.43, 0.075, 0.07], [0, 0.07, -0.255]);
    box(head, dark, [0.085, 0.3, 0.075], [0, -0.08, -0.26]);
    for (const side of [-1, 1]) {
      box(head, orange, [0.065, 0.23, 0.06], [side * 0.21, -0.09, -0.235]);
      ellipsoid(arms[side < 0 ? 0 : 1], side < 0 ? pink : orange, [0.24, 0.15, 0.26], [0, 0.02, 0]);
    }
    for (let i = 0; i < 5; i++) {
      const mark = box(head, pink, [0.035, 0.15, 0.025], [-0.12 + i * 0.06, 0.22, -0.23]);
      mark.rotation.z = (i - 2) * 0.18;
    }
    rod(head, steel, [0.3, 0.05, 0], [0.3, 0.5, 0], 0.025);
    box(head, dark, [0.1, 0.06, 0.08], [0.3, 0.5, -0.02]);
    box(body, purple, [0.62, 0.45, 0.13], [0, 1.54, -0.24]);
    box(body, orange, [0.24, 0.15, 0.14], [-0.15, 1.55, -0.26]);
    box(body, pink, [0.12, 0.29, 0.14], [0.17, 1.5, -0.26]);
    box(body, dark, [0.53, 0.14, 0.47], [0, 1.12, 0]);
    const flames = [];
    for (const side of [-1, 1]) {
      const pod = mesh(
        new THREE.CylinderGeometry(0.13, 0.15, 0.7, 10),
        steel,
        body,
        side * 0.23,
        1.45,
        0.37
      );
      box(body, purple, [0.5, 0.56, 0.16], [0, 1.47, 0.35]);
      const flame = mesh(
        new THREE.ConeGeometry(0.11, 0.55, 10),
        material('#8ee2ff', { emissive: '#5dbfff', emissiveIntensity: 2 }),
        body,
        side * 0.23,
        0.9,
        0.37
      );
      flame.rotation.z = Math.PI;
      flame.visible = false;
      flame.userData.dynamic = true;
      flames.push(flame);
    }
    body.userData.jetFlames = flames;
    for (const child of weapon.children) child.visible = false;
    box(weapon, dark, [0.13, 0.18, 0.52], [0, 0, -0.25]);
    rod(weapon, steel, [0, 0, -0.4], [0, 0, -0.85], 0.04);
    box(weapon, pink, [0.13, 0.08, 0.16], [0, 0.1, -0.25]);
  } else {
    const robe = material('#252631');
    ellipsoid(head, dark, [0.34, 0.42, 0.31], [0, 0.03, 0.05]);
    ellipsoid(head, bone, [0.23, 0.32, 0.07], [0, -0.01, -0.245]);
    for (const side of [-1, 1]) {
      const eye = box(head, dark, [0.13, 0.065, 0.03], [side * 0.105, 0.055, -0.315]);
      eye.rotation.z = -side * 0.18;
      const slash = box(
        head,
        material('#8d3d40'),
        [0.025, 0.14, 0.025],
        [side * 0.1, -0.065, -0.318]
      );
      slash.rotation.z = side * 0.2;
    }
    box(head, dark, [0.05, 0.09, 0.035], [0, -0.08, -0.318]);
    box(head, dark, [0.13, 0.025, 0.03], [0, -0.2, -0.3]);
    for (const side of [-1, 1])
      ellipsoid(head, robe, [0.12, 0.4, 0.18], [side * 0.29, 0.02, -0.04]);
    const cape = mesh(
      new THREE.CylinderGeometry(0.34, 0.7, 1.65, 18, 1, true, 0, Math.PI),
      robe,
      body,
      0,
      1.05,
      0.15
    );
    cape.rotation.y = -Math.PI / 2;
    for (const side of [-1, 1]) box(body, robe, [0.24, 1.25, 0.12], [side * 0.18, 1.05, -0.24]);
    box(body, material('#66616a'), [0.62, 0.13, 0.43], [0, 1.12, 0]);
    for (const arm of arms) ellipsoid(arm, robe, [0.24, 0.4, 0.24], [0, -0.27, 0]);
    box(weapon, steel, [0.12, 0.25, 0.12], [0, 0, 0]);
  }
  return true;
}
