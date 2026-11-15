import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid } from '../../characters/models/frontlines-models.js';
export function buildFrontierTheatre(root, p, animations) {
  if (!p.frontierPack) return;
  const stone = material('#c5bea6'),
    dark = material('#364536'),
    metal = material('#59656a', { metalness: 0.6 }),
    green = material('#4d754a'),
    wood = material('#665043');
  const column = (x, z, h, r = 0.7) =>
    mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 10), stone, root, x, h / 2, z);
  if (p.theme === 'lake-terrace') {
    const water = mesh(
      new THREE.RingGeometry(1, 4, 96),
      material('#4e94ab', { roughness: 0.25 }),
      root,
      0,
      0.02,
      -5
    );
    water.rotation.x = -Math.PI / 2;
    water.scale.set(p.rx + 3, p.rz + 3, 1);
    for (const side of [-1, 1]) {
      const x = side * (p.rx + 12);
      box(root, stone, [12, 1, 60], [x, -0.5, -5]);
      for (let i = 0; i < 5; i++) {
        const z = -29 + i * 13;
        column(x - 4, z, 9);
        column(x + 4, z, 9);
        box(root, wood, [11, 0.25, 0.5], [x, 9, z]);
        ellipsoid(root, green, [4.5, 0.45, 2], [x, 9.3, z]);
      }
      for (let i = 0; i < 3; i++) box(root, wood, [0.25, 0.2, 55], [x - 3 + i * 3, 9.1, -5]);
    }
    for (const side of [-1, 1]) {
      const x = side * 78,
        z = -72;
      box(root, stone, [20, 12, 14], [x, 6, z]);
      mesh(
        new THREE.SphereGeometry(9, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        stone,
        root,
        x,
        12,
        z
      );
    }
  } else if (p.theme === 'spice-depot') {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = side * (p.rx + 12),
          z = -35 + i * 23;
        mesh(new THREE.CylinderGeometry(4, 4, 20, 12), metal, root, x, 10, z);
        box(root, material('#b59c68'), [5, 0.5, 0.2], [x, 8, z - 4.1]);
        rod(root, metal, [x, 5, z], [x - side * 9, 5, z], 0.6);
      }
      rod(root, metal, [side * 35, 0.05, -45], [side * 35, 0.05, 36], 0.09);
      rod(root, metal, [side * 39, 0.05, -45], [side * 39, 0.05, 36], 0.09);
    }
    box(root, dark, [28, 27, 9], [0, 13.5, -p.rz - 18]);
    for (const x of [-11, 11])
      for (let i = 0; i < 6; i++) box(root, metal, [1, 3, 1], [x, 2 + i * 4, -p.rz - 23]);
    const signal = box(
      root,
      material('#8dceac', { emissive: '#66ad8b', emissiveIntensity: 1 }),
      [1.3, 1.3, 0.2],
      [0, 20, -p.rz - 23]
    );
    animations.push({ frontierSignal: signal });
  } else {
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI) / 11,
        x = Math.sin(a) * (p.rx + 14),
        z = -5 + Math.cos(a) * (p.rz + 15);
      mesh(new THREE.CylinderGeometry(1.8, 2.7, 35, 10), wood, root, x, 17, z);
      for (let n = 0; n < 3; n++) ellipsoid(root, green, [8, 4, 8], [x, 24 + n * 5, z]);
    }
    box(root, metal, [27, 12, 14], [0, 6, -p.rz - 12]);
    box(root, dark, [10, 7, 0.2], [0, 3.5, -p.rz - 4.9]);
    for (const x of [-7, 7]) box(root, stone, [2, 9, 3], [x, 4.5, -p.rz - 4]);
    box(root, material('#c89064', { emissive: '#9d5c35' }), [1, 0.5, 0.15], [9, 3, -p.rz - 3.8]);
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      ellipsoid(
        root,
        green,
        [1.6, 0.65, 1.8],
        [side * (p.rx + 2 + (i % 3) * 2), 0.45, -32 + i * 5]
      );
    }
  }
}

export function dressFrontierCover(root, p, x, z, w, d, h) {
  if (!p.frontierPack) return false;
  const dark = material('#394643');
  if (p.theme === 'forest-bunker') {
    const bark = material('#65503c'),
      cut = material('#b3976a'),
      radius = Math.min(h / 2, Math.min(w, d) / 2);
    const log = mesh(
      new THREE.CylinderGeometry(radius, radius, Math.max(w, d), 12),
      [bark, cut, cut],
      root,
      x,
      radius,
      z
    );
    if (w >= d) log.rotation.z = Math.PI / 2;
    else log.rotation.x = Math.PI / 2;
    for (let i = -1; i <= 1; i++)
      box(root, material('#526e42'), [0.35, 0.12, 0.5], [x + i * w * 0.22, radius * 2 - 0.03, z]);
  } else if (p.theme === 'spice-depot') {
    const metal = material('#69757a', { metalness: 0.6 }),
      stripe = material('#cdaf65');
    box(root, metal, [w, h - 0.4, d], [x, (h + 0.4) / 2, z]);
    for (const side of [-1, 1]) {
      box(root, stripe, [w * 0.8, 0.12, 0.05], [x, h * 0.7, z + side * (d / 2 + 0.02)]);
      for (const a of [-1, 1]) {
        const wheel = mesh(
          new THREE.CylinderGeometry(0.35, 0.35, 0.2, 10),
          dark,
          root,
          x + a * w * 0.35,
          0.35,
          z + side * d * 0.45
        );
        wheel.rotation.x = Math.PI / 2;
      }
    }
  } else {
    const stone = material('#c5bba3'),
      leaves = material('#547748');
    box(root, stone, [w, h, d], [x, h / 2, z]);
    box(root, dark, [w * 0.9, 0.12, d * 0.85], [x, h - 0.06, z]);
    for (let i = -1; i <= 1; i++)
      ellipsoid(root, leaves, [w * 0.2, 0.3, d * 0.35], [x + i * w * 0.25, h + 0.12, z]);
  }
  return true;
}
