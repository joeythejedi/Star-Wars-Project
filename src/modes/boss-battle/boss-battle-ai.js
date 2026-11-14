import { rivalTactic, rivalManoeuvre } from '../../combat/rival-tactics.js';
import { canSaberGuard } from '../../characters/hero-guard.js';
import { saberRhythm } from '../../combat/saber-rhythms.js';
import { beginRegrowth, stepRegrowth } from '../../combat/gen-dai-regrowth.js';
import { recoveryRate } from '../../characters/hero-balance.js';
import { passiveHealing } from '../../characters/hero-recovery.js';
import { setVizslaWeapon } from '../../characters/vizsla-weapons.js';
import { getBossDifficulty } from './boss-battle-difficulty.js';
import { isSaberHero } from './boss-battle-rules.js';
import { heroes } from '../../characters/hero-catalog.js';

// Simulator adaptations: signature names stay with their owners; every hostile effect is warned.
export const duelSignatures = {
  malgus: ['push', 10, 6],
  revan: ['push', 17, 3],
  bastila: ['focus', 14, 8],
  satele: ['push', 9, 4],
  hk47: ['precision', 50, 2],
  quigon: ['focus', 8, 7],
  wrecker: ['demolition', 22, 4],
  tech: ['ion-probe', 18, 2],
  barriss: ['triage', 2.5, 2.4],
  hunter: ['knife', 3.2, 2.3],
  fives: ['premonition', 24, 3],
  crosshair: ['precision', 60, 2.2],
  commandos: ['badbatch', 24, 5],
  durge: ['regrow', 8, 5],
  bokatan: ['salvo', 26, 4.5],
  anakin: ['pull', 18, 3.5],
  obiwan: ['soresu', 8, 2],
  ahsoka: ['dash', 14, 3],
  maul: ['saberthrow', 20, 3.8],
  dooku: ['lightning', 22, 3],
  sidious: ['spin', 8, 8],
  grievous: ['spin', 6, 5],
  rex: ['grenade', 24, 4],
  plo: ['lightning', 18, 3],
  padme: ['stungrenade', 24, 4],
  ventress: ['dash', 14, 3],
  savage: ['slam', 6, 5],
  plagueis: ['drain', 16, 4],
  jango: ['jet', 26, 4.5],
  cadbane: ['evade', 30, 3],
  tarfful: ['roar', 8, 6],
  vader: ['choke', 18, 3.5],
  yoda: ['heal', 10, 3],
  talzin: ['field', 24, 5],
  embo: ['hat', 22, 3],
  mace: ['shatter', 14, 3],
  aayla: ['feint', 12, 3],
  kit: ['push', 13, 7],
  kiadi: ['focus', 20, 4],
  luminara: ['ward', 8, 5],
  shaakti: ['heal', 8, 4],
  cody: ['salvo', 26, 3.5],
  aurra: ['precision', 40, 2.2],
  vizsla: ['weaponswap', 35, 0],
  trench: ['field', 18, 5],
  quinlan: ['decoy', 20, 3],
  gallia: ['crosswind', 11, 4],
  saesee: ['premonition', 20, 3],
  wolffe: ['designation', 24, 3],
  echo: ['badbatch', 24, 5],
  krell: ['slam', 6, 5],
  hondo: ['volley', 20, 3],
  bossk: ['pursuit', 24, 3],
  tambor: ['reserve', 20, 3],
  poggle: ['field', 20, 4],
};
export function findDuelSpawn(origin, heading, floorAt, blocked, clear = () => true) {
  const queue = [[origin.x, origin.z]],
    seen = new Set(['0,0']);
  const points = [];
  for (let i = 0; i < queue.length && i < 5000; i++) {
    const [x, z] = queue[i],
      d = Math.hypot(x - origin.x, z - origin.z);
    if (d >= 12 && d <= 23) points.push([x, z]);
    if (d > 26) continue;
    for (const [dx, dz] of [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ]) {
      const a = x + dx,
        b = z + dz,
        key = `${a - origin.x},${b - origin.z}`;
      if (seen.has(key) || a < -46 || a > 46 || b < -50 || b > 40) continue;
      seen.add(key);
      // Test the midpoint as well: a two-metre search step must not jump a thin wall or gap.
      if (
        floorAt(a, b, 0.8) === null ||
        floorAt(x + dx / 2, z + dz / 2, 0.8) === null ||
        blocked(a, b, 0.85) ||
        blocked(x + dx / 2, z + dz / 2, 0.85)
      )
        continue;
      queue.push([a, b]);
    }
  }
  points.sort((a, b) => score(b) - score(a));
  function score([x, z]) {
    return (
      (clear({ x, z }) ? 30 : 0) -
      Math.abs(Math.hypot(x - origin.x, z - origin.z) - 18) +
      ((x - origin.x) * -Math.sin(heading) + (z - origin.z) * -Math.cos(heading)) * 0.4
    );
  }
  if (!points.length)
    throw new Error('This arena has no safe connected duelling space. Choose another map.');
  return points[0];
}
export function prepareDuel(enemy, id) {
  const p = heroes[id],
    melee = isSaberHero(id);
  Object.assign(enemy, {
    duelHero: id,
    name: p.name,
    variant: `boss-duel-${id}`,
    objectiveBoss: true,
    hp: Math.round((p.health || 100) * 3.5 + 120),
    maxHp: Math.round((p.health || 100) * 3.5 + 120),
    shield: 0,
    shieldDelay: 0,
    stun: 0,
    cooldown: 1,
    castTime: 0,
    presentationShot: 0,
    recovery: 0,
    castLock: false,
    phaseTwo: false,
    duelGuard: false,
    fallVelocity: 0,
    telegraph: 0,
    rolling: false,
    duelMelee: melee,
    saberManaged: canSaberGuard(id, false),
    guard: canSaberGuard(id, false) ? 100 : 0,
    maxGuard: canSaberGuard(id, false) ? 100 : 0,
    moveClock: 0,
    manoeuvre: 'rush',
    motionSeed:
      ([...id].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 19) ^
        Math.floor(Math.random() * 4294967296)) >>>
      0,
    specialClock: 12,
    supportCalls: 0,
    medkits: 2,
    combo: 0,
    signatureClock: 5,
    duelCycle: 0,
    duelBuff: 0,
    duelField: null,
    duelFollow: 0,
  });
  return enemy;
}
export function stepDuel(enemy, dt, api) {
  if (enemy.dead) return 0;
  enemy.presentationShot = Math.max(0, (enemy.presentationShot || 0) - dt);
  const profile = heroes[enemy.duelHero],
    position = enemy.root.position,
    player = api.player;
  const distance = position.distanceTo(player),
    clear = () =>
      api.lineOfSight(
        position.clone().add(api.vector(0, 1.4, 0)),
        player.clone().add(api.vector(0, 1.3, 0))
      );
  const damageScale =
    enemy.duelBuff > 0 && ['kiadi', 'wolffe', 'tarfful', 'bossk', 'malgus'].includes(enemy.duelHero)
      ? 1.35
      : 1;
  const baseHarm = api.harm,
    baseFire = api.fire;
  api = {
    ...api,
    harm: (amount, ...rest) => baseHarm(amount * damageScale, ...rest),
    fire: (origin, aim, friendly, amount) => baseFire(origin, aim, friendly, amount * damageScale),
  };
  const rule = getBossDifficulty(api.difficulty),
    pace = rule.pace;
  const random = () => {
    enemy.motionSeed = (Math.imul(enemy.motionSeed, 1664525) + 1013904223) >>> 0;
    return api.random ? api.random() : enemy.motionSeed / 4294967296;
  };
  const tactic = rivalTactic(enemy.duelHero, enemy.duelMelee);
  const primaryRange = enemy.duelMelee
    ? 3.6
    : Math.min(tactic.range, profile.lightningRange || tactic.range);
  enemy.counterGuard = Math.max(0, (enemy.counterGuard || 0) - dt);
  enemy.counterRest = Math.max(0, (enemy.counterRest || 0) - dt);
  if (
    tactic.counter &&
    canSaberGuard(enemy.duelHero, false) &&
    api.playerAttacking &&
    !enemy.sawPlayerStrike &&
    distance < 4.5 &&
    enemy.counterRest <= 0 &&
    !(enemy.guardBroken > 0) &&
    enemy.recovery <= 0 &&
    enemy.castTime <= 0
  ) {
    enemy.counterGuard = 0.4;
    enemy.counterRest = 2.5;
    enemy.cooldown = Math.max(enemy.cooldown, 0.4);
  }
  enemy.sawPlayerStrike = !!api.playerAttacking;
  enemy.tacticLabel = enemy.counterGuard > 0 ? 'COUNTER GUARD' : tactic.name;
  enemy.moveClock -= dt;
  enemy.specialClock -= dt;
  if (enemy.moveClock <= 0) {
    enemy.moveClock = tactic.interval + random() * 0.4;
    enemy.manoeuvre = rivalManoeuvre(
      enemy.duelHero,
      {
        distance,
        health: enemy.hp / enemy.maxHp,
        recentHit: enemy.recoveryQuiet < 1.2,
        melee: enemy.duelMelee,
      },
      random
    );
  }
  enemy.recovery = Math.max(0, enemy.recovery - dt);
  enemy.duelBuff = Math.max(0, enemy.duelBuff - dt);
  if (enemy.duelHero === 'jango') {
    if (enemy.duelBuff > 0) {
      enemy.root.userData.flying = true;
      enemy.jetting = true;
      position.y = Math.min(2.6, (6 - enemy.duelBuff) * 4);
    } else if (enemy.jetting) {
      enemy.root.userData.flying = false;
      enemy.jetting = false;
      if (api.safeLanding) position.copy(api.safeLanding(position));
      else position.y = 0;
    }
  }
  enemy.signatureClock -= dt;
  if (enemy.lastRecoveryHp !== undefined && enemy.hp < enemy.lastRecoveryHp)
    enemy.recoveryQuiet = 0;
  else enemy.recoveryQuiet = (enemy.recoveryQuiet || 0) + dt;
  enemy.hp = passiveHealing(enemy.duelHero, enemy.hp, enemy.maxHp, enemy.recoveryQuiet, dt);
  enemy.lastRecoveryHp = enemy.hp;
  if (enemy.regrowTime > 0) {
    const active = Math.min(dt, enemy.regrowTime);
    enemy.regrowTime = Math.max(0, enemy.regrowTime - dt);
    const healingSeconds = stepRegrowth(enemy.regrowth, active);
    enemy.hp = Math.min(
      enemy.maxHp,
      enemy.hp + healingSeconds * recoveryRate('durge', enemy.maxHp)
    );
  }
  if (!enemy.phaseTwo && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phaseTwo = true;
    enemy.signatureClock = Math.min(enemy.signatureClock, 2);
    api.notice(`${profile.name.toUpperCase()} · PHASE II · FASTER ATTACKS`);
    api.pulse(position.clone(), profile.color, 4);
  }
  enemy.duelGuard =
    canSaberGuard(enemy.duelHero, false) &&
    !(enemy.guardBroken > 0) &&
    enemy.recovery <= 0 &&
    enemy.castTime <= 0 &&
    (enemy.counterGuard > 0 || (enemy.duelMelee && enemy.duelCycle % 3 === 0));
  if (enemy.duelHero === 'tambor' && enemy.duelBuff <= 0) enemy.shield = 0;
  if (enemy.probeActive) {
    const probe = enemy.probeActive,
      used = Math.min(dt, probe.time);
    probe.time -= used;
    probe.delay -= used;
    while (probe.left > 0 && probe.delay <= 0) {
      probe.delay += 1.4;
      probe.left--;
      if (player.distanceTo(position) <= 18 && clear()) {
        api.harm(12 * (enemy.phaseTwo ? 1.15 : 1), position);
        probe.target = player.clone().add(api.vector(0, 1.2, 0));
        probe.pulseAt = 6 - probe.time;
      }
    }
    if (probe.time <= 0) enemy.probeActive = null;
  }
  if (enemy.duelField) {
    const f = enemy.duelField;
    f.time -= dt;
    f.clock += Math.min(dt, Math.max(0, f.time + dt));
    while (f.clock >= 0.5) {
      f.clock -= 0.5;
      if (
        player.distanceTo(f.point) < f.radius &&
        api.lineOfSight(
          f.point.clone().add(api.vector(0, 1, 0)),
          player.clone().add(api.vector(0, 1, 0))
        )
      )
        api.harm(6, f.point);
      api.pulse(f.point.clone(), profile.color, f.radius);
    }
    if (f.time <= 0) enemy.duelField = null;
  }
  if (enemy.castTime > 0) {
    if (['medkit', 'triage'].includes(enemy.castKind) && enemy.hp < enemy.healStartHp) {
      enemy.castTime = 0;
      enemy.recovery = 0.8;
      enemy.castLock = true;
      api.notice('MEDKIT INTERRUPTED');
      return 0;
    }
    if (['strike', 'knife'].includes(enemy.castKind) && distance > 2.2) {
      const d = api.direction;
      api.move(enemy.root, d.x * dt * 3.5, d.z * dt * 3.5);
    } else if (enemy.castKind === 'shot' && !['sniper', 'lightning'].includes(profile.weapon)) {
      const d = api.direction,
        side = enemy.manoeuvre === 'flank-left' ? -1 : 1;
      api.move(enemy.root, d.z * side * dt * 2, -d.x * side * dt * 2);
    }

    enemy.castTime = Math.max(0, enemy.castTime - dt);
    enemy.castLock = true;
    enemy.duelGuard = false;
    if (enemy.castTime === 0) resolve();
    return ['strike', 'knife', 'shot'].includes(enemy.castKind) ? 0.8 : 0;
  }
  enemy.castLock = enemy.recovery > 0;
  if (enemy.castLock || enemy.stun > 0) return 0;
  if (enemy.specialClock <= 0) {
    enemy.specialClock = 9 + random() * 9;
    if (
      ['yoda', 'shaakti'].includes(enemy.duelHero) &&
      enemy.hp < enemy.maxHp * 0.6 &&
      enemy.medkits > 0 &&
      random() < rule.heal
    ) {
      enemy.medkits--;
      enemy.healStartHp = enemy.hp;
      begin('medkit', 2, 2.2, 'Field treatment · hit to interrupt');
      return 0;
    }
    if (
      rule.support > 0 &&
      enemy.supportCalls < 2 &&
      api.supportCount &&
      api.supportCount() < rule.support &&
      random() < 0.65
    ) {
      enemy.supportCalls++;
      begin('support', 3, 1.6, 'Calling weaker support troops');
      return 0;
    }
  }
  const [signature, range, radius] = duelSignatures[enemy.duelHero];
  if (enemy.signatureClock <= 0 && distance <= range + 2 && clear()) {
    enemy.signatureClock = Math.max(6, profile.cooldown || 12) * (enemy.phaseTwo ? 0.8 : 1);
    begin(signature, radius, (enemy.duelHero === 'wrecker' ? 1.75 : 1.2) * pace, profile.ability);
    return 0;
  }
  if (enemy.cooldown <= 0 && enemy.counterGuard <= 0 && distance < primaryRange && clear()) {
    begin(
      enemy.duelMelee ? 'strike' : 'shot',
      enemy.duelMelee ? 3.2 : 1.8,
      Math.max(
        enemy.duelMelee ? 0.22 : 0.25,
        (enemy.duelMelee
          ? saberRhythm(enemy.duelHero, (enemy.combo || 0) + 1).duration * 0.7
          : profile.weapon === 'sniper'
            ? 0.85
            : Math.max(0.22, profile.swing * 1.35)) * pace
      ),
      enemy.duelMelee ? 'Saber strike' : 'Aimed shot'
    );
    return 0;
  }
  let direction = api.direction.clone(),
    moving = 1;
  const forward = direction.clone(),
    side = enemy.manoeuvre === 'flank-left' ? -1 : 1;
  if (distance > (enemy.duelMelee ? 7 : tactic.range * 0.7) || !clear()) {
    /* close gaps and blocked firing lanes */
  } else if (
    distance < (enemy.duelMelee ? Math.min(2.8, tactic.close) : tactic.close) ||
    enemy.manoeuvre === 'retreat'
  )
    direction.multiplyScalar(-1);
  else if (enemy.manoeuvre.startsWith('flank'))
    direction
      .set(forward.z * side + forward.x * 0.35, 0, -forward.x * side + forward.z * 0.35)
      .normalize();
  else if (enemy.manoeuvre === 'feint')
    direction.set(forward.z, 0, -forward.x).multiplyScalar(enemy.duelCycle % 2 ? 1 : -1);
  if (api.dangers) {
    const warning = api.dangers().find((w) => position.distanceTo(w.point) < w.radius + 2);
    if (warning) direction.copy(position).sub(warning.point).setY(0).normalize();
  }
  const before = position.clone(),
    sprint = enemy.manoeuvre === 'burststep' ? 1.65 : enemy.manoeuvre === 'rush' ? 1.25 : 1;
  const speed = Math.min(8.5, (profile.speed || 6) * rule.speed * sprint);
  api.move(enemy.root, direction.x * dt * speed, direction.z * dt * speed);
  if (position.distanceTo(before) < 0.001) {
    enemy.moveClock = 0;
    api.move(enemy.root, forward.z * side * dt * speed, -forward.x * side * dt * speed);
  }
  return moving;
  function begin(kind, radius, duration, label) {
    enemy.duelCycle++;
    enemy.castKind = kind;
    enemy.duelLabel = label;
    enemy.castTime = duration;
    enemy.castDuration = duration;
    enemy.castTarget = player.clone();
    if (kind === 'salvo')
      api.rocket?.(
        position.clone().add(api.vector(0, 1.5, 0)),
        enemy.castTarget.clone(),
        duration,
        false
      );
    enemy.castOrigin = position.clone();
    if (kind === 'triage') enemy.healStartHp = enemy.hp;
    enemy.castRadius = radius;
    enemy.castLock = true;
    enemy.duelGuard = false;
    const self = [
      'knife',
      'strike',
      'spin',
      'slam',
      'push',
      'flame',
      'roar',
      'ward',
      'heal',
      'reserve',
      'focus',
      'pursuit',
      'feint',
      'decoy',
      'premonition',
      'triage',
      'medkit',
      'support',
    ].includes(kind);
    api.warning(
      self ? position : enemy.castTarget,
      radius,
      duration,
      kind === 'strike'
        ? '#ffc37b'
        : kind === 'medkit'
          ? '#8de6b5'
          : kind === 'support'
            ? '#90caff'
            : profile.color,
      { kind, caster: enemy }
    );
  }
  function resolve() {
    if (enemy.castKind === 'shot') enemy.presentationShot = 0.16;
    const kind = enemy.castKind,
      target = enemy.castTarget;
    const power = enemy.phaseTwo ? 1.15 : 1;
    const nearby = (r) => player.distanceTo(position) < r && clear();
    const marked = (r) =>
      player.distanceTo(target) < r &&
      api.lineOfSight(
        position.clone().add(api.vector(0, 1.4, 0)),
        target.clone().add(api.vector(0, 1.2, 0))
      );
    if (['lightning', 'ion', 'shatter'].includes(kind))
      api.beam?.(
        position.clone().add(api.vector(0, 1.5, 0)),
        target.clone().add(api.vector(0, 1.2, 0)),
        enemy.duelHero === 'plo' ? '#ffe26b' : profile.color
      );
    if (kind === 'badbatch') {
      api.spawnBatch?.(position);
      api.notice(
        enemy.duelHero === 'commandos' ? 'DELTA · SQUAD REVIVAL' : 'ECHO · BAD BATCH COVERING FIRE'
      );
    } else if (kind === 'weaponswap') {
      setVizslaWeapon(enemy, !enemy.blasterMode);
      enemy.duelMelee = !enemy.blasterMode;
      api.notice(enemy.blasterMode ? 'VIZSLA · BLASTER DRAWN' : 'VIZSLA · DARKSABER DRAWN');
    } else if (kind === 'medkit') {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * 0.12);
      api.notice('FIELD TREATMENT COMPLETE');
    } else if (kind === 'support') {
      const republic = [
        'anakin',
        'obiwan',
        'ahsoka',
        'yoda',
        'plo',
        'padme',
        'rex',
        'tarfful',
        'mace',
        'aayla',
        'kit',
        'kiadi',
        'luminara',
        'shaakti',
        'cody',
        'quinlan',
        'gallia',
        'saesee',
        'wolffe',
        'echo',
        'fives',
        'tech',
        'barriss',
        'hunter',
      ].includes(enemy.duelHero);
      const count = Math.min(2, Math.max(0, rule.support - (api.supportCount?.() || 0)));
      for (let i = 0; i < count; i++) {
        const u = api.spawn?.(
          position.x + (i ? 4 : -4),
          position.z + 6,
          republic ? 'clone-trooper' : 'droid'
        );
        if (u) {
          u.bossSupport = true;
          u.hp = u.maxHp = Math.min(65, u.maxHp);
          u.cooldown = 1.6;
        }
      }
    } else if (kind === 'shot' && profile.weapon === 'lightning') {
      api.beam?.(
        position.clone().add(api.vector(0, 1.5, 0)),
        target.clone().add(api.vector(0, 1.2, 0)),
        profile.color
      );
      if (marked(2.2)) api.harm(profile.damage * 0.22 * power, position);
    } else if (kind === 'shot')
      api.fire(
        position.clone().add(api.vector(0, 1.5, 0)),
        target.clone().add(api.vector(0, 1.1, 0)),
        false,
        Math.max(9, profile.damage * 0.4) * power
      );
    else if (kind === 'strike' || kind === 'knife') {
      const yaw = enemy.root.rotation?.y;
      const facing =
        yaw === undefined ||
        player
          .clone()
          .sub(position)
          .normalize()
          .dot(api.vector(-Math.sin(yaw), 0, -Math.cos(yaw))) > 0.15;
      if (nearby(3.5) && facing)
        api.harm((kind === 'knife' ? 80 : profile.damage) * 0.38 * power, position);
    } else if (
      [
        'ward',
        'reserve',
        'focus',
        'soresu',
        'feint',
        'premonition',
        'designation',
        'pursuit',
        'decoy',
      ].includes(kind)
    ) {
      enemy.duelBuff = kind === 'reserve' ? 8 : 6;
      if (kind === 'ward' || kind === 'reserve') enemy.shield = kind === 'reserve' ? 65 : 45;
      if (kind === 'focus') enemy.signatureClock = Math.min(enemy.signatureClock, 5);
      if (kind === 'decoy') {
        enemy.recovery = 0;
        enemy.cooldown = 0.2;
        api.pulse(enemy.castOrigin, profile.color, 4);
      }
    } else if (kind === 'jet' || kind === 'evade') {
      enemy.duelBuff = 6;
      const away = position.clone().sub(player).normalize();
      for (let i = 0; i < 10; i++)
        api.move(enemy.root, (away.x + away.z * 0.4) * 0.5, (away.z - away.x * 0.4) * 0.5);
    } else if (kind === 'ion-probe') {
      enemy.probeActive = { time: 6, delay: 0.4, left: 4, target: null, pulseAt: -10 };
    } else if (kind === 'triage') {
      const before = enemy.hp;
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + 28);
      if (enemy.hp > before) api.pulse(position.clone(), '#75ff9e', 1.5);
    } else if (kind === 'heal') enemy.hp = Math.min(enemy.maxHp, enemy.hp + 55);
    else if (kind === 'pull' || kind === 'choke') {
      if (nearby(18)) {
        api.displacePlayer(position, Math.min(5, Math.max(0, distance - 3)));
        if (kind === 'choke') api.harm(14, position);
      }
    } else if (kind === 'dash') {
      const direction = target.clone().sub(position);
      direction.y = 0;
      const length = Math.min(10, direction.length());
      direction.normalize();
      for (let i = 0; i < 12; i++)
        api.move(enemy.root, (direction.x * length) / 12, (direction.z * length) / 12);
      if (nearby(3.5)) api.harm(26 * power, position);
    } else if (kind === 'push' || kind === 'crosswind') {
      if (enemy.duelHero === 'malgus') enemy.duelBuff = 6;
      if (
        nearby(
          ['malgus', 'revan', 'satele'].includes(enemy.duelHero)
            ? enemy.castRadius
            : kind === 'push'
              ? 13
              : 11
        )
      ) {
        api.harm(20 * power, position);
        api.displacePlayer(position, -4);
      }
    } else if (['spin', 'slam', 'roar', 'flame'].includes(kind)) {
      if (nearby(enemy.castRadius)) api.harm(28 * power, position, true);
      if (kind === 'spin' && enemy.duelHero === 'grievous') enemy.duelBuff = 3;
      if (kind === 'slam' && enemy.duelHero === 'krell') enemy.hp = Math.max(1, enemy.hp - 10);
    } else if (kind === 'regrow') {
      enemy.regrowTime = 5;
      enemy.regrowth = beginRegrowth((enemy.recoveryQuiet || 0) < 2);
      if (marked(5)) api.harm(20, position);
    } else if (kind === 'drain') {
      if (marked(4)) {
        api.harm(20, position);
      }
    } else if (kind === 'field')
      enemy.duelField = { point: target.clone(), time: 4, clock: 0, radius: enemy.castRadius };
    else if (kind === 'saberthrow' || kind === 'hat') {
      api.throwWeapon?.(position.clone(), target.clone(), kind, profile.color);
      if (marked(enemy.castRadius)) api.harm(kind === 'hat' ? 22 : 28, position);
    } else if (kind === 'volley') {
      for (const dx of [-0.8, 0, 0.8])
        api.fire(
          position.clone().add(api.vector(0, 1.5, 0)),
          target.clone().add(api.vector(dx, 1.2, 0)),
          false,
          kind === 'hat' ? 10 : 8
        );
    } else if (marked(enemy.castRadius))
      api.harm(
        (kind === 'precision' ? 32 : kind === 'shatter' ? 26 : 24) * power,
        position,
        kind === 'grenade' || kind === 'salvo' || kind === 'demolition'
      );
    if (['salvo', 'demolition'].includes(kind)) api.explosion?.(target.clone());
    api.pulse(
      ['slam', 'spin', 'flame', 'roar', 'ward', 'reserve', 'heal', 'push'].includes(kind)
        ? position.clone()
        : target.clone(),
      profile.color,
      enemy.castRadius
    );
    if (['storm', 'salvo', 'crosswind'].includes(kind) && !enemy.duelFollow) {
      enemy.duelFollow = 1;
      begin(kind, enemy.castRadius, 0.9 * pace, profile.ability);
      return;
    }
    enemy.duelFollow = 0;
    enemy.combo = kind === 'strike' ? enemy.combo + 1 : 0;
    const opening = kind === 'strike' && enemy.combo >= 3;
    if (opening) enemy.combo = 0;
    enemy.recovery =
      (kind === 'strike'
        ? opening
          ? 1.1
          : Math.max(0.16, saberRhythm(enemy.duelHero, enemy.combo || 3).duration * 0.5)
        : kind === 'shot'
          ? 0.18
          : 1.15) * pace;
    if (kind === 'knife') enemy.hunterRecovery = enemy.recovery;
    enemy.cooldown =
      enemy.recovery +
      (kind === 'strike' || kind === 'shot'
        ? Math.max(0.08, profile.swing * 0.5 * rule.cadence)
        : 0.35);
    enemy.castLock = true;
  }
}
