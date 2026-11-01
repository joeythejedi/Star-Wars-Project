import { heroes } from './frontlines-heroes.js';

// Simulator adaptations: signature names stay with their owners; every hostile effect is warned.
export const duelSignatures = {
  anakin: ['pull', 18, 3.5],
  obiwan: ['push', 7, 7],
  ahsoka: ['dash', 14, 3],
  maul: ['saberthrow', 20, 3.8],
  dooku: ['lightning', 22, 3],
  sidious: ['spin', 8, 8],
  grievous: ['spin', 6, 5],
  rex: ['grenade', 24, 4],
  plo: ['ward', 8, 5],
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
  kit: ['push', 7, 7],
  kiadi: ['focus', 20, 4],
  luminara: ['ward', 8, 5],
  shaakti: ['heal', 8, 4],
  cody: ['salvo', 26, 3.5],
  aurra: ['precision', 40, 2.2],
  vizsla: ['flame', 8, 5],
  trench: ['field', 18, 5],
  quinlan: ['decoy', 20, 3],
  gallia: ['crosswind', 11, 4],
  saesee: ['premonition', 20, 3],
  wolffe: ['designation', 24, 3],
  echo: ['ion', 18, 3],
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
    melee = !!((p.force && (!p.weapon || p.weapon === 'saber')) || p.melee);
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
    recovery: 0,
    castLock: false,
    phaseTwo: false,
    duelGuard: false,
    fallVelocity: 0,
    telegraph: 0,
    rolling: false,
    duelMelee: melee,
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
    enemy.duelBuff > 0 && ['kiadi', 'wolffe', 'tarfful'].includes(enemy.duelHero) ? 1.35 : 1;
  const baseHarm = api.harm,
    baseFire = api.fire;
  api = {
    ...api,
    harm: (amount, ...rest) => baseHarm(amount * damageScale, ...rest),
    fire: (origin, aim, friendly, amount) => baseFire(origin, aim, friendly, amount * damageScale),
  };
  const pace = { easy: 1.3, medium: 1.15, hard: 1, nightmare: 0.85 }[api.difficulty] || 1;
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
  if (!enemy.phaseTwo && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phaseTwo = true;
    enemy.signatureClock = Math.min(enemy.signatureClock, 2);
    api.notice(`${profile.name.toUpperCase()} · PHASE II · FASTER ATTACKS`);
    api.pulse(position.clone(), profile.color, 4);
  }
  enemy.duelGuard =
    enemy.duelMelee && enemy.recovery <= 0 && enemy.castTime <= 0 && enemy.duelCycle % 3 === 0;
  if (enemy.duelHero === 'tambor' && enemy.duelBuff <= 0) enemy.shield = 0;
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
    enemy.castTime = Math.max(0, enemy.castTime - dt);
    enemy.castLock = true;
    enemy.duelGuard = false;
    if (enemy.castTime === 0) resolve();
    return 0;
  }
  enemy.castLock = enemy.recovery > 0;
  if (enemy.castLock || enemy.stun > 0) return 0;
  const [signature, range, radius] = duelSignatures[enemy.duelHero];
  if (enemy.signatureClock <= 0 && distance <= range + 2 && clear()) {
    enemy.signatureClock = Math.max(6, profile.cooldown || 12) * (enemy.phaseTwo ? 0.8 : 1);
    begin(signature, radius, 1.2 * pace, profile.ability);
    return 0;
  }
  if (enemy.cooldown <= 0 && distance < (enemy.duelMelee ? 3.6 : 34) && clear()) {
    begin(
      enemy.duelMelee ? 'strike' : 'shot',
      enemy.duelMelee ? 3.2 : 1.8,
      (enemy.duelMelee ? 0.65 : 0.85) * pace,
      enemy.duelMelee ? 'Saber strike' : 'Aimed shot'
    );
    return 0;
  }
  let direction = api.direction.clone(),
    moving = 0;
  if (enemy.duelMelee || distance > 19 || !clear()) {
    if (distance > (enemy.duelMelee ? 2.6 : 13) || !clear()) moving = 1;
  } else if (distance < 9) {
    direction.multiplyScalar(-1);
    moving = 1;
  } else {
    direction.set(direction.z, 0, -direction.x).multiplyScalar(enemy.duelCycle % 2 ? 1 : -1);
    moving = 0.55;
  }
  if (moving) {
    const before = position.clone();
    api.move(
      enemy.root,
      direction.x * dt * Math.min(6, profile.speed || 6) * moving,
      direction.z * dt * Math.min(6, profile.speed || 6) * moving
    );
    if (enemy.duelHero === 'bossk' && enemy.duelBuff > 0 && position.distanceTo(before) > 0.001)
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + dt * 6);
  }
  return moving;
  function begin(kind, radius, duration, label) {
    enemy.duelCycle++;
    enemy.castKind = kind;
    enemy.duelLabel = label;
    enemy.castTime = duration;
    enemy.castDuration = duration;
    enemy.castTarget = player.clone();
    enemy.castOrigin = position.clone();
    enemy.castRadius = radius;
    enemy.castLock = true;
    enemy.duelGuard = false;
    const self = [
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
    ].includes(kind);
    api.warning(
      self ? position : enemy.castTarget,
      radius,
      duration,
      kind === 'strike' ? '#ffc37b' : profile.color
    );
  }
  function resolve() {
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
    if (kind === 'shot')
      api.fire(
        position.clone().add(api.vector(0, 1.5, 0)),
        target.clone().add(api.vector(0, 1.1, 0)),
        false,
        14 * power
      );
    else if (kind === 'strike') {
      if (nearby(3.5)) api.harm(18 * power, position);
    } else if (
      [
        'ward',
        'reserve',
        'focus',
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
      if (nearby(kind === 'push' ? 7 : 11)) {
        api.harm(20 * power, position);
        api.displacePlayer(position, -4);
      }
    } else if (['spin', 'slam', 'roar', 'flame'].includes(kind)) {
      if (nearby(enemy.castRadius)) api.harm(28 * power, position, true);
      if (kind === 'spin' && enemy.duelHero === 'grievous') enemy.duelBuff = 3;
      if (kind === 'slam' && enemy.duelHero === 'krell') enemy.hp = Math.max(1, enemy.hp - 10);
    } else if (kind === 'drain') {
      if (marked(4)) {
        api.harm(20, position);
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + 25);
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
        kind === 'grenade' || kind === 'salvo'
      );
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
    enemy.recovery = (kind === 'strike' ? 1.05 : 1.65) * pace;
    enemy.cooldown = enemy.recovery + (enemy.phaseTwo ? 0.3 : 0.7);
    enemy.castLock = true;
  }
}
