import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid, consolidateRig } from '../../characters/models/frontlines-models.js';
export function dressSecondCover(root, p, x, z, w, d, h) {
  if (!p.secondPack) return false;
  const books = [material('#7d6f5a'), material('#9f886b')];
  const stone = material(p.ground),
    trim = material('#bdb79f'),
    dark = material('#374852'),
    glow = material('#92ccd7', { emissive: '#58979c', emissiveIntensity: 0.5 });
  box(root, stone, [w, h, d], [x, h / 2, z]);
  if (p.theme === 'terraces') {
    box(root, dark, [w * 0.85, 0.12, d * 0.8], [x, h - 0.06, z]);
    for (let i = -1; i <= 1; i++) {
      rod(
        root,
        material('#647a47'),
        [x + i * w * 0.24, h, z],
        [x + i * w * 0.24, h + 0.4, z],
        0.055
      );
      ellipsoid(root, material('#b3b17a'), [0.24, 0.14, 0.24], [x + i * w * 0.24, h + 0.4, z]);
    }
  } else if (p.theme === 'rotunda') {
    for (const s of [-1, 1]) {
      const o = mesh(
        new THREE.CylinderGeometry(0.14, 0.14, h * 0.8, 8),
        trim,
        root,
        x + s * w * 0.35,
        h * 0.5,
        z - d * 0.51
      );
    }
    box(root, glow, [w * 0.65, 0.06, 0.04], [x, h * 0.8, z - d * 0.52]);
  } else if (p.theme === 'transit') {
    for (let i = -1; i <= 1; i++)
      box(root, trim, [0.06, h * 0.8, d + 0.03], [x + i * w * 0.3, h * 0.5, z]);
    for (const s of [-1, 1])
      box(root, material('#c8aa56'), [w * 0.15, 0.12, 0.04], [x + s * w * 0.33, 0.3, z - d * 0.51]);
  } else if (p.theme === 'library') {
    for (const face of [-1, 1])
      for (let i = 0; i < 7; i++)
        box(
          root,
          books[i % 2],
          [w * 0.07, h * 0.55, 0.09],
          [x + (i - 3) * w * 0.1, h * 0.5, z + face * d * 0.51]
        );
    box(root, trim, [w, 0.1, d + 0.04], [x, h, z]);
  } else if (p.theme === 'outpost') {
    for (let i = 0; i < 3; i++)
      box(root, dark, [w * 0.85, 0.035, 0.03], [x, h * (0.25 + i * 0.24), z - d * 0.51]);
  } else {
    for (const s of [-1, 1]) {
      rod(
        root,
        dark,
        [x + s * w * 0.3, 0.1, z - d * 0.52],
        [x + s * w * 0.3, h - 0.1, z - d * 0.52],
        0.1
      );
      box(root, glow, [0.07, h * 0.5, 0.035], [x + s * w * 0.3, h * 0.5, z - d * 0.64]);
    }
  }
  consolidateRig(root);
  return true;
}
export function buildSecondWorld(root, p, animations) {
  if (!p.secondPack) return;
  const books = [material('#807d6f'), material('#9b815e')];
  const steel = material('#657b88', { metalness: 0.5 }),
    stone = material(p.ground),
    dark = material('#34434b'),
    ivory = material('#bfb7a1'),
    green = material('#597a4e'),
    glow = material('#b0ddd8', { emissive: '#6ba6a5', emissiveIntensity: 0.6 });
  const post = (x, z, h = 13) =>
    mesh(new THREE.CylinderGeometry(1, 1.4, h, 10), stone, root, x, h / 2, z);
  const rotor = (kind, x, y, z, r = 2, axis = 'z', rate = 0.5) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    root.add(g);
    for (let i = 0; i < 5; i++) {
      const arm = box(g, steel, [r, 0.15, 0.3], [r * 0.48, 0, 0]);
      arm.rotation.z = (i * Math.PI * 2) / 5;
      arm.position.set(
        Math.cos((i * Math.PI * 2) / 5) * r * 0.48,
        Math.sin((i * Math.PI * 2) / 5) * r * 0.48,
        0
      );
    }
    animations.push({ kind: 'second-rotor', root: g, axis, rate, label: kind });
    return g;
  };
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * 57,
        z = -38 + i * 18;
      if (p.theme === 'terraces') {
        for (let level = 0; level < 3; level++)
          box(root, stone, [9, 1.3, 11], [x + side * level * 4, level * 1.3 + 0.65, z]);
        rod(root, green, [x, 3, z], [x, 12, z], 0.45, 0.18);
        ellipsoid(root, material(i % 2 ? '#b698b7' : '#96ac78'), [5, 1.3, 4], [x, 12, z]);
      } else if (p.theme === 'rotunda') {
        post(x, z, 17);
        box(root, ivory, [5, 1, 6], [x, 17, z]);
        box(root, glow, [0.15, 10, 0.1], [x - side * 1.1, 9, z]);
        rod(root, steel, [x, 16, z], [0, 26, z], 0.17);
      } else if (p.theme === 'transit') {
        box(root, steel, [8, 14, 10], [x, 7, z]);
        for (let j = 0; j < 4; j++) box(root, glow, [6, 0.2, 0.05], [x, 2 + j * 3, z - 5.1]);
        rod(root, dark, [x, 14, z], [x - side * 12, 14, z], 0.4);
      } else if (p.theme === 'library') {
        post(x, z, 26);
        box(root, ivory, [5, 0.8, 5], [x, 15, z]);
        for (let j = 0; j < 4; j++) {
          box(root, dark, [6, 0.15, 4], [x, 2 + j * 2.5, z]);
          for (let k = 0; k < 5; k++)
            box(root, books[k % 2], [0.5, 1.8, 1], [x + (k - 2), 3 + j * 2.5, z - 1.8]);
        }
      } else if (p.theme === 'outpost') {
        const hut = mesh(new THREE.CylinderGeometry(4, 5, 6, 8), stone, root, x, 3, z);
        mesh(new THREE.ConeGeometry(5, 2, 8), ivory, root, x, 7, z);
        box(root, dark, [2, 3, 0.1], [x, 1.5, z - 4.6]);
      } else {
        post(x, z, 20);
        box(root, steel, [6, 15, 6], [x, 7.5, z]);
        for (let j = 0; j < 4; j++) box(root, glow, [0.2, 8, 0.1], [x - 1.5 + j, 9, z - 3.1]);
        rod(root, dark, [x, 5, z], [x - side * 9, 5, z], 0.45);
      }
    }
  // Large architectural envelopes give the indoor courts their own silhouettes;
  // their lowest surfaces are above giant combat and third-person camera travel.
  if (p.theme === 'library') {
    const roof = mesh(new THREE.RingGeometry(12, 76, 48), ivory, root, 0, 26, -5);
    roof.rotation.x = Math.PI / 2;
    roof.material.side = THREE.DoubleSide;
    const glass = mesh(
      new THREE.CircleGeometry(12, 48),
      material('#9cb8be', {
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      root,
      0,
      26.05,
      -5
    );
    glass.rotation.x = -Math.PI / 2;
    glass.castShadow = false;
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) box(root, ivory, [6, 1, 6], [side * 57, 25.5, -38 + i * 18]);
  } else if (p.theme === 'rotunda') {
    const dome = mesh(
      new THREE.SphereGeometry(70, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      material('#7aa4b8', {
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      root,
      0,
      0,
      -5
    );
    dome.scale.y = 0.55;
    dome.castShadow = false;
    for (const y of [17, 27]) {
      const ring = mesh(
        new THREE.TorusGeometry(y === 17 ? 63 : 50, 0.4, 6, 64),
        ivory,
        root,
        0,
        y,
        -5
      );
      ring.rotation.x = Math.PI / 2;
    }
  } else if (p.theme === 'transit') {
    box(root, steel, [130, 1.5, 110], [0, 28, -5]);
    for (const side of [-1, 1]) {
      box(root, dark, [42, 27, 2], [side * 42, 13.5, -59]);
      for (let i = 0; i < 4; i++) box(root, glow, [12, 0.3, 0.1], [side * 42, 5 + i * 5, -57.9]);
    }
    box(root, ivory, [30, 3, 3], [0, 26.5, -59]);
  } else if (p.theme === 'citadel') {
    box(root, steel, [122, 3, 8], [0, 24, -60]);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const spire = mesh(
          new THREE.ConeGeometry(3, 18, 6),
          dark,
          root,
          side * (43 + i * 9),
          29 + i * 3,
          -65
        );
      }
  }
  // Ten named, independent background mechanisms. All sit beyond playable travel bounds.
  if (p.theme === 'terraces') {
    const lifter = new THREE.Group();
    lifter.position.set(-56, 0, -3);
    root.add(lifter);
    box(lifter, steel, [5, 0.7, 5], [0, 0.4, 0]);
    rod(lifter, steel, [0, 0, 0], [0, 8, 0], 0.3);
    const beam = box(lifter, ivory, [7, 0.2, 0.3], [2, 7, 0]);
    animations.push({ kind: 'second-lifter', root: beam, base: 7 });
    for (let i = 0; i < 3; i++) {
      post(56, -24 + i * 22, 8);
      rotor('pollinator wind vane', 56, 9, -24 + i * 22, 1.4, 'z', 0.4 + i * 0.1);
    }
  } else if (p.theme === 'rotunda') {
    const shutter = new THREE.Group();
    shutter.position.set(0, 9, -57);
    root.add(shutter);
    for (const s of [-1, 1]) box(shutter, steel, [12, 8, 0.3], [s * 7, 0, 0]);
    animations.push({ kind: 'second-shutter', root: shutter, base: 9 });
    for (const s of [-1, 1]) rotor('rain catchment', s * 57, 15, 0, 2.5, 'z', s * 0.4);
  } else if (p.theme === 'transit') {
    const scan = new THREE.Group();
    scan.position.set(-56, 4, 0);
    root.add(scan);
    box(scan, glow, [0.15, 7, 8], [0, 0, 0]);
    animations.push({ kind: 'second-scanner', root: scan });
    const signal = new THREE.Group();
    signal.position.set(56, 14, 0);
    root.add(signal);
    for (let i = 0; i < 4; i++) box(signal, i % 2 ? glow : ivory, [0.3, 0.3, 1], [i * 1.1, 0, 0]);
    animations.push({ kind: 'second-beacon', root: signal });
  } else if (p.theme === 'library') {
    const globe = new THREE.Group();
    globe.position.set(-56, 8, 0);
    root.add(globe);
    for (let i = 0; i < 3; i++) {
      const ring = mesh(new THREE.TorusGeometry(2 + i * 0.5, 0.07, 6, 40), ivory, globe);
      ring.rotation.y = (i * Math.PI) / 3;
    }
    animations.push({ kind: 'second-rotor', root: globe, axis: 'y', rate: 0.2 });
    const banners = new THREE.Group();
    banners.position.set(56, 10, 0);
    root.add(banners);
    for (const s of [-1, 1]) box(banners, material('#9e8565'), [2, 5, 0.05], [s * 2, -1, 0]);
    animations.push({ kind: 'second-banner', root: banners });
  } else if (p.theme === 'outpost') {
    post(-56, 0, 10);
    rotor('outpost wind pump', -56, 11, 0, 3, 'z', 0.5);
  } else rotor('conduit governor', 56, 8, 0, 3, 'z', 0.35);
}
export function animateSecondWorld(scene, time) {
  for (const a of scene.userData.expansionScenery?.userData.animations || []) {
    if (a.kind === 'second-rotor') a.root.rotation[a.axis] = time * a.rate;
    else if (a.kind === 'second-lifter') a.root.position.y = a.base + Math.sin(time * 0.35) * 0.7;
    else if (a.kind === 'second-shutter')
      a.root.position.y = a.base + Math.max(0, Math.sin(time * 0.16)) * 3;
    else if (a.kind === 'second-scanner') a.root.rotation.y = Math.sin(time * 0.7) * 0.4;
    else if (a.kind === 'second-beacon') a.root.rotation.y = Math.sin(time * 0.2) * 0.15;
    else if (a.kind === 'second-banner') a.root.rotation.x = Math.sin(time * 0.8) * 0.07;
  }
}
