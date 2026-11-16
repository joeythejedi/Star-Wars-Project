import {
  beginHunterGrapple,
  resolveHunterGrapple,
  stepHunterGrapple,
  interruptHunterGrapple,
} from '../grapple-hunter.js';
import {
  dressGrappleHunter,
  poseHunterGrapple,
} from '../../characters/models/grapple-hunter-model.js';
import { styleEnemyProjectile, spreadEnemyAim } from '../enemy-projectile-style.js';
import { dressExpansionEnemy } from '../../characters/models/expansion-enemy-models.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
const shotColor = (id) =>
  id.startsWith('sith')
    ? '#ff6565'
    : id.startsWith('republic')
      ? '#75c9ff'
      : id.startsWith('jedi') || id.startsWith('temple')
        ? '#9be6b0'
        : '#ffd27c';
export { eraEnemyVariants } from '../enemy-catalog.js';
import { eraEnemyVariants } from '../enemy-catalog.js';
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
  dressExpansionEnemy(enemy, c);
  if (c.grapple) dressGrappleHunter(enemy);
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
  if (eraEnemyVariants[enemy.variant]?.role !== 'vanguard') return true;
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
  enemy.castTime = c.cast ?? enemy.castTime;
  enemy.castDuration = enemy.castTime;
  enemy.castYaw = Math.atan2(origin.x - aim.x, origin.z - aim.z);
  enemy.castTarget = aim.clone();
  enemy.castOrigin = origin.clone();
  enemy.castKind = 'era-' + c.role;
  if (c.grapple) beginHunterGrapple(enemy, api);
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
  interruptHunterGrapple(enemy);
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
  if (c.grapple) poseHunterGrapple(enemy);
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
  if (c.grapple) stepHunterGrapple(enemy, dt, api);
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
        const count = c.reinforcementUnit ? c.pellets || 1 : 1;
        for (let i = 0; i < count; i++) {
          const aim =
            count > 1
              ? spreadEnemyAim(enemy.castOrigin, enemy.castTarget, i, count, c.spread || 0.25)
              : enemy.castTarget;
          const b = api.fire(enemy.castOrigin, aim, false, c.attackDamage ?? 11);
          if (b) {
            b.mesh.material.color.set(shotColor(enemy.variant));
            b.deflectable = !c.unreflectable;
            styleEnemyProjectile(b, c);
          }
        }
      }
      if (--enemy.eraBurst.remaining > 0) enemy.eraBurst.time = c.burstInterval ?? 0.18;
      else enemy.eraBurst = null;
    }
  }
  if (enemy.castTime > 0) {
    enemy.castTime = Math.max(0, enemy.castTime - dt);
    enemy.castLock = true;
    if (!enemy.castTime) {
      enemy.castLock = false;
      enemy.recovery = c.recoveryTime ?? 1.1;
      const p = enemy.root.position,
        target = enemy.castTarget;
      if (c.grapple && enemy.grappleCast) {
        resolveHunterGrapple(enemy, api);
      } else if (['duelist', 'sentinel', 'guardian'].includes(c.role)) {
        enemy.eraSwing = 0.28;
        if (
          api.player.distanceTo(p) < (c.meleeRange ?? 4.1) &&
          api.player.distanceTo(target) < 2.8 &&
          api.lineOfSight(p, api.player)
        )
          api.harm(c.meleeDamage ?? (c.role === 'guardian' ? 28 : 17), p, false);
        api.pulse(target, c.colour, 0.8);
      } else if (api.lineOfSight(enemy.castOrigin, target)) {
        const count = c.pellets ?? (c.role === 'scatter' ? 3 : 1);
        if ((c.burst ?? (c.role === 'rifle' ? 2 : 1)) > 1)
          enemy.eraBurst = { time: c.burstInterval ?? 0.18, remaining: (c.burst ?? 2) - 1 };
        for (let i = 0; i < count; i++) {
          const to = c.reinforcementUnit
            ? spreadEnemyAim(enemy.castOrigin, target, i, count, c.spread || 0.25)
            : target.clone();
          if (count > 1 && !c.reinforcementUnit)
            to.x += (i - (count - 1) / 2) * (c.spread ?? (c.role === 'scatter' ? 1.6 : 0.25));
          const bolt = api.fire(
            enemy.castOrigin,
            to,
            false,
            c.attackDamage ?? (c.role === 'sniper' ? 24 : c.role === 'grenadier' ? 22 : 11)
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
            bolt.speed = c.shotSpeed ?? bolt.speed;
            bolt.deflectable = !c.unreflectable;
            bolt.unblockable = false;
            bolt.mesh.material.color.set(c.role === 'caster' ? c.colour : shotColor(enemy.variant));
            if (c.role === 'grenadier') bolt.mesh.scale.multiplyScalar(2.2);
            styleEnemyProjectile(bolt, c);
          }
        }
      }
      enemy.cooldown =
        c.interval ??
        (c.role === 'sentinel' && !enemy.eraFollowup ? 0.18 : c.role === 'guardian' ? 2 : 1.3);
      enemy.eraFollowup = c.role === 'sentinel' ? !enemy.eraFollowup : false;
    }
  }
  enemy.castLock = enemy.castTime > 0 || enemy.recovery > 0;
  return true;
}
