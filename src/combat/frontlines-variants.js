import {
  eraEnemyVariants,
  dressEraEnemy,
  eraEnemyAttack,
  stepEraEnemy,
} from '../characters/era-enemies.js';
import { treatmentCompatible, treatmentVisible } from './support-care.js';
import { storyBosses, stepBoss, bossAttack, bossTactics } from './frontlines-bosses.js';
import { cloneVariants, stepClone, cloneAttack } from '../characters/frontlines-clones.js';
import { THREE, material, mesh, box } from '../world/frontlines-primitives.js';
import { rod, ellipsoid, consolidateRig } from '../characters/frontlines-models.js';
export const enemyVariants = {
  ...eraEnemyVariants,
  'trail-commando': {
    base: 'commando',
    name: 'BX trail sentry',
    hp: 105,
    colour: '#a28b58',
    tip: 'Amber beams show its search direction. Circle behind for a quiet knife strike; gunfire alerts nearby sentries.',
  },
  ...cloneVariants,
  ...Object.fromEntries(
    Object.entries(storyBosses).map(([id, c]) => [
      id,
      {
        ...c,
        tip: bossTactics[id],
      },
    ])
  ),
  'scatter-droid': {
    base: 'heavy',
    name: 'B2 scatter sentry',
    hp: 125,
    colour: '#8b806c',
    tip: 'Its three-bolt spread can be blocked or deflected. Close between volleys.',
  },
  commander: {
    base: 'droid',
    name: 'OOM command droid',
    hp: 100,
    colour: '#dac05c',
    tip: 'Interrupt its yellow command pulse before nearby droids gain faster attacks.',
  },
  repair: {
    base: 'security',
    name: 'B1 field repair droid',
    hp: 65,
    colour: '#79c79b',
    tip: 'Destroy repair packs first; their green beam restores nearby droids.',
  },
  assassin: {
    base: 'commando',
    name: 'BX infiltration assassin',
    hp: 100,
    colour: '#b784c5',
    speed: 6.2,
    stopRange: 2.5,
    tip: 'A faint violet silhouette remains while cloaked. Watch its decloak before the lunge.',
  },
  'sniper-droideka': {
    base: 'droideka',
    name: 'Droideka marksman',
    hp: 185,
    colour: '#db8395',
    stopRange: 34,
    fireRange: 60,
    tip: 'Its red sight line locks a position before a charged bolt. Move or time a saber parry.',
  },
  crab: {
    base: 'spider',
    name: 'LM-432 crab droid',
    hp: 220,
    colour: '#b89c6d',
    stopRange: 5,
    speed: 3.8,
    tip: 'The amber pincer charge warns before its rush. Step aside and attack during recovery.',
  },
  geonosian: {
    base: 'probe',
    name: 'Geonosian sonic warrior',
    hp: 80,
    colour: '#c8b36f',
    speed: 4.4,
    stopRange: 15,
    tip: 'Winged attackers cross gaps. Green sonic rings can be blocked with a saber, but cannot be reflected.',
  },
  mining: {
    base: 'heavy',
    name: 'Mustafar mining security droid',
    hp: 165,
    colour: '#f38a48',
    stopRange: 6,
    speed: 2.5,
    tip: 'Its thermal cutter marks the floor before ignition. Guard does not stop the heat.',
  },
  'fallen-anakin': {
    base: 'boss',
    name: 'Anakin Skywalker, fallen Jedi',
    hp: 440,
    colour: '#70c6ff',
    stopRange: 2.4,
    speed: 4.7,
    tip: 'Do not trade strikes into counterguard. Parry the warned saber lunge to expose him.',
  },
};
export function decorateVariant(enemy, id) {
  const config = enemyVariants[id];
  if (!config) return;
  enemy.variant = id;
  enemy.hp = config.hp;
  enemy.maxHp = config.hp;
  enemy.stopRange = config.stopRange;
  enemy.fireRange = config.fireRange;
  enemy.variantSpeed = config.speed;
  enemy.tacticClock = 2;
  enemy.castTime = 0;
  enemy.stanceTime = 0;
  const gold = material(config.colour),
    dark = material('#333d42'),
    glow = material(config.colour, { emissive: config.colour, emissiveIntensity: 1.3 });
  if (config.eraUnit) {
    dressEraEnemy(enemy, id);
    return;
  }
  const body = enemy.body;
  if (id === 'commander') {
    box(body, gold, [0.4, 0.25, 0.06], [0, 1.65, -0.22]);
    rod(body, dark, [0.2, 1.6, 0.2], [0.2, 2.7, 0.2], 0.025);
    ellipsoid(body, glow, [0.05, 0.05, 0.05], [0.2, 2.7, 0.2]);
  } else if (id === 'repair') {
    box(body, gold, [0.65, 0.75, 0.4], [0, 1.5, 0.3]);
    for (const side of [-1, 1]) {
      rod(body, dark, [side * 0.2, 1.8, 0.4], [side * 0.6, 1.4, 0.45], 0.045);
      mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12), gold, body, side * 0.6, 1.35, 0.45);
    }
  } else if (id === 'assassin') {
    const cloak = mesh(
      new THREE.ConeGeometry(0.6, 1.7, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#70597d',
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
      }),
      body,
      0,
      1.2,
      0.18
    );
    box(body, glow, [0.26, 0.035, 0.05], [0, 2.15, -0.24]);
  } else if (id === 'sniper-droideka') {
    for (const side of [-1, 1])
      rod(body, dark, [side * 0.7, 1.5, -0.3], [side * 0.7, 1.5, -1.8], 0.055);
    ellipsoid(body, glow, [0.1, 0.1, 0.1], [0, 2.15, -0.35]);
  } else if (id === 'crab') {
    body.scale.set(1.3, 1.1, 1.3);
    for (const side of [-1, 1]) {
      rod(body, gold, [side * 0.7, 1.2, -0.3], [side * 1.3, 0.7, -1.3], 0.16);
      rod(body, dark, [side * 1.3, 0.7, -1.3], [side * 0.8, 0.6, -1.9], 0.12);
      rod(body, gold, [side * 1.3, 0.7, -1.3], [side * 1.6, 0.6, -1.8], 0.1);
    }
  } else if (id === 'geonosian') {
    for (const child of [...body.children]) {
      body.remove(child);
      child.traverse((o) => o.geometry?.dispose());
    }
    const shell = material('#987958'),
      wing = material('#c1bda1', { side: THREE.DoubleSide, transparent: true, opacity: 0.45 });
    ellipsoid(body, shell, [0.24, 0.5, 0.22], [0, 1.5, 0]);
    ellipsoid(body, shell, [0.22, 0.28, 0.19], [0, 2.1, -0.08]);
    for (const side of [-1, 1]) {
      ellipsoid(body, glow, [0.06, 0.07, 0.025], [side * 0.13, 2.16, -0.23]);
      for (let i = 0; i < 2; i++) {
        const shape = ellipsoid(
          body,
          wing,
          [0.85, 0.23, 0.025],
          [side * 0.62, 1.7 + i * 0.35, 0.2]
        );
        shape.rotation.z = side * (0.35 - i * 0.8);
        enemy.root.userData.wings ||= [];
        enemy.root.userData.wings.push(shape);
      }
      for (let i = 0; i < 3; i++)
        rod(body, shell, [side * 0.15, 1.45 - i * 0.2, 0], [side * 0.55, 1 - i * 0.1, -0.2], 0.035);
    }
    rod(body, dark, [0.25, 1.65, -0.1], [0.25, 1.65, -0.8], 0.07);
    enemy.root.userData.flying = true;
  } else if (id === 'mining') {
    for (const side of [-1, 1]) {
      box(body, gold, [0.35, 0.45, 0.35], [side * 0.4, 1.65, 0]);
      rod(body, dark, [side * 0.4, 1.5, 0], [side * 0.5, 1.2, -0.75], 0.12);
    }
    mesh(new THREE.TorusGeometry(0.24, 0.08, 8, 16), glow, body, 0.5, 1.2, -0.8);
    box(body, dark, [0.55, 0.65, 0.5], [0, 1.5, 0.35]);
  }
  consolidateRig(body);
}
function beam(api, origin, target, colour, duration = 0.6) {
  const geometry = new THREE.BufferGeometry().setFromPoints([origin, target]);
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.85 })
  );
  api.scene.add(line);
  api.effects.push({ mesh: line, life: duration, max: duration, size: 1, fixed: true });
}
export function stepEnemyVariant(enemy, dt, api) {
  const id = enemy.variant;
  if (stepEraEnemy(enemy, dt, api)) return;
  if (storyBosses[id]) {
    stepBoss(enemy, dt, api);
    return;
  }
  if (cloneVariants[id]) {
    stepClone(enemy, dt, api);
    return;
  }
  if (!id) return;
  enemy.tacticClock -= dt;

  if (id === 'geonosian')
    for (const [i, wing] of (enemy.root.userData.wings || []).entries())
      wing.rotation.y = Math.sin(api.time * 22 + i) * 0.35;
  if (id === 'assassin') {
    const concealed = api.distance > 7 && Math.floor(api.time / 5) % 2 === 0;
    enemy.cloaked = concealed;
    enemy.body.traverse((o) => {
      if (o.isMesh && o.material && !o.material.isShaderMaterial) {
        o.material.transparent = true;
        o.material.opacity = concealed ? 0.2 : 1;
      }
    });
  }
  if (id === 'fallen-anakin') {
    enemy.stanceTime -= dt;
    if (enemy.stanceTime <= 0) {
      enemy.counterguard = enemy.hp > enemy.maxHp * 0.35;
      enemy.stanceTime = enemy.counterguard ? 2 : 3;
    }
    if (enemy.counterguard && enemy.stanceTime < 0.25) {
      enemy.counterguard = false;
      enemy.stanceTime = 3;
    }
  }
  if (enemy.castTime > 0) {
    enemy.castTime -= dt;
    if (enemy.castTime <= 0) {
      if (id === 'sniper-droideka')
        api.fire(
          enemy.root.position.clone().add(new THREE.Vector3(0, 1.6, 0)),
          enemy.castTarget,
          false,
          32
        );
      if (id === 'crab') {
        const direction = enemy.castTarget.clone().sub(enemy.root.position);
        direction.y = 0;
        const travel = Math.min(8, Math.max(0, direction.length() - 0.75));
        direction.normalize();
        for (let i = 0; i < 15; i++)
          api.move(enemy.root, (direction.x * travel) / 15, (direction.z * travel) / 15);
        if (enemy.root.position.distanceTo(api.player) < 3.5) api.harm(28, enemy.root.position);
      }
      if (id === 'assassin') {
        const d = enemy.castTarget.clone().sub(enemy.root.position);
        d.y = 0;
        d.normalize();
        api.move(enemy.root, d.x * 1.5, d.z * 1.5);
        if (enemy.root.position.distanceTo(api.player) < 3.2) api.harm(20, enemy.root.position);
      }
      if (id === 'repair' || id === 'commander') {
        const friends = api.enemies.filter(
          (e) => e !== enemy && !e.dead && e.root.position.distanceTo(enemy.root.position) < 14
        );
        if (id === 'commander') {
          for (const friend of friends) friend.rallied = 5;
          api.pulse(enemy.root.position.clone(), '#e9cd71', 4);
        } else {
          const target = enemy.repairTarget;
          if (
            target &&
            friends.includes(target) &&
            treatmentCompatible(enemy, target) &&
            treatmentVisible(enemy, target, api.lineOfSight)
          )
            target.hp = Math.min(target.maxHp, target.hp + 26);
          enemy.repairTarget = null;
        }
      }
      if (id === 'mining' && api.player.distanceTo(enemy.castTarget) < 3.5)
        api.harm(26, enemy.castTarget, true);
      if (id === 'fallen-anakin' && api.distance < 5) {
        api.harm(enemy.hp < enemy.maxHp * 0.35 ? 35 : 27, enemy.root.position);
        api.pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), '#7dccff', 2);
      }
      enemy.cooldown = Math.max(enemy.cooldown, id === 'fallen-anakin' ? 1.2 : 2.5);
    }
  }
  if (enemy.tacticClock <= 0 && (id === 'commander' || id === 'repair')) {
    enemy.tacticClock = id === 'repair' ? 5 : 8;
    const friends = api.enemies.filter(
      (e) => e !== enemy && !e.dead && e.root.position.distanceTo(enemy.root.position) < 14
    );
    const target =
      id === 'repair'
        ? friends
            .filter(
              (e) =>
                e.hp < e.maxHp &&
                treatmentCompatible(enemy, e) &&
                treatmentVisible(enemy, e, api.lineOfSight)
            )
            .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
        : friends[0];
    if (target) {
      if (id === 'repair') enemy.repairTarget = target;
      enemy.castTime = 1.2;
      enemy.cooldown = Math.max(enemy.cooldown, 1.4);
      beam(
        api,
        enemy.root.position.clone().add(new THREE.Vector3(0, 1.7, 0)),
        target.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
        id === 'repair' ? '#91e6a8' : '#e9cd71',
        1.2
      );
    }
  }
}
export function variantAttack(enemy, origin, aim, api) {
  if (eraEnemyAttack(enemy, origin, aim, api)) return true;
  if (storyBosses[enemy.variant]) return bossAttack(enemy, origin, aim, api);
  if (cloneVariants[enemy.variant]) return cloneAttack(enemy, origin, aim, api);
  const id = enemy.variant;
  if (
    ![
      'sniper-droideka',
      'crab',
      'geonosian',
      'scatter-droid',
      'mining',
      'fallen-anakin',
      'assassin',
    ].includes(id)
  )
    return false;
  if (id === 'geonosian') {
    const bolt = api.fire(origin, aim, false, 10);
    if (bolt) {
      bolt.mesh.geometry.dispose();
      bolt.mesh.geometry = new THREE.TorusGeometry(0.32, 0.06, 6, 20);
      bolt.mesh.material.color.set('#68ed78');
      bolt.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), bolt.direction);
      bolt.speed = 25;
      bolt.unblockable = false;
      bolt.deflectable = false;
    }
    api.pulse(origin, '#68ed78', 0.7);
    enemy.cooldown = 2;
    return true;
  }
  if (id === 'scatter-droid') {
    const direction = aim.clone().sub(origin).normalize();
    for (const angle of [-0.08, 0, 0.08]) {
      const target = origin.clone().add(
        direction
          .clone()
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
          .multiplyScalar(25)
      );
      const bolt = api.fire(origin, target, false, 8);
      if (bolt) {
        bolt.speed = 27;
        bolt.unblockable = false;
        bolt.deflectable = true;
      }
    }
    enemy.cooldown = 2.4;
    return true;
  }
  enemy.castTime =
    id === 'assassin' ? 0.45 : id === 'fallen-anakin' ? 0.65 : id === 'mining' ? 1.1 : 1.4;
  enemy.castTarget = aim.clone();
  enemy.cooldown = enemy.castTime + 2;
  if (id === 'sniper-droideka' || id === 'fallen-anakin')
    beam(api, origin, aim, id === 'fallen-anakin' ? '#87d6ff' : '#f1879a', enemy.castTime);
  else {
    const ring = mesh(
      new THREE.TorusGeometry(3.5, 0.07, 6, 40),
      new THREE.MeshBasicMaterial({ color: '#f5b873', transparent: true, opacity: 0.8 }),
      api.scene,
      aim.x,
      0.1,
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
  }
  return true;
}
