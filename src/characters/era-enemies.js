import { THREE, material, mesh, box } from '../world/frontlines-primitives.js';
const shotColor = (id) =>
  id.startsWith('sith')
    ? '#ff6565'
    : id.startsWith('republic')
      ? '#75c9ff'
      : id.startsWith('jedi') || id.startsWith('temple')
        ? '#9be6b0'
        : '#ffd27c';
const unit = (name, hp, hero, colour, role, tip) => ({
  name,
  hp,
  hero,
  colour,
  role,
  base: ['rifle', 'vanguard', 'grenadier', 'scatter', 'sniper', 'probe'].includes(role)
    ? 'security'
    : 'commando',
  speed: role === 'duelist' ? 5.2 : role === 'guardian' ? 2.9 : 4.1,
  stopRange:
    role === 'caster'
      ? 12
      : ['rifle', 'vanguard', 'grenadier', 'scatter', 'sniper', 'probe'].includes(role)
        ? 16
        : 2.6,
  fireRange: ['rifle', 'vanguard', 'grenadier', 'scatter', 'sniper', 'probe'].includes(role)
    ? 48
    : role === 'caster'
      ? 24
      : 4,
  tip,
  eraUnit: true,
});
export const eraEnemyVariants = {
  'jedi-knight': unit(
    'Jedi Knight',
    105,
    'quigon',
    '#71bc8c',
    'duelist',
    'Parry the single warned cut, then strike during recovery.'
  ),
  'jedi-sentinel': unit(
    'Jedi Sentinel',
    95,
    'bastila',
    '#e4c265',
    'sentinel',
    'Two yellow cuts follow one another; punish the second recovery.'
  ),
  'jedi-guardian': unit(
    'Jedi Guardian',
    175,
    'satele',
    '#79b9e4',
    'guardian',
    'A slow heavy guard protects the front. Circle and break its posture.'
  ),
  'jedi-consular': unit(
    'Jedi Consular',
    90,
    'quigon',
    '#a7d4b5',
    'caster',
    'A green Force bolt has a long wind-up. Block or move aside.'
  ),
  'temple-duelist': unit(
    'Temple blade instructor',
    140,
    'revan',
    '#b29bce',
    'duelist',
    'Fast purple-blade cuts reward deliberate parries.'
  ),
  'temple-warden': unit(
    'Temple gate warden',
    195,
    'satele',
    '#d4d6a7',
    'guardian',
    'Armoured wardens hold the doors. Force breach opens their guard.'
  ),
  'sith-acolyte': unit(
    'Sith Acolyte',
    90,
    'revan',
    '#bd6470',
    'duelist',
    'A reckless red-blade strike leaves a long opening.'
  ),
  'sith-juggernaut': unit(
    'Sith Juggernaut',
    210,
    'malgus',
    '#87434e',
    'guardian',
    'Slow armoured cuts hit hard; attack its recovery.'
  ),
  'sith-inquisitor': unit(
    'Sith Inquisitor',
    95,
    'revan',
    '#ae7edb',
    'caster',
    'Violet bolts reveal its firing lane before release.'
  ),
  'republic-rifleman': unit(
    'Republic expedition rifleman',
    85,
    'cody',
    '#b3b9bc',
    'rifle',
    'White armour marks its measured two-shot volleys.'
  ),
  'republic-vanguard': unit(
    'Republic shield vanguard',
    155,
    'cody',
    '#7b9fae',
    'vanguard',
    'Its shield resists frontal fire; breach or flank it.'
  ),
  'sith-rifleman': unit(
    'Sith expedition trooper',
    90,
    'commandos',
    '#a2a8ae',
    'rifle',
    'Silver armour and red lenses identify its paired shots.'
  ),
  'sith-grenadier': unit(
    'Sith ion grenadier',
    115,
    'commandos',
    '#ab855e',
    'grenadier',
    'An amber sight line precedes a slow ion projectile.'
  ),
  'mandalorian-raider': unit(
    'Old Republic Mandalorian raider',
    135,
    'bokatan',
    '#76878d',
    'scatter',
    'A short spread controls the close firing lane.'
  ),
  'exchange-enforcer': unit(
    'Exchange dock enforcer',
    120,
    'hondo',
    '#8d796b',
    'scatter',
    'Spread fire covers a small cone; move between volleys.'
  ),
  'exchange-sniper': unit(
    'Exchange contract marksman',
    75,
    'hondo',
    '#687d96',
    'sniper',
    'The narrow red beam commits before its charged shot.'
  ),
  'assassin-probe': {
    ...unit(
      'HK reconnaissance probe',
      70,
      'hk47',
      '#927156',
      'probe',
      'A small, fast scout droid fires a weak ion bolt.'
    ),
    speed: 5,
    stopRange: 12,
  },
};
export function dressEraEnemy(enemy, id) {
  const c = eraEnemyVariants[id];
  if (!c) return;
  enemy.eraRole = c.role;
  enemy.name = c.name;
  enemy.kind = c.base;
  enemy.root.userData.eraEnemy = id;
  const dark = material(c.colour, { metalness: c.hero === 'hk47' ? 0.6 : 0 }),
    glow = material(c.role === 'caster' ? '#be89ed' : c.colour, {
      emissive: c.colour,
      emissiveIntensity: 1.2,
    });
  enemy.body.traverse((o) => {
    if (o.isMesh && o.material?.color && !o.material.emissive?.getHex()) {
      o.material = o.material.clone();
      o.material.color.lerp(new THREE.Color(c.colour), 0.42);
    }
  });
  if (c.base === 'commando') {
    // Enemy masks prevent named hero faces from appearing on anonymous combatants.
    if (enemy.head) {
      const hood = mesh(new THREE.SphereGeometry(0.28, 12, 10), dark, enemy.head, 0, 0.03, 0.02);
      hood.scale.y = 1.15;
      box(enemy.head, glow, [0.29, 0.04, 0.03], [0, 0.04, -0.27]);
    }
    if (enemy.blade)
      enemy.blade.material = material(
        c.role === 'caster' ? '#cc96eb' : id.startsWith('sith') ? '#ff555c' : c.colour,
        { emissive: id.startsWith('sith') ? '#ff3434' : c.colour, emissiveIntensity: 3 }
      );
    if (c.role === 'guardian') {
      for (const arm of enemy.arms) mesh(new THREE.SphereGeometry(0.26, 10, 8), dark, arm, 0, 0, 0);
    }
  } else {
    if (
      [
        'republic-rifleman',
        'republic-vanguard',
        'sith-rifleman',
        'sith-grenadier',
        'mandalorian-raider',
        'exchange-enforcer',
        'exchange-sniper',
      ].includes(id)
    ) {
      if (enemy.head) {
        for (const part of [...enemy.head.children]) part.removeFromParent();
        box(enemy.head, dark, [0.49, 0.5, 0.35], [0, 0, -0.01]);
      }
      if (enemy.head) box(enemy.head, glow, [0.35, 0.055, 0.04], [0, 0.025, -0.21]);
    }
    if (c.role === 'vanguard') {
      enemy.shield = 60;
      enemy.eraShield = box(enemy.arms[0], glow.clone(), [0.45, 0.7, 0.08], [0, -0.2, -0.1]);
    }
    if (c.role === 'sniper') box(enemy.weapon, dark, [0.1, 0.13, 1], [0, 0, -0.6]);
    if (c.role === 'grenadier') box(enemy.body, dark, [0.65, 0.35, 0.25], [0, 1.5, 0.3]);
    if (c.role === 'probe') {
      enemy.body.scale.setScalar(0.7);
      enemy.root.userData.flying = true;
      enemy.root.position.y = 0.4;
    }
  }
  Object.assign(enemy, {
    castLock: false,
    castTime: 0,
    cooldown: 1.2,
    shield: enemy.shield || 0,
    shieldDelay: 0,
    telegraph: 0,
    fallVelocity: 0,
    rolling: false,
    dead: false,
    stun: 0,
  });
}
export function eraShieldBlocks(enemy, from) {
  if (enemy.variant !== 'republic-vanguard') return true;
  const dx = from.x - enemy.root.position.x,
    dz = from.z - enemy.root.position.z,
    length = Math.hypot(dx, dz);
  return (
    length < 0.01 ||
    (-Math.sin(enemy.root.rotation.y) * dx - Math.cos(enemy.root.rotation.y) * dz) / length > 0.15
  );
}
export function eraEnemyAttack(enemy, origin, aim, api) {
  const c = eraEnemyVariants[enemy.variant];
  if (!c) return false;
  const melee = ['duelist', 'sentinel', 'guardian'].includes(c.role);
  enemy.castTime =
    c.role === 'guardian'
      ? 1.15
      : c.role === 'sniper'
        ? 1.3
        : c.role === 'grenadier'
          ? 0.95
          : melee
            ? 0.75
            : 0.45;
  enemy.castDuration = enemy.castTime;
  enemy.castYaw = Math.atan2(origin.x - aim.x, origin.z - aim.z);
  enemy.castTarget = aim.clone();
  enemy.castOrigin = origin.clone();
  enemy.castKind = 'era-' + c.role;
  enemy.castLock = true;
  enemy.cooldown = enemy.castTime + 1.3;
  const warningWidth = c.role === 'scatter' ? 1.5 : c.role === 'sniper' ? 0.025 : 0.12;
  const lane = box(
    api.scene,
    new THREE.MeshBasicMaterial({
      color: c.colour,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    [warningWidth, 0.018, origin.distanceTo(aim)],
    [0, 0, 0]
  );
  lane.position.copy(origin).add(aim).multiplyScalar(0.5);
  lane.position.y = 0.05;
  lane.rotation.y = Math.atan2(aim.x - origin.x, aim.z - origin.z);
  api.effects.push({
    mesh: lane,
    life: enemy.castTime,
    max: enemy.castTime,
    size: 1,
    warning: true,
  });
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([origin, aim]),
    new THREE.LineBasicMaterial({
      color: melee ? '#ffd388' : c.role === 'sniper' ? '#ff7869' : shotColor(enemy.variant),
      transparent: true,
      opacity: 0.65,
    })
  );
  api.scene.add(line);
  api.effects.push({
    mesh: line,
    life: enemy.castTime,
    max: enemy.castTime,
    size: 1,
    warning: true,
  });
  return true;
}
export function interruptEraEnemy(enemy) {
  if (!eraEnemyVariants[enemy.variant]) return;
  enemy.castTime = 0;
  enemy.castLock = false;
  enemy.eraBurst = null;
  enemy.eraSwing = 0;
  enemy.eraFollowup = false;
  enemy.recovery = 0.5;
  enemy.cooldown = Math.max(enemy.cooldown, 0.7);
}
export function poseEraEnemy(enemy, time) {
  const c = eraEnemyVariants[enemy.variant];
  if (!c) return;
  if (c.role === 'probe') enemy.body.position.y += 0.2 + Math.sin(time * 3.2) * 0.1;
  if (enemy.castTime > 0) enemy.root.rotation.y = enemy.castYaw;
  if (enemy.castTime > 0 && enemy.arms?.[1]) {
    const p = 1 - enemy.castTime / enemy.castDuration;
    enemy.arms[1].rotation.x = c.base === 'commando' ? -1.3 - p * 0.6 : -0.7;
    enemy.arms[1].rotation.z =
      c.role === 'guardian' ? 0.5 : c.role === 'sentinel' ? (enemy.eraFollowup ? -0.7 : 0.7) : 0.2;
  } else if (enemy.eraSwing > 0 && enemy.arms?.[1]) {
    const p = 1 - enemy.eraSwing / 0.28;
    enemy.arms[1].rotation.x = -1.9 + p * 2.3;
    enemy.arms[1].rotation.z = Math.sin(p * Math.PI) * (enemy.eraFollowup ? -0.8 : 0.8);
  } else if (enemy.recovery > 0 && c.base === 'commando' && enemy.arms?.[1])
    enemy.arms[1].rotation.x = -0.3 - enemy.recovery * 0.4;
}
export function stepEraEnemy(enemy, dt, api) {
  const c = eraEnemyVariants[enemy.variant];
  if (!c) return false;
  enemy.recovery = Math.max(0, (enemy.recovery || 0) - dt);
  enemy.eraSwing = Math.max(0, (enemy.eraSwing || 0) - dt);
  if (c.role === 'vanguard' && enemy.shieldDelay <= 0)
    enemy.shield = Math.min(60, enemy.shield + dt * 8);
  if (enemy.eraShield) {
    enemy.eraShield.material.emissiveIntensity = enemy.shield > 0 ? 0.3 + enemy.shield / 60 : 0;
    enemy.eraShield.material.color.set(enemy.shield > 0 ? '#75c9ff' : '#4a5661');
  }
  if (enemy.eraBurst) {
    enemy.eraBurst.time -= dt;
    if (enemy.eraBurst.time <= 0) {
      if (api.lineOfSight(enemy.castOrigin, enemy.castTarget)) {
        const b = api.fire(enemy.castOrigin, enemy.castTarget, false, 11);
        if (b) b.mesh.material.color.set(shotColor(enemy.variant));
      }
      enemy.eraBurst = null;
    }
  }
  if (enemy.castTime > 0) {
    enemy.castTime = Math.max(0, enemy.castTime - dt);
    enemy.castLock = true;
    if (!enemy.castTime) {
      enemy.castLock = false;
      enemy.recovery = 1.1;
      const p = enemy.root.position,
        target = enemy.castTarget;
      if (['duelist', 'sentinel', 'guardian'].includes(c.role)) {
        enemy.eraSwing = 0.28;
        if (
          api.player.distanceTo(p) < 4.1 &&
          api.player.distanceTo(target) < 2.8 &&
          api.lineOfSight(p, api.player)
        )
          api.harm(c.role === 'guardian' ? 28 : 17, p, false);
        api.pulse(target, c.colour, 0.8);
      } else if (api.lineOfSight(enemy.castOrigin, target)) {
        const count = c.role === 'scatter' ? 3 : 1;
        if (c.role === 'rifle') enemy.eraBurst = { time: 0.18 };
        for (let i = 0; i < count; i++) {
          const to = target.clone();
          if (count > 1) to.x += (i - (count - 1) / 2) * (c.role === 'scatter' ? 1.6 : 0.25);
          const bolt = api.fire(
            enemy.castOrigin,
            to,
            false,
            c.role === 'sniper' ? 24 : c.role === 'grenadier' ? 22 : 11
          );
          if (bolt) {
            bolt.speed =
              c.role === 'sniper'
                ? 42
                : c.role === 'grenadier'
                  ? 18
                  : c.role === 'caster'
                    ? 22
                    : 30;
            bolt.unblockable = false;
            bolt.mesh.material.color.set(c.role === 'caster' ? c.colour : shotColor(enemy.variant));
            if (c.role === 'grenadier') bolt.mesh.scale.multiplyScalar(2.2);
          }
        }
      }
      enemy.cooldown =
        c.role === 'sentinel' && !enemy.eraFollowup ? 0.18 : c.role === 'guardian' ? 2 : 1.3;
      enemy.eraFollowup = c.role === 'sentinel' ? !enemy.eraFollowup : false;
    }
  }
  enemy.castLock = enemy.castTime > 0 || enemy.recovery > 0;
  return true;
}
