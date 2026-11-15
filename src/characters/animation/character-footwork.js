import { THREE } from '../../world/geometry/frontlines-primitives.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Finite, non-stretching two-bone solve. Ground probes never move the collision root.
export function solveTwoBoneLimb(hip, knee, ankle, worldGoal, rootRotation, roll = 0) {
  hip.parent.updateWorldMatrix(true, false);
  const upper = knee.position.clone(),
    lower = ankle.position.clone(),
    l1 = upper.length(),
    l2 = lower.length();
  if (l1 < 0.05 || l2 < 0.05) return false;
  const goal = hip.parent.worldToLocal(worldGoal.clone()).sub(hip.position),
    distance = clamp(goal.length(), Math.abs(l1 - l2) + 0.001, (l1 + l2) * 0.999);
  const dir = goal.clone().normalize(),
    bend = new THREE.Vector3(0, 0, -1);
  bend.addScaledVector(dir, -bend.dot(dir));
  if (bend.lengthSq() < 0.001) bend.set(1, 0, 0);
  bend.normalize();
  const along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * distance),
    elbow = dir
      .clone()
      .multiplyScalar(along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
  const q = new THREE.Quaternion().setFromUnitVectors(upper.normalize(), elbow.clone().normalize());
  hip.quaternion.copy(q);
  const end = dir
    .multiplyScalar(distance)
    .sub(elbow)
    .applyQuaternion(q.clone().invert())
    .normalize();
  knee.quaternion.setFromUnitVectors(lower.normalize(), end);
  ankle.parent.updateWorldMatrix(true, false);
  ankle.quaternion
    .copy(ankle.parent.getWorldQuaternion(new THREE.Quaternion()).invert())
    .multiply(rootRotation)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll));
  return true;
}
export function solveCharacterFeet(actor, m, floorAt = () => actor.root.position.y) {
  if (actor.legs?.length !== 2 || actor.knees?.length !== 2 || actor.ankles?.length !== 2) return;
  const root = actor.root,
    scale = root.getWorldScale(new THREE.Vector3()).y * (actor.kind === 'yoda' ? 0.48 : 1),
    run = clamp((m.speed - 5) / 5, 0, 1);
  const rotation = root.getWorldQuaternion(new THREE.Quaternion()),
    duty = m.profile.stance - run * 0.12;
  if (m.teleport) m.feet = [];
  for (let i = 0; i < 2; i++) {
    const phase = (((m.phase / (Math.PI * 2) + i * 0.5) % 1) + 1) % 1,
      stance = phase < duty || m.weight < 0.08;
    const forward = m.speed > 0.2 ? clamp(m.forward / Math.max(0.2, m.speed), -1, 1) : 1,
      side = m.speed > 0.2 ? clamp(m.side / Math.max(0.2, m.speed), -1, 1) : 0;
    const reach = (0.27 + run * 0.1) * Math.min(1, m.weight),
      swing = stance ? phase / duty : (phase - duty) / (1 - duty);
    const travel = stance
      ? -reach + 2 * reach * swing
      : reach - 2 * reach * (swing * swing * (3 - 2 * swing));
    const sole = actor.motionSoles?.[i];
    const local = new THREE.Vector3(
      (sole?.x ?? (i ? 0.18 : -0.18) * scale) - side * travel * scale,
      sole?.y ?? 0.12 * scale,
      (sole?.z ?? -0.09 * scale) + forward * travel * scale
    );
    const separation = Math.abs(sole?.x ?? 0.18 * scale) * 0.35;
    local.x = i ? Math.max(separation, local.x) : Math.min(-separation, local.x);
    const target = local.applyQuaternion(rotation).add(root.position);
    let ground = floorAt(target.x, target.z, 0.06 * scale);
    if (!Number.isFinite(ground) || Math.abs(ground - root.position.y) > 0.4 * scale) {
      m.feet[i] = null;
      continue;
    }
    let foot = m.feet[i];
    if (!foot) {
      foot = { stance: false, plant: target.clone() };
      m.feet[i] = foot;
    }
    if (stance) {
      const plantedLocal = foot.plant
        .clone()
        .sub(root.position)
        .applyQuaternion(rotation.clone().invert());
      const crossed = i ? plantedLocal.x < separation : plantedLocal.x > -separation;
      if (!foot.stance || foot.plant.distanceTo(target) > 0.65 * scale || crossed)
        foot.plant.copy(target);
      const contact = m.weight < 0.08 ? 1 : 1 - THREE.MathUtils.smoothstep(swing, 0.18, 0.55);
      target.x = THREE.MathUtils.lerp(target.x, foot.plant.x, contact);
      target.z = THREE.MathUtils.lerp(target.z, foot.plant.z, contact);
      const plantedGround = floorAt(target.x, target.z, 0.06 * scale);
      if (
        !Number.isFinite(plantedGround) ||
        Math.abs(plantedGround - root.position.y) > 0.4 * scale
      ) {
        m.feet[i] = null;
        continue;
      }
      ground = plantedGround;
    }
    target.y =
      ground +
      (actor.motionSoles?.[i]?.y ?? 0.12 * scale) +
      (!stance ? Math.sin(swing * Math.PI) * m.profile.lift * (0.5 + run) * scale : 0);
    foot.stance = stance;
    const roll = stance
      ? 0.08 * (1 - clamp(swing * 4, 0, 1)) - 0.12 * clamp((swing - 0.75) * 4, 0, 1)
      : Math.sin(swing * Math.PI) * 0.15;
    const d = 0.12 * scale,
      heights = [
        floorAt(target.x - d, target.z),
        floorAt(target.x + d, target.z),
        floorAt(target.x, target.z - d),
        floorAt(target.x, target.z + d),
      ];
    let soleRotation = rotation;
    if (
      heights.every(Number.isFinite) &&
      heights.every((h) => Math.abs(h - ground) < 0.15 * scale)
    ) {
      const normal = new THREE.Vector3(
        -(heights[1] - heights[0]) / (2 * d),
        1,
        -(heights[3] - heights[2]) / (2 * d)
      ).normalize();
      if (normal.y > 0.9)
        soleRotation = new THREE.Quaternion()
          .setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)
          .multiply(rotation);
    }
    solveTwoBoneLimb(actor.legs[i], actor.knees[i], actor.ankles[i], target, soleRotation, roll);
  }
}

export function registerCharacterFeet(actor) {
  if (actor.ankles?.length !== 2) return;
  actor.root.updateMatrixWorld(true);
  actor.motionSoles = actor.ankles.map((a) =>
    actor.root.worldToLocal(a.getWorldPosition(new THREE.Vector3()))
  );
}
