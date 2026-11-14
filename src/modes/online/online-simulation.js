import { jetpackFlight } from '../../characters/jetpack-flight.js';
import { createOnlineFlight, stepOnlineFlight } from './online-flight-simulation.js';
import { castOnlineSignature, stepOnlineSignature } from './online-abilities.js';
import { hasFloatJump } from '../../characters/hero-traversal.js';
import { jumpFlipAxis } from '../../input/jump-flip.js';
import { withinSaberGuard } from '../../characters/hero-guard.js';
import {
  onlineProfile,
  onlinePowers,
  onlineSupportPoints,
  onlinePerks,
  onlineConfig,
  onlineSolids,
  onlineSpawnPoint,
  onlineFirstKaijuWave,
  solidAt,
  clamp,
  distance,
  moveOnline,
  clearOnline,
  segmentBox,
  jumpOnline,
  fallOnline,
  cleanOnlineInput,
} from './online-rules.js';
import { arenaWave } from '../arena/survival-arena-rules.js';
import { createOnlineArenaLayout as createSurvivalArenaLayout } from './online-arena-layouts.js';
import { createOnlineNavigation } from './online-navigation.js';
const emptyInput = () => ({
  seq: -1,
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  fire: false,
  guard: false,
  revive: false,
  jump: 0,
  ability: 0,
  dodge: 0,
  reload: 0,
});
const alive = (p) => p.hp > 0 && !p.dead && !p.down;
const forward = (p) => ({
  x: -Math.sin(p.yaw) * Math.cos(p.pitch || 0),
  y: Math.sin(p.pitch || 0),
  z: -Math.cos(p.yaw) * Math.cos(p.pitch || 0),
});
export function createOnlineMatch(config, players, random = Math.random) {
  if (config.mode === 'starfighter') return createOnlineFlight(onlineConfig(config), players);
  const s = {
    config: onlineConfig(config),
    players: players.map((p, i) => ({
      id: p.id,
      hero: p.hero,
      name: p.name,
      score: 0,
      perks: {},
      ...newVitals(p.hero, i),
    })),
    enemies: [],
    companions: [],
    bolts: [],
    hazards: [],
    events: [],
    eventId: 0,
    entityId: 0,
    time: 0,
    stage: 'countdown',
    clock: 3,
    wave: 0,
    cleared: 0,
    round: 1,
    winner: null,
    reason: '',
    random,
    queue: [],
    spawnClock: 0,
    nav: null,
    solids: onlineSolids(config.map),
  };
  if (s.config.mode === 'duel')
    s.players.forEach((p, i) => {
      p.x = 0;
      p.z = i ? -16 : 18;
      p.yaw = i ? Math.PI : 0;
    });
  s.nav = createOnlineNavigation(s.solids);
  for (const p of s.players) Object.assign(p, onlineSpawnPoint(s.solids, p));
  for (const p of s.players) ensureCompanions(s, p);
  return s;
}
function ensureCompanions(s, p) {
  if (p.hero === 'commandos' && !s.companions.some((c) => c.owner === p.id))
    for (let i = 0; i < 3; i++)
      s.companions.push({
        id: p.id + '-squad-' + i,
        owner: p.id,
        hero: 'commandos',
        name: ['Scorch', 'Sev', 'Fixer'][i],
        x: p.x + (i - 1) * 2,
        z: p.z + 2,
        y: 0,
        yaw: p.yaw,
        hp: 18,
        maxHp: 18,
        dead: false,
        attack: 0,
        vy: 0,
        perks: {},
      });
}
function newVitals(hero, i) {
  const p = onlineProfile(hero);
  return {
    x: i ? -7 : 7,
    z: 17,
    y: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    jumps: 0,
    jumpSerial: 0,
    flipElapsed: null,
    flipAxis: { x: -1, z: 0 },
    blasterMode: false,
    signature: null,
    salvo: null,
    field: null,
    decoy: null,
    hp: p.health,
    maxHp: p.health,
    energy: 100,
    ammo: p.ammo,
    reload: 0,
    attack: 0,
    cooldown: 0,
    abilityFx: 0,
    soresu: 0,
    dodge: 0,
    dodgeCooldown: 0,
    guard: false,
    down: false,
    dead: false,
    bleedout: 0,
    reviveProgress: 0,
    lastHurt: -100,
    stun: 0,
    choked: 0,
    shield: 0,
    buff: 0,
    support: 0,
    supportClock: 0,
    input: emptyInput(),
    lastInput: -100,
    actions: { jump: 0, ability: 0, dodge: 0, reload: 0 },
    kills: 0,
  };
}
function emit(s, type, owner, extra = {}) {
  s.events.push({
    id: ++s.eventId,
    t: s.time,
    type,
    owner: owner?.id,
    x: owner?.x || 0,
    y: owner?.y || 0,
    z: owner?.z || 0,
    ...extra,
  });
  if (s.events.length > 48) s.events.shift();
}
export function onlineInput(s, id, raw) {
  const p = s.players.find((p) => p.id === id),
    input = cleanOnlineInput(raw);
  if (!p || !input || input.seq <= p.input.seq) return false;
  p.input = input;
  p.lastInput = s.time;
  return true;
}
export function clearOnlineInputs(s) {
  for (const p of s.players) {
    for (const k of ['jump', 'ability', 'dodge', 'reload'])
      p.actions[k] = Math.max(p.actions[k], p.input[k]);
    p.input = { ...emptyInput(), seq: p.input.seq };
    p.guard = p.channel = p.jetting = false;
    p.reviveProgress = 0;
  }
}
function targets(s, p) {
  return s.config.mode === 'duel'
    ? [...s.players, ...s.companions].filter((t) => t !== p && t.owner !== p.id && alive(t))
    : s.enemies.filter(alive);
}
function validTargets(s, p, range, cone = 0.35) {
  const f = forward(p);
  return targets(s, p)
    .filter((t) => {
      const d = distance(p, t);
      return (
        d <= range + (t.radius || 0) &&
        ((t.x - p.x) * f.x + (t.z - p.z) * f.z) / Math.max(0.1, d) >= cone &&
        clearOnline(p, t, s.solids)
      );
    })
    .sort((a, b) => distance(p, a) - distance(p, b));
}
export function hurtOnline(
  s,
  t,
  damage,
  source,
  unguardable = false,
  projectile = false,
  incoming = source
) {
  if (!alive(t) || s.stage !== 'combat' || t.dodge > 0) return false;
  if (
    (t.soresu > 0 && !t.input?.revive) ||
    (projectile && t.guard && !unguardable && withinSaberGuard(t.yaw, t, incoming))
  ) {
    t.energy = Math.max(0, t.energy - (t.soresu > 0 ? 0 : 10));
    emit(s, 'block', t);
    return false;
  }
  if (t.guard && !unguardable) {
    const d = distance(t, source),
      f = forward(t);
    if (d < 0.1 || ((source.x - t.x) * f.x + (source.z - t.z) * f.z) / d > 0.2) {
      if (t.energy >= 10) {
        t.energy -= 10;
        emit(s, 'block', t);
        damage *= 0.12;
      } else {
        t.guard = false;
        t.stun = 0.4;
      }
    }
  }
  if (t.signature && !t.input?.revive) {
    damage *= t.signature.mitigation ?? 1;
  }
  if (t.signature?.kind === 'regrow') t.signature = null;
  const armour = 1 - Math.min(0.18, (t.perks?.armour || 0) * 0.03);
  damage *= armour;
  if (t.shield > 0) {
    const shield = Math.min(t.shield, damage);
    t.shield -= shield;
    damage -= shield;
  }
  const before = t.hp;
  t.hp = Math.max(0, t.hp - damage);
  t.lastHurt = s.time;
  t.reviveProgress = 0;
  emit(s, 'hit', t, { amount: before - t.hp });
  if (t.hp === 0) {
    t.signature = t.salvo = t.field = t.decoy = null;
    t.support = t.abilityFx = t.soresu = 0;
    if (s.players.includes(t) && s.config.mode === 'coop') {
      t.down = true;
      t.bleedout = 25;
      t.guard = false;
      emit(s, 'down', t);
    } else {
      t.dead = true;
      emit(s, 'defeat', t);
      if (source?.kills !== undefined) source.kills++;
    }
  }
  return true;
}
function shoot(
  s,
  p,
  {
    damage,
    speed = 72,
    radius = 0.14,
    color = '#ffdd78',
    target = null,
    origin = p,
    kind = 'bolt',
  } = {}
) {
  if (s.bolts.length >= 128) return;
  let f = forward(p);
  if (target) {
    const dx = target.x - origin.x,
      dy = (target.y || 0) + 1.1 - (origin.y + 1.5),
      dz = target.z - origin.z,
      l = Math.hypot(dx, dy, dz);
    f = { x: dx / l, y: dy / l, z: dz / l };
  }
  const b = {
    id: ++s.entityId,
    owner: p.id,
    team: s.players.includes(p) ? 'player' : 'enemy',
    x: origin.x + f.x * 0.8,
    y: (origin.y || 0) + 1.5,
    z: origin.z + f.z * 0.8,
    vx: f.x * speed,
    vy: f.y * speed,
    vz: f.z * speed,
    damage: damage ?? 21,
    radius,
    color,
    life: 2,
    kind,
  };
  s.bolts.push(b);
  emit(s, kind === 'rocket' ? 'rocket' : 'shot', p, { color });
}
function sweepUnit(a, b, t, radius) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    len = dx * dx + dy * dy + dz * dz;
  if (!len) return null;
  let best = null;
  for (const h of t.radius > 2 ? [1.5, 3.5, 5.5] : [0.5, 1.2, 1.9]) {
    const center = { x: t.x, y: (t.y || 0) + h, z: t.z },
      u = clamp(
        ((center.x - a.x) * dx + (center.y - a.y) * dy + (center.z - a.z) * dz) / len,
        0,
        1
      ),
      d = Math.hypot(a.x + u * dx - center.x, a.y + u * dy - center.y, a.z + u * dz - center.z);
    if (d < (t.radius || 0.65) + radius && (best === null || u < best)) best = u;
  }
  return best;
}
function blast(s, p, x, z, radius, damage, color = '#ffab55') {
  emit(s, 'blast', { x, z, y: 0 }, { radius, color });
  for (const t of targets(s, p))
    if (
      distance({ x, z }, t) < radius + (t.radius || 0) &&
      clearOnline({ x, y: 0, z }, t, s.solids)
    )
      hurtOnline(s, t, damage, p, true);
}
function signatureAPI(s, p) {
  return {
    targets: (range, cone) => validTargets(s, p, range, cone),
    hit: (t, n, u) => hurtOnline(s, t, n, p, u),
    emit: (type, owner, data) => emit(s, type, owner, data),
    distance,
    forward: () => forward(p),
    clear: (a, b) => clearOnline(a, b, s.solids),
    move: (t, x, z) => moveOnline(t, x, z, s.solids, t.radius || 0.65),
    blast: (point, r, n) => blast(s, p, point.x, point.z, r, n),
  };
}
function power(s, p) {
  const profile = onlineProfile(p.hero),
    a = profile.power;
  if (p.cooldown > 0 || p.energy < a.cost || p.stun > 0 || p.guard) return;
  const selected = validTargets(s, p, a.range),
    duel = s.config.mode === 'duel',
    target = selected[0],
    f = forward(p);
  if (['pull', 'choke', 'ricochet', 'lightning'].includes(a.type) && !target) return;
  const signature = castOnlineSignature(s, p, signatureAPI(s, p));
  if (signature === false) return;
  if (signature === true) {
  } else if (a.type === 'soresu') {
    p.soresu = 6;
  } else if (a.type === 'heal') {
    const candidates = s.players
      .filter(
        (t) => alive(t) && distance(p, t) < 10 && clearOnline(p, t, s.solids) && t.hp < t.maxHp
      )
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (!candidates[0]) return;
    const t = candidates[0];
    t.hp = Math.min(t.maxHp, t.hp + 35);
    emit(s, 'heal', t, { radius: 3, color: '#85f6ae' });
  } else if (a.type === 'dash') {
    p.dodge = 0.35;
    moveOnline(p, f.x * 6, f.z * 6, s.solids);
    for (const t of validTargets(s, p, 4, -1)) hurtOnline(s, t, duel ? 32 : 70, p);
    emit(s, 'dash', p, { color: profile.color });
  } else if (a.type === 'pull' || a.type === 'push') {
    for (const t of selected.slice(0, 3)) {
      const dx = p.x - t.x,
        dz = p.z - t.z,
        d = Math.max(0.1, Math.hypot(dx, dz)),
        amount = a.type === 'pull' ? Math.min(6, Math.max(0, d - 2.5)) : -5;
      moveOnline(t, (dx / d) * amount, (dz / d) * amount, s.solids, t.radius || 0.65);
      t.stun = duel ? 0.35 : 0.9;
      hurtOnline(s, t, duel ? 15 : 35, p);
    }
  } else if (a.type === 'choke') {
    target.choked = duel ? 0.6 : 1.5;
    target.stun = target.choked;
    hurtOnline(s, target, duel ? 38 : 95, p, true);
  } else if (a.type === 'ricochet') {
    const chain = [target];
    for (const t of targets(s, p).sort((a, b) => distance(target, a) - distance(target, b)))
      if (
        chain.length < 3 &&
        !chain.includes(t) &&
        distance(chain.at(-1), t) < 22 &&
        clearOnline(chain.at(-1), t, s.solids)
      )
        chain.push(t);
    let from = p,
      delay = 0;
    for (const t of chain) {
      emit(s, 'beam', from, {
        tx: t.x,
        ty: t.y + 1.5,
        tz: t.z,
        color: '#a9e5ff',
        ricochet: true,
        delay,
      });
      delay += Math.hypot(t.x - from.x, t.y - from.y, t.z - from.z) / 150;
      hurtOnline(s, t, duel ? 48 : 90, p);
      from = t;
    }
  } else if (a.type === 'lightning') {
    for (const t of selected.slice(0, 3)) {
      emit(s, 'beam', p, { tx: t.x, ty: t.y + 1.5, tz: t.z, color: '#ffee65' });
      hurtOnline(s, t, duel ? 40 : 95, p);
      t.stun = duel ? 0.25 : 0.7;
    }
  } else if (a.type === 'throw') {
    shoot(s, p, {
      damage: duel ? 45 : 100,
      speed: 35,
      radius: 0.5,
      color: profile.color,
      kind: 'saber',
    });
  } else if (['grenade', 'gas'].includes(a.type)) {
    const d = Math.min(a.range, target ? distance(p, target) : 12),
      point = { x: p.x + f.x * d, z: p.z + f.z * d };
    if (!clearOnline(p, point, s.solids)) return;
    s.hazards.push({
      id: ++s.entityId,
      type: a.type,
      owner: p.id,
      x: point.x,
      z: point.z,
      age: 0,
      duration: a.type === 'gas' ? 6 : 1.1,
      radius: 5,
      clock: 0,
      color: a.type === 'gas' ? '#8be27c' : '#ffb252',
    });
  } else if (a.type === 'rocket') {
    shoot(s, p, {
      damage: duel ? 48 : 105,
      speed: 35,
      radius: 0.35,
      color: '#ffb453',
      kind: 'rocket',
      target,
    });
  } else if (a.type === 'support') {
    p.support = 5;
    p.supportClock = 0;
    p.supportShots = 0;
  }
  p.energy -= a.cost;
  p.cooldown = a.cooldown;
  p.abilityFx = a.duration || (a.type === 'soresu' ? 6 : 1.5);
  emit(s, 'ability', p, {
    hero: p.hero,
    color: profile.color,
    typeName: a.type,
    tx: target?.x ?? p.x + f.x * 8,
    tz: target?.z ?? p.z + f.z * 8,
  });
}
function updatePlayer(s, p, dt) {
  const profile = onlineProfile(p.hero, s.config.mode);
  p.attack = Math.max(0, p.attack - dt);
  if (!p.input.revive) p.support = Math.max(0, p.support - dt);
  p.cooldown = Math.max(0, p.cooldown - dt);
  if (!p.input.revive) p.abilityFx = Math.max(0, p.abilityFx - dt);
  if (!p.input.revive) p.soresu = Math.max(0, (p.soresu || 0) - dt);
  p.stun = Math.max(0, p.stun - dt);
  p.choked = Math.max(0, p.choked - dt);
  p.dodge = Math.max(0, p.dodge - dt);
  p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
  p.ack = p.input.seq;
  const input = s.time - p.lastInput < 0.3 ? p.input : { ...emptyInput(), seq: p.input.seq };
  p.yaw = input.yaw;
  p.pitch = input.pitch;
  if (p.down || p.dead || input.revive || p.stun > 0)
    for (const k of ['jump', 'ability', 'dodge', 'reload'])
      p.actions[k] = Math.max(p.actions[k], input[k]);
  if (p.down) {
    p.bleedout = Math.max(0, p.bleedout - dt);
    if (!p.bleedout) {
      p.down = false;
      p.dead = true;
      emit(s, 'bleedout', p);
    }
    fallOnline(p, dt, s.solids);
    return;
  }
  if (p.dead) {
    fallOnline(p, dt, s.solids);
    return;
  }
  const melee = profile.saber && !p.blasterMode;
  p.channel =
    ['sidious', 'plagueis'].includes(p.hero) &&
    input.fire &&
    !input.guard &&
    !input.revive &&
    p.energy >= 2 &&
    p.stun <= 0;
  p.aiming = !profile.canGuard && !melee && input.guard;
  p.guard = profile.canGuard && !p.blasterMode && input.guard && !input.revive && p.stun <= 0;
  p.energy = Math.min(100, p.energy + dt * (p.guard ? 2 : 8 + (p.perks.energy || 0) * 1.5));
  if (['bossk', 'plagueis'].includes(p.hero) && s.time - p.lastHurt >= 10)
    p.hp = Math.min(p.maxHp, p.hp + 0.75 * dt);
  if (p.reload > 0) {
    p.reload -= dt;
    if (p.reload <= 0) p.ammo = profile.ammo;
  }
  const working = input.revive;
  if (working) p.swing = null;
  if (!working && p.stun <= 0) {
    for (const key of ['jump', 'dodge', 'ability', 'reload'])
      if (input[key] > p.actions[key]) {
        p.actions[key] = input[key];
        if (key === 'reload' && profile.ammo && p.ammo < profile.ammo && p.reload <= 0)
          p.reload = 2;
        if (key === 'jump' && jumpOnline(p)) {
          p.jumpSerial++;
          if (p.jumps === 2 && !hasFloatJump(p.hero)) {
            p.flipElapsed = 0;
            p.flipAxis = jumpFlipAxis(input.x, input.z, p.yaw);
          }
        }
        if (key === 'dodge' && p.dodgeCooldown <= 0 && p.energy >= 15) {
          p.energy -= 15;
          p.dodge = 0.25;
          p.dodgeCooldown = 2;
        }
        if (key === 'ability') power(s, p);
      }
    stepOnlineSignature(s, p, dt, signatureAPI(s, p));
    const speed =
      profile.speed *
      (p.signature?.speed || 1) *
      (p.guard ? 0.55 : p.aiming ? 0.7 : 1) *
      (p.dodge > 0 ? 2 : 1);
    moveOnline(p, input.x * speed * dt, input.z * speed * dt, s.solids);
    if (input.fire && !p.guard && p.attack <= 0 && p.reload <= 0) {
      p.attack = profile.cadence / (1 + 0.04 * (p.perks.haste || 0));
      const damage =
        profile.damage * (p.signature?.boost || 1) * (1 + 0.05 * (p.perks.damage || 0));
      p.attackChain = ((p.attackChain || 0) % 3) + 1;
      if (melee) {
        p.swing = { contact: profile.cadence * 0.6, damage };
        emit(s, 'swing', p, { color: profile.color });
      } else if (['lightning', 'ichor'].includes(profile.weapon) && p.energy >= 2) {
        p.energy -= 2;
        if (profile.weapon === 'lightning') emit(s, 'lightning', p, { color: profile.color });
        const hits = validTargets(
          s,
          p,
          profile.primaryRange,
          profile.weapon === 'lightning' ? 0.55 : 0.35
        ).slice(0, s.config.mode === 'coop' && profile.weapon === 'lightning' ? 4 : 1);
        p.lightningTargets = hits.map((t) => t.id);
        for (const t of hits) {
          hurtOnline(s, t, damage, p);
          p.lightningTo = { x: t.x, y: t.y + 1.3, z: t.z };
          if (!['sidious', 'plagueis'].includes(p.hero))
            emit(s, 'beam', p, { tx: t.x, ty: t.y + 1.3, tz: t.z, color: profile.color });
        }
      } else if (p.ammo > 0) {
        p.ammo--;
        for (const c of s.companions.filter((c) => c.owner === p.id && alive(c))) {
          c.attack = 0.25;
          const aim = {
            x: p.x + forward(p).x * 100,
            y: p.y + forward(p).y * 100,
            z: p.z + forward(p).z * 100,
          };
          shoot(s, p, { origin: c, target: aim, damage: 8, color: profile.color });
        }
        shoot(s, p, { damage, speed: p.hero === 'crosshair' ? 160 : 80, color: profile.color });
        if (!p.ammo) p.reload = 2;
      }
    }
  }
  if (
    p.hero === 'talzin' &&
    input.guard &&
    !working &&
    p.stun <= 0 &&
    p.attack <= 0 &&
    p.energy >= 2
  ) {
    const t = validTargets(s, p, 18)[0];
    if (t) {
      p.attack = 0.25;
      p.energy -= 2;
      hurtOnline(s, t, 7, p);
      emit(s, 'beam', p, { tx: t.x, ty: t.y + 1.3, tz: t.z, color: '#80ff92' });
    }
  }
  if (p.swing) {
    p.swing.contact -= dt;
    if (p.swing.contact <= 0) {
      for (const t of validTargets(s, p, 3.3, 0.35).slice(0, 2))
        if (Math.abs(p.y - t.y) < 3 + (t.radius || 0)) hurtOnline(s, t, p.swing.damage, p);
      p.swing = null;
    }
  }
  if (p.support > 0 && !p.input.revive) {
    p.supportClock -= dt;
    if (p.supportClock <= 0) {
      p.supportClock = 0.45;
      const t = validTargets(s, p, 30, -1)[0];
      const origin = onlineSupportPoints(p, s.solids)[(p.supportShots || 0) % 4];
      p.supportShots = (p.supportShots || 0) + 1;
      if (t && clearOnline(origin, t, s.solids))
        shoot(s, p, {
          origin,
          damage: s.config.mode === 'duel' ? 9 : 18,
          target: t,
          color: '#86d9ff',
        });
    }
  }
  if (p.flipElapsed !== null) p.flipElapsed += dt;
  const jet = jetpackFlight(
    {
      hero: p.hero,
      held: input.jumpHeld && !working,
      boosted: !working && p.signature?.kind === 'jet',
      velocity: p.vy,
      height: p.y,
      energy: p.energy,
      exhausted: p.jetExhausted,
    },
    dt
  );
  if (jet) {
    p.jetExhausted = jet.exhausted;
    p.jetting = jet.jetting;
    p.energy = jet.energy;
    if (jet.jetting) p.vy = jet.velocity + 19 * dt;
  }
  fallOnline(p, dt, s.solids);
  if (!p.jumps) p.flipElapsed = null;
}
function spawnEnemy(s, member, index) {
  const giant = member.type === 'kaiju',
    hero = member.type === 'hero';
  const points = createSurvivalArenaLayout(s.config.map).encounters;
  const preferred = Array.from(
    { length: points.length },
    (_, i) => points[(index + i) % points.length]
  ).find(([x, z]) => !solidAt(s.solids, x, z, giant ? 3.1 : 0.65)) || [
    Math.sin(index * 2.4) * 28,
    Math.cos(index * 2.4) * 28,
  ];
  const spot = onlineSpawnPoint(s.solids, { x: preferred[0], z: preferred[1] }, giant ? 3.1 : 0.65),
    p = [spot.x, spot.z];
  const difficulty = { easy: 0.7, normal: 1, hard: 1.3, nightmare: 1.6 }[s.config.difficulty];
  const health = (giant ? 600 : hero ? 260 : 65) * (1 + Math.min(1.5, s.wave * 0.06)) * difficulty;
  s.enemies.push({
    id: 'e' + ++s.entityId,
    hero: hero ? member.id : null,
    kind: member.id,
    type: member.type,
    name: giant
      ? member.id[0].toUpperCase() + member.id.slice(1)
      : hero
        ? onlineProfile(member.id).name
        : member.id,
    x: p[0],
    z: p[1],
    y: 0,
    yaw: 0,
    pitch: 0,
    hp: health,
    maxHp: health,
    radius: giant ? 3.1 : 0.65,
    dead: false,
    stun: 0,
    choked: 0,
    attack: 0,
    attackAge: 0,
    windup: 0,
    target: null,
    phase: 0,
    damage: (giant ? 34 : hero ? 18 : 11) * difficulty,
    fireClock: 1 + index * 0.18,
  });
}
function nextWave(s) {
  s.wave++;
  s.clock = 2;
  s.stage = 'countdown';
  s.enemies = [];
  s.bolts = [];
  s.hazards = [];
  s.nav.reset();
  const rosters = {
    troops: [
      'droid',
      'security',
      'heavy',
      'commando',
      'clone-trooper',
      'clone-heavy',
      'magna',
      'clone-marksman',
    ],
    heroes: Object.keys(onlinePowers),
    kaijus: ['rancor', 'wampa', 'gundark'],
  };
  s.queue = arenaWave(
    s.wave,
    rosters,
    s.random,
    s.config.difficulty === 'normal' ? 'medium' : s.config.difficulty
  ).members;
  const firstGiant = onlineFirstKaijuWave(s.config.difficulty);
  if (s.wave === firstGiant) s.queue = s.queue.filter((m) => m.type === 'kaiju');
  s.spawnClock = 0;
}
function updateEnemy(s, e, dt) {
  if (!alive(e)) return;
  e.stun = Math.max(0, e.stun - dt);
  e.choked = Math.max(0, e.choked - dt);
  e.attack = Math.max(0, e.attack - dt);
  if (e.stun > 0) return;
  const candidates = [
      ...s.players,
      ...s.companions,
      ...s.players.filter((p) => p.decoy).map((p) => ({ id: 'decoy-' + p.id, ...p.decoy, hp: 1 })),
    ]
      .filter(alive)
      .sort((a, b) => distance(e, a) - distance(e, b)),
    t = candidates[0];
  if (!t) return;
  const d = distance(e, t);
  e.yaw = Math.atan2(-(t.x - e.x), -(t.z - e.z));
  if (e.windup > 0) {
    e.windup -= dt;
    e.attackAge += dt;
    if (e.windup <= 0) {
      if (e.type === 'kaiju') {
        s.hazards.push({
          id: ++s.entityId,
          type: 'wave',
          owner: e.id,
          x: e.x,
          z: e.z,
          radius: 0,
          age: 0,
          duration: 1.5,
          clock: 0,
          damage: e.damage,
          hit: [],
          color: '#ffbb6d',
        });
        emit(s, 'slam', e, { radius: 14 });
      } else if (e.type === 'hero' && onlineProfile(e.hero).saber) {
        if (distance(e, t) < 4 && clearOnline(e, t, s.solids)) hurtOnline(s, t, e.damage * 1.7, e);
      } else shoot(s, e, { damage: e.damage, target: t, color: '#ff796d', speed: 38 });
      e.attack = 0.7;
      e.fireClock = e.type === 'kaiju' ? 4 : 1.25;
    }
    return;
  }
  e.fireClock -= dt;
  if (e.type === 'kaiju') {
    e.phase = Math.min(2, Math.floor((1 - e.hp / e.maxHp) * 3));
    if (d > 7) s.nav.step(e, t, 2.5 + e.phase * 0.6, dt);
    if (e.fireClock <= 0 && d < 18) {
      e.windup = 1.3 - e.phase * 0.12;
      e.attackAge = 0;
      emit(s, 'warning', e, { radius: 14 });
    }
    for (const p of candidates)
      if (distance(e, p) < 2.4 && p.y < 4) hurtOnline(s, p, 4 * dt, e, true);
  } else {
    const melee = (e.type === 'hero' && onlineProfile(e.hero).saber) || e.kind === 'magna',
      desired = melee ? 2.6 : 17;
    if (d > desired || !clearOnline(e, t, s.solids)) s.nav.step(e, t, melee ? 6 : 3.7, dt);
    else if (d < 9 && !melee) {
      const dx = e.x - t.x,
        dz = e.z - t.z;
      moveOnline(e, (dx / Math.max(d, 1)) * 2 * dt, (dz / Math.max(d, 1)) * 2 * dt, s.solids);
    }
    if (e.fireClock <= 0 && d < (melee ? 3.8 : 42) && clearOnline(e, t, s.solids)) {
      e.windup = melee ? 0.4 : 0.65;
      e.attackAge = 0;
      emit(s, 'warning', e, { radius: melee ? 4 : 1 });
    }
  }
}
function updateBolts(s, dt) {
  for (const b of s.bolts) {
    const a = { x: b.x, y: b.y, z: b.z },
      end = { x: b.x + b.vx * dt, y: b.y + b.vy * dt, z: b.z + b.vz * dt };
    let first = 1,
      hit = null;
    for (const wall of s.solids) {
      const t = segmentBox(a, end, wall, b.radius);
      if (t !== null && t <= first) {
        first = t;
        hit = 'wall';
      }
    }
    const owner = [...s.players, ...s.enemies].find((p) => p.id === b.owner),
      pool =
        b.team === 'enemy'
          ? [...s.players, ...s.companions]
          : s.config.mode === 'duel'
            ? [...s.players, ...s.companions].filter((p) => p.id !== b.owner && p.owner !== b.owner)
            : s.enemies;
    for (const t of pool.filter(alive)) {
      const u = sweepUnit(a, end, t, b.radius);
      if (u !== null && u < first) {
        first = u;
        hit = t;
      }
    }
    Object.assign(b, {
      x: a.x + (end.x - a.x) * first,
      y: a.y + (end.y - a.y) * first,
      z: a.z + (end.z - a.z) * first,
    });
    b.life -= dt;
    if (hit) {
      b.life = 0;
      if (typeof hit === 'object') {
        const automatic = hit.soresu > 0 && !hit.input?.revive;
        const blocked = automatic || (hit.guard && withinSaberGuard(hit.yaw, hit, a));
        hurtOnline(s, hit, b.damage, owner || a, false, true, a);
        if (blocked && owner && onlineProfile(hit.hero).canGuard)
          shoot(s, hit, {
            damage: b.damage,
            speed: 72,
            color: onlineProfile(hit.hero).color,
            target: automatic ? owner : null,
          });
      }
      if (b.kind === 'rocket' && owner) blast(s, owner, b.x, b.z, 4, b.damage * 0.45);
      else emit(s, 'impact', b, { color: b.color });
    }
  }
  s.bolts = s.bolts.filter((b) => b.life > 0);
}
function updateHazards(s, dt) {
  for (const h of s.hazards) {
    const old = h.age;
    h.age += dt;
    const owner = [...s.players, ...s.enemies].find((p) => p.id === h.owner);
    if (!owner) continue;
    if (h.type === 'grenade' && old < 1.1 && h.age >= 1.1)
      blast(s, owner, h.x, h.z, h.radius, s.config.mode === 'duel' ? 42 : 100);
    if (h.type === 'gas') {
      h.clock -= dt;
      if (h.clock <= 0) {
        h.clock = 0.5;
        blast(s, owner, h.x, h.z, h.radius, s.config.mode === 'duel' ? 6 : 12, h.color);
      }
    }
    if (h.type === 'wave') {
      const before = h.radius;
      h.radius = h.age * 12;
      for (const p of s.players.filter(alive))
        if (
          !h.hit.includes(p.id) &&
          distance(h, p) >= before - 0.7 &&
          distance(h, p) <= h.radius + 0.7 &&
          p.y < 1.2 &&
          clearOnline(h, p, s.solids)
        ) {
          h.hit.push(p.id);
          hurtOnline(s, p, h.damage, owner, true);
        }
    }
  }
  s.hazards = s.hazards.filter((h) => h.age < h.duration);
}
function revives(s, dt) {
  for (const t of s.players.filter((p) => p.down)) {
    const helper = s.players.find(
      (p) =>
        p !== t &&
        alive(p) &&
        s.time - p.lastInput < 0.3 &&
        p.input.revive &&
        Math.abs(p.vy) < 0.1 &&
        p.jumps === 0 &&
        Math.abs(p.y - t.y) < 2.2 &&
        distance(p, t) < 3.2 &&
        clearOnline(p, t, s.solids) &&
        s.time - p.lastHurt > 0.3
    );
    if (!helper) {
      t.reviveProgress = 0;
      continue;
    }
    t.reviveProgress += dt / (3 - 0.3 * (helper.perks.medic || 0));
    if (t.reviveProgress >= 1) {
      t.down = false;
      t.bleedout = 0;
      t.hp = t.maxHp * 0.4;
      t.reviveProgress = 0;
      t.dodge = 1;
      emit(s, 'revive', t, { color: '#8ef2bd' });
    }
  }
}
export function chooseOnlinePerk(s, id, perk) {
  const p = s.players.find((p) => p.id === id),
    def = onlinePerks.find((x) => x.id === perk);
  if (
    s.stage !== 'upgrade' ||
    !p ||
    p.choice ||
    !p.offers.includes(perk) ||
    !def ||
    (p.perks[perk] || 0) >= def.cap
  )
    return false;
  p.choice = perk;
  p.perks[perk] = (p.perks[perk] || 0) + 1;
  if (perk === 'supplies') {
    p.hp = Math.min(p.maxHp, p.hp + 30);
    p.energy = 100;
    p.ammo = onlineProfile(p.hero).ammo;
    p.reload = 0;
  }
  if (perk === 'health') {
    p.maxHp += 20;
    p.hp = Math.min(p.maxHp, p.hp + 35);
  }
  return true;
}
function end(s, winner, reason) {
  s.stage = 'ended';
  s.winner = winner;
  s.reason = reason;
  clearOnlineInputs(s);
  emit(s, 'result', null, { winner, reason });
}
export function stepOnlineMatch(s, dt) {
  if (s.config.mode === 'starfighter') return stepOnlineFlight(s, dt);
  if (s.stage === 'ended') return;
  dt = clamp(dt, 0, 0.05);
  s.time += dt;
  if (s.stage === 'countdown') {
    s.clock -= dt;
    if (s.clock <= 0) {
      if (s.config.mode === 'coop' && s.wave === 0) {
        nextWave(s);
        s.clock = 0;
      }
      s.stage = 'combat';
    }
    return;
  }
  if (s.stage === 'round') {
    s.clock -= dt;
    if (s.clock <= 0) {
      for (let i = 0; i < s.players.length; i++) {
        const p = s.players[i],
          stats = newVitals(p.hero, i);
        const oldSeq = p.input.seq,
          oldActions = { ...p.actions };
        Object.assign(p, stats);
        p.input.seq = oldSeq;
        p.actions = oldActions;
        p.x = 0;
        p.z = i ? -16 : 18;
        p.yaw = i ? Math.PI : 0;
        Object.assign(p, onlineSpawnPoint(s.solids, p));
      }
      s.companions = [];
      for (const p of s.players) ensureCompanions(s, p);
      s.bolts = [];
      s.hazards = [];
      s.round++;
      s.stage = 'countdown';
      s.clock = 3;
    }
    return;
  }
  if (s.stage === 'upgrade') {
    s.clock -= dt;
    if (s.clock <= 0)
      for (const p of s.players) if (!p.choice) chooseOnlinePerk(s, p.id, p.offers[0]);
    if (s.players.every((p) => p.choice)) nextWave(s);
    return;
  }
  for (const p of s.players) updatePlayer(s, p, dt);
  for (const p of s.players) {
    ensureCompanions(s, p);
    const points = onlineSupportPoints(p, s.solids);
    s.companions
      .filter((c) => c.owner === p.id)
      .forEach((c, i) => {
        if (!alive(c)) return;
        c.attack = Math.max(0, c.attack - dt);
        c.yaw = p.yaw;
        if (alive(p) && !p.input.revive) {
          const goal = points[i],
            d = distance(c, goal);
          if (d > 0.2) {
            const amount = Math.min(d, 9 * dt);
            moveOnline(c, ((goal.x - c.x) / d) * amount, ((goal.z - c.z) / d) * amount, s.solids);
          }
          c.y = p.y;
        }
      });
  }
  if (s.config.mode === 'coop') {
    s.spawnClock -= dt;
    if (s.queue.length && s.spawnClock <= 0) {
      spawnEnemy(s, s.queue.shift(), s.entityId % 16);
      s.spawnClock = 0.8;
    }
    for (const e of s.enemies) updateEnemy(s, e, dt);
  }
  updateBolts(s, dt);
  updateHazards(s, dt);
  if (s.config.mode === 'duel') {
    const standing = s.players.filter(alive);
    if (standing.length < 2) {
      if (standing.length === 1) standing[0].score++;
      const winner = standing[0];
      if (winner?.score >= 2) end(s, winner.id, 'Duel won');
      else {
        s.stage = 'round';
        s.clock = 3;
        clearOnlineInputs(s);
      }
    }
  } else {
    revives(s, dt);
    if (!s.players.some(alive)) {
      end(s, null, 'Both teammates are down');
      return;
    }
    if (!s.queue.length && s.enemies.every((e) => !alive(e))) {
      s.stage = 'upgrade';
      s.cleared = s.wave;
      s.clock = 45;
      s.bolts = [];
      s.hazards = [];
      for (const p of s.players) {
        p.dead = p.down = false;
        p.bleedout = 0;
        p.hp = Math.min(p.maxHp, Math.max(p.hp, p.maxHp * 0.4) + 18);
        p.energy = 100;
        p.ammo = onlineProfile(p.hero).ammo;
        p.reload = 0;
        p.choice = null;
        const available = onlinePerks.filter((x) => (p.perks[x.id] || 0) < x.cap);
        const bag = [...available];
        p.offers = [];
        while (p.offers.length < 3 && bag.length) {
          const i = Math.floor(s.random() * bag.length);
          p.offers.push(bag.splice(i, 1)[0].id);
        }
        if (!p.offers.length) {
          p.offers = ['supplies'];
        }
      }
      emit(s, 'wave-clear');
    }
  }
}
export function onlineSnapshot(s) {
  const publicUnit = (p) =>
    Object.fromEntries(
      Object.entries(p).filter(([k]) => !['input', 'actions', 'lastInput', 'swing'].includes(k))
    );
  return {
    config: s.config,
    capitals: s.capitals || [],
    time: s.time,
    stage: s.stage,
    clock: s.clock,
    wave: s.wave,
    cleared: s.cleared,
    round: s.round,
    winner: s.winner,
    reason: s.reason,
    players: s.players.map(publicUnit),
    enemies: s.enemies.map(publicUnit),
    companions: s.companions.map(publicUnit),
    bolts: s.bolts,
    hazards: s.hazards,
    events: s.events.filter((e) => s.time - e.t < 1.2),
    queued: s.queue.length,
  };
}
