import { hasFloatJump } from '../characters/runtime/hero-traversal.js';
import { THREE } from '../world/geometry/frontlines-primitives.js';
export function animateLocomotion(
  actor,
  dt,
  { moving, sprinting, vertical, grounded, landing, yaw }
) {
  actor.artAirborne = !grounded;
  actor.presentationControls ||= {};
  Object.assign(actor.presentationControls, { grounded });
  const pose = (actor.motionPose ||= { lean: 0, turn: 0, yaw, landing: 0 });
  const turn = Math.atan2(Math.sin(yaw - pose.yaw), Math.cos(yaw - pose.yaw));
  pose.yaw = yaw;
  pose.turn = THREE.MathUtils.damp(
    pose.turn,
    THREE.MathUtils.clamp(turn / Math.max(dt, 0.001), -3, 3),
    10,
    dt
  );
  pose.lean = THREE.MathUtils.damp(pose.lean, moving ? (sprinting ? -0.15 : -0.055) : 0, 12, dt);
  pose.landing = landing ? 0.24 : Math.max(0, pose.landing - dt);
  const compression = Math.sin((pose.landing / 0.24) * Math.PI) * 0.16;
  actor.body.position.y -= compression;
  actor.body.rotation.x += pose.lean;
  actor.body.rotation.z -= pose.turn * 0.035;
  if (grounded) {
    actor.knees?.forEach((knee) => (knee.rotation.x += compression * 2));
  } else if (actor.flipElapsed == null) {
    actor.knees?.forEach((knee, i) => (knee.rotation.x = vertical > 0 ? 0.85 : 0.35 + i * 0.15));
    const floating = hasFloatJump(actor.kind);
    actor.legs.forEach(
      (leg, i) =>
        (leg.rotation.x = floating
          ? vertical > 0
            ? -0.25
            : 0.08
          : vertical > 0
            ? i % 2
              ? -0.4
              : -0.8
            : 0.12)
    );
    if (floating) actor.knees?.forEach((k) => (k.rotation.x = vertical > 0 ? 0.4 : 0.18));
    actor.body.rotation.x += floating ? -0.025 : vertical > 0 ? -0.08 : 0.07;
    if (!actor.presentationMotion?.attack && !actor.presentationMotion?.guard)
      actor.arms.forEach(
        (arm, i) => (arm.rotation.z += (i % 2 ? 1 : -1) * (floating ? 0.15 : 0.28))
      );
  }
}
export function applyCombatPose(actor, attacking, guarding) {
  if (!actor.blade || !actor.isForce || actor.kind === 'sidious' || !attacking || guarding) return;
  const swing = Math.sin(attacking * Math.PI),
    combo = (actor.combo || 0) % 3;
  actor.body.rotation.y = (combo === 1 ? -1 : 1) * swing * 0.22;
  if (combo === 0) {
    actor.arms[1].rotation.z = swing * 1.25;
    actor.weapon.rotation.y = swing * 1.6;
  }
  if (combo === 1) {
    actor.arms[1].rotation.z = -swing * 1.1;
    actor.weapon.rotation.y = -swing * 1.4;
  }
  if (combo === 2) {
    actor.arms[1].rotation.x = 1.4 + swing * 0.65;
    actor.arms[1].rotation.z = 0.1;
    actor.weapon.rotation.x = -swing * 0.9;
  }
  if (actor.offhand) actor.arms[0].rotation.z = -actor.arms[1].rotation.z * 0.8;
}
