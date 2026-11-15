import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { heroes } from '../definitions/hero-catalog.js';
import { solveTwoBoneLimb } from './character-footwork.js';
export function poseWeaponSupport(actor, m, controls) {
  if (controls.unarmed && !m.attack && !m.guard) {
    actor.arms.forEach((arm, i) => {
      arm.rotation.x = Math.sin(m.phase + i * Math.PI) * m.weight * 0.3;
      arm.rotation.z = (i % 2 ? 1 : -1) * 0.05;
    });
    return;
  }
  const rifle =
    ['rifle', 'sniper'].includes(heroes[actor.kind]?.weapon) ||
    ['tarfful', 'embo'].includes(actor.kind);
  if (!rifle || actor.offhand || !actor.wrists?.length) return;
  const free =
    m.reload >= 0 ||
    controls.working ||
    (!!actor.presentationAction && !m.attack && !m.guard) ||
    !actor.weapon.visible;
  m.rifleSupport = THREE.MathUtils.damp(m.rifleSupport || 0, free ? 0 : 1, 18, m.dt);
  if (m.rifleSupport < 0.01 || free) return;
  const weight = m.rifleSupport,
    right = actor.arms[1],
    elbow = actor.elbows[1],
    kick = m.attack ? Math.exp(-(1 - Math.min(1, m.attack)) * 10) : 0;
  right.rotation.x = THREE.MathUtils.lerp(right.rotation.x, 1.15 + kick * 0.08, weight);
  right.rotation.z = THREE.MathUtils.lerp(right.rotation.z, -0.4, weight);
  elbow.rotation.x = THREE.MathUtils.lerp(elbow.rotation.x, -1.1, weight);
  actor.weapon.rotation.x = THREE.MathUtils.lerp(
    actor.weapon.rotation.x,
    -0.05 + kick * 0.035,
    weight
  );
  actor.root.updateMatrixWorld(true);
  const grip = actor.weapon.localToWorld(new THREE.Vector3(0, -0.03, -0.05));
  const arm = actor.arms[0],
    lower = actor.elbows[0],
    wrist = actor.wrists[0],
    rotations = [arm.quaternion.clone(), lower.quaternion.clone(), wrist.quaternion.clone()];
  solveTwoBoneLimb(arm, lower, wrist, grip, actor.root.getWorldQuaternion(new THREE.Quaternion()));
  const targets = [arm.quaternion.clone(), lower.quaternion.clone(), wrist.quaternion.clone()];
  [arm, lower, wrist].forEach((joint, i) =>
    joint.quaternion.copy(rotations[i]).slerp(targets[i], weight)
  );
}
