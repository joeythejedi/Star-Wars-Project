import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { rod, ellipsoid } from './frontlines-models.js';
export function dressReinforcementEnemy(e, c) {
  if (!c.reinforcementUnit) return;
  const metal = material(c.colour, { metalness: 0.65 }),
    dark = material('#242b34'),
    glow = material(c.shotColor || '#b19eea', {
      emissive: c.shotColor || '#8858ba',
      emissiveIntensity: 1.2,
    });
  if (c.kit === 'precision') {
    for (const child of [...e.head.children]) child.removeFromParent();
    mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.65, 10), metal, e.head, 0, 0.02, 0);
    for (let i = 0; i < 3; i++)
      ellipsoid(
        e.head,
        material('#ed8c6d', { emissive: '#cc492d', emissiveIntensity: 0.8 }),
        [0.055, 0.055, 0.035],
        [(i - 1) * 0.13, 0.15 - i * 0.12, -0.24]
      );
    for (const side of [-1, 1])
      rod(e.body, dark, [side * 0.25, 1.2, 0.1], [side * 0.3, 1.85, 0.1], 0.045);
    rod(e.weapon, metal, [0, 0, -0.7], [0, 0, -1.65], 0.045);
    box(e.weapon, glow, [0.09, 0.09, 0.22], [0, 0.2, -0.6]);
  } else if (c.kit === 'flame') {
    for (const side of [-1, 1]) {
      mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.85, 10),
        metal,
        e.body,
        side * 0.24,
        1.45,
        0.43
      );
      rod(e.body, dark, [side * 0.24, 1.1, 0.5], [side * 0.4, 1.1, -0.2], 0.045);
    }
    box(e.head, material('#b25735'), [0.43, 0.08, 0.06], [0, 0.21, -0.29]);
    rod(e.weapon, dark, [0, 0, 0.1], [0, 0, -1.05], 0.12);
    mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16), glow, e.weapon, 0, 0, -1.08);
  } else if (c.kit === 'thorns') {
    for (const child of [...e.weapon.children]) child.removeFromParent();
    rod(e.weapon, dark, [0, 0, 0.6], [0, 0, -1.1], 0.045);
    for (let i = 0; i < 3; i++) {
      const shard = mesh(
        new THREE.OctahedronGeometry(0.12),
        glow,
        e.weapon,
        (i - 1) * 0.17,
        0,
        -1.15
      );
      shard.scale.y = 2;
    }
    for (const side of [-1, 1])
      rod(e.head, metal, [side * 0.2, 0.2, 0], [side * 0.32, 0.6, 0.1], 0.065, 0.015);
  } else if (c.kit === 'staff') {
    for (const child of [...e.weapon.children]) child.removeFromParent();
    e.blade = null;
    rod(e.weapon, metal, [0, 0, 1.2], [0, 0, -1.5], 0.06);
    for (const z of [-1.4, 1.1]) {
      rod(e.weapon, glow, [0, 0, z - 0.2], [0, 0, z + 0.2], 0.085);
      for (const x of [-0.11, 0.11])
        rod(e.weapon, metal, [x, 0, z - 0.15], [x, 0, z + 0.15], 0.025);
    }
    box(e.head, glow, [0.32, 0.045, 0.04], [0, 0.06, -0.32]);
  } else {
    box(e.body, dark, [0.68, 0.4, 0.17], [0, 1.5, -0.2]);
    for (const side of [-1, 1]) box(e.head, metal, [0.1, 0.27, 0.1], [side * 0.24, -0.07, -0.21]);
    if (e.eraShield) e.eraShield.scale.set(1.6, 1.3, 1);
  }
}
