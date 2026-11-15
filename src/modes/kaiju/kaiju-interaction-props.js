import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export const stationMechanics = new Set([
  'hive-bell',
  'hive-purge',
  'winch',
  'gate',
  'activate',
  'detonate',
  'mine',
  'relay',
  'overload',
  'seal',
  'vent',
  'drain',
  'ward',
  'ground',
  'pressure',
  'beacon',
  'steam',
  'gantry',
  'fumigate',
  'circuit',
]);
function bar(group, mat, a, b, r) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b),
    d = end.clone().sub(start);
  const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), mat, group);
  m.position.copy(start.add(end).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function ring(group, mat, r, at, rotation = [0, 0, 0]) {
  const m = mesh(new THREE.TorusGeometry(r, 0.16, 8, 24), mat, group, ...at);
  m.rotation.set(...rotation);
  return m;
}
function dial(group, steel, glow, at, r = 0.65) {
  const wheel = new THREE.Group();
  group.add(wheel);
  wheel.position.set(...at);
  wheel.name = 'station-wheel';
  ring(wheel, steel, r, [0, 0, 0]);
  for (let i = 0; i < 4; i++)
    bar(
      wheel,
      steel,
      [0, 0, 0],
      [Math.sin((i * Math.PI) / 2) * r, Math.cos((i * Math.PI) / 2) * r, 0],
      0.08
    );
  mesh(new THREE.SphereGeometry(0.18, 8, 6), glow, wheel, 0, 0, 0.1);
}
function panel(group, steel, glow, width = 2.2) {
  box(group, steel, [width + 0.35, 1.3, 0.35], [0, 1.6, 0.2]);
  const screen = box(group, glow, [width * 0.6, 0.65, 0.05], [-width * 0.12, 1.8, 0.4]);
  screen.name = 'station-screen';
  for (let i = 0; i < 5; i++)
    box(group, steel, [0.13, 0.1, 0.08], [-width * 0.4 + i * width * 0.19, 1.22, 0.42]);
  for (let i = 0; i < 3; i++)
    mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.07, 8),
      glow,
      group,
      width * 0.38,
      1.5 + i * 0.19,
      0.43
    ).rotation.x = Math.PI / 2;
}
export function buildInteractionProp(s, t, group) {
  const m = s.beast.phases[s.phase].mechanic;
  if (!stationMechanics.has(m) || t.attached) return false;
  const steel = material('#4c5965', { metalness: 0.7, roughness: 0.38 }),
    dark = material('#252e35'),
    brass = material('#aa8152', { metalness: 0.65 }),
    glow = material(s.beast.accent, { emissive: s.beast.accent, emissiveIntensity: 0.8 }),
    stone = material(s.beast.ground);
  group.userData.station = m;
  group.userData.stationTop = 5;
  box(group, dark, [4.4, 0.3, 4], [0, 0.15, -1.6]);
  // The service face stays at the original interaction point. Tall apparatus stands behind it.
  if (m === 'hive-bell') {
    for (const side of [-1, 1]) box(group, stone, [0.6, 6, 0.8], [side * 2.3, 3, -2]);
    box(group, brass, [5.4, 0.5, 0.8], [0, 6, -2]);
    const gong = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 32), brass, group, 0, 3.4, -1.8);
    gong.rotation.x = Math.PI / 2;
    gong.name = 'station-gong';
    ring(group, glow, 1.3, [0, 3.4, -1.65]);
    for (const side of [-1, 1]) bar(group, steel, [side * 1.3, 5, -1.8], [side * 1.3, 6, -2], 0.08);
    dial(group, steel, glow, [0, 1.4, 0.1], 0.4);
    group.userData.stationTop = 8;
  } else if (['winch', 'gantry', 'ground'].includes(m)) {
    const frame = m === 'gantry' ? material('#71533b', { roughness: 0.95 }) : steel;
    for (const side of [-1, 1]) {
      box(group, frame, [0.5, 12, 0.7], [side * 1.8, 6, -2]);
      bar(group, brass, [side * 2.4, 0.3, -3], [side * 1.8, 4.5, -2], 0.18);
    }
    box(group, frame, [4.2, 0.6, 1], [0, 12, -2]);
    ring(group, brass, 0.65, [0, 11.3, -2]);
    const spool = new THREE.Group();
    spool.name = 'station-drum';
    group.add(spool);
    spool.position.set(0, 3.5, -2);
    const drum = mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.8, 20), brass, spool);
    drum.rotation.z = Math.PI / 2;
    for (const x of [-1.5, 1.5])
      mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.2, 20), steel, spool, x, 0, 0).rotation.z =
        Math.PI / 2;
    if (m !== 'winch') {
      const cable = bar(
        group,
        m === 'gantry' ? brass : steel,
        [0, 4.5, -2.1],
        [0, 11.3, -2.1],
        m === 'gantry' ? 0.18 : 0.1
      );
      cable.name = 'station-chain';
      cable.userData.restY = cable.position.y;
    }
    for (let i = 0; m === 'winch' && i < 16; i++) {
      const link = ring(
        group,
        steel,
        0.28,
        [Math.sin(i * 0.45) * 0.1, 4.5 + i * 0.45, -2.1],
        [0, i % 2 ? Math.PI / 2 : 0, 0]
      );
      link.name = 'station-chain';
      link.userData.restY = link.position.y;
    }
    if (m === 'ground') {
      bar(group, steel, [0, 5, -2], [0, 8, -4], 0.4);
      mesh(new THREE.ConeGeometry(0.7, 2, 6), brass, group, 0, 8.8, -4).rotation.x = -0.6;
    }
    dial(group, steel, glow, [0, 1.6, 0]);
    group.userData.stationTop = 13.5;
  } else if (m === 'gate' || m === 'seal') {
    for (const side of [-1, 1]) box(group, steel, [0.7, 8, 1], [side * 2.2, 4, -2.5]);
    box(group, brass, [5.5, 0.8, 1.3], [0, 8, -2.5]);
    const shutter = new THREE.Group();
    group.add(shutter);
    shutter.name = 'station-shutter';
    shutter.position.set(0, 0, -2.5);
    for (let i = 0; i < 7; i++) box(shutter, dark, [3.7, 0.75, 0.4], [0, 0.6 + i, 0]);
    for (let i = -1; i <= 1; i++) bar(shutter, steel, [i * 1.1, 0.2, 0], [i * 1.1, 7.3, 0], 0.1);
    panel(group, steel, glow);
    group.userData.stationTop = 9;
  } else if (['vent', 'drain', 'pressure', 'steam', 'fumigate', 'hive-purge'].includes(m)) {
    const color = m === 'fumigate' ? '#7e9d62' : m === 'vent' ? '#8d75b0' : '#6b98a7';
    for (const side of [-1, 1]) {
      const tank = mesh(
        new THREE.CylinderGeometry(0.85, 0.85, m === 'drain' ? 2 : 4.5, 16),
        material(color, { metalness: 0.45 }),
        group,
        side * 1.25,
        m === 'drain' ? 1.2 : 2.4,
        -2
      );
      ring(group, steel, 0.88, [side * 1.25, 1, -2], [Math.PI / 2, 0, 0]);
      bar(group, steel, [side * 1.25, 4.5, -2], [side * 2.1, 4.5, -2], 0.32);
      bar(group, steel, [side * 2.1, 4.5, -2], [side * 2.1, 5.8, -2], 0.32);
      tank.name = 'station-tank';
    }
    for (let i = 0; i < 7; i++) box(group, steel, [0.28, 0.15, 1.3], [-1.5 + i * 0.5, 0.4, -0.7]);
    dial(group, brass, glow, [0, 1.6, 0.2], 0.85);
    if (m === 'pressure')
      for (let i = 0; i < 4; i++) box(group, steel, [0.18, 1.4, 0.3], [-0.6 + i * 0.4, 3, -1]);
    if (m === 'fumigate')
      for (let i = -1; i <= 1; i++)
        mesh(new THREE.ConeGeometry(0.4, 1.5, 8), brass, group, i * 0.8, 4.5, -1).rotation.x = 0.8;
    if (m === 'drain') {
      mesh(new THREE.CylinderGeometry(2, 2, 0.3, 24), dark, group, 0, 0.25, -3);
      for (let i = 0; i < 7; i++)
        bar(group, steel, [-1.7 + i * 0.55, 0.45, -4.2], [-1.7 + i * 0.55, 0.45, -1.8], 0.07);
    } else if (m === 'vent') {
      const exhaust = mesh(new THREE.ConeGeometry(1.7, 3, 12, 1, true), steel, group, 0, 6.2, -2.5);
      exhaust.rotation.z = Math.PI;
      ring(group, glow, 1.6, [0, 7.7, -2.5], [Math.PI / 2, 0, 0]);
    } else if (m === 'steam') {
      for (const side of [-1, 1]) {
        bar(group, steel, [side * 1.25, 4, -2], [side * 1.25, side < 0 ? 7 : 8, -2], 0.48);
        ring(group, brass, 0.55, [side * 1.25, side < 0 ? 7 : 8, -2], [Math.PI / 2, 0, 0]);
      }
    } else if (m === 'hive-purge') {
      ring(group, brass, 1.6, [0, 5.7, -2]);
      for (let i = 0; i < 6; i++) {
        const blade = box(
          group,
          steel,
          [1.4, 0.3, 0.1],
          [Math.sin((i * Math.PI) / 3) * 0.8, 5.7 + Math.cos((i * Math.PI) / 3) * 0.8, -2]
        );
        blade.rotation.z = (-i * Math.PI) / 3;
      }
      box(group, glow, [0.7, 2, 0.12], [0, 3.7, -1]);
    }
    group.userData.stationTop = ['steam', 'vent'].includes(m) ? 9 : 7;
  } else if (m === 'ward' || m === 'beacon') {
    const ancient = m === 'ward';
    mesh(
      new THREE.CylinderGeometry(0.9, 1.5, 5.5, ancient ? 5 : 12),
      ancient ? stone : steel,
      group,
      0,
      2.9,
      -1.8
    );
    for (let i = 0; i < 4; i++) {
      const rune = ring(
        group,
        glow,
        0.8 + i * 0.15,
        [0, 4.5 + i * 0.5, -1.8],
        [Math.PI / 2, 0, ancient ? i : 0]
      );
      rune.name = 'station-orbit';
    }
    const crystal = mesh(new THREE.OctahedronGeometry(1), glow, group, 0, 6.7, -1.8);
    crystal.name = 'station-crystal';
    if (ancient) for (const side of [-1, 1]) box(group, stone, [0.8, 4, 0.8], [side * 1.8, 2, -2]);
    else for (const side of [-1, 1]) bar(group, steel, [0, 4, -1.8], [side * 2.8, 6, -1.8], 0.16);
    panel(group, steel, glow, 1.6);
    group.userData.stationTop = 9;
  } else if (m === 'mine' || m === 'detonate') {
    for (const x of [-0.9, 0.9]) {
      mesh(
        new THREE.CylinderGeometry(0.65, 0.65, m === 'mine' ? 1.2 : 3, 12),
        brass,
        group,
        x,
        m === 'mine' ? 0.8 : 1.6,
        -1.3
      );
      for (let i = 0; i < 3; i++)
        ring(group, dark, 0.68, [x, 0.5 + i * 0.8, -1.3], [Math.PI / 2, 0, 0]);
    }
    box(group, steel, [3.8, 0.4, 2], [0, 0.5, -1.3]);
    panel(group, steel, glow, 1.5);
    group.userData.stationTop = 4;
  } else {
    // A command desk, power transformer and paired feeder have distinct profiles and internals.
    if (m === 'overload' || m === 'circuit') {
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.55, 0.55, 4.5, 14), brass, group, side * 1.2, 2.5, -2);
        for (let i = 0; i < 7; i++)
          ring(group, dark, 0.8, [side * 1.2, 1 + i * 0.5, -2], [Math.PI / 2, 0, 0]);
      }
      box(group, steel, [3.4, 0.6, 1.6], [0, 5, -2]);
      if (m === 'circuit')
        for (let i = 0; i < 4; i++)
          bar(group, glow, [-1, 4.5 - i * 0.6, -1.8], [1, 4.2 - i * 0.6, -1.8], 0.07);
      else
        for (let i = 0; i < 3; i++) box(group, steel, [0.25, 2.5, 1.5], [-0.5 + i * 0.5, 2.6, -2]);
      dial(group, steel, glow, [0, 1.5, 0.2], 0.45);
    } else {
      box(group, steel, [3.8, 1, 2], [0, 1, -1.4]);
      for (const side of [-1, 1]) box(group, dark, [0.4, 2.8, 0.8], [side * 1.4, 1.4, -1.5]);
      const screen = box(group, dark, [3.2, 2.3, 0.3], [0, 3.1, -1.9]);
      screen.rotation.x = -0.15;
      box(group, glow, [2.7, 1.8, 0.05], [0, 3.15, -1.65]);
      for (let i = 0; i < 5; i++)
        box(group, dark, [1.5 + (i % 2) * 0.7, 0.07, 0.08], [-0.2, 2.55 + i * 0.3, -1.59]);
      if (m === 'relay') {
        bar(group, steel, [1.4, 1, -2.2], [1.4, 6.5, -2.2], 0.16);
        for (let i = 0; i < 3; i++)
          bar(group, brass, [0.4, 5 + i * 0.6, -2.2], [2.4, 5 + i * 0.6, -2.2], 0.12);
      }
      panel(group, steel, glow);
    }
    group.userData.stationTop = m === 'relay' ? 8 : 7;
  }
  group.userData.stationGlow = glow;
  const used = new Set();
  group.traverse((part) => {
    if (part.material) used.add(part.material);
  });
  for (const surface of [steel, dark, brass, glow, stone])
    if (!used.has(surface)) surface.dispose();
  return true;
}
export function updateInteractionProp(group, s, t, dt) {
  if (!group.userData.station) return;
  const progress = s.interaction?.id === t.id ? s.interaction.progress / 1.6 : 0;
  const active = progress > 0;
  group.userData.stationGlow.emissiveIntensity = t.done
    ? 0.15
    : t.armed
      ? 1.4
      : active
        ? 1 + Math.sin(s.time * 12) * 0.4
        : 0.65;
  group.traverse((part) => {
    if (['station-wheel', 'station-drum'].includes(part.name) && active) part.rotation.z += dt * 3;
    if (part.name === 'station-gong') part.rotation.y = active ? Math.sin(s.time * 16) * 0.1 : 0;
    if (part.name === 'station-shutter') part.position.y = t.done ? 6.8 : progress * 1.5;
    if (part.name === 'station-chain')
      part.position.y = part.userData.restY - (t.done ? 2 : progress * 1.5);
    if (part.name === 'station-orbit') part.rotation.z = s.time * 0.4;
    if (part.name === 'station-crystal') part.rotation.y = s.time * 0.8;
  });
}
