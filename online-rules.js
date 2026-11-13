import { heroes } from './frontlines-heroes.js';
import { arenaMaps } from './survival-arena-rules.js';
import { createOnlineArenaLayout as createSurvivalArenaLayout } from './online-arena-layouts.js';
import { jumpLimit, jumpSpeed, fallingSpeed } from './hero-traversal.js';
export const onlineProtocol = 1;
export const onlineHeroes = [
  'anakin',
  'obiwan',
  'ahsoka',
  'maul',
  'vader',
  'plo',
  'rex',
  'crosshair',
  'barriss',
  'bossk',
  'cody',
  'echo',
];
export const onlineMaps = arenaMaps.filter(([id]) => !id.startsWith('arena-'));
export const onlinePowers = {
  anakin: { type: 'pull', name: 'Force pull', cost: 35, cooldown: 8, range: 18 },
  obiwan: { type: 'soresu', name: 'Soresu', cost: 45, cooldown: 18, range: 0 },
  ahsoka: { type: 'dash', name: 'Acrobatic dash', cost: 25, cooldown: 7, range: 10 },
  maul: { type: 'throw', name: 'Saber throw', cost: 35, cooldown: 10, range: 23 },
  vader: { type: 'choke', name: 'Force choke', cost: 45, cooldown: 13, range: 18 },
  plo: { type: 'lightning', name: 'Force Judgment', cost: 45, cooldown: 12, range: 18 },
  rex: { type: 'grenade', name: 'Thermal grenade', cost: 35, cooldown: 10, range: 23 },
  crosshair: { type: 'ricochet', name: 'Ricochet shot', cost: 40, cooldown: 12, range: 60 },
  barriss: { type: 'heal', name: 'Field triage', cost: 40, cooldown: 14, range: 10 },
  bossk: { type: 'gas', name: 'Dioxis trap', cost: 40, cooldown: 13, range: 16 },
  cody: { type: 'rocket', name: 'Rocket strike', cost: 45, cooldown: 14, range: 35 },
  echo: { type: 'support', name: 'Bad Batch support', cost: 45, cooldown: 18, range: 30 },
};
export const onlinePerks = [
  { id: 'damage', name: 'Focused fire', text: 'Hit a little harder', cap: 8 },
  { id: 'health', name: 'Reinforced vitality', text: 'More health and a patch-up', cap: 6 },
  { id: 'armour', name: 'Impact lining', text: 'Take a little less damage', cap: 6 },
  { id: 'haste', name: 'Practised strikes', text: 'Attack a little faster', cap: 6 },
  { id: 'energy', name: 'Auxiliary cell', text: 'Recover energy faster', cap: 6 },
  { id: 'medic', name: 'Rescue training', text: 'Revive your teammate faster', cap: 4 },
  {
    id: 'supplies',
    name: 'Field supplies',
    text: 'Patch up and refill your supplies',
    cap: Infinity,
  },
];
export function onlineConfig(raw = {}) {
  return {
    mode: raw.mode === 'duel' ? 'duel' : 'coop',
    map: onlineMaps.some((m) => m[0] === raw.map) ? raw.map : 'geonosis',
    difficulty: ['easy', 'normal', 'hard', 'nightmare'].includes(raw.difficulty)
      ? raw.difficulty
      : 'normal',
  };
}
export function onlineProfile(id) {
  id = onlineHeroes.includes(id) ? id : 'anakin';
  const h = heroes[id],
    saber = (!!h.force && !h.weapon) || !!h.melee;
  return {
    id,
    name: h.name,
    saber,
    color: h.color || '#86d9ff',
    speed: h.speed || 6,
    health: 200,
    damage: saber ? 38 : id === 'crosshair' ? 72 : 21,
    cadence: saber ? Math.max(0.32, h.swing || 0.43) : id === 'crosshair' ? 0.95 : 0.25,
    ammo: saber ? 0 : id === 'crosshair' ? 5 : 24,
    power: onlinePowers[id],
  };
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function onlineSolids(map) {
  const l = createSurvivalArenaLayout(map);
  return [...l.walls, ...l.covers.map(([x, z, w, d, h]) => ({ x, z, w, d, h }))];
}
export function solidAt(solids, x, z, r = 0.65, y = 0) {
  return (
    x < -48 + r ||
    x > 48 - r ||
    z < -53 + r ||
    z > 43 - r ||
    solids.some(
      (s) => y < s.h - 0.05 && Math.abs(x - s.x) < s.w / 2 + r && Math.abs(z - s.z) < s.d / 2 + r
    )
  );
}
export function moveOnline(unit, dx, dz, solids, r = 0.65) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
  for (let i = 0; i < steps; i++) {
    if (!solidAt(solids, unit.x + dx / steps, unit.z, r, unit.y || 0)) unit.x += dx / steps;
    if (!solidAt(solids, unit.x, unit.z + dz / steps, r, unit.y || 0)) unit.z += dz / steps;
  }
}
export function segmentBox(a, b, s, padding = 0) {
  let lo = 0,
    hi = 1;
  const bounds = [
    [s.x - s.w / 2 - padding, s.x + s.w / 2 + padding],
    [0, s.h + padding],
    [s.z - s.d / 2 - padding, s.z + s.d / 2 + padding],
  ];
  for (let i = 0; i < 3; i++) {
    const axis = ['x', 'y', 'z'][i],
      d = b[axis] - a[axis],
      [min, max] = bounds[i];
    if (Math.abs(d) < 1e-8) {
      if (a[axis] < min || a[axis] > max) return null;
    } else {
      let t0 = (min - a[axis]) / d,
        t1 = (max - a[axis]) / d;
      if (t0 > t1) [t0, t1] = [t1, t0];
      lo = Math.max(lo, t0);
      hi = Math.min(hi, t1);
      if (lo > hi) return null;
    }
  }
  return lo;
}
export function clearOnline(a, b, solids) {
  return !solids.some(
    (s) =>
      segmentBox(
        { x: a.x, y: (a.y || 0) + 1.5, z: a.z },
        { x: b.x, y: (b.y || 0) + 1.5, z: b.z },
        s
      ) !== null
  );
}
export function jumpOnline(p) {
  const h = heroes[p.hero];
  if (p.jumps < jumpLimit(p.hero, h?.force)) {
    p.jumps++;
    p.vy = jumpSpeed(p.hero, h?.force, p.jumps);
    return true;
  }
  return false;
}
export function fallOnline(p, dt, solids) {
  const before = p.y;
  p.vy = fallingSpeed(p.hero, p.vy, dt, p.jumps === 2);
  p.y += p.vy * dt;
  let floor = 0;
  for (const s of solids)
    if (
      Math.abs(p.x - s.x) < s.w / 2 + 0.4 &&
      Math.abs(p.z - s.z) < s.d / 2 + 0.4 &&
      before >= s.h - 0.05
    )
      floor = Math.max(floor, s.h);
  if (p.y <= floor) {
    p.y = floor;
    p.vy = 0;
    p.jumps = 0;
  }
}
export function cleanOnlineInput(raw) {
  if (!raw || !Number.isSafeInteger(raw.seq) || raw.seq < 0 || raw.seq > 2147483647) return null;
  for (const k of ['x', 'z', 'yaw', 'pitch']) if (!Number.isFinite(raw[k])) return null;
  const len = Math.max(1, Math.hypot(raw.x, raw.z));
  return {
    seq: raw.seq,
    x: clamp(raw.x / len, -1, 1),
    z: clamp(raw.z / len, -1, 1),
    yaw: Math.atan2(Math.sin(raw.yaw), Math.cos(raw.yaw)),
    pitch: clamp(raw.pitch, -1.2, 1.2),
    fire: raw.fire === true,
    guard: raw.guard === true,
    revive: raw.revive === true,
    ...Object.fromEntries(
      ['jump', 'ability', 'dodge', 'reload'].map((k) => [
        k,
        Number.isSafeInteger(raw[k]) && raw[k] >= 0 ? Math.min(2147483647, raw[k]) : 0,
      ])
    ),
  };
}

export function onlineSupportPoints(p, solids) {
  return [
    [-2.3, -1.7],
    [2.3, -1.7],
    [-2.3, 1.7],
    [2.3, 1.7],
  ].map(([x, z]) => {
    const point = { x: p.x, y: 0, z: p.z };
    moveOnline(
      point,
      x * Math.cos(p.yaw) + z * Math.sin(p.yaw),
      -x * Math.sin(p.yaw) + z * Math.cos(p.yaw),
      solids,
      0.6
    );
    return point;
  });
}
