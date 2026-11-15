import { THREE } from '../world/geometry/frontlines-primitives.js';
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
const heavy = new Set(['vader', 'savage', 'krell', 'tarfful', 'grievous']);
const casting = new Set([
  'push',
  'pull',
  'lightning',
  'storm',
  'drain',
  'choke',
  'ion',
  'field',
  'designation',
  'premonition',
  'focus',
]);
const throwing = new Set([
  'grenade',
  'stungrenade',
  'saberthrow',
  'hat',
  'salvo',
  'volley',
  'precision',
]);
const support = new Set(['heal', 'medkit', 'ward', 'reserve', 'weaponswap']);
// Called after gameplay poses. Interpolate the completed skeleton, never its movement root.
export function finishCombatMotion(
  actor,
  time,
  { attack = 0, guard = false, castKind = null, castProgress = 0, working = false } = {}
) {
  if (!actor.body || !actor.arms) return;
  const memory = (actor.combatMotion ||= {
    time,
    joints: new Map(),
    lastCast: null,
    following: null,
  });
  const dt = Math.max(0, Math.min(0.05, time - memory.time));
  memory.time = time;
  if (working) {
    memory.joints.clear();
    memory.lastCast = null;
    memory.following = null;
    return;
  }
  const isCast = !!castKind && castProgress > 0;
  if (isCast) {
    memory.lastCast = castKind;
    memory.following = null;
  } else if (memory.lastCast) {
    memory.following = { kind: memory.lastCast, until: time + 0.24 };
    memory.lastCast = null;
  }
  let strength = 1,
    kind = castKind,
    p = castProgress;
  if (!isCast && memory.following?.until > time) {
    kind = memory.following.kind;
    p = 1;
    strength = (memory.following.until - time) / 0.24;
  }
  if (!guard && kind && !actor.defending && !actor.spinning) {
    const wind = ease(p / 0.65),
      release = ease((p - 0.65) / 0.35),
      weight = strength;
    if (kind === 'strike') {
      const side = (actor.combo || 0) % 2 ? -1 : 1;
      actor.body.rotation.y += side * (-wind * 0.25 + release * 0.8) * weight;
      actor.body.rotation.x += (-wind * 0.08 + release * 0.13) * weight;
      const arm = actor.arms[1];
      if (arm) {
        arm.rotation.x =
          (1.15 + wind * 0.6 - release * 0.65) * weight + arm.rotation.x * (1 - weight);
        arm.rotation.z = side * (wind * 0.9 - release * 1.8) * weight;
      }
      if (actor.offhand && actor.arms[0])
        actor.arms[0].rotation.z = -side * (wind * 0.7 - release * 1.45) * weight;
      actor.knees?.forEach(
        (k, i) => (k.rotation.x += (i ? 0.15 : 0.25) * wind * (1 - release) * weight)
      );
    } else if (casting.has(kind)) {
      const arm = actor.arms[0];
      if (arm) {
        arm.rotation.x = 1.15 + wind * 0.35;
        arm.rotation.z = -0.25 - release * 0.25;
      }
      actor.body.rotation.y -= wind * 0.18 * weight;
      actor.body.rotation.x += release * 0.09 * weight;
      if (actor.elbows?.[0]) actor.elbows[0].rotation.x = -0.65 + release * 0.45;
      if (actor.head) actor.head.rotation.x -= wind * 0.08 * weight;
    } else if (throwing.has(kind)) {
      const arm = actor.arms[1];
      if (arm) {
        arm.rotation.x = 1 + wind * 1.3 - release * 1.4;
        arm.rotation.z = 0.4 * wind;
      }
      actor.body.rotation.y += (-wind * 0.3 + release * 0.7) * weight;
      actor.body.rotation.x += (-wind * 0.08 + release * 0.15) * weight;
    } else if (support.has(kind)) {
      actor.body.rotation.x += Math.sin(p * Math.PI) * 0.12 * weight;
      actor.arms[0].rotation.x = 0.8;
      actor.arms[0].rotation.z = -0.45;
      actor.knees?.forEach((k) => (k.rotation.x += 0.2 * Math.sin(p * Math.PI) * weight));
    } else if (['slam', 'roar', 'shatter'].includes(kind)) {
      actor.arms.forEach((a) => (a.rotation.x = 1 + wind * 1.4 - release * 1.7));
      actor.body.rotation.x += (-wind * 0.2 + release * 0.45) * weight;
      actor.body.position.y -= release * 0.16 * weight;
    } else {
      actor.body.rotation.x -= wind * 0.15 * weight;
      actor.body.rotation.z += Math.sin(p * Math.PI * 2) * 0.1 * weight;
    }
  }
  // Extra torso weight reads at normal gameplay distance without enlarging weapon hitboxes.
  if (attack > 0 && !isCast && !actor.defending && !actor.spinning) {
    const pulse = Math.sin(clamp(attack) * Math.PI);
    actor.body.rotation.y += (actor.combo % 2 ? -1 : 1) * pulse * (actor.isForce ? 0.18 : 0.055);
    actor.body.rotation.x -= pulse * (heavy.has(actor.kind) ? 0.08 : 0.04);
  }
  const joints = [
    actor.body,
    actor.head,
    actor.spine,
    actor.pelvis,
    ...actor.arms,
    ...(actor.elbows || []),
    ...(actor.legs || []),
    ...(actor.knees || []),
    actor.weapon,
    actor.offhand,
  ].filter(Boolean);
  const spinning = actor.defending || actor.spinning;
  const rate = guard || attack > 0 || isCast ? (heavy.has(actor.kind) ? 22 : 32) : 14;
  const target = new THREE.Quaternion(),
    position = new THREE.Vector3();
  for (const joint of new Set(joints)) {
    if (spinning && joint !== actor.body && joint !== actor.head) continue;
    target.copy(joint.quaternion);
    position.copy(joint.position);
    let previous = memory.joints.get(joint);
    if (previous && dt > 0) {
      const blend = 1 - Math.exp(-rate * dt);
      joint.quaternion.copy(previous.rotation).slerp(target, blend);
      joint.position.copy(previous.position).lerp(position, blend);
    }
    if (!previous) {
      previous = { rotation: new THREE.Quaternion(), position: new THREE.Vector3() };
      memory.joints.set(joint, previous);
    }
    previous.rotation.copy(joint.quaternion);
    previous.position.copy(joint.position);
  }
}
export function resetCombatMotion(actor) {
  if (actor) delete actor.combatMotion;
}
