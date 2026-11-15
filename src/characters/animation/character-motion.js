import { poseEnemyReaction } from '../../combat/enemy-reactions.js';
export function refineCharacterMotion(actor, time, moving, attacking, guarding, reloadProgress) {
  const pace = Math.min(1.4, moving),
    phase = actor.gait?.phase ?? time * 9 + actor.phase;
  if (actor.spine) actor.spine.rotation.y = Math.sin(phase) * 0.035 * pace;
  if (actor.pelvis) actor.pelvis.rotation.y = -Math.sin(phase) * 0.025 * pace;
  if (actor.offhand && actor.powerCell)
    actor.offhand.visible = !(reloadProgress > 0.06 && reloadProgress < 0.94);
  if (actor.head) {
    actor.head.rotation.y = Math.sin(time * 0.65 + actor.phase) * 0.035;
    actor.head.rotation.x = guarding ? -0.035 : Math.sin(time * 1.7) * 0.012;
  }
  if (actor.body && pace > 0) {
    actor.body.rotation.y += Math.sin(phase) * 0.055 * pace;
    actor.body.rotation.z += Math.cos(phase) * 0.025 * pace;
  }
  actor.knees?.forEach((joint, i) => {
    const cycle = phase + i * Math.PI;
    joint.rotation.x -= Math.max(0, -Math.sin(cycle)) * 0.18 * pace;
  });
  actor.ankles?.forEach((ankle, i) => {
    const cycle = phase + i * Math.PI;
    ankle.rotation.x =
      (Math.max(0, Math.sin(cycle)) * 0.18 - Math.max(0, -Math.sin(cycle)) * 0.25) * pace;
  });
  if (actor.elbows?.length && !attacking && !guarding && reloadProgress < 0) {
    actor.elbows.forEach((joint, i) => {
      joint.rotation.x -= 0.12 + Math.max(0, Math.sin(phase + i * Math.PI)) * 0.22 * pace;
    });
  }
  if (actor.impactPose > 0) {
    const recoil = Math.sin(Math.min(1, actor.impactPose / 0.22) * Math.PI);
    actor.body.rotation.z += (actor.impactSide || 1) * recoil * 0.12;
    actor.body.rotation.x -= recoil * 0.07;
  }
  poseEnemyReaction(actor);
  if (actor.guardBroken > 0 && actor.arms) {
    actor.arms.forEach((arm, i) => (arm.rotation.z += (i ? 1 : -1) * 0.4));
  }
}
export function stepAnimationFeedback(actor, dt) {
  if (actor.reaction) actor.reaction.remaining = Math.max(0, actor.reaction.remaining - dt);
  actor.impactPose = Math.max(0, (actor.impactPose || 0) - dt);
  const wasBroken = actor.guardBroken > 0;
  actor.guardBroken = Math.max(0, (actor.guardBroken || 0) - dt);
  if (wasBroken && !actor.guardBroken && actor.maxGuard) {
    actor.guard = actor.maxGuard * 0.65;
    actor.guardRecovery = 0.5;
  }
  if (actor.maxGuard)
    actor.guard = Math.min(
      actor.maxGuard,
      (actor.guard ?? actor.maxGuard) + (actor.guardRecovery > 0 ? 0 : dt * 9)
    );
  actor.guardRecovery = Math.max(0, (actor.guardRecovery || 0) - dt);
  if (actor.impactSide === undefined) actor.impactSide = 1;
}
