import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid } from '../../characters/models/frontlines-models.js';

// Authored silhouettes for the two landmarks in each theatre; mechanics are in frontlines-features.
export function decorateLandmark(root, id, index) {
  const updates = [];
  const stone = material('#a68d70'),
    metal = material('#63757c', { metalness: 0.65 }),
    dark = material('#29373c');
  const lit = (colour) => material(colour, { emissive: colour, emissiveIntensity: 1.3 });
  const arch = (surface, width, height) => {
    const hoop = mesh(
      new THREE.TorusGeometry(width / 2, 0.22, 10, 28, Math.PI),
      surface,
      root,
      0,
      height - width / 2,
      0
    );
    hoop.rotation.z = 0;
    for (const side of [-1, 1])
      rod(
        root,
        surface,
        [(side * width) / 2, 0, 0],
        [(side * width) / 2, height - width / 2, 0],
        0.22
      );
  };
  const halo = (colour, y, radius) => {
    const ring = mesh(new THREE.TorusGeometry(radius, 0.045, 6, 40), lit(colour), root, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
    return ring;
  };
  const motes = (colour, spread, height) => {
    const points = [];
    for (let i = 0; i < 35; i++)
      points.push(Math.sin(i * 2.4) * spread, ((i % 13) / 13) * height, Math.cos(i * 3.1) * spread);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const cloud = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ color: colour, size: 0.065, transparent: true, opacity: 0.6 })
    );
    root.add(cloud);
    updates.push((t) => {
      cloud.rotation.y = t * 0.07;
      cloud.position.y = Math.sin(t * 0.5) * 0.2;
    });
  };
  if (id === 'geonosis') {
    if (index === 0) {
      for (const side of [-1, 1]) {
        const fin = mesh(
          new THREE.ConeGeometry(1, 7, 6),
          material('#9b5e3c'),
          root,
          side * 2.2,
          3.4,
          0
        );
        fin.scale.z = 0.55;
        for (let y = 1; y < 6; y++) box(root, dark, [1.4, 0.1, 0.6], [side * 2.2, y, -0.4]);
      }
      box(root, metal, [5, 0.6, 1], [0, 5, 0]);
    } else {
      for (const side of [-1, 1]) {
        rod(root, metal, [side * 3, 0, 0], [side * 2.8, 9, 0], 0.22);
        rod(root, stone, [side * 2.8, 8, 0], [0, 7, -2], 0.1);
      }
      box(root, metal, [7, 0.35, 1], [0, 9, 0]);
      for (let i = 0; i < 3; i++)
        mesh(new THREE.ConeGeometry(0.4, 1.3, 8), stone, root, i - 1, 4, -1);
    }
  } else if (id === 'felucia') {
    const stem = material('#8d7860'),
      blue = material(index ? '#d59561' : '#62a8bc', { side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4,
        h = 2.5 + i * 0.55,
        x = Math.sin(angle) * 1.7,
        z = Math.cos(angle) * 1.7;
      rod(root, stem, [x, 0, z], [x * 0.8, h, z * 0.8], 0.15);
      ellipsoid(root, blue, [1.2, 0.22, 1.2], [x * 0.8, h, z * 0.8]);
      halo('#81cfaf', h - 0.08, 0.6).position.set(x * 0.8, h - 0.08, z * 0.8);
    }
    if (index === 1)
      for (let i = 0; i < 7; i++)
        ellipsoid(
          root,
          material('#a7c48d', { transparent: true, opacity: 0.6 }),
          [0.35, 0.6, 0.35],
          [Math.sin(i) * 2, 1.2, Math.cos(i) * 2]
        );
    motes(index ? '#e4ca88' : '#90e5d4', 2.5, 4);
  } else if (id === 'christophsis') {
    const crystal = material('#64c4b4', { metalness: 0.25, roughness: 0.25 });
    for (const side of [-1, 1]) {
      const spire = mesh(
        new THREE.ConeGeometry(0.8, index ? 5 : 8, 5),
        crystal,
        root,
        side * 2,
        index ? 2.5 : 4,
        0
      );
      spire.rotation.y = side * 0.35;
    }
    if (index) {
      const prism = mesh(new THREE.OctahedronGeometry(1.1), lit('#98e2da'), root, 0, 4, 0);
      prism.userData.dynamic = true;
      updates.push((t) => (prism.rotation.y = t * 0.6));
    } else {
      box(root, metal, [5, 0.25, 0.7], [0, 5, 0]);
      for (let i = 0; i < 5; i++) box(root, lit('#8ae1ee'), [0.05, 0.03, 4], [i - 2, 0.02, 0]);
    }
  } else if (id === 'umbara') {
    const reed = material('#262d48'),
      glow = lit(index ? '#92b1ff' : '#d3a4ef');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        h = 1.5 + (i % 4) * 0.7;
      rod(
        root,
        reed,
        [Math.sin(a) * 2, 0, Math.cos(a) * 2],
        [Math.sin(a) * 2.2, h, Math.cos(a) * 2.2],
        0.045
      );
      ellipsoid(root, glow, [0.12, 0.4, 0.12], [Math.sin(a) * 2.2, h, Math.cos(a) * 2.2]);
    }
    if (index)
      for (let i = 0; i < 4; i++) {
        const ring = halo('#849eff', 1 + i * 0.6, 1.5 - i * 0.2);
        ring.userData.dynamic = true;
        updates.push((t) => (ring.position.y = 1 + i * 0.6 + Math.sin(t * 2 + i) * 0.12));
      }
    motes('#9c9ddc', 3, 4);
  } else if (id === 'ryloth') {
    const sand = material('#bd9974');
    if (index === 0) {
      arch(sand, 4, 4.5);
      box(root, material('#9d6c4f', { side: THREE.DoubleSide }), [4.8, 0.08, 3.8], [0, 3.5, -0.5]);
      for (let i = 0; i < 6; i++)
        box(root, material('#d3b289'), [0.12, 0.09, 3.8], [-2 + i * 0.8, 3.56, -0.5]);
    } else {
      for (let i = 0; i < 4; i++) {
        const fin = mesh(
          new THREE.ConeGeometry(0.6, 4 + i * 0.4, 5),
          sand,
          root,
          (i - 1.5) * 1.4,
          2,
          -1
        );
        fin.scale.z = 0.4;
      }
      motes('#dab388', 3, 2);
    }
  } else if (id === 'kashyyyk') {
    const wood = material('#65523b'),
      rope = material('#b1a17b');
    if (index === 0) {
      for (const side of [-1, 1]) rod(root, wood, [side * 2, 0, 0], [side * 2, 7, 0], 0.3);
      rod(root, wood, [-2, 7, 0], [2, 7, 0], 0.25);
      for (const side of [-1, 1]) rod(root, rope, [side * 1.2, 7, 0], [side * 1.2, 1.1, 0], 0.035);
      for (let i = 0; i < 8; i++) box(root, wood, [0.24, 0.25, 2.5], [-1.05 + i * 0.3, 1, 0]);
    } else {
      mesh(new THREE.CylinderGeometry(0.8, 1.3, 5, 12), wood, root, 0, 2.5, -0.7);
      for (let i = 0; i < 5; i++)
        ellipsoid(
          root,
          material('#bd9b43', { transparent: true, opacity: 0.75 }),
          [0.25, 0.7, 0.25],
          [Math.sin(i * 2) * 1.5, 2 + i * 0.4, Math.cos(i * 2) * 1.5]
        );
    }
  } else if (id === 'dathomir') {
    const red = material('#6b514a'),
      green = lit('#81d68b');
    arch(red, 4.5, index ? 6 : 4);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      box(root, red, [0.5, 1.2, 0.5], [Math.sin(a) * 2, 0.6, Math.cos(a) * 2]);
      box(root, green, [0.04, 0.6, 0.03], [Math.sin(a) * 2, 0.9, Math.cos(a) * 2 - 0.27]);
    }
    motes('#8bd889', index ? 2 : 1, 5);
  } else if (id === 'ilum') {
    const frost = material('#a5c5d3', { roughness: 0.32 }),
      kyber = lit('#8dd8fb');
    arch(frost, 5, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const crystal = mesh(
        new THREE.ConeGeometry(0.22, 1.5 + i * 0.2, 5),
        index ? frost : kyber,
        root,
        Math.sin(a) * 2,
        index ? 4.7 : 1.5,
        Math.cos(a) * 2
      );
      if (index) crystal.rotation.z = Math.PI;
      else crystal.rotation.z = Math.sin(a) * 0.35;
    }
    motes('#d4f1ff', 2.5, 5);
  } else if (id === 'serenno') {
    const marble = material('#c5bd9d'),
      bronze = material('#8c7953', { metalness: 0.7 });
    if (index === 0) {
      arch(marble, 5, 5.5);
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.5, 0.6, 4.5, 16), marble, root, side * 2.5, 2.25, 0);
        mesh(new THREE.SphereGeometry(0.3, 12, 8), bronze, root, side * 2.5, 5.1, 0);
      }
    } else {
      for (let i = 0; i < 3; i++)
        mesh(
          new THREE.TorusGeometry(1.6 - i * 0.35, 0.1, 8, 24),
          marble,
          root,
          0,
          0.5 + i * 0.6,
          0
        ).rotation.x = Math.PI / 2;
      rod(
        root,
        material('#a7d3df', { transparent: true, opacity: 0.5 }),
        [0, 0.5, 0],
        [0, 2.5, 0],
        0.055
      );
      motes('#bddce8', 1.3, 2.5);
    }
  } else if (id === 'muunilinst') {
    const jade = material('#91a99b'),
      brass = material('#b3a681', { metalness: 0.7 });
    for (const side of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.4, 0.55, 5.5, 18), jade, root, side * 2.3, 2.75, 0);
      box(root, brass, [1, 0.2, 1], [side * 2.3, 5.4, 0]);
    }
    if (index === 0) {
      const lock = mesh(new THREE.TorusGeometry(1.2, 0.16, 10, 28), brass, root, 0, 3, -0.7);
      for (let i = 0; i < 8; i++)
        rod(
          root,
          brass,
          [0, 3, -0.7],
          [Math.sin((i * Math.PI) / 4) * 1.2, 3 + Math.cos((i * Math.PI) / 4) * 1.2, -0.7],
          0.035
        );
    } else for (let y = 1; y < 5; y += 0.5) rod(root, lit('#93d0a9'), [-2, y, 0], [2, y, 0], 0.02);
  } else if (id === 'saleucami') {
    const bark = material('#817758');
    if (index === 0) {
      mesh(new THREE.CylinderGeometry(0.3, 1.25, 5.5, 12), bark, root, -2, 2.75, -1);
      ellipsoid(root, material('#59664e'), [1.3, 0.8, 1.3], [-2, 5.5, -1]);
      box(root, material('#a48b6a'), [3, 0.15, 2.3], [0.5, 3, 0]);
    } else {
      const chassis = box(root, metal, [3, 0.5, 1.5], [0, 0.8, 0]);
      chassis.rotation.z = 0.2;
      for (const side of [-1, 1])
        mesh(new THREE.TorusGeometry(0.5, 0.12, 8, 18), dark, root, side * 1.3, 0.5, 0.5);
      motes('#d6a46c', 2, 3);
    }
  } else if (id === 'anaxes') {
    const republic = material('#507a9b');
    if (index === 0) {
      for (const side of [-1, 1]) {
        box(root, metal, [0.5, 10, 0.5], [side * 3, 5, 0]);
        rod(root, republic, [side * 3, 2, 0], [0, 9, 0], 0.12);
      }
      box(root, republic, [8, 0.6, 1.5], [0, 10, 0]);
    } else {
      for (let i = 0; i < 5; i++)
        box(
          root,
          republic,
          [0.8, 0.8, 1],
          [((i % 3) - 1) * 1.2, 0.4 + Math.floor(i / 3) * 0.85, -0.7]
        );
      for (let i = 0; i < 8; i++)
        box(root, material('#d1aa57'), [0.3, 0.02, 0.9], [-2 + i * 0.55, 0.02, 1.2]);
    }
  } else if (id === 'skako-minor') {
    const rust = material('#7c8774');
    if (index === 0) {
      for (let i = 0; i < 3; i++) {
        mesh(
          new THREE.CylinderGeometry(0.55, 0.7, 4 + i, 12),
          rust,
          root,
          (i - 1) * 1.6,
          2 + i * 0.5,
          -0.5
        );
        rod(root, metal, [(i - 1) * 1.6, 4 + i, -0.5], [(i - 1) * 1.6, 4 + i, -2], 0.2);
      }
      motes('#c5cfb2', 2.5, 5);
    } else {
      const dish = mesh(
        new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        rust,
        root,
        0,
        4.7,
        0
      );
      dish.rotation.x = Math.PI * 0.65;
      halo('#dd8171', 3.5, 1.6);
    }
  } else if (id === 'mandalore') {
    const civic = material('#94a4a5'),
      gold = material('#aa8c5c', { metalness: 0.6 });
    for (const side of [-1, 1]) {
      rod(root, civic, [side * 2.4, 0, 0], [side * 1.7, 5.5, 0], 0.3);
      rod(root, gold, [side * 1.7, 5.5, 0], [0, 6.4, 0], 0.12);
    }
    const diamond = mesh(
      new THREE.OctahedronGeometry(index ? 1.1 : 0.6),
      gold,
      root,
      0,
      index ? 4.5 : 5,
      0
    );
    diamond.scale.z = 0.16;
    if (index === 1) box(root, civic, [5, 0.2, 3.5], [0, 3.5, 0]);
  } else if (id === 'rodia') {
    const copper = material('#a39854', { metalness: 0.55 });
    if (index === 0) {
      mesh(
        new THREE.SphereGeometry(2.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        material('#82d5a4', { transparent: true, opacity: 0.3, depthWrite: false }),
        root,
        0,
        2,
        0
      );
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        rod(root, copper, [Math.cos(a) * 2.4, 2, Math.sin(a) * 2.4], [0, 5, 0], 0.08);
      }
      halo('#7bdc9c', 2.1, 2.4);
    } else {
      for (const side of [-1, 1])
        mesh(new THREE.CylinderGeometry(0.6, 0.7, 3.2, 12), copper, root, side * 1.6, 1.6, 0);
      rod(root, copper, [-1.6, 3, 0], [1.6, 3, 0], 0.22);
      motes('#a6dd86', 2, 4);
    }
  } else if (id === 'utapau') {
    const limestone = material('#a48e71');
    for (let i = 0; i < 5; i++) box(root, limestone, [0.35, 5, 0.4], [(i - 2) * 0.7, 2.5, -1]);
    if (index === 0)
      for (const side of [-1, 1]) rod(root, metal, [side * 2, 0, 0], [side * 2, 6, -2], 0.1);
    else {
      halo('#d9b375', 3.5, 1.5);
      box(root, metal, [3.4, 0.5, 2], [0, 2.5, 0]);
    }
  } else if (id === 'naboo') {
    const marble = material('#cfbea0'),
      copper = material('#8c977b');
    if (index === 0) {
      mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.5, 24), marble, root, 0, 0.25, 0);
      const bowl = mesh(new THREE.TorusGeometry(2.3, 0.25, 8, 32), marble, root, 0, 0.65, 0);
      bowl.rotation.x = Math.PI / 2;
      rod(root, marble, [0, 0.5, 0], [0, 3.7, 0], 0.3);
      motes('#acd8e4', 1.7, 3.7);
    } else {
      arch(marble, 5, 5);
      for (const side of [-1, 1]) domeFin(side);
    }
    function domeFin(side) {
      mesh(
        new THREE.SphereGeometry(0.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        copper,
        root,
        side * 2.5,
        5,
        0
      );
    }
  } else if (id === 'malastare') {
    const pipe = material('#9a8c44', { metalness: 0.6 });
    for (const side of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.55, 0.65, 4.5, 12), pipe, root, side * 1.6, 2.25, 0);
      const valve = mesh(
        new THREE.TorusGeometry(0.65, 0.09, 8, 20),
        metal,
        root,
        side * 1.6,
        2.5,
        -0.7
      );
      updates.push((t) => (valve.rotation.z = t * 0.35));
    }
    rod(root, pipe, [-1.6, 3.8, 0], [1.6, 3.8, 0], 0.28);
    if (index === 0) motes('#adb66c', 2, 5);
    else halo('#a9d6bd', 4, 2);
  } else if (id === 'kamino') {
    const white = material('#d5e3e6', { metalness: 0.4 });
    if (index === 0) {
      for (const side of [-1, 1]) rod(root, white, [side * 2, 0, 0], [side * 2, 4.5, 0], 0.09);
      ellipsoid(root, white, [3, 0.65, 2], [0, 4.5, 0]);
      halo('#9deafa', 4.3, 2.4);
    } else {
      rod(root, white, [0, 0, 0], [0, 11, 0], 0.15);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        rod(root, white, [0, 8, 0], [Math.sin(a) * 2.5, 10, Math.cos(a) * 2.5], 0.065);
      }
      halo('#a4ddf8', 7, 1.5);
    }
  } else if (id === 'cato-neimoidia') {
    const green = material('#849f8c'),
      trim = material('#b6a171', { metalness: 0.6 });
    for (const side of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.3, 0.5, 6, 12), green, root, side * 2.2, 3, 0);
      rod(root, trim, [side * 2.2, 6, 0], [0, 7, -0.8], 0.08);
    }
    if (index === 0)
      for (let i = 0; i < 5; i++) rod(root, trim, [-2, 5 + i * 0.3, 0], [2, 5 + i * 0.3, 0], 0.025);
    else {
      halo('#95d5ad', 4.5, 2);
      box(root, green, [4.5, 0.35, 2], [0, 6, 0]);
    }
  } else if (id === 'mygeeto') {
    const frost = material('#bccace'),
      tram = material('#637779', { metalness: 0.7 });
    if (index === 0) {
      for (const side of [-1, 1]) {
        box(root, tram, [0.4, 6, 0.4], [side * 2.5, 3, 0]);
        rod(root, frost, [side * 2.5, 6, 0], [0, 7, 0], 0.12);
      }
      for (let i = 0; i < 4; i++) box(root, tram, [4, 0.04, 0.06], [0, 0.05, -1.2 + i * 0.8]);
    } else {
      for (const x of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.5, 0.6, 4, 14), tram, root, x, 2, -0.5);
        for (let i = 0; i < 4; i++) {
          const icicle = mesh(
            new THREE.ConeGeometry(0.1, 0.7, 5),
            frost,
            root,
            x - 0.4 + i * 0.25,
            3.5,
            -0.9
          );
          icicle.rotation.z = Math.PI;
        }
      }
      motes('#c5e0ed', 2, 4);
    }
  } else if (id === 'teth') {
    const temple = material('#aa8b77'),
      bronze = material('#b59a6e', { metalness: 0.55 });
    if (index === 0) {
      arch(temple, 5, 5.5);
      for (const side of [-1, 1]) box(root, temple, [0.8, 0.3, 1], [side * 2.5, 4.5, 0]);
    } else {
      for (const side of [-1, 1]) rod(root, temple, [side * 1.6, 0, 0], [side * 1.6, 5, 0], 0.18);
      rod(root, temple, [-1.6, 5, 0], [1.6, 5, 0], 0.2);
      mesh(new THREE.CylinderGeometry(0.7, 1.1, 1.3, 18, 1, true), bronze, root, 0, 3.8, 0);
      for (let i = 0; i < 6; i++)
        box(root, lit('#e1bf83'), [0.08, 0.8, 0.05], [-1 + i * 0.4, 0.8, -1]);
    }
  } else if (id === 'mustafar') {
    const furnace = material('#453f3b', { metalness: 0.7 }),
      hot = lit('#ff7626');
    if (index === 0) {
      for (const side of [-1, 1]) {
        box(root, furnace, [0.55, 8, 0.55], [side * 2.5, 4, 0]);
        rod(root, metal, [side * 2.5, 6, 0], [0, 7, 0], 0.2);
      }
      box(root, furnace, [4, 1, 2], [0, 7, 0]);
      for (let i = 0; i < 4; i++) box(root, hot, [0.8, 0.06, 0.08], [-1.5 + i, 5, -1]);
    } else {
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.75, 0.9, 5, 16), furnace, root, side * 1.4, 2.5, -0.5);
        rod(root, metal, [side * 1.4, 5, -0.5], [side * 1.4, 5, -2], 0.25);
      }
      motes('#dae4df', 2.2, 6);
      halo('#a8e7ec', 3, 1.4);
    }
  }
  return (time) => {
    for (const update of updates) update(time);
  };
}
