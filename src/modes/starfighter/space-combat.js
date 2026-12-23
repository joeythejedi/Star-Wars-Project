import {
  spaceCraft,
  spaceOperation,
  spaceEnemyRoles,
  capitalBlueprint,
  capitalSolids,
} from './space-content.js';
import { useSpacePower, stepSpacePower } from './space-abilities.js';
// A separate 3D sortie. Rendering, input, audio and persistence belong to its coordinator.
export const spaceRules = {
  easy: { enemies: 3, damage: 0.65, hp: 0.8, aim: 0.15, interval: 2.6 },
  medium: { enemies: 4, damage: 1, hp: 1, aim: 0.19, interval: 2.1 },
  hard: { enemies: 5, damage: 1.3, hp: 1.15, aim: 0.23, interval: 1.8 },
  nightmare: { enemies: 6, damage: 1.55, hp: 1.3, aim: 0.26, interval: 1.5 },
};
export { spaceCraft } from './space-content.js';
export const spaceStageNames = [
  'Clear the debris corridor',
  'Protect the evacuation shuttle',
  'Break the blockade',
  'Blockade broken',
];
export const capitalBox = { x: 0, y: 0, z: -180, w: 14, h: 6, d: 52 };
export const spaceCapitalSolids = [
  capitalBox,
  { x: 0, y: 8, z: -182, w: 9, h: 3.5, d: 38 },
  { x: 0, y: 14, z: -180, w: 5.5, h: 4, d: 17 },
  { x: 0, y: 18, z: -178, w: 17, h: 1.5, d: 6 },
  { x: 0, y: 0, z: -240, w: 10, h: 5, d: 11 },
  ...[-1, 1].flatMap((sign) => [
    { x: sign * 20, y: 0, z: -170, w: 7.5, h: 1.5, d: 22.5 },
    { x: sign * 24, y: 2, z: -156, w: 3, h: 2.5, d: 10.5 },
    { x: sign * 21, y: 7, z: -202, w: 4, h: 1.5, d: 10 },
  ]),
];
export const spaceAsteroids = Array.from({ length: 32 }, (_, i) => {
  const a = i * 2.39996323,
    r = 210 + (i % 5) * 48;
  return {
    x: Math.cos(a) * r,
    y: Math.sin(i * 1.7) * 105,
    z: Math.sin(a) * r - 35,
    radius: 7 + (i % 4) * 3,
  };
});
export function spaceRocksFor(id = 'rishi') {
  if (id === 'rishi') return spaceAsteroids;
  const seed = spaceOperation(id)?.seed || 1;
  return spaceAsteroids.map((o, i) => {
    const a = i * 2.39996323 + seed * 0.001,
      r = 230 + (i % 5) * 40;
    return {
      x: Math.cos(a) * r,
      y: Math.sin(i * 1.9 + seed) * 115,
      z: Math.sin(a) * r - 35,
      radius: o.radius,
    };
  });
}
export const spaceStage = (s) => s.operation.stages[s.stage];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (v) => (Number.isFinite(v) ? v : 0);
const axis = (v) => clamp(finite(v), -1, 1);
const point = (x = 0, y = 0, z = 0) => ({ x, y, z });
const sub = (a, b) => point(a.x - b.x, a.y - b.y, a.z - b.z);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (a) => Math.hypot(a.x, a.y, a.z);
const distance = (a, b) => length(sub(a, b));
const unit = (a) => {
  const n = length(a) || 1;
  return point(a.x / n, a.y / n, a.z / n);
};
const move = (p, d, t) => {
  p.x += d.x * t;
  p.y += d.y * t;
  p.z += d.z * t;
};
export const flightForward = (yaw, pitch) =>
  point(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
export function spaceSegmentSphere(a, b, c, r) {
  const d = sub(b, a),
    o = sub(a, c),
    aa = dot(d, d),
    cc = dot(o, o) - r * r;
  if (cc <= 0) return 0;
  if (aa < 1e-12) return null;
  const bb = dot(o, d),
    disc = bb * bb - aa * cc;
  if (disc < 0) return null;
  const t = (-bb - Math.sqrt(disc)) / aa;
  return t >= 0 && t <= 1 ? t : null;
}
export function spaceSegmentBox(a, b, c, pad = 0) {
  let lo = 0,
    hi = 1;
  for (const [key, half] of [
    ['x', 'w'],
    ['y', 'h'],
    ['z', 'd'],
  ]) {
    const d = b[key] - a[key],
      min = c[key] - c[half] - pad,
      max = c[key] + c[half] + pad;
    if (Math.abs(d) < 1e-9) {
      if (a[key] < min || a[key] > max) return null;
      continue;
    }
    let t = (min - a[key]) / d,
      u = (max - a[key]) / d;
    if (t > u) [t, u] = [u, t];
    lo = Math.max(lo, t);
    hi = Math.min(hi, u);
    if (lo > hi) return null;
  }
  return lo;
}
const blocked = (s, a, b, pad = 0) =>
  s.rocks.some((o) => spaceSegmentSphere(a, b, o, o.radius + pad) !== null) ||
  (s.stage === 2 &&
    s.solids.some((solid) =>
      solid.kind === 'sphere'
        ? spaceSegmentSphere(a, b, solid, solid.radius + pad) !== null
        : spaceSegmentBox(a, b, solid, pad) !== null
    ));
const turn = (from, to, angle) => {
  const a = Math.acos(clamp(dot(from, to), -1, 1));
  if (a <= angle) return { ...to };
  const t = angle / Math.max(a, 1e-6);
  if (a > 3.12) return unit(point(from.x + angle, from.y + angle * 0.7, from.z));
  return unit(
    point(from.x * (1 - t) + to.x * t, from.y * (1 - t) + to.y * t, from.z * (1 - t) + to.z * t)
  );
};
function emit(s, type, extra = {}) {
  if (s.events.length < 126 || type === 'secured' || type === 'defeat')
    s.events.push({ type, ...extra });
}
function fighter(s, i) {
  const a = i * 2.4 + s.stage * 0.7,
    base = ['escort', 'defend'].includes(spaceStage(s)) ? s.escort : point(0, 0, -10),
    role = s.operation.roster[i % s.operation.roster.length],
    spec = spaceEnemyRoles[role];
  return {
    id: ++s.serial,
    x: base.x + Math.cos(a) * 95,
    y: base.y + Math.sin(a * 1.3) * 35,
    z: base.z - 55 + Math.sin(a) * 65,
    dir: flightForward(a, 0),
    role,
    name:
      role === 'ace'
        ? 'Ace pilot'
        : role === 'bomber'
          ? 'Heavy bomber'
          : role === 'interceptor'
            ? 'Fast interceptor'
            : 'Enemy fighter',
    spec,
    stun: 0,
    hp: spec.hp * s.rules.hp,
    maxHp: spec.hp * s.rules.hp,
    radius: 3.8,
    cooldown: 1 + i * 0.33,
    evade: 0,
    bank: 0,
    ace: !!spec.missile,
    dead: false,
  };
}
function setup(s, stage) {
  s.stage = stage;
  s.stageTime = 0;
  if (s.wingman) s.wingman = null;
  s.enemies = [];
  s.bolts = [];
  s.targets = [];
  s.lock = null;
  s.lockTime = 0;
  s.selected = null;
  s.nextWave = 0;
  s.hit = 0;
  s.power = s.buzz = null;
  s.pods = [];
  s.wingClock = s.blueprint.carrier ? 3 : 12;
  s.player = {
    x: 0,
    y: 8,
    z: 145,
    yaw: 0,
    pitch: 0,
    bank: 0,
    speed: s.craft.speed,
    hp: s.craft.hull,
    shield: s.craft.shields,
    energy: 100,
    torpedoes: s.craft.torpedoes,
    abilityCooldown: 0,
    abilityRetry: 0,
    fire: 0,
    torpedoCooldown: 0,
    flare: 0,
    invulnerable: 2,
    lastHit: 0,
  };
  const origin = s.operation.route[0];
  s.escort = { x: origin[0], y: origin[1], z: origin[2], hp: 300, maxHp: 300, leg: 0, progress: 0 };
  if (spaceStage(s) === 'escort') {
    s.player.x = origin[0];
    s.player.y = origin[1] + 12;
    s.player.z = origin[2] + 40;
  }
  if (spaceStage(s) === 'defend') {
    Object.assign(s.escort, { x: 0, y: 0, z: 0, hp: 380, maxHp: 380 });
  }
  if (spaceStage(s) === 'rescue')
    s.pods = [
      [-60, 15, 25],
      [65, -20, -25],
      [0, 45, -95],
    ].map(([x, y, z], i) => ({ id: 'pod-' + i, x, y, z, rescued: false, progress: 0 }));
  if (spaceStage(s) === 'capital') {
    s.player.z = 30;
    s.player.y = 35;
    s.targets = s.blueprint.targets.map(([x, y, z, name, hp, tier], i) => ({
      id: 'capital-' + i,
      x,
      y,
      z,
      name,
      hp: hp * s.rules.hp,
      maxHp: hp * s.rules.hp,
      tier,
      radius: 5,
      dead: false,
    }));
    s.turrets = s.blueprint.turrets.map(([x, y, z], i) => ({
      x,
      y,
      z,
      owner: i,
      cooldown: 1 + i * 0.5,
      warning: 0,
      aim: null,
      heavy: s.blueprint.heavy && (i === 2 || i === 3),
    }));
  } else {
    if (spaceStage(s) === 'strike')
      s.targets = [
        [-70, 8, -15],
        [0, 25, -100],
        [75, -8, -35],
      ].map(([x, y, z], i) => ({
        id: 'relay-' + i,
        x,
        y,
        z,
        name: 'Relay platform ' + (i + 1),
        hp: 100 * s.rules.hp,
        maxHp: 100 * s.rules.hp,
        radius: 7,
        dead: false,
        kind: 'relay',
      }));
    if (spaceStage(s) === 'raid')
      s.targets = [
        [-35, 10, -25],
        [35, -15, -60],
      ].map(([x, y, z], i) => ({
        id: 'transport-' + i,
        x,
        y,
        z,
        name: 'Munitions transport ' + (i + 1),
        hp: 180 * s.rules.hp,
        maxHp: 180 * s.rules.hp,
        radius: 8,
        dead: false,
        kind: 'transport',
        dir: point(0, 0, -1),
      }));
    for (let i = 0; i < s.rules.enemies; i++) s.enemies.push(fighter(s, i));
  }
  s.status = 'playing';
}
export function createSpaceCombat(config, stage = 0) {
  if (
    !Object.hasOwn(spaceRules, config?.difficulty) ||
    !spaceOperation(config?.operation || 'rishi') ||
    !Object.hasOwn(spaceCraft, config?.craft) ||
    !Number.isInteger(stage) ||
    stage < 0 ||
    stage > 2
  )
    throw Error('Invalid space operation');
  const s = {
    config: { ...config, operation: config.operation || 'rishi' },
    operation: spaceOperation(config.operation || 'rishi'),
    blueprint: capitalBlueprint(spaceOperation(config.operation || 'rishi')?.capital),
    solids: capitalSolids(spaceOperation(config.operation || 'rishi')?.capital, spaceCapitalSolids),
    rocks: spaceRocksFor(config.operation || 'rishi'),
    rules: spaceRules[config.difficulty],
    craft: spaceCraft[config.craft],
    stage,
    time: 0,
    stageTime: 0,
    status: 'playing',
    serial: 0,
    events: [],
    kills: 0,
    damage: 0,
    shots: 0,
    impacts: 0,
    transition: 0,
    notice: '',
    noticeTime: 0,
  };
  setup(s, stage);
  return s;
}
export function spaceTargets(s) {
  const alive = s.targets.filter((t) => !t.dead),
    tier = Math.min(...alive.map((t) => t.tier ?? 0));
  return [...alive.filter((t) => (t.tier ?? 0) === tier), ...s.enemies.filter((e) => !e.dead)];
}
export function spaceObjective(s) {
  if (s.status === 'won') return 'Blockade disabled · evacuation corridor open';
  if (spaceStage(s) === 'rescue')
    return `Rescue escape pods · ${s.pods.filter((p) => p.rescued).length}/3 recovered · brake nearby`;
  if (spaceStage(s) === 'strike')
    return `Destroy the relay platforms · ${s.targets.filter((t) => !t.dead).length} remaining`;
  if (spaceStage(s) === 'raid')
    return `Stop the transports · ${s.targets.filter((t) => !t.dead).length} remaining · ${Math.ceil(Math.max(0, ...s.targets.filter((t) => !t.dead).map((t) => (t.z + 280) / 6)))}s to jump`;
  if (spaceStage(s) === 'defend')
    return `Defend the relief station · ${Math.max(0, Math.ceil(45 - s.stageTime))}s remaining`;
  if (spaceStage(s) === 'dogfight')
    return `Destroy the fighters · ${s.enemies.filter((e) => !e.dead).length} remaining`;
  if (spaceStage(s) === 'escort')
    return s.escort.progress < 1
      ? distance(s.player, s.escort) > 180
        ? 'Regroup with the shuttle · it is waiting'
        : `Stay near the shuttle · ${Math.floor(s.escort.progress * 100)}% through the corridor`
      : 'Shuttle is clear · destroy the remaining pursuers';
  const tier = spaceTargets(s).find((t) => t.tier !== undefined)?.tier;
  return tier === 0
    ? `Destroy the shield generators · ${s.targets.filter((t) => t.tier === 0 && !t.dead).length} remaining`
    : tier === 1
      ? s.operation.capital === 'lucrehulk'
        ? 'Destroy the marked hangars to stop fighter launches'
        : s.operation.capital === 'venator'
          ? 'Destroy both drives to halt carrier launches'
          : s.blueprint.heavy
            ? 'Destroy both heavy ion arrays'
            : 'Destroy both exposed engine banks at the stern'
      : 'Strike the raised command bridge';
}
export function cycleSpaceTarget(s) {
  const targets = spaceTargets(s).filter((t) => distance(t, s.player) < 450);
  const i = targets.findIndex((t) => t.id === s.selected);
  s.selected = targets[(i + 1) % targets.length]?.id ?? null;
  s.lock = null;
  s.lockTime = 0;
  return s.selected;
}
function shot(
  s,
  owner,
  from,
  dir,
  damage,
  { guided = false, target = null, speed = 160, kind = 'laser', life } = {}
) {
  if (s.bolts.length >= 180) return;
  s.bolts.push({
    id: ++s.serial,
    owner,
    x: from.x,
    y: from.y,
    z: from.z,
    dir: { ...dir },
    damage,
    guided,
    target,
    speed,
    kind,
    life: life ?? (guided ? 6 : 3.2),
  });
}
function playerHit(s, amount) {
  if (s.status !== 'playing') return;
  const p = s.player;
  if (p.invulnerable > 0) return;
  const n = amount * s.rules.damage,
    shield = Math.min(p.shield, n);
  p.shield -= shield;
  p.hp = Math.max(0, p.hp - (n - shield));
  p.lastHit = s.time;
  if (s.power?.kind === 'repair') {
    s.power = null;
    emit(s, 'repair-interrupted');
  }
  s.damage += n;
  s.hit = 0.3;
  emit(s, 'hurt');
  if (p.hp <= 0) {
    s.status = 'lost';
    emit(s, 'defeat', { reason: 'Your fighter was disabled.' });
  }
}
function targetHit(s, t, amount) {
  if (t.dead || s.status !== 'playing') return;
  t.hp = Math.max(0, t.hp - amount);
  s.impacts++;
  emit(s, 'impact', { x: t.x, y: t.y, z: t.z });
  if (!t.hp) {
    t.dead = true;
    s.kills++;
    emit(s, 'explosion', { x: t.x, y: t.y, z: t.z });
    if (s.selected === t.id) {
      s.selected = null;
      s.lock = null;
      s.lockTime = 0;
    }
  }
}
export function advanceSpaceStage(s) {
  if (s.status !== 'secured' || s.stage >= 2) return false;
  setup(s, s.stage + 1);
  return true;
}
export function setSpacePaused(s, paused) {
  if (s.status === (paused ? 'playing' : 'paused')) s.status = paused ? 'paused' : 'playing';
}
export function stepSpaceCombat(s, input, dt) {
  s.events.length = 0;
  if (s.status !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, 0.05);
  s.time += dt;
  s.stageTime += dt;
  const p = s.player;
  p.fire = Math.max(0, p.fire - dt);
  p.torpedoCooldown = Math.max(0, p.torpedoCooldown - dt);
  p.flare = Math.max(0, p.flare - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  s.hit = Math.max(0, s.hit - dt);
  const powerAPI = {
    targets: () => spaceTargets(s),
    blocked: (a, b) => blocked(s, a, b),
    hit: (t, n) => targetHit(s, t, n),
    emit: (type, data) => emit(s, type, data),
    forward: () => flightForward(p.yaw, p.pitch),
    fire: (from, dir, damage, options) => shot(s, 'player', from, dir, damage, options),
    flare: () => flare(s),
  };
  stepSpacePower(s, dt, powerAPI);
  if (input.ability) useSpacePower(s, powerAPI);
  const yaw = axis(input.yaw),
    pitch = axis(input.pitch);
  p.yaw += yaw * s.craft.turn * dt + clamp(finite(input.lookX), -0.15, 0.15);
  p.pitch = clamp(
    p.pitch + pitch * s.craft.turn * dt - clamp(finite(input.lookY), -0.12, 0.12),
    -1.35,
    1.35
  );
  p.yaw = Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw));
  p.bank += (yaw * -0.65 - p.bank) * (1 - Math.exp(-dt * 6));
  const boosting = !!input.boost && p.energy > 2,
    desired = input.brake ? s.craft.speed * 0.12 : boosting ? s.craft.speed * 1.8 : s.craft.speed;
  p.speed += (desired - p.speed) * (1 - Math.exp(-dt * 3));
  p.energy = clamp(p.energy + (boosting ? -32 : 18) * dt, 0, 100);
  if (s.time - p.lastHit > 5) p.shield = Math.min(s.craft.shields, p.shield + 12 * dt);
  const forward = flightForward(p.yaw, p.pitch),
    old = { ...p };
  move(p, forward, p.speed * dt);
  if (blocked(s, old, p, 2.2)) {
    p.x = old.x;
    p.y = old.y;
    p.z = old.z;
    p.yaw += Math.PI * 0.65;
    p.pitch = clamp(p.pitch + 0.2, -1.2, 1.2);
    p.speed = 8;
    playerHit(s, 28);
    p.invulnerable = Math.max(p.invulnerable, 0.8);
    emit(s, 'collision');
  }
  const radius = length(p);
  s.boundary = radius > 550;
  if (radius > 650) {
    const toward = unit(point(-p.x, -p.y, -p.z));
    p.yaw = Math.atan2(toward.x, -toward.z);
    p.pitch = Math.asin(toward.y);
    emit(s, 'boundary');
  }
  if (input.cycle) cycleSpaceTarget(s);
  if (s.config.wingman) stepWingman(s, dt);
  const targets = spaceTargets(s);
  if (!targets.some((t) => t.id === s.selected)) {
    s.selected =
      targets
        .filter((t) => distance(t, p) < 450)
        .sort((a, b) => dot(unit(sub(b, p)), forward) - dot(unit(sub(a, p)), forward))[0]?.id ??
      null;
  }
  const target = targets.find((t) => t.id === s.selected),
    locked =
      target &&
      distance(target, p) < 330 &&
      dot(unit(sub(target, p)), forward) > 0.965 &&
      !blocked(s, p, target);
  if (locked) {
    if (s.lock !== target.id) {
      s.lock = target.id;
      s.lockTime = 0;
    }
    s.lockTime = Math.min(1.1, s.lockTime + dt);
  } else {
    s.lock = null;
    s.lockTime = 0;
  }
  if (input.fire && p.fire <= 0) {
    p.fire = s.craft.fire * (s.power?.kind === 'overdrive' ? 0.65 : 1);
    s.shots++;
    const convergence = { ...p };
    move(convergence, forward, 250);
    const rawRight = point(Math.cos(p.yaw), 0, Math.sin(p.yaw)),
      rawUp = point(
        -Math.sin(p.yaw) * Math.sin(p.pitch),
        Math.cos(p.pitch),
        Math.cos(p.yaw) * Math.sin(p.pitch)
      ),
      right = point(
        rawRight.x * Math.cos(p.bank) + rawUp.x * Math.sin(p.bank),
        rawUp.y * Math.sin(p.bank),
        rawRight.z * Math.cos(p.bank) + rawUp.z * Math.sin(p.bank)
      );
    for (const sign of [-1, 1]) {
      const muzzle = { ...p };
      move(muzzle, forward, 3.2);
      move(muzzle, right, sign * s.craft.muzzle);
      shot(
        s,
        'player',
        muzzle,
        unit(sub(convergence, muzzle)),
        (s.craft.damage / 2) * (s.power?.kind === 'overdrive' ? 1.2 : 1),
        { speed: 205, kind: s.power?.kind === 'overdrive' ? 'overdrive' : 'laser' }
      );
    }
    emit(s, 'laser');
  }
  if (input.torpedo && p.torpedoCooldown <= 0) {
    if (target && s.lockTime >= 1 && p.torpedoes > 0) {
      p.torpedoes--;
      p.torpedoCooldown = 0.7;
      shot(s, 'player', p, forward, 150, { guided: true, target: target.id, speed: 100 });
      s.lockTime = 0;
      emit(s, 'torpedo');
    } else {
      p.torpedoCooldown = 0.4;
      emit(s, 'lock-needed');
    }
  }
  if (input.flare) flare(s);
  // Attack runs turn through 3D space; close passes break off before re-engaging.
  for (const e of s.enemies) {
    if (e.dead) continue;
    e.stun = Math.max(0, (e.stun || 0) - dt);
    if (e.stun > 0) continue;
    e.cooldown -= dt;
    e.evade = Math.max(0, e.evade - dt);
    const defend =
        (spaceStage(s) === 'defend' || (spaceStage(s) === 'escort' && s.escort.progress < 1)) &&
        (e.role === 'bomber' || e.id % 2 === 0),
      prey = defend ? s.escort : p,
      delta = sub(prey, e),
      range = length(delta);
    if (range < 22 && e.evade <= 0) e.evade = 2.2;
    const goal =
      e.evade > 0
        ? unit(point(-delta.x + Math.sin(s.time + e.id) * 50, -delta.y + 35, -delta.z))
        : unit(
            point(
              delta.x + Math.sin(s.time * 1.7 + e.id) * 8,
              delta.y + Math.cos(s.time + e.id) * 7,
              delta.z
            )
          );
    const prior = e.dir;
    e.dir = turn(e.dir, goal, (e.spec?.turn || (e.ace ? 1.55 : 1.1)) * dt);
    e.bank += (clamp((e.dir.x - prior.x) * 40, -0.8, 0.8) - e.bank) * (1 - Math.exp(-dt * 6));
    const start = { ...e };
    move(e, e.dir, (e.spec?.speed || (e.ace ? 35 : 27)) * dt);
    if (blocked(s, start, e, e.radius)) {
      e.x = start.x;
      e.y = start.y;
      e.z = start.z;
      e.dir = unit(point(-e.dir.x, 0.4, -e.dir.z));
      e.evade = 1.5;
    }
    if (
      range < 280 &&
      range > 18 &&
      e.evade === 0 &&
      dot(e.dir, unit(delta)) > Math.cos(s.rules.aim) &&
      e.cooldown <= 0
    ) {
      e.cooldown = s.rules.interval * (e.spec?.interval || 1) + (e.id % 3) * 0.22;
      const aim = unit(
        sub(
          point(
            prey.x + (defend ? 0 : forward.x * p.speed * 0.2),
            prey.y + (defend ? 0 : forward.y * p.speed * 0.2),
            prey.z + (defend ? 0 : forward.z * p.speed * 0.2)
          ),
          e
        )
      );
      shot(s, 'enemy', e, aim, e.spec?.damage || (e.ace ? 18 : 12), {
        guided: e.ace,
        target: defend ? 'escort' : 'player',
        speed: e.ace ? 66 : 125,
      });
      emit(s, e.ace ? 'missile' : 'enemy-laser', { target: defend ? 'escort' : 'player' });
    }
    if (distance(e, p) < 5.5) {
      playerHit(s, 18);
      p.invulnerable = Math.max(p.invulnerable, 0.6);
      e.evade = 2;
    }
  }
  if (spaceStage(s) === 'escort') {
    const route = s.operation.route.map(([x, y, z]) => point(x, y, z));
    const next = route[s.escort.leg + 1];
    if (next && distance(p, s.escort) < 180) {
      const d = sub(next, s.escort),
        n = length(d);
      if (n < 10 * dt) {
        Object.assign(s.escort, next);
        s.escort.leg++;
      } else move(s.escort, unit(d), 10 * dt);
    }
    const leg = Math.min(2, s.escort.leg),
      whole = distance(route[leg], route[leg + 1]);
    s.escort.progress =
      s.escort.leg >= 3
        ? 1
        : (leg + clamp(1 - distance(s.escort, route[leg + 1]) / whole, 0, 1)) / 3;
    if (s.nextWave < 2 && s.escort.progress >= (s.nextWave + 1) * 0.31) {
      const n = Math.max(2, s.rules.enemies - 1);
      for (let i = 0; i < n; i++) s.enemies.push(fighter(s, s.enemies.length + i));
      s.nextWave++;
      emit(s, 'reinforcements');
    }
  }
  if (spaceStage(s) === 'rescue')
    for (const pod of s.pods)
      if (!pod.rescued) {
        if (distance(p, pod) < 14 && p.speed < 18) {
          pod.progress += dt;
          if (pod.progress >= 1) {
            pod.rescued = true;
            emit(s, 'pod-rescued');
          }
        } else pod.progress = Math.max(0, pod.progress - dt);
      }
  if (spaceStage(s) === 'raid')
    for (const t of s.targets)
      if (!t.dead) {
        t.z -= 6 * dt;
        if (t.z <= -280 && s.status === 'playing') {
          s.status = 'lost';
          emit(s, 'defeat', {
            reason: 'A munitions transport escaped. Secured stages are retained.',
          });
        }
      }
  if (spaceStage(s) === 'defend' && s.stageTime > 15 * (s.nextWave + 1) && s.nextWave < 2) {
    s.nextWave++;
    spawnWing(s, 3);
  }
  if (
    spaceStage(s) === 'capital' &&
    s.blueprint.carrier &&
    s.targets.filter((t) => t.tier === 0).every((t) => t.dead) &&
    s.targets.some((t) => t.tier === 1 && !t.dead)
  ) {
    s.wingClock -= dt;
    if (s.wingClock <= 0) {
      s.wingClock = 18;
      spawnWing(s, 3);
    }
  }
  if (spaceStage(s) === 'capital')
    for (const t of s.turrets) {
      if (s.targets[t.owner]?.dead) {
        t.aim = null;
        t.warning = 0;
        continue;
      }
      t.cooldown -= dt;
      t.warning = Math.max(0, t.warning - dt);
      if (t.cooldown <= 0 && distance(t, p) < 370 && !blocked(s, t, p)) {
        t.cooldown = t.heavy
          ? 8
          : (s.operation.capital === 'lucrehulk' ? 3.6 : 2.4) / s.rules.damage;
        t.warning = t.heavy ? 1.2 : 0.7;
        if (t.heavy) emit(s, 'ion-warning');
        t.aim = unit(
          sub(
            point(
              p.x + forward.x * p.speed * 0.45,
              p.y + forward.y * p.speed * 0.45,
              p.z + forward.z * p.speed * 0.45
            ),
            t
          )
        );
      }
      if (t.aim && t.warning === 0) {
        shot(s, 'enemy', t, t.aim, t.heavy ? 44 : s.operation.capital === 'lucrehulk' ? 12 : 18, {
          speed: t.heavy ? 190 : 145,
          kind: t.heavy ? 'ion' : 'laser',
        });
        t.aim = null;
        emit(s, 'turret');
      }
    }
  for (const b of s.bolts) {
    b.life -= dt;
    if (b.life <= 0) continue;
    if (b.guided) {
      const prey =
        b.owner === 'player'
          ? targets.find((t) => t.id === b.target)
          : b.target === 'escort'
            ? s.escort
            : p;
      if (prey) b.dir = turn(b.dir, unit(sub(prey, b)), (b.owner === 'player' ? 3 : 1.2) * dt);
    }
    const start = { ...b };
    move(b, b.dir, b.speed * dt);
    let hit = null,
      best = Infinity;
    const consider = (t, kind, r) => {
      const v = spaceSegmentSphere(start, b, t, r);
      if (v !== null && v < best) {
        best = v;
        hit = { kind, target: t };
      }
    };
    for (const rock of s.rocks) consider(rock, 'rock', rock.radius);
    if (spaceStage(s) === 'capital')
      for (const solid of s.solids) {
        const t =
          solid.kind === 'sphere'
            ? spaceSegmentSphere(start, b, solid, solid.radius)
            : spaceSegmentBox(start, b, solid);
        if (t !== null && t < best) {
          best = t;
          hit = { kind: 'hull' };
        }
      }
    if (b.owner === 'player' || b.owner === 'wingman') {
      for (const t of [...s.targets, ...s.enemies])
        if (!t.dead && (b.kind !== 'mine' || !blocked(s, b, t)))
          consider(
            t,
            targets.includes(t) ? 'target' : 'armour',
            t.radius + (b.kind === 'mine' ? 7 : b.guided ? 1 : 0.7)
          );
    } else {
      consider(p, 'player', b.kind === 'ion' ? 5 : 2.6);
      if (spaceStage(s) === 'defend' || (spaceStage(s) === 'escort' && s.escort.progress < 1))
        consider(s.escort, 'escort', 6);
    }
    if (hit) {
      b.life = 0;
      if (hit.kind === 'target' && b.owner === 'wingman') {
        // A supporting pilot can soften a fighter but the player earns the finish.
        if (s.enemies.includes(hit.target)) {
          hit.target.hp = Math.max(1, hit.target.hp - b.damage);
          emit(s, 'impact', { x: b.x, y: b.y, z: b.z });
        }
      } else if (hit.kind === 'target') targetHit(s, hit.target, b.damage);
      else if (hit.kind === 'armour' || hit.kind === 'hull')
        emit(s, 'armour', { x: b.x, y: b.y, z: b.z });
      else if (hit.kind === 'player') playerHit(s, b.damage);
      else if (hit.kind === 'escort') {
        s.escort.hp = Math.max(0, s.escort.hp - b.damage * s.rules.damage);
        emit(s, 'escort-hit');
        if (s.escort.hp === 0 && s.status === 'playing') {
          s.status = 'lost';
          emit(s, 'defeat', {
            reason:
              spaceStage(s) === 'defend'
                ? 'The relief station was disabled.'
                : 'The evacuation shuttle was disabled.',
          });
        }
      }
    }
  }
  s.bolts = s.bolts.filter((b) => b.life > 0);
  if (s.status !== 'playing') return;
  const kind = spaceStage(s),
    clear =
      kind === 'capital' || kind === 'strike' || kind === 'raid'
        ? s.targets.every((t) => t.dead)
        : kind === 'escort'
          ? s.escort.progress >= 1
          : kind === 'rescue'
            ? s.pods.every((p) => p.rescued)
            : kind === 'defend'
              ? s.stageTime >= 45 && s.escort.hp > 0
              : s.enemies.every((e) => e.dead);
  if (clear) {
    s.status = s.stage === 2 ? 'won' : 'secured';
    emit(s, 'secured', { stage: s.stage + 1 });
  }
}
export function spaceLeadPoint(player, target, speed = 205) {
  const relative = sub(target, player),
    velocity = target.dir
      ? {
          x:
            target.dir.x *
            (target.kind === 'transport' ? 6 : target.spec?.speed || (target.ace ? 35 : 27)),
          y:
            target.dir.y *
            (target.kind === 'transport' ? 6 : target.spec?.speed || (target.ace ? 35 : 27)),
          z:
            target.dir.z *
            (target.kind === 'transport' ? 6 : target.spec?.speed || (target.ace ? 35 : 27)),
        }
      : point();
  const a = dot(velocity, velocity) - speed * speed,
    b = 2 * dot(relative, velocity),
    c = dot(relative, relative),
    discriminant = b * b - 4 * a * c;
  const t = discriminant >= 0 ? Math.max(0, (-b - Math.sqrt(discriminant)) / (2 * a)) : 0;
  return {
    x: target.x + velocity.x * t,
    y: target.y + velocity.y * t,
    z: target.z + velocity.z * t,
  };
}

function flare(s) {
  const p = s.player;
  if (p.flare > 0) return;
  p.flare = 9;
  let count = 0;
  for (const b of s.bolts)
    if (b.owner === 'enemy' && b.guided && distance(b, p) < 180) {
      b.life = 0;
      count++;
    }
  emit(s, 'flare', { count });
}
function spawnWing(s, count) {
  const room = Math.max(0, 8 - s.enemies.filter((e) => !e.dead).length);
  s.enemies = s.enemies.filter((e) => !e.dead);
  for (let i = 0; i < Math.min(count, room); i++) {
    const e = fighter(s, s.serial + i);
    if (spaceStage(s) === 'capital') {
      const hangars = s.targets.filter((t) => t.tier === 1 && !t.dead),
        h = hangars[i % hangars.length];
      if (h) {
        e.x = h.x;
        e.y = h.y + 18;
        e.z = h.z + 12;
        e.dir = point(0, 0, 1);
      }
    }
    s.enemies.push(e);
  }
  if (room) emit(s, 'reinforcements');
}

export const wingOrders = ['cover', 'intercept', 'escort'];
export function orderWingman(s, order) {
  if (!s.config.wingman || s.status !== 'playing' || !wingOrders.includes(order)) return;
  s.wingOrder = order;
}
function stepWingman(s, dt) {
  const p = s.player,
    order = s.wingOrder || s.config.wingman;
  const guarding = order === 'escort' && ['escort', 'defend'].includes(spaceStage(s));
  const anchor = guarding ? s.escort : p;
  const wing = (s.wingman ??= {
    x: p.x + 9,
    y: p.y + 3,
    z: p.z + 2,
    dir: flightForward(p.yaw, p.pitch),
    cooldown: 0.7,
  });
  const enemies = s.enemies.filter((e) => !e.dead);
  const target =
    (order === 'intercept' && enemies.find((e) => e.id === s.selected)) ||
    enemies.sort((a, b) => distance(a, anchor) - distance(b, anchor))[0];
  const formation = point(
    anchor.x + Math.cos(p.yaw) * 14,
    anchor.y + 5,
    anchor.z + Math.sin(p.yaw) * 14
  );
  const chasing = order === 'intercept' && target && distance(wing, anchor) < 190;
  const goal = chasing && distance(wing, target) > 26 ? target : formation;
  const heading = unit(sub(goal, wing));
  const aim =
    target && distance(target, wing) < 135 && !blocked(s, wing, target)
      ? unit(sub(spaceLeadPoint(wing, target), wing))
      : null;
  wing.dir = turn(wing.dir, aim || heading, dt * 3);
  const next = point(wing.x, wing.y, wing.z);
  move(next, heading, Math.min(distance(wing, goal), dt * (p.speed + 42)));
  if (blocked(s, wing, next, 1.6)) next.y = wing.y + dt * 35;
  if (!blocked(s, wing, next, 1)) Object.assign(wing, next);
  wing.cooldown -= dt;
  if (aim && wing.cooldown <= 0 && dot(wing.dir, aim) > 0.95) {
    shot(s, 'wingman', wing, aim, 7, { speed: 205, life: 1.2 });
    wing.cooldown = 0.95;
  }
}
