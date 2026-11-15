import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
const biomes = new Set(['silk', 'geothermal', 'canopycamp', 'broodchasm', 'reactorgrave']);
export function buildWildsArena(beast, parent) {
  if (!biomes.has(beast.biome)) return false;
  const r = beast.radius,
    stone = material(beast.ground),
    dark = material('#373b38'),
    wood = material('#695342'),
    steel = material('#5d727c', { metalness: 0.65 }),
    glow = material(beast.accent, { emissive: beast.accent, emissiveIntensity: 0.7 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2,
      x = Math.sin(a) * (r + 5),
      z = Math.cos(a) * (r + 5);
    if (beast.biome === 'silk') {
      const h = 15 + (i % 4) * 4;
      mesh(new THREE.CylinderGeometry(1, 3, h, 5), stone, parent, x, h / 2, z);
      for (const side of [-1, 1]) {
        const branch = box(parent, stone, [1.2, 8, 1.2], [x + side * 2, h - 2, z]);
        branch.rotation.z = -side * 0.5;
      }
      if (i % 2 === 0) {
        const b = ((i + 1) / 18) * Math.PI * 2;
        const a = new THREE.Vector3(x, 11, z),
          v = new THREE.Vector3(Math.sin(b) * (r + 5), 19, Math.cos(b) * (r + 5)),
          c = new THREE.Vector3(x, 2, z);
        const points = [],
          triangles = [],
          ids = new Map();
        for (let u = 0; u <= 6; u++)
          for (let q = 0; q <= 6 - u; q++) {
            ids.set(`${u}:${q}`, points.length);
            points.push(
              a
                .clone()
                .multiplyScalar(1 - u / 6 - q / 6)
                .addScaledVector(v, u / 6)
                .addScaledVector(c, q / 6)
            );
          }
        for (let u = 0; u < 6; u++)
          for (let q = 0; q < 6 - u; q++) {
            triangles.push(
              ids.get(`${u}:${q}`),
              ids.get(`${u + 1}:${q}`),
              ids.get(`${u}:${q + 1}`)
            );
            if (u + q < 5)
              triangles.push(
                ids.get(`${u + 1}:${q}`),
                ids.get(`${u + 1}:${q + 1}`),
                ids.get(`${u}:${q + 1}`)
              );
          }
        const g = new THREE.BufferGeometry().setFromPoints(points);
        g.setIndex(triangles);
        g.computeVertexNormals();
        mesh(
          g,
          new THREE.MeshBasicMaterial({
            color: '#d7d8ca',
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            wireframe: true,
          }),
          parent
        );
      }
    } else if (beast.biome === 'geothermal') {
      const rock = mesh(new THREE.DodecahedronGeometry(3 + (i % 3), 0), stone, parent, x, 2, z);
      rock.scale.set(1.5, 1, 1);
      if (i % 3 === 0) {
        const rim = mesh(new THREE.TorusGeometry(2, 0.25, 6, 16), dark, parent, x, 0.2, z);
        rim.rotation.x = Math.PI / 2;
        const steam = mesh(
          new THREE.ConeGeometry(2.5, 10, 12, 1, true),
          material('#dbe5e0', { transparent: true, opacity: 0.12, side: THREE.DoubleSide }),
          parent,
          x,
          5,
          z
        );
        steam.name = 'basin-steam';
      }
      if (i % 5 === 0) {
        box(parent, steel, [6, 3, 4], [x, 2, z]);
        box(parent, glow, [0.2, 0.5, 3], [x + 3, 2, z]);
      }
    } else if (beast.biome === 'canopycamp') {
      const h = 26 + (i % 4) * 4;
      mesh(new THREE.CylinderGeometry(1.8, 3, h, 9), wood, parent, x, h / 2, z);
      const crown = mesh(new THREE.IcosahedronGeometry(8, 0), material('#435c43'), parent, x, h, z);
      crown.scale.set(1.6, 0.8, 1.5);
      if (i % 3 === 0) {
        box(parent, wood, [10, 0.5, 9], [x, 17, z]);
        mesh(new THREE.ConeGeometry(4, 6, 10), wood, parent, x, 22, z);
        box(parent, dark, [5, 4, 5], [x, 19, z]);
        for (let j = 0; j < 10; j++) box(parent, wood, [2, 0.16, 0.4], [x + 4, 1 + j * 1.5, z + 4]);
      }
    } else if (beast.biome === 'broodchasm') {
      const h = 13 + (i % 4) * 5;
      mesh(new THREE.ConeGeometry(4, h, 5), stone, parent, x, h / 2, z);
      const cap = mesh(new THREE.SphereGeometry(2.6, 10, 6), glow, parent, x * 0.98, 4, z * 0.98);
      cap.scale.y = 0.25;
      mesh(new THREE.CylinderGeometry(0.3, 0.55, 4, 8), dark, parent, x * 0.98, 2, z * 0.98);
      if (i % 4 === 0)
        for (let j = 0; j < 3; j++) {
          const egg = mesh(
            new THREE.SphereGeometry(1, 10, 8),
            material('#b7ba91'),
            parent,
            x + j - 1,
            1,
            z + 2
          );
          egg.scale.y = 1.4;
        }
    } else {
      box(parent, steel, [2, 20, 3], [x, 9, z]);
      const beam = box(parent, dark, [12, 1, 4], [x, 19, z]);
      beam.rotation.y = -a;
      if (i % 3 === 0) {
        box(parent, dark, [7, 9, 6], [x, 4, z]);
        for (let j = 0; j < 3; j++) box(parent, glow, [4, 0.1, 0.1], [x, 3 + j * 2, z + 3.1]);
      }
    }
  }
  if (beast.biome === 'reactorgrave')
    for (let i = 0; i < 4; i++) {
      const ring = mesh(
        new THREE.TorusGeometry(7 - i, 0.5, 8, 32),
        steel,
        parent,
        0,
        10,
        -r - 5 - i * 2
      );
      ring.name = 'dead-reactor-ring';
      mesh(new THREE.OctahedronGeometry(2), glow, parent, 0, 10, -r - 12);
    }
  return true;
}
export function buildWildsProp(s, t, group) {
  const m = s.beast.phases[s.phase].mechanic;
  if (
    ![
      'web-anchor',
      'beacon',
      'steam',
      'gantry',
      'bell',
      'carapace',
      'fumigate',
      'circuit',
      'capacitor',
    ].includes(m) &&
    !(s.beast.id === 'mudhorn' && m === 'lure')
  )
    return false;
  const dark = material('#374448'),
    steel = material('#73828b', { metalness: 0.6 }),
    stone = material(s.beast.ground),
    glow = material(s.beast.accent, { emissive: s.beast.accent, emissiveIntensity: 0.7 });
  if (m === 'web-anchor') {
    mesh(new THREE.IcosahedronGeometry(0.8, 1), material('#ccd4ce'), group, 0, 1, 0);
    for (let i = 0; i < 3; i++) {
      const ring = mesh(new THREE.TorusGeometry(0.9, 0.04, 4, 16), glow, group, 0, 1, 0);
      ring.rotation.set(i, i * 0.8, i * 0.5);
    }
  } else if (m === 'carapace' || m === 'capacitor') {
    const plate = mesh(
      new THREE.IcosahedronGeometry(0.8, 0),
      m === 'carapace' ? stone : glow,
      group,
      0,
      1,
      0
    );
    plate.scale.set(1, 0.7, 1.3);
  } else if (m === 'bell') {
    mesh(
      new THREE.CylinderGeometry(0.7, 0.9, 2.2, 10),
      material('#8c6c48'),
      group,
      0,
      1.3,
      0
    ).rotation.z = 0.25;
    box(group, dark, [0.1, 1.5, 0.1], [0, 2.5, 0]);
  } else if (m === 'gantry') {
    box(group, dark, [2, 0.6, 2], [0, 0.3, 0]);
    const spool = mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 10), steel, group, 0, 1, 0);
    spool.rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) box(group, steel, [0.2, 1.7, 0.5], [side * 0.8, 0.9, 0]);
  } else if (m === 'lure') {
    for (let i = 0; i < 3; i++)
      mesh(
        new THREE.DodecahedronGeometry(0.9, 0),
        stone,
        group,
        Math.sin(i) * 0.5,
        0.5 + i * 0.7,
        0
      );
  } else if (m === 'beacon') {
    box(group, dark, [1.1, 1.5, 1.1], [0, 0.75, 0]);
    for (let i = 0; i < 3; i++) {
      const ring = mesh(
        new THREE.TorusGeometry(0.5 + i * 0.13, 0.05, 6, 16),
        glow,
        group,
        0,
        1.7 + i * 0.25,
        0
      );
      ring.rotation.x = Math.PI / 2;
    }
  } else {
    box(group, dark, [1.4, 1.5, 1.1], [0, 0.75, 0]);
    box(group, glow, [0.8, 0.35, 0.1], [0, 1, 0.6]);
    const wheel = mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 16), steel, group, 0.8, 1, 0);
    wheel.rotation.y = Math.PI / 2;
    if (m === 'circuit') {
      const i = s.targets.indexOf(t);
      for (let j = 0; j < Math.floor(i / 2) + 1; j++)
        box(group, glow, [0.15, 0.2, 0.12], [(j - 0.5) * 0.3, 0.5, 0.62]);
    }
  }
  return true;
}
export function createWildsSetpieces(scene, s) {
  const root = new THREE.Group();
  scene.add(root);
  const lines = Array.from({ length: 4 }, () => {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: s.beast.accent, transparent: true, opacity: 0.6 })
    );
    line.visible = false;
    root.add(line);
    return line;
  });
  const plumes = Array.from({ length: 3 }, () => {
    const plume = mesh(
      new THREE.ConeGeometry(0.9, 5, 10, 1, true),
      material('#c8e0db', { transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
      root
    );
    plume.visible = false;
    return plume;
  });
  return {
    update() {
      for (const l of lines) l.visible = false;
      for (const p of plumes) p.visible = false;
      if (!['playing', 'paused'].includes(s.status)) return;
      s.targets.forEach((t, i) => {
        const line = lines[i],
          m = s.beast.phases[s.phase].mechanic;
        if (
          line &&
          ((s.beast.id === 'krykna' && s.phase === 0) || m === 'circuit' || m === 'gantry')
        ) {
          line.visible = m === 'gantry' ? t.done : !t.done;
          const a = line.geometry.attributes.position;
          a.setXYZ(0, t.x, 1.5, t.z);
          a.setXYZ(1, s.boss.x, m === 'gantry' ? 20 : 8, s.boss.z + 2);
          a.needsUpdate = true;
          line.material.color.set(t.armed ? '#ffc77b' : s.beast.accent);
          line.material.opacity = t.armed ? 0.6 + Math.sin(s.time * 7) * 0.2 : 0.55;
        }
        if (i < 3 && t.done && ['steam', 'fumigate'].includes(m)) {
          const plume = plumes[i];
          plume.visible = true;
          plume.position.set(t.x, 2.5, t.z);
          plume.scale.x = 1 + Math.sin(s.time * 3 + i) * 0.1;
        }
      });
    },
  };
}
