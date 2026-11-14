import {
  capitalAssault,
  capitalLocal,
  capitalPoint,
  capitalDoorOpen,
  capitalCore,
  insideCapital,
  capitalWallBoxes,
  advanceCapital,
} from '../starfighter/capital-assault-rules.js';
// Authoritative two-player flight. Craft stats and signature powers are shared with Operations.
import { spaceCraft, spaceAbilities } from '../starfighter/space-content.js';
import { useSpacePower, stepSpacePower } from '../starfighter/space-abilities.js';
import { spaceSegmentSphere, spaceSegmentBox } from '../starfighter/space-combat.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const forward = (p) => ({
  x: -Math.sin(p.yaw) * Math.cos(p.pitch),
  y: Math.sin(p.pitch),
  z: -Math.cos(p.yaw) * Math.cos(p.pitch),
});
const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const turn = (a, b, n) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -n, n);
function resetFighter(p, i) {
  const c = spaceCraft[p.craft];
  Object.assign(p, {
    x: 0,
    y: 0,
    z: i ? -260 : 260,
    yaw: i ? Math.PI : 0,
    pitch: 0,
    hp: c.hull,
    maxHp: c.hull,
    shield: c.shields,
    energy: 100,
    dead: false,
    down: false,
    respawn: 0,
    invulnerable: 2,
    ammo: 0,
    reload: 0,
    cooldown: 0,
    abilityCooldown: 0,
    abilityRetry: 0,
    fireClock: 0,
    torpedoes: c.torpedoes,
    lockTime: 0,
    power: null,
    buzz: null,
    stun: 0,
  });
}
export function createOnlineFlight(config, players) {
  const s = {
    config,
    players: [],
    capitals: [],
    enemies: [],
    companions: [],
    bolts: [],
    hazards: [],
    events: [],
    queue: [],
    wave: 0,
    round: 1,
    time: 0,
    stage: 'countdown',
    clock: 3,
    entityId: 0,
    eventId: 0,
    winner: null,
    reason: '',
  };
  players.forEach((seat, i) => {
    const p = {
      id: seat.id,
      name: seat.name,
      hero: seat.hero,
      craft: spaceCraft[seat.craft] ? seat.craft : 'interceptor',
      score: 0,
      kills: 0,
      ack: -1,
      actions: { ability: 0, reload: 0, jump: 0, dodge: 0 },
      input: { seq: -1, x: 0, z: 0, yaw: i ? Math.PI : 0, pitch: 0 },
      lastInput: 0,
    };
    resetFighter(p, i);
    s.players.push(p);
    s.capitals.push({
      id: 'capital-' + p.id,
      owner: p.id,
      name: i ? 'Separatist capital' : 'Republic capital',
      x: 0,
      y: 0,
      z: i ? -420 : 420,
      hp: capitalAssault.hull,
      maxHp: capitalAssault.hull,
      shield: capitalAssault.shields,
      maxShield: capitalAssault.shields,
      phase: 'shield',
      phaseTime: 0,
      windowDamage: 0,
      inward: i ? 1 : -1,
      radius: 55,
      dead: false,
    });
  });
  return s;
}
function emit(s, type, p, extra = {}) {
  s.events.push({
    id: ++s.eventId,
    t: s.time,
    type,
    owner: p.id,
    x: p.x,
    y: p.y,
    z: p.z,
    ...extra,
  });
  if (s.events.length > 48) s.events.shift();
}
function damage(s, t, n, p, core = false) {
  if (!t || t.dead || t.invulnerable > 0 || !Number.isFinite(n) || n <= 0) return;
  if (t.kind === 'core') {
    const cap = s.capitals.find((c) => c.id === t.capital);
    return damage(s, cap, n, p, true);
  }
  if (s.capitals.includes(t)) {
    if (t.owner === p?.id) return;
    if (t.phase === 'shield') {
      t.shield = Math.max(0, t.shield - n);
      if (!t.shield) {
        t.phase = 'opening';
        t.phaseTime = capitalAssault.opening;
        emit(s, 'breach', t);
      }
      return;
    }
    if (!core || t.phase !== 'exposed' || !p || !insideCapital(t, p)) return;
    n = Math.min(n, t.maxHp * capitalAssault.windowFraction - t.windowDamage);
    t.windowDamage += n;
  }
  const before = t.hp,
    absorbed = Math.min(t.shield, n);
  t.shield -= absorbed;
  t.hp = Math.max(0, t.hp - (n - absorbed));
  emit(s, 'hit', t, { amount: before - t.hp });
  if (t.hp <= 0) {
    t.dead = true;
    if (s.players.includes(t)) {
      t.respawn = 10;
      t.power = t.buzz = null;
      if (p && p !== t) p.kills++;
    }
    emit(s, 'explosion', t);
  } else if (
    s.capitals.includes(t) &&
    t.windowDamage >= t.maxHp * capitalAssault.windowFraction - 1e-6
  ) {
    t.phase = 'evacuate';
    t.phaseTime = capitalAssault.evacuation;
    emit(s, 'evacuate', t);
  }
}
function flightTargets(s, p) {
  if (!p) return [];
  return [
    ...s.players.filter((t) => t.id !== p.id && !t.dead),
    ...s.capitals
      .filter((c) => c.owner !== p.id && !c.dead)
      .flatMap((c) =>
        c.phase === 'shield'
          ? [c]
          : c.phase === 'exposed' && insideCapital(c, p)
            ? [capitalCore(c)]
            : []
      ),
  ];
}

function shot(s, p, origin, dir, n, options = {}) {
  if (s.bolts.length >= 160) return;
  s.bolts.push({
    id: ++s.entityId,
    owner: p.id,
    x: origin.x,
    y: origin.y,
    z: origin.z,
    dx: dir.x,
    dy: dir.y,
    dz: dir.z,
    damage: n,
    speed: options.speed ?? 240,
    life: options.life ?? 5,
    kind: options.kind || 'laser',
    guided: !!options.guided,
    target: options.target,
    interior: s.capitals.find((c) => insideCapital(c, origin))?.id || null,
  });
}
function apiFor(s, p) {
  const targets = () => flightTargets(s, p);
  return {
    targets,
    forward: () => forward(p),
    blocked: (a, b) =>
      s.capitals
        .filter((c) => !c.dead)
        .some((c) => capitalWallBoxes(c).some((box) => spaceSegmentBox(a, b, box) !== null)),
    fire: (o, d, n, opts) => shot(s, p, o, d, n, opts),
    hit: (t, n) => damage(s, t, n, p),
    emit: (type, extra) => emit(s, type, p, extra),
    flare: () => {
      if (p.abilityCooldown > 0 || p.energy < 30) return;
      p.energy -= 30;
      p.abilityCooldown = spaceAbilities.countermeasures.cooldown;
      for (const b of s.bolts)
        if (b.target === p.id) {
          b.guided = false;
          b.target = null;
        }
      emit(s, 'power', p, { kind: 'countermeasures' });
    },
  };
}
export function stepOnlineFlight(s, dt) {
  if (s.stage === 'ended') return;
  dt = clamp(dt, 0, 0.05);
  s.time += dt;
  if (s.stage === 'countdown') {
    s.clock -= dt;
    if (s.clock <= 0) s.stage = 'combat';
    return;
  }
  for (const cap of s.capitals)
    advanceCapital(cap, dt, (c) => {
      for (const p of s.players)
        if (!p.dead && insideCapital(c, p)) {
          p.invulnerable = 0;
          damage(s, p, p.hp + p.shield + 1, p);
          emit(s, 'sealed', p, { capital: c.id });
        }
    });
  for (const [i, p] of s.players.entries()) {
    p.ack = p.input.seq;
    if (p.dead) {
      for (const k of Object.keys(p.actions))
        p.actions[k] = Math.max(p.actions[k], p.input[k] || 0);
      p.respawn = Math.max(0, p.respawn - dt);
      if (p.respawn <= 1e-8) {
        resetFighter(p, i);
        emit(s, 'respawn', p);
      }
      continue;
    }
    const c = spaceCraft[p.craft],
      input = s.time - p.lastInput < 0.75 ? p.input : { yaw: p.yaw, pitch: p.pitch },
      api = apiFor(s, p);
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.yaw = turn(p.yaw, input.yaw ?? p.yaw, c.turn * dt);
    p.pitch += clamp((input.pitch ?? p.pitch) - p.pitch, -c.turn * dt, c.turn * dt);
    p.pitch = clamp(p.pitch, -1.25, 1.25);
    const f = forward(p),
      steeringYaw = input.yaw ?? p.yaw;
    const throttle =
        (input.x || 0) * -Math.sin(steeringYaw) + (input.z || 0) * -Math.cos(steeringYaw),
      boost = throttle > 0.3 && p.energy > 1;
    const interior = s.capitals.find(
      (cap) => !cap.dead && capitalDoorOpen(cap) && insideCapital(cap, p)
    );
    const speed =
      c.speed *
      (boost ? 1.8 : throttle < -0.3 ? 0.08 : 1) *
      (p.stun > 0 ? 0.4 : 1) *
      (interior ? 0.75 : 1);
    const before = { x: p.x, y: p.y, z: p.z };
    p.energy = clamp(p.energy + (boost ? -16 : 13) * dt, 0, 100);
    p.x = clamp(p.x + f.x * speed * dt, -600, 600);
    p.y = clamp(p.y + f.y * speed * dt, -260, 260);
    p.z = clamp(p.z + f.z * speed * dt, -650, 650);
    const strafe = (input.x || 0) * Math.cos(steeringYaw) - (input.z || 0) * Math.sin(steeringYaw);
    p.x += Math.cos(p.yaw) * strafe * c.speed * 0.45 * dt;
    p.z -= Math.sin(p.yaw) * strafe * c.speed * 0.45 * dt;
    const destination = { x: p.x, y: p.y, z: p.z };
    for (const cap of s.capitals.filter((c) => !c.dead)) {
      const walls = capitalWallBoxes(cap);
      const contact = walls
        .map((box) => spaceSegmentBox(before, p, box, 2))
        .filter((t) => t !== null)
        .sort((a, b) => a - b)[0];
      if (contact !== undefined) {
        const fraction = Math.max(0, contact - 0.02);
        p.x = before.x + (p.x - before.x) * fraction;
        p.y = before.y + (p.y - before.y) * fraction;
        p.z = before.z + (p.z - before.z) * fraction;
        // Retain free motion along a wall; a tiny inward component must not pin the pilot.
        for (const axis of ['x', 'y', 'z']) {
          const end = { x: p.x, y: p.y, z: p.z, [axis]: destination[axis] };
          if (!walls.some((box) => spaceSegmentBox(p, end, box, 2) !== null)) p[axis] = end[axis];
        }
        damage(s, p, 18 * dt, s.players[1 - i]);
      }
    }
    p.interior = s.capitals.find((c) => !c.dead && insideCapital(c, p))?.id || null;
    const candidates = api
      .targets()
      .filter((t) => {
        const d = range(p, t);
        return d > 0 && ((t.x - p.x) * f.x + (t.y - p.y) * f.y + (t.z - p.z) * f.z) / d > 0.94;
      })
      .sort((a, b) => range(p, a) - range(p, b));
    const target = candidates[0];
    p.lockTime = target?.id === p.selected ? Math.min(2, p.lockTime + dt) : 0;
    p.selected = target?.id || null;
    const context = {
      player: p,
      craft: c,
      selected: p.selected,
      lockTime: p.lockTime,
      power: p.power,
      buzz: p.buzz,
    };
    stepSpacePower(context, dt, api);
    if ((input.ability || 0) > p.actions.ability) useSpacePower(context, api);
    p.actions.ability = Math.max(p.actions.ability, input.ability || 0);
    p.power = context.power;
    p.buzz = context.buzz;
    p.lockTime = context.lockTime;
    p.cooldown = p.abilityCooldown;
    p.fireClock = Math.max(0, p.fireClock - dt);
    if (input.fire && p.fireClock <= 0 && p.stun <= 0) {
      p.fireClock = c.fire * (p.power?.kind === 'overdrive' ? 0.55 : 1);
      for (const side of [-1, 1])
        shot(
          s,
          p,
          {
            x: p.x + f.x * 5 + Math.cos(p.yaw) * side * c.muzzle,
            y: p.y + f.y * 5,
            z: p.z + f.z * 5 - Math.sin(p.yaw) * side * c.muzzle,
          },
          f,
          c.damage * 0.5
        );
      emit(s, 'shot', p);
    }
    if ((input.reload || 0) > p.actions.reload && p.torpedoes > 0 && target && p.lockTime >= 1) {
      p.torpedoes--;
      shot(s, p, p, f, 150, { kind: 'proton', guided: true, target: target.id, speed: 105 });
      p.lockTime = 0;
    }
    p.actions.reload = Math.max(p.actions.reload, input.reload || 0);
  }
  for (const b of s.bolts) {
    const owner = s.players.find((p) => p.id === b.owner),
      t = flightTargets(s, owner).find((t) => t.id === b.target && !t.dead);
    if (b.guided && t) {
      const d = range(b, t);
      if (d > 0) {
        b.dx = (t.x - b.x) / d;
        b.dy = (t.y - b.y) / d;
        b.dz = (t.z - b.z) / d;
      }
    }
    const a = { x: b.x, y: b.y, z: b.z };
    b.x += b.dx * b.speed * dt;
    b.y += b.dy * b.speed * dt;
    b.z += b.dz * b.speed * dt;
    b.life -= dt;
    const contacts = s.players
      .filter((t) => t.id !== b.owner && !t.dead)
      .map((t) => ({ t, d: spaceSegmentSphere(a, b, t, b.kind === 'mine' ? 12 : 5) }));
    for (const cap of s.capitals.filter((c) => !c.dead)) {
      if (cap.phase === 'shield')
        contacts.push({ t: cap, d: spaceSegmentBox(a, b, { ...cap, w: 100, h: 60, d: 100 }) });
      else {
        for (const box of capitalWallBoxes(cap))
          contacts.push({ t: null, d: spaceSegmentBox(a, b, box) });
        const core = capitalCore(cap);
        contacts.push({ t: core, d: spaceSegmentSphere(a, b, core, core.radius) });
      }
    }
    const contact = contacts
      .filter((x) => x.d !== null && x.d !== undefined)
      .sort((a, b) => a.d - b.d)[0];
    if (contact) {
      if (contact.t && (contact.t.kind !== 'core' || b.interior === contact.t.capital))
        damage(s, contact.t, b.damage, owner, contact.t.kind === 'core');
      b.life = 0;
    }
  }
  s.bolts = s.bolts.filter((b) => b.life > 0);
  const destroyed = s.capitals.filter((c) => c.dead);
  if (destroyed.length) {
    s.stage = 'ended';
    s.winner = destroyed.length === 2 ? null : s.capitals.find((c) => !c.dead).owner;
    s.reason =
      destroyed.length === 2
        ? 'Both capital ships destroyed · draw'
        : 'Enemy capital ship destroyed';
  }
}
