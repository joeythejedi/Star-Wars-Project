import { treatmentCompatible, treatmentVisible } from '../combat/support-care.js';
import { THREE, material, mesh, box } from '../world/frontlines-primitives.js';
import { buildHero, ellipsoid, rod, consolidateRig } from './frontlines-models.js';

export const cloneVariants = {
  'clone-trooper': {
    name: 'Clone rifleman',
    hp: 90,
    speed: 3.2,
    stopRange: 13,
    colour: '#dedfd8',
    damage: 9,
    interval: 1.4,
    tip: 'Standard DC-15 rifle fire. Use cover or return aimed deflections.',
  },
  'clone-commando': {
    name: 'Republic commando',
    hp: 230,
    speed: 2.8,
    stopRange: 9,
    colour: '#7f94a4',
    damage: 11,
    burst: 3,
    interval: 2.1,
    tip: 'Heavy Katarn armour and a three-shot burst. Attack between bursts.',
  },
  'clone-arc': {
    name: 'ARC trooper',
    hp: 125,
    speed: 5.8,
    stopRange: 10,
    colour: '#418ed3',
    damage: 9,
    burst: 2,
    interval: 1.3,
    tip: 'Fast lateral dodges and paired shots. Track the sidestep before striking.',
  },
  'clone-heavy': {
    name: 'Clone heavy gunner',
    hp: 165,
    speed: 2.3,
    stopRange: 17,
    colour: '#bdad53',
    damage: 8,
    burst: 5,
    interval: 3,
    tip: 'Five-shot Z-6 suppression bursts, followed by a long cooling window.',
  },
  'clone-marksman': {
    name: 'Clone marksman',
    hp: 80,
    speed: 2.7,
    stopRange: 30,
    fireRange: 55,
    colour: '#769278',
    damage: 28,
    interval: 3.2,
    tip: 'A red targeting beam warns before a precision shot. Move behind cover.',
  },
  'clone-rocketeer': {
    name: 'Clone rocket specialist',
    hp: 110,
    speed: 2.8,
    stopRange: 22,
    colour: '#d58d50',
    damage: 30,
    interval: 4.3,
    tip: 'Leave the orange impact ring before the explosive lands. Saber guard cannot stop splash damage.',
  },
  'clone-medic': {
    name: 'Clone combat medic',
    hp: 100,
    speed: 3.1,
    stopRange: 16,
    colour: '#71ac89',
    damage: 7,
    interval: 1.8,
    tip: 'Green medical packs identify a trooper who heals wounded squadmates.',
  },
  'clone-engineer': {
    name: 'Clone combat engineer',
    hp: 115,
    speed: 3,
    stopRange: 15,
    colour: '#dca545',
    damage: 8,
    interval: 1.7,
    tip: 'A backpack projector gives nearby clones temporary shields. Destroy it first.',
  },
  'clone-jet': {
    name: 'Clone jet trooper',
    hp: 105,
    speed: 4.7,
    stopRange: 15,
    colour: '#79acc0',
    damage: 8,
    burst: 2,
    interval: 1.8,
    tip: 'Jetpack troops hover over gaps and strafe sideways. Lead their movement.',
  },
  'clone-shock': {
    name: 'Coruscant Guard grenadier',
    hp: 145,
    speed: 3.7,
    stopRange: 11,
    colour: '#b7464c',
    damage: 24,
    interval: 3.5,
    tip: 'Red armour and a wide concussion-grenade warning. Keep outside the marked radius.',
  },
};

export function cloneRosterFor(planet) {
  const ids = Object.keys(cloneVariants),
    offset = [...planet].reduce((n, c) => n + c.charCodeAt(0), 0) % 9;
  const specialists = ids.slice(1);
  return [ids[0], ...specialists.slice(offset), ...specialists.slice(0, offset)];
}

export function buildCloneEnemy(id, scene) {
  const config = cloneVariants[id],
    enemy = buildHero('rex', scene);
  if (enemy.offhand) {
    enemy.offhand.parent.remove(enemy.offhand);
    enemy.offhand = null;
  }
  Object.assign(enemy, {
    kind: 'clone',
    variant: id,
    faction: 'republic',
    hp: config.hp,
    maxHp: config.hp,
    variantSpeed: config.speed,
    stopRange: config.stopRange,
    fireRange: config.fireRange || 42,
    shield: 0,
    shieldDelay: 0,
    telegraph: 0,
    rolling: false,
    fallVelocity: 0,
    tacticClock: 3,
    castTime: 0,
    burstRemaining: 0,
    firing: 0,
    phase: Math.random() * 6,
  });
  const painted = new Set();
  enemy.body.traverse((o) => {
    if (!o.isMesh) return;
    for (const surface of Array.isArray(o.material) ? o.material : [o.material]) {
      if (surface.color?.getHexString() === '3c6e9e' && !painted.has(surface)) {
        surface.color.set(config.colour);
        painted.add(surface);
      }
    }
  });
  const trim = material(config.colour),
    dark = material('#28333b'),
    armour = material('#d9dedb');
  if (id === 'clone-commando') {
    enemy.body.scale.set(1.2, 1.03, 1.18);
    box(enemy.body, armour, [0.72, 0.38, 0.15], [0, 1.65, -0.25]);
    box(enemy.body, dark, [0.62, 0.72, 0.35], [0, 1.5, 0.35]);
    box(
      enemy.body,
      material('#65d7f9', { emissive: '#37aeef', emissiveIntensity: 1 }),
      [0.29, 0.045, 0.04],
      [0, 2.27, -0.3]
    );
  }
  if (
    ['clone-heavy', 'clone-rocketeer', 'clone-engineer', 'clone-medic', 'clone-jet'].includes(id)
  ) {
    box(enemy.body, trim, [0.54, 0.65, 0.35], [0, 1.55, 0.36]);
  }
  if (id === 'clone-medic') {
    box(enemy.body, armour, [0.26, 0.08, 0.04], [0, 1.6, 0.56]);
    box(enemy.body, armour, [0.08, 0.26, 0.04], [0, 1.6, 0.56]);
  }
  if (!['clone-heavy', 'clone-rocketeer', 'clone-marksman', 'clone-arc'].includes(id)) {
    box(enemy.weapon, dark, [0.15, 0.14, 0.5], [0, 0.04, -0.19]);
    box(enemy.weapon, trim, [0.13, 0.16, 0.3], [0, 0.04, 0.16]);
    rod(enemy.weapon, dark, [0, 0.04, -0.4], [0, 0.04, -0.9], 0.035);
    enemy.muzzleFlash.position.z = -0.94;
  }
  if (id === 'clone-heavy') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      rod(
        enemy.weapon,
        dark,
        [Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.2],
        [Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.9],
        0.026
      );
    }
  } else if (id === 'clone-rocketeer') {
    rod(enemy.weapon, trim, [0, 0.13, 0.15], [0, 0.13, -0.95], 0.14);
  } else if (id === 'clone-marksman') {
    rod(enemy.weapon, dark, [0, 0.04, -0.3], [0, 0.04, -1.15], 0.04);
    rod(enemy.weapon, dark, [0, 0.19, -0.12], [0, 0.19, -0.45], 0.065);
  }
  if (['clone-arc', 'clone-shock'].includes(id)) {
    ellipsoid(enemy.body, trim, [0.28, 0.09, 0.24], [0.38, 1.91, 0]);
    box(enemy.body, dark, [0.65, 0.45, 0.08], [0, 0.87, 0.15]);
  }
  if (id === 'clone-engineer') rod(enemy.body, trim, [0.22, 1.7, 0.4], [0.22, 2.75, 0.4], 0.03);
  if (id === 'clone-jet') {
    enemy.root.userData.flying = true;
    enemy.jetFlames = [];
    for (const side of [-1, 1]) {
      rod(enemy.body, trim, [side * 0.24, 1.2, 0.4], [side * 0.24, 1.95, 0.4], 0.1);
      const flame = mesh(
        new THREE.ConeGeometry(0.08, 0.45, 8),
        material('#83dfff', { emissive: '#38bfff', emissiveIntensity: 2 }),
        enemy.body,
        side * 0.24,
        0.99,
        0.4
      );
      flame.rotation.z = Math.PI;
      enemy.jetFlames.push(flame);
    }
  }
  const shield = mesh(
    new THREE.SphereGeometry(1.1, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#79b8ff',
      transparent: true,
      opacity: 0.12,
      wireframe: true,
      depthWrite: false,
    }),
    enemy.root,
    0,
    1.3,
    0
  );
  shield.visible = false;
  shield.userData.noCombatCollision = true;
  enemy.cloneShield = shield;
  consolidateRig(enemy.body);
  return enemy;
}

function warning(enemy, aim, api, radius) {
  const ring = mesh(
    new THREE.TorusGeometry(radius, 0.06, 6, 40),
    new THREE.MeshBasicMaterial({ color: '#ff9c62', transparent: true, opacity: 0.9 }),
    api.scene,
    aim.x,
    0.08,
    aim.z
  );
  ring.rotation.x = Math.PI / 2;
  api.effects.push({ mesh: ring, life: 1.2, max: 1.2, size: 1, warning: true });
}
function shoot(enemy, target, api) {
  const config = cloneVariants[enemy.variant];
  const origin = enemy.root.position.clone().add(new THREE.Vector3(0, 1.6, 0));
  const bolt = api.fire(origin, target, false, config.damage);
  bolt.mesh.material.color.set('#65bcff');
  enemy.firing = 0.15;
}
export function stepClone(enemy, dt, api) {
  const config = cloneVariants[enemy.variant];
  enemy.tacticClock -= dt;
  enemy.firing = Math.max(0, enemy.firing - dt);
  enemy.cloneShield.visible = enemy.shield > 0;
  if (enemy.variant === 'clone-jet') {
    enemy.root.position.y = 1.8 + Math.sin(api.time * 2 + enemy.phase) * 0.4;
    const a = enemy.root.rotation.y;
    api.move(
      enemy.root,
      Math.cos(a) * Math.sin(api.time + enemy.phase) * dt * 2,
      -Math.sin(a) * Math.sin(api.time + enemy.phase) * dt * 2
    );
    for (const flame of enemy.jetFlames) flame.scale.y = 0.8 + Math.sin(api.time * 20) * 0.2;
  }
  if (enemy.variant === 'clone-arc' && enemy.tacticClock <= 0 && api.distance < 24) {
    enemy.tacticClock = 2.2;
    const side = Math.sin(api.time + enemy.phase) > 0 ? 1 : -1,
      a = enemy.root.rotation.y;
    for (let i = 0; i < 8; i++)
      api.move(enemy.root, Math.cos(a) * side * 0.23, -Math.sin(a) * side * 0.23);
  }
  if (['clone-medic', 'clone-engineer'].includes(enemy.variant) && enemy.tacticClock <= 0) {
    enemy.tacticClock = 6;
    const friends = api.enemies.filter(
      (e) =>
        !e.dead &&
        e.faction === 'republic' &&
        e.root.position.distanceTo(enemy.root.position) < 10 &&
        (enemy.variant !== 'clone-medic' ||
          (treatmentCompatible(enemy, e) && treatmentVisible(enemy, e, api.lineOfSight)))
    );
    for (const friend of friends) {
      if (enemy.variant === 'clone-medic') friend.hp = Math.min(friend.maxHp, friend.hp + 24);
      else friend.shield = Math.max(friend.shield, 30);
    }
    api.pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)), config.colour, 3);
  }
  if (enemy.burstRemaining > 0) {
    enemy.burstDelay -= dt;
    if (enemy.burstDelay <= 0) {
      shoot(enemy, enemy.burstTarget, api);
      enemy.burstRemaining--;
      enemy.burstDelay = 0.13;
    }
  }
  if (enemy.castTime > 0) {
    enemy.castTime -= dt;
    if (enemy.castTime <= 0) {
      if (enemy.variant === 'clone-marksman') shoot(enemy, enemy.castTarget, api);
      else {
        api.pulse(enemy.castTarget, '#f6a76a', enemy.variant === 'clone-shock' ? 4.5 : 3.5);
        if (api.player.distanceTo(enemy.castTarget) < (enemy.variant === 'clone-shock' ? 4.5 : 3.5))
          api.harm(config.damage, enemy.castTarget, true);
      }
    }
  }
}
export function cloneAttack(enemy, origin, aim, api) {
  const config = cloneVariants[enemy.variant];
  if (!config) return false;
  enemy.cooldown = config.interval;
  if (['clone-marksman', 'clone-rocketeer', 'clone-shock'].includes(enemy.variant)) {
    enemy.castTime = enemy.variant === 'clone-marksman' ? 1 : 1.2;
    enemy.castTarget = aim.clone();
    if (enemy.variant !== 'clone-marksman') {
      enemy.castTarget.y = 0;
      warning(enemy, enemy.castTarget, api, enemy.variant === 'clone-shock' ? 4.5 : 3.5);
    } else {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([origin, aim]),
        new THREE.LineBasicMaterial({ color: '#f17c7c', transparent: true, opacity: 0.8 })
      );
      api.scene.add(line);
      api.effects.push({ mesh: line, life: 1, max: 1, size: 1, fixed: true });
    }
  } else {
    shoot(enemy, aim, api);
    enemy.burstRemaining = (config.burst || 1) - 1;
    enemy.burstTarget = aim.clone();
    enemy.burstDelay = 0.13;
  }
  return true;
}
