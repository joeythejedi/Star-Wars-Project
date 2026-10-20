import { heroes } from './frontlines-heroes.js';
import { buildHero } from './frontlines-models.js';
import { createEnemy } from './frontlines-enemies.js';

export function createActor(kind, scene) {
  return heroes[kind] ? buildHero(kind, scene) : createEnemy(kind, scene);
}
export function animateActor(actor, time, moving, attacking = 0, guarding = false) {
  if (actor.kind === 'droideka') {
    actor.root.userData.wheel.visible = actor.rolling;
    actor.root.userData.wheel.rotation.x = -time * 9;
    actor.root.userData.deployedParts.forEach((part) => {
      part.visible = !actor.rolling;
    });
    actor.body.position.y = actor.rolling ? 0 : Math.sin(time * 2) * 0.018;
    return;
  }
  if (actor.kind === 'spider') {
    actor.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(time * 7 + (i * Math.PI) / 2) * moving * 0.16;
    });
    actor.body.position.y = Math.sin(time * 7) * moving * 0.04;
    return;
  }
  actor.body.rotation.z = actor.stun > 0 ? Math.sin(time * 22) * 0.1 : 0;
  const stride = Math.sin(time * 10 + actor.phase) * Math.min(moving, 1) * 0.65;
  actor.legs[0].rotation.x = stride;
  actor.legs[1].rotation.x = -stride;
  actor.legs.slice(2).forEach((leg, i) => {
    leg.rotation.x = i % 2 ? stride : -stride;
  });
  actor.body.position.y = Math.abs(Math.sin(time * 10 + actor.phase)) * 0.05 * Math.min(moving, 1);
  if (actor.kind === 'stap') {
    actor.body.position.y = 0.65 + Math.sin(time * 3) * 0.12;
    actor.legs.forEach((leg) => {
      leg.rotation.x = -0.35;
    });
  }
  actor.knees?.forEach((joint, i) => {
    joint.rotation.x =
      Math.max(0, Math.sin(time * 10 + actor.phase + i * Math.PI)) * Math.min(moving, 1) * 0.55;
  });
  actor.elbows?.forEach((joint, i) => {
    joint.rotation.x = attacking && i === 1 ? -0.25 : -0.1;
  });
  actor.arms[0].rotation.x = guarding ? 1.1 : -stride * 0.5;
  actor.arms[1].rotation.x = actor.isForce ? (guarding ? 1.1 : attacking ? 1.0 : -0.25) : 0.95;
  actor.arms[1].rotation.z = attacking ? Math.sin(attacking * Math.PI) * 1.4 : guarding ? -0.5 : 0;
  if (actor.kind === 'plagueis') {
    actor.arms.forEach((arm) => {
      arm.rotation.x = attacking || guarding ? 1.1 : 0.15;
    });
  }
  if (actor.kind === 'dooku' && attacking) actor.arms[0].rotation.x = 1.1;
  actor.weapon.rotation.x = actor.isForce || actor.kind === 'boss' ? 0 : -0.95;
  if (actor.offhand) {
    actor.arms[0].rotation.x = guarding ? 1.2 : attacking ? 1.0 : -0.2;
    actor.arms[0].rotation.z = attacking ? -Math.sin(attacking * Math.PI) * 1.2 : 0.3;
  }
  actor.weapon.rotation.y = attacking
    ? Math.sin(attacking * Math.PI) * 1.5
    : actor.isForce
      ? -0.65
      : 0;
  if (actor.isForce && !attacking && !guarding) actor.arms[1].rotation.z = -0.35;
}
