import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid } from '../../characters/models/frontlines-models.js';
// All scenery stays beyond the navigable yard. The authored cover owns collision.
export function buildChronicleWorld(root, p, animations) {
  if (!p.chroniclePack) return;
  const stone = material(p.ground),
    pale = material('#d3c9af'),
    metal = material('#50606c', { metalness: 0.55 }),
    dark = material('#252a32'),
    green = material('#406449'),
    glow = material(p.theme === 'trayus-storm' ? '#86c4a1' : '#f5ad62', {
      emissive: p.theme === 'trayus-storm' ? '#508668' : '#bd6233',
      emissiveIntensity: 0.8,
    });
  const column = (x, z, h, r = 1) =>
    mesh(new THREE.CylinderGeometry(r, r * 1.25, h, 10), stone, root, x, h / 2, z);
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * (p.rx + 10),
        z = -35 + i * 16;
      if (p.theme === 'lothal-relay') {
        box(root, pale, [12, 15 + (i % 3) * 3, 10], [x, 7.5 + (i % 3) * 1.5, z]);
        for (let n = 0; n < 3; n++) box(root, dark, [8, 0.8, 0.15], [x, 3 + n * 4, z - 5.1]);
        const tower = column(x, z, 26, 1.2);
        tower.material = pale;
        rod(root, metal, [x, 26, z], [x + side * 5, 29, z], 0.12);
        mesh(new THREE.SphereGeometry(2, 12, 8), metal, root, x + side * 5, 29, z);
      } else if (p.theme === 'atollon-camp') {
        const spire = mesh(
          new THREE.ConeGeometry(5, 25 + (i % 3) * 5, 5),
          stone,
          root,
          x,
          12.5 + (i % 3) * 2.5,
          z
        );
        spire.rotation.z = side * 0.17;
        if (i % 2 === 0) {
          box(root, metal, [7, 3, 6], [x - side * 5, 1.5, z]);
          box(root, dark, [4, 2, 0.1], [x - side * 5, 1, z - 3.1]);
        }
      } else if (p.theme === 'clan-forge') {
        box(root, metal, [9, 13, 9], [x, 6.5, z]);
        box(root, dark, [5, 7, 0.15], [x, 3.5, z - 4.6]);
        box(root, glow, [4, 3, 0.18], [x, 2, z - 4.7]);
        column(x, z, 25, 0.9);
        for (let n = 0; n < 3; n++)
          rod(root, pale, [x - 3, 10 + n, z - 4.7], [x + 3, 10 + n, z - 4.7], 0.08);
      } else if (p.theme === 'trayus-storm') {
        const rib = box(root, dark, [4, 23, 7], [x, 11.5, z]);
        rib.rotation.z = side * 0.2;
        rod(root, stone, [x, 18, z], [x - side * 9, 25, z], 0.7, 0.2);
        box(root, glow, [0.12, 10, 0.15], [x - side * 2.1, 9, z - 3.6]);
      } else if (p.theme === 'enclave-water') {
        column(x - 4, z, 12, 0.8);
        column(x + 4, z, 12, 0.8);
        const arch = mesh(new THREE.TorusGeometry(4, 0.65, 8, 20, Math.PI), pale, root, x, 12, z);
        arch.rotation.z = 0;
        box(root, stone, [11, 1, 9], [x, 0, z]);
        const water = box(
          root,
          material('#528e98', { roughness: 0.2 }),
          [7, 0.08, 12],
          [x, 0.06, z]
        );
        water.name = 'aqueduct-water';
      } else {
        column(x, z, 12, 2);
        box(root, stone, [7, 2, 7], [x, 12, z]);
        rod(root, green, [x + 1, 13, z - 2], [x - 1, 1, z - 2], 0.15);
        for (let n = 0; n < 3; n++)
          ellipsoid(root, green, [5, 2, 4], [x + Math.sin(n) * 3, 15 + n * 3, z]);
      }
    }
  if (p.theme === 'atollon-camp') {
    const dish = new THREE.Group();
    dish.position.set(0, 12, -p.rz - 12);
    root.add(dish);
    mesh(
      new THREE.SphereGeometry(5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      metal,
      dish,
      0,
      0,
      0
    ).rotation.x = -Math.PI / 3;
    rod(root, metal, [0, 0, -p.rz - 12], [0, 12, -p.rz - 12], 0.35);
    animations.push({ kind: 'fan', root: dish, phase: 0.15 });
  } else if (p.theme === 'dxun-landing') {
    box(root, metal, [16, 5, 8], [0, 3, -p.rz - 15]);
    for (const x of [-9, 9]) box(root, dark, [5, 1, 17], [x, 3, -p.rz - 15]);
  } else if (p.theme === 'lothal-relay') {
    for (let i = 0; i < 4; i++) box(root, pale, [24, 1, 3], [0, i * 0.7, -p.rz - 3 - i * 3]);
  } else if (p.theme === 'trayus-storm') {
    mesh(new THREE.TorusGeometry(12, 0.6, 8, 48), dark, root, 0, 14, -p.rz - 12);
  }
}
export function dressChronicleCover(root, p, x, z, w, d, h) {
  if (!p.chroniclePack) return false;
  const main = material(p.ground),
    trim = material(p.theme === 'clan-forge' ? '#b2946a' : '#c7bea6'),
    dark = material('#34434b');
  box(root, main, [w, h, d], [x, h / 2, z]);
  if (p.theme === 'atollon-camp' || p.theme === 'dxun-landing') {
    for (let i = -1; i <= 1; i++)
      box(root, trim, [0.12, h * 0.8, d + 0.04], [x + i * w * 0.3, h * 0.5, z]);
    box(root, dark, [w * 0.7, h * 0.25, 0.06], [x, h * 0.6, z - d * 0.51]);
  } else if (p.theme === 'clan-forge' || p.theme === 'lothal-relay') {
    for (const side of [-1, 1])
      box(root, dark, [w * 0.8, 0.14, 0.05], [x, h * 0.5, z + side * (d / 2 + 0.03)]);
    box(root, trim, [w + 0.05, 0.15, d + 0.05], [x, h - 0.075, z]);
  } else {
    for (let i = -1; i <= 1; i++)
      box(root, dark, [0.1, h * 0.65, 0.06], [x + i * w * 0.3, h * 0.48, z - d * 0.51]);
    box(root, trim, [w + 0.05, 0.15, d + 0.05], [x, h - 0.075, z]);
  }
  return true;
}
