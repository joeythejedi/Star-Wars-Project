import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
// Backdrop identity and ground detail stay outside navigation and projectile collision.
export function dressArena(root, planet, theme) {
  const stone = material(planet.ground || '#88765e'),
    dark = material('#28303a'),
    gold = material('#b39562', { metalness: 0.5 }),
    white = material('#bbc9cd'),
    blue = material('#446786');
  const ring = (r, width, surface, y = 0.025) => {
    const o = mesh(new THREE.RingGeometry(r - width, r, 96), surface, root, 0, y, 0);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const floor = new THREE.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64);
  const tint = new THREE.Color(planet.ground || '#897964').convertLinearToSRGB();
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const n = ((x * 71 + y * 117 + x * y * 3) % 31) / 31,
        seam = x % 16 === 0 || y % 16 === 0,
        i = (y * 64 + x) * 4;
      const shade =
        theme === 'training' || theme === 'royal'
          ? seam
            ? 0.7
            : 0.92 + n * 0.08
          : 0.97 + n * 0.03;
      floor.image.data[i] = tint.r * 255 * shade;
      floor.image.data[i + 1] = tint.g * 255 * shade;
      floor.image.data[i + 2] = tint.b * 255 * shade;
      floor.image.data[i + 3] = 255;
    }
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  floor.repeat.set(4, 4);
  floor.colorSpace = THREE.SRGBColorSpace;
  floor.needsUpdate = true;
  const ground = mesh(
    new THREE.CircleGeometry(44, 96),
    material('#ffffff', { map: floor, roughness: 0.92 }),
    root,
    0,
    0.012,
    0
  );
  ground.rotation.x = -Math.PI / 2;
  if (['execution', 'canyon', 'hutt', 'fungal', 'outpost'].includes(theme)) {
    ring(41, 0.12, material('#7e674b'));
    ring(27, 0.08, material('#9d8666'));
    const marks = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.14, 1.7),
      material('#6f5a43', { transparent: true, opacity: 0.19, depthWrite: false }),
      72
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 72; i++) {
      const a = i * 2.39996,
        r = 22 + (i % 13) * 1.5;
      dummy.position.set(Math.sin(a) * r, 0.03, Math.cos(a) * r);
      dummy.rotation.set(-Math.PI / 2, 0, a);
      dummy.updateMatrix();
      marks.setMatrixAt(i, dummy.matrix);
    }
    root.add(marks);
  }
  if (theme === 'carbon') {
    const hatch = mesh(new THREE.CylinderGeometry(9, 9, 0.12, 6), dark, root, 0, 0.04, 0);
    ring(10, 0.5, gold, 0.12);
    for (const x of [-28, 28]) {
      box(root, dark, [2, 22, 4], [x, 11, 0]);
      box(root, gold, [1, 2, 7], [x, 21, 0]);
    }
    box(root, dark, [58, 2, 4], [0, 23, 0]);
    for (let i = -4; i <= 4; i++) box(root, white, [0.12, 0.06, 15], [i * 1.5, 0.14, 0]);
  } else if (theme === 'training') {
    ring(32, 0.35, blue);
    ring(13, 0.2, blue);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const p = box(root, white, [2, 0.06, 36], [Math.sin(a) * 25, 0.06, Math.cos(a) * 25]);
      p.rotation.y = a;
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      box(root, white, [8, 18, 9], [Math.sin(a) * 54, 9, Math.cos(a) * 54]);
    }
  } else if (theme === 'royal') {
    const medallion = mesh(new THREE.CircleGeometry(8, 64), blue, root, 0, 0.04, 0);
    medallion.rotation.x = -Math.PI / 2;
    ring(8.3, 0.3, gold, 0.05);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const o = mesh(
        new THREE.ConeGeometry(1.4, 1.4, 3),
        gold,
        root,
        Math.sin(a) * 6,
        0.07,
        Math.cos(a) * 6
      );
      o.rotation.set(Math.PI / 2, 0, -a);
      o.scale.z = 0.02;
    }
    const flower = material('#867095');
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      mesh(
        new THREE.SphereGeometry(1.5, 8, 6),
        flower,
        root,
        Math.sin(a) * 48,
        1,
        Math.cos(a) * 48
      );
    }
  } else if (theme === 'crucible') {
    ring(43, 0.55, material('#dd642f', { emissive: '#a83412', emissiveIntensity: 0.5 }));
    for (let i = 0; i < 18; i++) {
      const a = i * 2.399;
      const p = mesh(
        new THREE.DodecahedronGeometry(4 + (i % 3), 0),
        dark,
        root,
        Math.sin(a) * 53,
        3,
        Math.cos(a) * 53
      );
      p.scale.y = 1 + (i % 4) * 0.3;
    }
    for (const x of [-35, 35]) box(root, dark, [5, 24, 5], [x, 12, -24]);
    box(root, dark, [76, 3, 6], [0, 25, -24]);
  } else if (['canyon', 'outpost', 'fungal', 'crystal'].includes(theme)) {
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9,
        r = 52,
        rock = mesh(
          new THREE.DodecahedronGeometry(5, 0),
          stone,
          root,
          Math.sin(a) * r,
          5,
          Math.cos(a) * r
        );
      rock.scale.set(1, theme === 'canyon' ? 2.8 : 1.1 + (i % 4) * 0.3, 0.7);
      rock.rotation.y = a;
    }
  } else if (theme === 'foundry') {
    for (const x of [-51, 51]) {
      box(root, dark, [10, 22, 85], [x, 11, 0]);
      for (let z = -30; z <= 30; z += 15) box(root, gold, [11, 2, 2], [x, 12, z]);
    }
    for (let i = 0; i < 6; i++) box(root, dark, [65, 2, 2], [0, 29, -38 + i * 15]);
  } else if (theme === 'dome') {
    ring(34, 0.35, blue);
    ring(19, 0.3, white);
    const crest = box(root, gold, [7, 0.04, 7], [0, 0.04, 0]);
    crest.rotation.y = Math.PI / 4;
  }
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noCameraCollision = true;
  });
}
