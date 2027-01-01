import { passiveHealing } from '../../characters/runtime/hero-recovery.js';
import {
  strideScale,
  hasContinuousPrimary,
  primaryChannelActive,
  secondJumpPresentation,
} from '../../characters/runtime/hero-runtime.js';
import {
  bladeDuelChance,
  createBladeDuel,
  bladeDuelEligible,
  bladeDuelAction,
  stepBladeDuel,
  bladeDuelDamage,
  publicBladeDuel,
} from '../../combat/blade-duel-rules.js';
import { baseEnemyHealth } from '../../combat/base-enemy-rules.js';
import { chooseArenaArrival } from '../arena/arena-arrivals.js';
import { createBossArenaSimulation } from '../boss-battle/boss-arena-rules.js';
import { planets } from '../../world/catalog/planet-catalog.js';
import { stepSharedEnemy } from './online-enemy-controller.js';
import { findDuelSpawn } from '../../combat/duel-spawn.js';
import { createLayout } from '../../world/layouts/level-layouts.js';
import { createBossMatch } from '../boss-battle/boss-battle-rules.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { stepOnlineCreature } from './online-creatures.js';
import { createArenaAttackSchedule } from '../arena/survival-arena-attacks.js';
import {
  arenaRosters,
  arenaWavePlan,
  arenaHeroFamily,
  arenaPerkAllowed,
} from '../arena/arena-shared-content.js';
import {
  arenaBonuses,
  arenaOffers,
  firstRewardWave,
  rewardAfterPick,
  extraWaveShield,
} from '../arena/survival-arena-rules.js';
import { enemyVariants } from '../../combat/enemy-catalog.js';
import { kaijus } from '../kaiju/kaiju-content.js';
import { arenaKaijuHealth } from '../arena/arena-kaiju-rules.js';
import { jetpackFlight } from '../../characters/runtime/jetpack-flight.js';
import { createOnlineFlight, stepOnlineFlight } from './online-flight-simulation.js';
import { castOnlineSignature, stepOnlineSignature } from './online-abilities.js';
import { withinSaberGuard } from '../../characters/runtime/hero-guard.js';
import {
  onlineProfile,
  onlinePowers,
  onlineSupportPoints,
  onlinePerks,
  onlineConfig,
  onlineSolids,
  onlineSpawnPoint,
  onlineFloorAt,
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
      rewards: { regular: firstRewardWave, next: firstRewardWave },
      ...newVitals(p.hero, i, config),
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
    bladeDuel: null,
    bladeDuelSerial: 0,
    nextBladeDuel: 0,
    queue: [],
    arrivals: [],
    arrivalHistory: [],
    spawnClock: 0,
    nav: null,
    giantSchedule: createArenaAttackSchedule(),
    solids: onlineSolids(config.map, config.mode),
  };
  placeGroundPlayers(s);
  if (s.config.mode === 'duel') {
    s.duelEnvironment = createBossArenaSimulation(
      planets.find((p) => p.id === s.config.map) || planets[0],
      s.config.arena
    );
    s.duelMatch = createBossMatch(s.config.rounds);
    s.duelMatch.start();
  }
  s.nav = createOnlineNavigation(s.solids);
  for (const p of s.players) Object.assign(p, onlineSpawnPoint(s.solids, p));
  for (const p of s.players) ensureCompanions(s, p);
  return s;
}
function placeGroundPlayers(s) {
  const level =
    s.config.mode === 'duel' ? createLayout(s.config.map) : createSurvivalArenaLayout(s.config.map);
  for (const [i, p] of s.players.entries()) {
    const start = s.config.mode === 'duel' ? level.duelSpawns?.[i] : null;
    p.x = start?.[0] ?? level.spawn[0] + (i ? 1.5 : -1.5);
    p.z = start?.[1] ?? level.spawn[1];
    Object.assign(p, onlineSpawnPoint(s.solids, p));
  }
  if (s.config.mode === 'duel') {
    const [x, z] =
      level.duelSpawns?.[1] ||
      findDuelSpawn(
        s.players[0],
        level.heading || 0,
        (x, z, m) => onlineFloorAt(s.solids, x, z, m),
        (x, z, r) => solidAt(s.solids, x, z, r),
        (point) => clearOnline(s.players[0], point, s.solids)
      );
    Object.assign(s.players[1], { x, z });
    for (const p of s.players) {
      const other = s.players.find((t) => t !== p);
      p.yaw = Math.atan2(-(other.x - p.x), -(other.z - p.z));
    }
  }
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
function newVitals(hero, i, config = {}) {
  const p = onlineProfile(hero, config.mode, config.difficulty);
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
  if (s.bladeDuel) return false;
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
  incoming = source,
  primary = false,
  finisher = false
) {
  if (s.bladeDuel && !finisher) return false;
  if (primary && startOnlineBladeDuel(s, source, t)) return false;
  if (!finisher && source && s.players.includes(source) && !s.players.includes(t)) {
    const b = arenaBonuses(source.perks);
    damage *=
      b.damage *
      ((source.riposteUntil || 0) > s.time ? 1 + b.riposte : 1) *
      (s.time - (s.waveStarted || 0) < 6 ? 1 + b.opening : 1) *
      (t.hp / t.maxHp < 0.25 ? 1 + b.execution : 1);
  }
  if (!alive(t) || s.stage !== 'combat' || (!finisher && t.dodge > 0)) return false;
  if (
    !finisher &&
    ((t.soresu > 0 && !t.input?.revive) ||
      (projectile && t.guard && !unguardable && withinSaberGuard(t.yaw, t, incoming)))
  ) {
    t.energy = Math.max(0, t.energy - (t.soresu > 0 ? 0 : 10 * arenaBonuses(t.perks || {}).guard));
    if ((t.guardAge || 0) < 0.25) t.riposteUntil = s.time + 3;
    emit(s, 'block', t);
    return false;
  }
  if (!finisher && t.guard && !unguardable) {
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
  if (!finisher && t.signature && !t.input?.revive) {
    damage *= t.signature.mitigation ?? 1;
  }
  if (t.signature?.kind === 'regrow') t.signature = null;
  const bonuses = arenaBonuses(t.perks || {});
  if (!finisher && t.shield > 0) {
    const shield = Math.min(t.shield, damage);
    t.shield -= shield;
    damage -= shield;
  }
  if (!finisher)
    damage *=
      bonuses.incoming *
      (s.config.mode === 'coop' && s.players.includes(t) ? s.plan?.damage || 1 : 1);
  if (!finisher && bonuses.laststand && !t.safeguardUsed && t.hp > 1 && damage >= t.hp) {
    t.safeguardUsed = true;
    damage = t.hp - 1;
  }
  const before = t.hp;
  t.hp = Math.max(0, t.hp - damage);
  t.lastHurt = s.time;
  if (source && s.players.includes(source)) t.lastAttacker = source.id;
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
      if (source?.kills !== undefined) {
        source.kills++;
        if (s.players.includes(source)) {
          const b = arenaBonuses(source.perks);
          source.energy = Math.min(100, source.energy + b.siphon);
          source.hp = Math.min(source.maxHp, source.hp + b.vitality);
          source.waveKills = (source.waveKills || 0) + 1;
          if (b.killreload && source.waveKills % 3 === 0) {
            source.ammo = onlineProfile(source.hero).ammo;
            source.reload = 0;
          }
        }
      }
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
    primary = false,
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
    primary,
    damage: damage ?? 21,
    radius,
    color,
    life: 2,
    kind,
  };
  s.bolts.push(b);
  emit(s, kind === 'rocket' ? 'rocket' : 'shot', p, { color, weapon: p.hero || p.kind });
  return b;
}
function sweepUnit(a, b, t, radius) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    len = dx * dx + dy * dy + dz * dz;
  if (!len) return null;
  let best = null;
  for (const h of t.radius > 2
    ? [1.5, (t.height || 8) * 0.4, (t.height || 8) * 0.75]
    : [0.5, 1.2, 1.9]) {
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
  const scale =
    onlineProfile(p.hero, s.config.mode, s.config.difficulty).damage /
    (heroes[p.hero].damage || 40);
  return {
    targets: (range, cone) => validTargets(s, p, range, cone),
    hit: (t, n, u) => hurtOnline(s, t, n * scale, p, u),
    emit: (type, owner, data) => emit(s, type, owner, data),
    distance,
    forward: () => forward(p),
    clear: (a, b) => clearOnline(a, b, s.solids),
    move: (t, x, z) => moveOnline(t, x, z, s.solids, t.radius || 0.65),
    blast: (point, r, n) => blast(s, p, point.x, point.z, r, n * scale),
  };
}
function power(s, p) {
  const profile = onlineProfile(p.hero),
    a = {
      ...profile.power,
      damage:
        ((profile.power.damage || 0) *
          onlineProfile(p.hero, s.config.mode, s.config.difficulty).damage) /
        (heroes[p.hero].damage || 40),
      cost: profile.power.cost * arenaBonuses(p.perks).cost,
      cooldown: profile.power.cooldown * arenaBonuses(p.perks).cooldown,
    };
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
    for (const t of validTargets(s, p, 4, -1)) hurtOnline(s, t, a.damage || 70, p);
    emit(s, 'dash', p, { color: profile.color });
  } else if (a.type === 'pull' || a.type === 'push') {
    for (const t of selected.slice(0, 3)) {
      const dx = p.x - t.x,
        dz = p.z - t.z,
        d = Math.max(0.1, Math.hypot(dx, dz)),
        amount = a.type === 'pull' ? Math.min(6, Math.max(0, d - 2.5)) : -5;
      moveOnline(t, (dx / d) * amount, (dz / d) * amount, s.solids, t.radius || 0.65);
      t.stun = a.stun || 0.9;
      hurtOnline(s, t, a.damage || 35, p);
    }
  } else if (a.type === 'choke') {
    target.choked = a.duration || 1.5;
    target.stun = target.choked;
    hurtOnline(s, target, a.damage || 95, p, true);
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
      hurtOnline(s, t, a.damage || 90, p);
      from = t;
    }
  } else if (a.type === 'lightning') {
    for (const t of selected.slice(0, 3)) {
      emit(s, 'beam', p, { tx: t.x, ty: t.y + 1.5, tz: t.z, color: '#ffee65' });
      hurtOnline(s, t, a.damage || 95, p);
      t.stun = a.stun || 0.7;
    }
  } else if (a.type === 'throw') {
    shoot(s, p, {
      damage: a.damage || 100,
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
      duration: a.type === 'gas' ? a.duration || 6 : a.delay || 0.85,
      delay: a.delay || 0.85,
      damage: a.damage || 100,
      stun: a.stun || 0,
      radius: a.radius || 5,
      clock: 0,
      color: a.type === 'gas' ? '#8be27c' : '#ffb252',
    });
  } else if (a.type === 'rocket') {
    shoot(s, p, {
      damage: a.damage || 105,
      speed: 35,
      radius: 0.35,
      color: '#ffb453',
      kind: 'rocket',
      target,
    });
  } else if (a.type === 'support') {
    p.support = 5 + arenaBonuses(p.perks).supportTime;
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
function finishFall(s, p) {
  if (p.dead) return;
  if (p.y < (s.solids.killHeight ?? -13)) {
    p.hp = 0;
    p.dead = true;
    p.down = false;
    p.soresu = p.dodge = p.bleedout = 0;
    p.channel = p.jetting = p.guard = false;
    p.signature = null;
    emit(s, 'defeat', p);
  }
}
function updatePlayer(s, p, dt) {
  const profile = onlineProfile(p.hero, s.config.mode, s.config.difficulty),
    build = arenaBonuses(p.perks);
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
    finishFall(s, p);
    return;
  }
  if (p.dead) {
    fallOnline(p, dt, s.solids);
    return;
  }
  const melee = profile.saber && !p.blasterMode;
  p.channel = primaryChannelActive(p.hero, {
    fire: input.fire,
    guard: input.guard,
    working: input.revive,
    energy: p.energy,
    stunned: p.stun > 0,
  });
  p.aiming = !profile.canGuard && !melee && input.guard;
  const wasGuarding = p.guard;
  p.guard = profile.canGuard && !p.blasterMode && input.guard && !input.revive && p.stun <= 0;
  p.guardAge = p.guard ? (wasGuarding ? (p.guardAge || 0) + dt : 0) : 99;
  p.energy = Math.min(100, p.energy + dt * (p.guard ? 1 : 5 + build.recharge));
  p.hp = passiveHealing(p.hero, p.hp, p.maxHp, s.time - p.lastHurt, dt);
  if (p.reload > 0) {
    p.reload -= dt;
    if (p.reload <= 0) {
      p.ammo = profile.ammo;
      p.steadyReady = true;
    }
  }
  const working = input.revive;
  if (working) p.swing = null;
  if (!working && p.stun <= 0) {
    for (const key of ['jump', 'dodge', 'ability', 'reload'])
      if (input[key] > p.actions[key]) {
        p.actions[key] = input[key];
        if (key === 'reload' && profile.ammo && p.ammo < profile.ammo && p.reload <= 0)
          p.reload = 1.65 * build.reload;
        if (key === 'jump' && jumpOnline(p)) {
          p.jumpSerial++;
          if (p.jumps === 2) {
            const pose = secondJumpPresentation(p.hero, { x: input.x, z: input.z, yaw: p.yaw });
            p.flipElapsed = pose.elapsed;
            p.flipAxis = pose.axis;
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
    if (p.hero === 'talzin' && input.guard && p.attack <= 0 && p.energy >= 1.5) {
      p.energy -= 1.5;
      p.attack = 0.25;
      for (const t of validTargets(s, p, 14, 0.55)) {
        hurtOnline(s, t, 5, p);
        emit(s, 'beam', p, { tx: t.x, ty: t.y + 1.3, tz: t.z, color: '#67ef8a' });
      }
      emit(s, 'lightning', p, { color: '#67ef8a' });
    }
    const speed =
      profile.speed *
      build.speed *
      (p.signature?.speed || 1) *
      (p.guard ? 0.55 : p.aiming ? 0.7 : 1) *
      (p.dodge > 0 ? 2 : strideScale(input.x, input.z, p.yaw));
    moveOnline(p, input.x * speed * dt, input.z * speed * dt, s.solids);
    if (input.fire && !p.guard && p.attack <= 0 && p.reload <= 0) {
      p.attack =
        (p.aiming &&
        !heroes[p.hero].fireInterval &&
        !['ichor', 'lightning'].includes(profile.weapon)
          ? 0.16
          : profile.cadence) * build.haste;
      p.attackDuration = p.attack;
      const damage =
        profile.damage *
        (p.signature?.boost || 1) *
        (p.aiming && p.steadyReady ? 1 + build.steady : 1);
      p.steadyReady = false;
      p.attackChain = ((p.attackChain || 0) % 3) + 1;
      if (melee) {
        p.swing = { contact: profile.cadence * 0.6, damage };
        emit(s, 'swing', p, { color: profile.color });
      } else if (profile.weapon === 'ichor' && p.energy >= 4) {
        p.energy -= 4;
        shoot(s, p, { damage, speed: 37, radius: 0.2, color: profile.color, kind: 'ichor' });
      } else if (profile.weapon === 'lightning' && p.energy >= 2) {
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
          hurtOnline(s, t, damage, p, false, false, p, true);
          p.lightningTo = { x: t.x, y: t.y + 1.3, z: t.z };
          if (!hasContinuousPrimary(p.hero))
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
          shoot(s, p, {
            origin: c,
            target: aim,
            damage: 8 * build.supportDamage,
            color: profile.color,
          });
        }
        shoot(s, p, { damage, speed: 95, color: profile.color, primary: true });
        if (!p.ammo) p.reload = 1.65 * build.reload;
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
        if (Math.abs(p.y - t.y) < 3 + (t.radius || 0))
          hurtOnline(s, t, p.swing.damage, p, false, false, p, true);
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
          damage: 18 * build.supportDamage,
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
  finishFall(s, p);
  if (!p.jumps) p.flipElapsed = null;
}
function spawnEnemy(s, member, index, planned = null) {
  const giant = member.type === 'kaiju',
    hero = member.type === 'hero';
  const radius = giant ? kaijus.find((b) => b.id === member.id)?.bodyRadius || 3.1 : 0.65;
  const points = createSurvivalArenaLayout(s.config.map).encounters;
  const preferred = Array.from(
    { length: points.length },
    (_, i) => points[(index + i) % points.length]
  ).find(([x, z]) => !solidAt(s.solids, x, z, radius)) || [
    Math.sin(index * 2.4) * 28,
    Math.cos(index * 2.4) * 28,
  ];
  const spot = planned || onlineSpawnPoint(s.solids, { x: preferred[0], z: preferred[1] }, radius),
    p = [spot.x, spot.z];
  const difficulty = { easy: 0.7, normal: 1, hard: 1.3, nightmare: 1.6 }[s.config.difficulty];
  const beast = giant ? kaijus.find((b) => b.id === member.id) : null,
    variant = enemyVariants[member.id];
  const health =
    (giant
      ? arenaKaijuHealth(beast)
      : hero
        ? ((heroes[member.id].health || 100) * 3.5 + 120) * 0.75
        : variant?.hp || baseEnemyHealth(member.id)) * (s.plan?.health || 1);
  s.enemies.push({
    id: 'e' + ++s.entityId,
    hero: hero ? member.id : null,
    kind: member.id,
    type: member.type,
    name: giant ? beast.name : hero ? onlineProfile(member.id).name : variant?.name || member.id,
    x: p[0],
    z: p[1],
    y: 0,
    yaw: 0,
    pitch: 0,
    hp: health,
    maxHp: health,
    arrival: { x: p[0], z: p[1] },
    height: beast?.height || (member.id === 'geonosian' ? 1.55 : 2),
    radius: giant ? beast.bodyRadius : member.id === 'geonosian' ? 0.47 : 0.65,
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
  s.clock = 3;
  s.stage = 'countdown';
  s.enemies = [];
  s.bolts = [];
  s.hazards = [];
  s.nav.reset();
  s.giantSchedule.reset();
  s.waveStarted = s.time + 3;
  for (const p of s.players) {
    p.shield = arenaBonuses(p.perks).shield + extraWaveShield(p.choice);
    p.choice = null;
    p.offers = [];
    p.safeguardUsed = false;
    p.waveKills = 0;
  }
  s.plan = arenaWavePlan(
    s.wave,
    s.config.difficulty === 'normal' ? 'medium' : s.config.difficulty,
    s.config.modifier,
    s.random
  );
  s.queue = [...s.plan.members];
  s.arrivals = [];
  s.spawnClock = 0;
}
function updateEnemy(s, e, dt) {
  if (!alive(e)) return;
  if (e.supportLife !== undefined) e.supportLife -= dt;
  if (
    e.supportLife <= 0 ||
    (e.deltaOwner && !s.enemies.some((x) => x.id === e.deltaOwner && alive(x)))
  ) {
    e.dead = true;
    if (e.npc) e.npc.dead = true;
    return;
  }
  if (
    e.type !== 'kaiju' &&
    onlineFloorAt(s.solids, e.x, e.z) === null &&
    !(e.npc?.jetting && e.npc.duelBuff > 0)
  ) {
    e.vy = (e.vy || 0) - 19 * dt;
    e.y += e.vy * dt;
    if (e.y < (s.solids.killHeight ?? -13)) {
      e.soresu = e.dodge = e.shield = 0;
      e.signature = null;
      hurtOnline(s, e, e.hp + 1, s.players.find((p) => p.id === e.lastAttacker) || e, true);
    }
    return;
  }
  if (e.type === 'kaiju')
    return stepOnlineCreature(
      s,
      e,
      dt,
      [...s.players, ...s.companions],
      (t, n, source, unguardable) => hurtOnline(s, t, n, source, unguardable)
    );
  e.stun = Math.max(0, e.stun - dt);
  e.choked = Math.max(0, e.choked - dt);
  return stepSharedEnemy(s, e, dt, {
    shoot: (owner, options) => shoot(s, owner, options),
    clear: (a, b) => clearOnline(a, b, s.solids),
    move: (p, x, z) => {
      const before = { x: p.x, z: p.z };
      moveOnline(p, x, z, s.solids, p.radius || 0.65);
      if (onlineFloorAt(s.solids, p.x, p.z, p.radius || 0.65) === null) Object.assign(p, before);
    },
    navigate: (e, p, speed, dt) => s.nav.step(e, p, speed, dt),
    hurt: (target, n, owner, unguardable, projectile = false) =>
      hurtOnline(s, target, n, owner, unguardable, projectile, owner, !unguardable && !projectile),
    emit: (type, owner, data) => emit(s, type, owner, data),
    spawn: (kind, point) => {
      const count = s.enemies.length;
      if (count >= 32) return null;
      spawnEnemy(s, { type: 'troop', id: kind }, count);
      const e = s.enemies.at(-1);
      Object.assign(e, onlineSpawnPoint(s.solids, point));
      e.bossSupport = true;
      return e;
    },
  });
}

function updateBolts(s, dt) {
  for (const b of s.bolts) {
    if (s.bladeDuel) break;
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
        hurtOnline(s, hit, b.damage, owner || a, !!b.unblockable, true, a, !!b.primary);
        if (blocked && owner && b.deflectable !== false && onlineProfile(hit.hero).canGuard)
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
    if (h.type === 'grenade' && old < (h.delay || 1.1) && h.age >= (h.delay || 1.1)) {
      blast(s, owner, h.x, h.z, h.radius, h.damage || 100);
      if (h.stun)
        for (const t of targets(s, owner))
          if (distance(h, t) < h.radius + (t.radius || 0) && clearOnline(h, t, s.solids))
            t.stun = Math.max(t.stun || 0, h.stun);
    }
    if (h.type === 'gas') {
      h.clock -= dt;
      if (h.clock <= 0) {
        h.clock = 0.5;
        blast(s, owner, h.x, h.z, h.radius, 12, h.color);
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
  p.rewards = rewardAfterPick(s.wave, p.rewards.regular, p.perks, perk);
  if (perk === 'lifeline') {
    p.hp = p.maxHp;
    p.energy = 100;
    p.cooldown = 0;
  }
  if (perk === 'supplies') {
    p.hp = Math.min(p.maxHp, p.hp + 18);
    p.energy = Math.min(100, p.energy + 25);
    p.ammo = onlineProfile(p.hero).ammo;
    p.reload = 0;
  }
  if (perk === 'health') {
    p.maxHp += 30;
    p.hp = Math.min(p.maxHp, p.hp + 30);
  }
  const b = arenaBonuses(p.perks);
  for (const c of s.companions.filter((c) => c.owner === p.id)) {
    const prior = c.maxHp;
    c.maxHp = 18 + b.supportHealth;
    c.hp = Math.min(c.maxHp, c.hp + c.maxHp - prior);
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
function startOnlineBladeDuel(s, a, b) {
  const hero = (p) => p?.hero || enemyVariants[p?.kind]?.hero;
  if (
    !a ||
    !b ||
    a === b ||
    (s.config.mode === 'coop' && [a, b].every((p) => s.players.includes(p))) ||
    s.bladeDuel ||
    s.time < (s.nextBladeDuel || 0) ||
    s.stage !== 'combat' ||
    !alive(a) ||
    !alive(b) ||
    ![a, b].some((p) => s.players.includes(p)) ||
    ![a, b].every(
      (p) => bladeDuelEligible(hero(p)) && !p.input?.revive && Math.abs(p.vy || 0) < 0.1
    ) ||
    distance(a, b) > 4.2 ||
    Math.abs(a.y - b.y) > 0.7 ||
    s.random() >= bladeDuelChance ||
    !clearOnline(a, b, s.solids)
  )
    return false;
  s.bladeDuel = createBladeDuel({
    id: ++s.bladeDuelSerial,
    difficulty: s.config.difficulty,
    random: s.random,
    fighters: [a, b].map((p) => ({
      id: p.id,
      hero: hero(p),
      name: p.name || onlineProfile(hero(p)).name || hero(p),
      ai: !s.players.includes(p),
    })),
  });
  clearOnlineInputs(s);
  return true;
}
export function onlineBladeDuelAction(s, id, duelId, input) {
  if (!s.bladeDuel || s.bladeDuel.id !== duelId) return false;
  return bladeDuelAction(s.bladeDuel, id, input);
}
export function stepOnlineMatch(s, dt) {
  if (s.config.mode === 'starfighter') return stepOnlineFlight(s, dt);
  if (s.stage === 'ended') return;
  dt = clamp(dt, 0, 0.05);
  if (s.bladeDuel) {
    const d = s.bladeDuel;
    stepBladeDuel(d, dt);
    if (d.impact && !d.rewarded && d.winner !== null) {
      d.rewarded = true;
      const units = [...s.players, ...s.enemies];
      const winner = units.find((p) => p.id === d.fighters[d.winner].id);
      const loser = units.find((p) => p.id === d.fighters[1 - d.winner].id);
      if (winner && loser)
        hurtOnline(s, loser, bladeDuelDamage(loser.hp), winner, true, false, winner, false, true);
    }
    if (d.done) {
      s.bladeDuel = null;
      s.nextBladeDuel = s.time + 15;
      clearOnlineInputs(s);
    }
    return;
  }
  s.time += dt;
  if (s.stage === 'countdown') {
    if (s.config.mode === 'coop') for (const p of s.players) updatePlayer(s, p, dt);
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
          stats = newVitals(p.hero, i, s.config);
        const oldSeq = p.input.seq,
          oldActions = { ...p.actions };
        Object.assign(p, stats);
        p.input.seq = oldSeq;
        p.actions = oldActions;
      }
      placeGroundPlayers(s);
      s.companions = [];
      for (const p of s.players) ensureCompanions(s, p);
      s.bolts = [];
      s.hazards = [];
      s.round++;
      s.duelEnvironment?.reset();
      s.duelMatch?.start();
      s.stage = 'countdown';
      s.clock = 3;
    }
    return;
  }
  if (s.stage === 'upgrade') {
    if (s.players.every((p) => p.choice || !p.offers.length)) nextWave(s);
    return;
  }
  if (s.duelEnvironment) {
    const focus = s.players[s.duelEnvironment.sequence % 2];
    s.duelEnvironment.update(
      dt,
      focus,
      (x, z, m) => onlineFloorAt(s.solids, x, z, m),
      (zone, profile) => {
        for (const p of s.players)
          if (alive(p) && Math.hypot(p.x - zone.point.x, p.y, p.z - zone.point.z) < zone.radius)
            hurtOnline(
              s,
              p,
              profile.playerDamage,
              { x: zone.point.x, y: 0, z: zone.point.z },
              true
            );
      }
    );
  }
  for (const p of s.players) {
    updatePlayer(s, p, dt);
    if (s.bladeDuel) return;
  }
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
      const member = s.queue.shift(),
        radius =
          member.type === 'kaiju' ? kaijus.find((b) => b.id === member.id)?.bodyRadius || 3 : 0.65;
      const point =
        chooseArenaArrival(
          createSurvivalArenaLayout(s.config.map),
          s.players.filter(alive),
          [...s.enemies.filter(alive), ...s.arrivals.map((a) => a.point)],
          (p) =>
            !solidAt(s.solids, p.x, p.z, radius) &&
            onlineFloorAt(s.solids, p.x, p.z, radius) !== null,
          s.arrivalHistory
        ) || onlineSpawnPoint(s.solids, { x: 0, z: -30 }, radius);
      s.arrivals.push({ member, point, left: 2 });
      emit(
        s,
        'arrival',
        { ...point, id: 'arrival-' + s.entityId },
        { color: '#e9bc79', radius: 2 }
      );
      s.spawnClock = s.plan?.delay || 0.8;
    }
    for (const a of s.arrivals) a.left -= dt;
    for (const a of s.arrivals.filter((a) => a.left <= 0))
      spawnEnemy(s, a.member, s.entityId % 24, a.point);
    s.arrivals = s.arrivals.filter((a) => a.left > 0);
    s.giantSchedule.update(s.enemies, dt);
    for (const e of s.enemies) {
      updateEnemy(s, e, dt);
      if (s.bladeDuel) return;
    }
  }
  updateBolts(s, dt);
  if (s.bladeDuel) return;
  updateHazards(s, dt);
  if (s.config.mode === 'duel') {
    const standing = s.players.filter(alive);
    if (standing.length < 2) {
      if (standing.length === 1) {
        const result = s.duelMatch.finish(standing[0] === s.players[0], s.time);
        s.players.forEach((p, i) => (p.score = result.scores[i]));
      }
      const winner = standing[0];
      if (winner?.score >= Math.floor(s.config.rounds / 2) + 1) end(s, winner.id, 'Duel won');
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
    if (!s.queue.length && !s.arrivals.length && s.enemies.every((e) => !alive(e))) {
      s.stage = 'upgrade';
      s.cleared = s.wave;
      s.clock = 45;
      s.bolts = [];
      s.hazards = [];
      for (const p of s.players) {
        p.dead = p.down = false;
        p.bleedout = 0;
        p.hp = Math.min(
          p.maxHp,
          Math.max(p.hp, p.hp <= 0 ? p.maxHp * 0.4 : 0) + 18 + arenaBonuses(p.perks).between
        );
        p.energy = Math.min(100, p.energy + 25);
        p.choice = null;
        p.offers = [];
        if (s.wave < p.rewards.next) continue;
        p.offers = arenaOffers(
          p.perks,
          s.random,
          (perk) => arenaPerkAllowed(p.hero, perk),
          arenaHeroFamily(p.hero),
          s.wave < p.rewards.regular
        ).map((perk) => perk.id);
      }
      emit(s, 'wave-clear');
      if (s.players.every((p) => !p.offers.length)) nextWave(s);
    }
  }
}
export function onlineSnapshot(s) {
  const publicUnit = (p) =>
    Object.fromEntries(
      Object.entries(p).filter(
        ([k]) => !['input', 'actions', 'lastInput', 'swing', 'arenaGiant', 'npc'].includes(k)
      )
    );
  return {
    config: s.config,
    bladeDuel: publicBladeDuel(s.bladeDuel),
    duelZones: s.duelEnvironment?.zones || [],
    capitals: s.capitals || [],
    time: s.time,
    stage: s.stage,
    clock: s.clock,
    wave: s.wave,
    plan: s.plan,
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
    queued: s.queue.length + (s.arrivals?.length || 0),
    arrivals: s.arrivals || [],
  };
}
