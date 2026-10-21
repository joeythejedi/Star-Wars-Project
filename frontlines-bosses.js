import { THREE, mesh } from './frontlines-primitives.js';
export const storyBosses = {
  'boss-dooku': {
    hero: 'dooku',
    name: 'Count Dooku',
    hp: 850,
    speed: 4.2,
    stopRange: 2.6,
    fireRange: 20,
    colour: '#d58d96',
  },
  'boss-obiwan': {
    hero: 'obiwan',
    name: 'Obi-Wan Kenobi',
    hp: 900,
    speed: 4.6,
    stopRange: 2.6,
    fireRange: 17,
    colour: '#83caff',
  },
  'boss-anakin': {
    hero: 'anakin',
    name: 'Anakin Skywalker',
    hp: 1000,
    speed: 5.1,
    stopRange: 2.6,
    fireRange: 18,
    colour: '#83caff',
  },
  'boss-maul': {
    hero: 'maul',
    name: 'Darth Maul',
    hp: 950,
    speed: 5.8,
    stopRange: 2.8,
    fireRange: 18,
    colour: '#f46962',
  },
  'boss-sidious': {
    hero: 'sidious',
    name: 'Darth Sidious',
    hp: 1100,
    speed: 4.5,
    stopRange: 14,
    fireRange: 32,
    colour: '#b19aea',
  },
  'boss-grievous': {
    hero: 'grievous',
    name: 'General Grievous',
    hp: 1200,
    speed: 5,
    stopRange: 3,
    fireRange: 16,
    colour: '#8ed8ac',
  },
  'boss-tactical': {
    base: 'heavy',
    name: 'Super tactical command droid',
    hp: 950,
    speed: 2.3,
    stopRange: 18,
    fireRange: 36,
    colour: '#b4a66d',
  },
  'boss-security': {
    base: 'heavy',
    name: 'Armored security enforcer',
    hp: 1000,
    speed: 3.2,
    stopRange: 12,
    fireRange: 30,
    colour: '#8caec8',
  },
};
export function prepareBoss(enemy, id) {
  const c = storyBosses[id];
  Object.assign(enemy, {
    variant: id,
    hp: c.hp,
    maxHp: c.hp,
    variantSpeed: c.speed,
    stopRange: c.stopRange,
    fireRange: c.fireRange,
    objectiveBoss: true,
    castTime: 0,
    tacticClock: 3,
    phaseTwo: false,
    shield: 0,
    shieldDelay: 0,
    telegraph: 0,
    fallVelocity: 0,
    rolling: false,
  });
  return enemy;
}
export function bossAttack(enemy, origin, aim, api) {
  if (!storyBosses[enemy.variant]) return false;
  enemy.castTime = enemy.phaseTwo ? 0.65 : 1;
  enemy.castTarget = aim.clone();
  enemy.cooldown = enemy.phaseTwo ? 2.1 : 3.2;
  const radius = enemy.variant === 'boss-grievous' ? 5 : 3.2;
  const ring = mesh(
    new THREE.TorusGeometry(radius, 0.07, 6, 40),
    new THREE.MeshBasicMaterial({ color: '#ffab66', transparent: true, opacity: 0.85 }),
    api.scene,
    aim.x,
    0.12,
    aim.z
  );
  ring.rotation.x = Math.PI / 2;
  api.effects.push({
    mesh: ring,
    life: enemy.castTime,
    max: enemy.castTime,
    size: 1,
    warning: true,
  });
  return true;
}
export function stepBoss(enemy, dt, api) {
  const id = enemy.variant;
  if (!storyBosses[id]) return;
  if (!enemy.phaseTwo && enemy.hp < enemy.maxHp * 0.5) {
    enemy.phaseTwo = true;
    enemy.stun = 0;
    api.pulse(enemy.root.position.clone(), '#f2b675', 5);
    enemy.cooldown = 0.5;
  }
  if (enemy.castTime > 0) {
    enemy.castTime -= dt;
    if (enemy.castTime <= 0) {
      const origin = enemy.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      if (['boss-tactical', 'boss-security'].includes(id)) {
        for (const dx of [-1, 0, 1]) {
          const target = enemy.castTarget.clone();
          target.x += dx;
          api.fire(origin, target, false, enemy.phaseTwo ? 15 : 11);
        }
      } else if (id === 'boss-sidious' || id === 'boss-dooku') {
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([origin, enemy.castTarget]),
          new THREE.LineBasicMaterial({ color: '#b9acff', transparent: true, opacity: 1 })
        );
        api.scene.add(line);
        api.effects.push({ mesh: line, life: 0.25, max: 0.25, size: 1, fixed: true });
        if (
          api.player.distanceTo(enemy.castTarget) < 3 &&
          (!api.lineOfSight || api.lineOfSight(origin, enemy.castTarget))
        )
          api.harm(enemy.phaseTwo ? 38 : 28, enemy.root.position);
      } else {
        const delta = enemy.castTarget.clone().sub(enemy.root.position);
        delta.y = 0;
        const length = Math.min(id === 'boss-maul' ? 9 : 6, delta.length());
        delta.normalize();
        for (let i = 0; i < 12; i++)
          api.move(enemy.root, (delta.x * length) / 12, (delta.z * length) / 12);
        if (api.player.distanceTo(enemy.root.position) < (id === 'boss-grievous' ? 5 : 3.3))
          api.harm(enemy.phaseTwo ? 36 : 25, enemy.root.position);
      }
      enemy.cooldown = enemy.phaseTwo ? 1.1 : 1.8;
    }
  }
  if (enemy.kind === 'grievous') enemy.defending = enemy.castTime > 0;
}
