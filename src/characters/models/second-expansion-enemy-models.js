import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { rod, ellipsoid } from './frontlines-models.js';
export function dressSecondEnemy(e, c) {
  if (!c.secondUnit) return;
  const dark = material('#303b43'),
    plate = material(c.colour, { metalness: 0.5 }),
    light = material('#a6d8dc', { emissive: c.colour, emissiveIntensity: 0.8 });
  const g = c.gear;
  if (g === 'spore') {
    for (const s of [-1, 1]) {
      ellipsoid(e.body, plate, [0.19, 0.24, 0.18], [s * 0.23, 1.45, 0.38]);
      mesh(
        new THREE.ConeGeometry(0.25, 0.14, 9),
        material('#a784bd'),
        e.body,
        s * 0.23,
        1.72,
        0.38
      );
    }
    box(e.head, dark, [0.34, 0.1, 0.05], [0, -0.12, -0.34]);
  } else if (g === 'watch' || g === 'war') {
    box(e.head, dark, [0.36, 0.12, 0.06], [0, 0.04, -0.34]);
    for (const s of [-1, 1]) box(e.head, light, [0.075, 0.04, 0.025], [s * 0.11, 0.05, -0.38]);
    if (g === 'war') {
      box(e.body, plate, [0.85, 0.65, 0.5], [0, 1.4, 0]);
      for (const a of e.arms) ellipsoid(a, plate, [0.28, 0.25, 0.27], [0, -0.03, 0]);
    }
  } else if (g === 'signal') {
    for (const s of [-1, 1]) rod(e.body, dark, [s * 0.23, 1.6, 0.31], [s * 0.23, 2.6, 0.31], 0.025);
    box(e.body, plate, [0.5, 0.5, 0.18], [0, 1.4, 0.35]);
    box(e.head, light, [0.08, 0.08, 0.05], [0.25, 0.07, -0.19]);
  } else if (g === 'jet') {
    for (const s of [-1, 1]) {
      rod(e.body, plate, [s * 0.25, 1.15, 0.38], [s * 0.25, 1.8, 0.38], 0.13);
      mesh(new THREE.ConeGeometry(0.13, 0.2, 8), dark, e.body, s * 0.25, 1, 0.38);
    }
  } else if (g === 'relic') {
    for (const s of [-1, 1]) box(e.body, plate, [0.2, 0.95, 0.1], [s * 0.25, 1.2, -0.25]);
    if (c.role === 'guardian') {
      for (const child of [...e.weapon.children]) child.visible = false;
      e.blade = null;
      rod(e.weapon, plate, [0, 0, 0.7], [0, 0, -2], 0.05);
      mesh(new THREE.ConeGeometry(0.13, 0.5, 8), light, e.weapon, 0, 0, -2.2).rotation.x =
        -Math.PI / 2;
    }
  } else if (g === 'adept') {
    for (const child of [...e.weapon.children]) child.visible = false;
    rod(e.weapon, dark, [0, 0, 0.5], [0, 0, -0.6], 0.045);
    mesh(new THREE.OctahedronGeometry(0.14), light, e.weapon, 0, 0, -0.72);
  } else if (g === 'bulwark') {
    for (const a of e.arms) ellipsoid(a, plate, [0.3, 0.2, 0.27], [0, 0, 0]);
    box(e.body, plate, [0.76, 0.6, 0.3], [0, 1.5, -0.12]);
  } else if (g === 'dock') {
    box(e.head, plate, [0.4, 0.09, 0.35], [0, 0.29, 0]);
    mesh(new THREE.SphereGeometry(0.055, 8, 6), light, e.head, 0.22, 0.15, -0.23);
  } else if (g === 'outpost') {
    const sash = box(e.body, plate, [0.2, 1.2, 0.07], [0.18, 1.12, -0.24]);
    sash.rotation.z = 0.13;
  }
}
