import { gameVersion } from '../../game/game-version.js';
import { hazardArenaProfiles, hazardFloorAt } from '../arena/hazard-arena-content.js';
import { createLayout } from '../../world/layouts/level-layouts.js';
import { battleMaps as planets, isArenaOnlyMap } from '../../world/catalog/battle-map-catalog.js';
import { getBattleDifficulty } from '../../combat/frontlines-difficulty.js';
import { arenaContains } from '../arena/arena-content.js';
import { isSaberHero } from '../boss-battle/boss-battle-rules.js';
import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
import { heroAbilitySpecs } from '../../characters/definitions/hero-powers.js';
import { saberRhythm } from '../../combat/saber-rhythms.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { arenaMaps } from '../arena/survival-arena-rules.js';
import { createOnlineArenaLayout as createSurvivalArenaLayout } from './online-arena-layouts.js';
import { jumpLimit, jumpSpeed, fallingSpeed } from '../../characters/runtime/hero-traversal.js';
export const onlineProtocol = `3:${gameVersion}`;
export const onlineHeroes = Object.keys(heroes);
export const onlineMaps = arenaMaps;
export const onlineDuelMaps = planets.map((p) => [p.id, p.name + ' · ' + createLayout(p.id).name]);
export const onlinePowers = Object.fromEntries(
  onlineHeroes.map((id) => {
    const h = heroes[id],
      a = heroAbilitySpecs[id];
    return [
      id,
      {
        ...a,
        type: { saber: 'throw', triage: 'heal' }[a.kind] || a.kind,
        name: h.ability,
        cost: h.cost,
        cooldown: h.cooldown,
        range: a.range || a.radius || 12,
      },
    ];
  })
);
export { arenaPerks as onlinePerks } from '../arena/survival-arena-rules.js';
export function onlineConfig(raw = {}) {
  return {
    mode: ['duel', 'starfighter'].includes(raw.mode) ? raw.mode : 'coop',
    map: (raw.mode === 'duel' ? onlineDuelMaps : onlineMaps).some((m) => m[0] === raw.map)
      ? raw.map
      : 'geonosis',
    rounds: [1, 3, 5].includes(Number(raw.rounds)) ? Number(raw.rounds) : 3,
    modifier: ['rivals', 'beasts'].includes(raw.modifier) ? raw.modifier : 'standard',
    arena: ['volatile', 'chaos'].includes(raw.arena) ? raw.arena : 'calm',
    difficulty: ['easy', 'normal', 'hard', 'nightmare'].includes(raw.difficulty)
      ? raw.difficulty
      : 'normal',
  };
}
export function onlineProfile(id, mode = 'duel', difficulty = 'normal') {
  id = onlineHeroes.includes(id) ? id : 'anakin';
  const h = heroes[id],
    saber = isSaberHero(id);
  return {
    id,
    name: h.name,
    saber,
    canGuard: canSaberGuard(id),
    weapon: h.weapon,
    description: h.abilityDescription,
    primaryRange: h.lightningRange || 28,
    color: h.color || '#86d9ff',
    speed: h.speed || 6,
    health: Math.round(
      (h.health || 100) *
        getBattleDifficulty(difficulty === 'normal' ? 'medium' : difficulty).health
    ),
    damage:
      (h.damage || 40) *
      getBattleDifficulty(difficulty === 'normal' ? 'medium' : difficulty).damage,
    cadence: saber
      ? saberRhythm(id).duration
      : ['lightning', 'ichor'].includes(h.weapon)
        ? Math.max(h.weapon === 'ichor' ? 0.25 : 0.2, h.swing || 0.25)
        : (h.fireInterval ?? 0.23),
    ammo: saber || ['lightning', 'ichor'].includes(h.weapon) ? 0 : h.magazine || 24,
    power: onlinePowers[id],
  };
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function onlineSolids(map, mode = 'coop') {
  const l = mode === 'duel' ? createLayout(map) : createSurvivalArenaLayout(map);
  const solids = [...l.walls, ...l.covers.map(([x, z, w, d, h]) => ({ x, z, w, d, h }))];
  if (mode !== 'duel' || isArenaOnlyMap(map))
    Object.defineProperty(solids, 'arenaId', { value: map });
  Object.defineProperty(solids, 'decks', { value: l.decks });
  Object.defineProperty(solids, 'levelId', { value: map });
  Object.defineProperty(solids, 'killHeight', { value: map === 'arena-mustafar-river' ? -6 : -13 });
  return solids;
}
export function solidAt(solids, x, z, r = 0.65, y = 0) {
  return (
    (solids.arenaId && !arenaContains(solids.arenaId, x, z, r)) ||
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
  let floor = onlineFloorAt(solids, p.x, p.z) === null ? -Infinity : 0;
  for (const s of solids)
    if (
      Math.abs(p.x - s.x) < s.w / 2 + 0.4 &&
      Math.abs(p.z - s.z) < s.d / 2 + 0.4 &&
      before >= s.h - 0.05
    )
      floor = Math.max(floor, s.h);
  if (floor === -Infinity && p.y < -0.12 && p.jumps === 0) p.jumps = 1;
  if (p.y <= floor && before >= floor) {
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
    jumpHeld: raw.jumpHeld === true,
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

// Resolve preferred arrivals against the actual stadium footprint and cover.
// Legacy spawn rings can lie entirely outside newer, narrower arena geometry.
export function onlineSpawnPoint(solids, preferred, radius = 0.65) {
  if (
    !solidAt(solids, preferred.x, preferred.z, radius) &&
    onlineFloorAt(solids, preferred.x, preferred.z, radius) !== null
  )
    return { x: preferred.x, z: preferred.z };
  let best = null,
    distance = Infinity;
  for (let z = -44; z <= 44; z += 2)
    for (let x = -44; x <= 44; x += 2) {
      const d = (x - preferred.x) ** 2 + (z - preferred.z) ** 2;
      if (
        d < distance &&
        !solidAt(solids, x, z, radius) &&
        onlineFloorAt(solids, x, z, radius) !== null
      ) {
        best = { x, z };
        distance = d;
      }
    }
  if (!best) throw new Error('Arena has no clear arrival for radius ' + radius);
  return best;
}
export const onlineFirstKaijuWave = (difficulty) =>
  ['easy', 'story'].includes(difficulty) ? 14 : 6;

export function onlineFloorAt(solids, x, z, margin = 0) {
  const decks = solids.decks || [];
  if (hazardArenaProfiles[solids.levelId]) return hazardFloorAt({ decks }, x, z, margin);
  if (!decks.length) return 0;
  const inside = (a, b) =>
    decks.some((d) =>
      solids.levelId === 'kamino' && d.w >= 16 && d.d >= 16
        ? ((a - d.x) / (d.w / 2)) ** 2 + ((b - d.z) / (d.d / 2)) ** 2 <= 1
        : Math.abs(a - d.x) <= d.w / 2 && Math.abs(b - d.z) <= d.d / 2
    );
  return inside(x, z) &&
    (!margin ||
      [
        [margin, 0],
        [-margin, 0],
        [0, margin],
        [0, -margin],
      ].every(([a, b]) => inside(x + a, z + b)))
    ? 0
    : null;
}
