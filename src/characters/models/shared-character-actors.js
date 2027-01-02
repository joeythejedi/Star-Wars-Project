import { registerCharacterFeet } from '../animation/character-footwork.js';
import {
  captureCharacterMotion,
  applyCharacterAbilityGesture,
  poseAuxiliaryLimbs,
} from '../animation/character-presentation.js';
import { poseEnemyReaction } from '../../combat/enemy-reactions.js';
import { loadCharacterArt, animateCharacterArt } from './character-assets.js';
import { installCharacterSkin } from './character-skin.js';
import { refineCharacterMotion } from '../animation/character-motion.js';
import { buildGrievous, animateGrievous } from './frontlines-grievous.js';
import { heroes } from '../definitions/hero-catalog.js';
import { buildHero } from './frontlines-models.js';
import { createEnemy } from '../../combat/frontlines-enemies.js';

export function createActor(kind, scene, { authored = true, artManifest } = {}) {
  if (kind === 'grievous') {
    const actor = buildGrievous(scene);
    registerCharacterFeet(actor);
    return actor;
  }
  const actor = heroes[kind] ? buildHero(kind, scene) : createEnemy(kind, scene);
  // At the world shadow texel size, small fittings and transparent layers
  // only add noise to the silhouette. Leave limbs and primary armour intact.
  actor.root.traverse((part) => {
    if (!part.castShadow || !part.isMesh || part.isSkinnedMesh) return;
    const g = part.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (
      part.material.transparent ||
      g.boundingSphere.radius * Math.max(part.scale.x, part.scale.y, part.scale.z) < 0.14
    )
      part.castShadow = false;
  });
  installCharacterSkin(actor);
  registerCharacterFeet(actor);
  if (authored) loadCharacterArt(actor, artManifest);
  return actor;
}
export function animateActor(
  actor,
  time,
  moving,
  attacking = 0,
  guarding = false,
  reloadProgress = -1
) {
  const motion = captureCharacterMotion(actor, time, moving, attacking, guarding, reloadProgress);
  if (actor.kind === 'durge') {
    const lashes = actor.weapon?.getObjectByName('durge-primary-tendrils');
    if (lashes) {
      lashes.scale.z = 0.17 + Math.sin(Math.min(1, Math.max(0, attacking)) * Math.PI) * 0.83;
      lashes.rotation.y = Math.sin(time * 13) * 0.1 * attacking;
    }
  }
  if (actor.kind === 'grievous') {
    animateGrievous(actor, motion.clock, motion.weight, attacking, guarding);
    applyCharacterAbilityGesture(actor, time);
    poseEnemyReaction(actor);
    if (actor.climbing) {
      actor.arms.forEach((arm, i) => {
        arm.rotation.x = 1.1 + Math.sin(time * 12 + i) * 0.25;
      });
      actor.knees?.forEach((k) => (k.rotation.x = 0.9));
    }
    return;
  }
  if (actor.kind === 'droideka') {
    actor.root.userData.wheel.visible = actor.rolling;
    actor.root.userData.wheel.rotation.x = -motion.travel / 0.75;
    actor.root.userData.deployedParts.forEach((part) => {
      part.visible = !actor.rolling;
    });
    actor.body.position.y = actor.rolling ? 0 : Math.sin(motion.clock * 2) * 0.018;
    actor.body.rotation.set(0, 0, 0);
    poseEnemyReaction(actor);
    return;
  }
  if (actor.kind === 'spider') {
    actor.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(motion.phase + (i * Math.PI) / 2) * motion.weight * 0.16;
    });
    actor.body.position.y = Math.sin(motion.phase) * motion.weight * 0.04;
    actor.body.rotation.set(0, 0, 0);
    poseEnemyReaction(actor);
    return;
  }
  const gait = (actor.gait ||= {});
  gait.phase = motion.phase;
  gait.weight = motion.weight;
  moving = motion.weight;
  actor.body.userData.jetFlames?.forEach((flame) => {
    flame.visible = !!(actor.jetting || actor.rocketBooting);
    flame.scale.y = 1 + Math.sin(time * 36) * 0.2;
  });
  actor.body.rotation.x = 0;
  actor.body.rotation.y = 0;
  actor.body.rotation.z = actor.stun > 0 ? Math.sin(time * 22) * 0.1 : 0;
  const stride = Math.sin(gait.phase) * Math.min(moving, 1) * 0.65;
  actor.legs[0].rotation.x = stride;
  actor.legs[1].rotation.x = -stride;
  actor.legs.slice(2).forEach((leg, i) => {
    leg.rotation.x = i % 2 ? stride : -stride;
  });
  actor.body.position.y = Math.abs(Math.sin(gait.phase)) * 0.05 * Math.min(moving, 1);
  if (actor.kind === 'stap') {
    actor.body.position.y = 0.65 + Math.sin(motion.clock * 3) * 0.12;
    actor.legs.forEach((leg) => {
      leg.rotation.x = -0.35;
    });
  }
  actor.knees?.forEach((joint, i) => {
    joint.rotation.x =
      -Math.max(0, -Math.sin(gait.phase + i * Math.PI)) * Math.min(moving, 1) * 0.85;
  });
  actor.elbows?.forEach((joint, i) => {
    joint.rotation.x = attacking && i === 1 ? -0.25 : -0.1;
  });
  actor.arms[0].rotation.x = guarding ? 1.1 : -stride * 0.5;
  actor.arms[1].rotation.x = actor.isForce ? (guarding ? 1.1 : attacking ? 1.0 : -0.25) : 0.95;
  actor.arms[1].rotation.z = attacking ? Math.sin(attacking * Math.PI) * 1.4 : guarding ? -0.5 : 0;
  if (actor.kind === 'plagueis' || actor.kind === 'talzin') {
    actor.arms.forEach((arm) => {
      arm.rotation.x = attacking || guarding ? 1.1 : 0.15;
    });
  }
  if (actor.kind === 'embo' && actor.hat) {
    actor.hat.position.set(0, guarding ? -0.28 : 0.4, guarding ? -0.6 : 0);
    actor.hat.rotation.x = guarding ? Math.PI / 2 : 0;
    actor.arms[0].rotation.x = guarding ? 1.4 : 0.95;
    if (!guarding) {
      actor.arms[0].rotation.z = -0.3;
      if (actor.elbows?.[0]) actor.elbows[0].rotation.x = -0.75;
    }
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
  if (actor.kind === 'sidious' && actor.spinning) {
    actor.arms[1].rotation.set(1.2, 0, motion.clock * 20);
    actor.weapon.rotation.set(0, motion.clock * 24, 0);
  }
  if (actor.isForce && !attacking && !guarding) actor.arms[1].rotation.z = -0.35;
  if (actor.powerCell) {
    const smooth = (t) => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    };
    const kick = attacking > 0 ? Math.exp(-(1 - attacking) * 10) : 0;
    const dual = actor.offhand && ['cadbane', 'jango', 'rex', 'bokatan'].includes(actor.kind);
    const rightKick = dual && actor.firingHand === 0 ? 0 : kick;
    const leftKick = dual && actor.firingHand === 0 ? kick : 0;
    const breathing = Math.sin(time * 2.8) * 0.012;
    const sight = guarding ? 1.08 : 0.95;
    actor.arms[1].rotation.set(sight + rightKick * 0.19 + breathing, 0, -rightKick * 0.035);
    actor.arms[0].rotation.set(
      actor.kind === 'rex' ? 0.92 : -stride * 0.35,
      0,
      actor.kind === 'rex' ? 0.62 : 0
    );
    if (dual) {
      actor.arms[0].rotation.set(sight + leftKick * 0.17, 0, leftKick * 0.035);
      actor.offhand.rotation.set(-sight + leftKick * 0.09, 0, 0);
      actor.offhand.position.z = -0.06 + leftKick * 0.065;
      const flash = actor.offhand.getObjectByName('muzzle-flash');
      if (flash) flash.visible = actor.firingHand === 0 && attacking > 0.74 && reloadProgress < 0;
    }
    actor.weapon.rotation.set(-sight + rightKick * 0.09, 0, 0);
    actor.weapon.position.set(0, actor.weaponGripY ?? -0.74, -0.06 + rightKick * 0.065);
    actor.body.rotation.x = -kick * 0.025;
    actor.powerCell.position.set(0, -0.12, 0.01);
    actor.powerCell.visible = true;
    actor.muzzleFlash.visible =
      (!dual || actor.firingHand !== 0) && attacking > 0.74 && reloadProgress < 0;
    if (reloadProgress >= 0) {
      const t = Math.min(1, reloadProgress);
      const lower = smooth(t / 0.18) * (1 - smooth((t - 0.78) / 0.22));
      const remove = smooth((t - 0.2) / 0.17);
      const insert = smooth((t - 0.53) / 0.2);
      const cellTravel = remove * (1 - insert);
      const seat = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.72) / 0.12)));
      actor.arms[1].rotation.set(sight - lower * 0.55 + seat * 0.05, 0, -lower * 0.15);
      actor.weapon.rotation.set(-sight + lower * 0.45, lower * 0.2, lower * 0.3);
      actor.arms[0].rotation.set(lower * 1.05, 0, lower * 0.85);
      actor.elbows[0].rotation.x = -lower * 0.75;
      actor.powerCell.position.set(-cellTravel * 0.22, -0.12 - cellTravel * 0.3, 0.01);
      actor.powerCell.visible = t < 0.4 || t > 0.51;
      actor.muzzleFlash.visible = false;
    }
  }
  if (actor.kind === 'vizsla' && actor.blasterMode) {
    actor.arms[1].rotation.set(guarding ? 1.08 : 0.95, 0, 0);
    actor.weapon.rotation.set(-0.95, 0, 0);
    const flash = actor.weapon.getObjectByName('vizsla-muzzle');
    if (flash) flash.visible = attacking > 0.74 && reloadProgress < 0;
  }
  if (actor.kind === 'vader' && actor.chokeUntil > time && !attacking && !guarding) {
    actor.arms[0].rotation.set(1.35, 0, -0.25);
    if (actor.elbows?.[0]) actor.elbows[0].rotation.x = -0.3;
  }
  if (actor.kind === 'tarfful' && reloadProgress < 0) {
    actor.arms[0].rotation.set(
      actor.rallying && !attacking ? 1.5 : 1.0,
      0,
      actor.rallying && !attacking ? -0.2 : 0.45
    );
    if (actor.elbows?.[0]) actor.elbows[0].rotation.x = -0.55;
  }
  refineCharacterMotion(actor, motion.clock, moving, attacking, guarding, reloadProgress);
  applyCharacterAbilityGesture(actor, time);
  if (actor.kind === 'hunter') {
    const knife = actor.arms[0].getObjectByName('hunter-knife');
    const phase = actor.hunterKnifePhase;
    if (knife) knife.visible = phase !== null && phase !== undefined;
    if (phase !== null && phase !== undefined) {
      const strike = Math.sin(Math.PI * Math.min(1, phase / 0.8));
      actor.arms[0].rotation.set(0.5 + strike * 1.15, 0, 0.4 - strike * 0.8);
      actor.elbows?.[0]?.rotation.set(-0.6 + strike * 0.5, 0, 0);
      actor.arms[1].rotation.x = 0.3;
      actor.body.rotation.y = -strike * 0.25;
    }
  }
  if (actor.kind === 'wrecker') {
    const phase = actor.wreckingPhase;
    const lifting = phase !== null && phase !== undefined && phase < 1;
    actor.weapon.visible = !lifting;
    if (lifting) {
      const lift = Math.max(0, Math.min(1, phase));
      actor.arms.forEach((arm, i) => arm.rotation.set(-0.5 - lift * 2, 0, i ? -0.3 : 0.3));
      actor.elbows?.forEach((e) => (e.rotation.x = -0.7));
    }
  }
  poseAuxiliaryLimbs(actor);
  animateCharacterArt(actor, motion.clock, moving, attacking, guarding, reloadProgress);
}
