import { characterDances, performanceDurations } from './character-dance-content.js';
export { characterDances, performanceDurations };
const states = new WeakMap();
const smooth = (t) => t * t * (3 - 2 * t);
export function sampleCharacterDance(hero, kind, seconds) {
  const clip = characterDances[hero]?.[kind];
  if (!clip) return null;
  const t = Math.max(0, Math.min(1, seconds / clip.duration));
  const right = clip.beats.findIndex((beat) => beat.at >= t);
  const b = clip.beats[Math.max(1, right)],
    a = clip.beats[Math.max(0, right - 1)];
  const alpha = smooth((t - a.at) / (b.at - a.at));
  return a.values.map((n, i) => n + (b.values[i] - n) * alpha);
}
function capture(actor) {
  const extra = [],
    wings = [];
  actor.body.traverse((o) => {
    if (o.userData.performanceLimb !== undefined) extra.push(o);
    if (o.userData.performanceWing) wings.push(o);
  });
  const joints = [
    ...new Set(
      [
        actor.body,
        actor.head,
        ...(actor.arms || []),
        ...(actor.elbows || []),
        ...(actor.legs || []),
        ...(actor.knees || []),
        ...extra,
        ...wings,
      ].filter(Boolean)
    ),
  ];
  return {
    extra,
    wings,
    base: new Map(
      joints.map((j) => [j, { position: j.position.clone(), rotation: j.rotation.clone() }])
    ),
  };
}
export function clearCharacterDance(actor) {
  const state = states.get(actor);
  if (!state) return;
  for (const [joint, base] of state.base) {
    joint.position.copy(base.position);
    joint.rotation.copy(base.rotation);
  }
  states.delete(actor);
  actor.performanceActive = false;
}
export function poseCharacterDance(actor, hero, kind, seconds) {
  const clip = characterDances[hero]?.[kind];
  if (!clip) return false;
  let state = states.get(actor);
  if (!state || state.kind !== kind || state.hero !== hero) {
    clearCharacterDance(actor);
    state = { ...capture(actor), hero, kind };
    states.set(actor, state);
  }
  actor.performanceActive = true;
  // Reconstruct every sampled frame from the captured pose, never from last frame's offsets.
  for (const [joint, base] of state.base) {
    joint.position.copy(base.position);
    joint.rotation.copy(base.rotation);
  }
  const v = sampleCharacterDance(hero, kind, seconds),
    b = actor.body;
  b.rotation.x += v[0];
  b.rotation.y += v[1];
  b.rotation.z += v[2];
  b.position.y += v[8];
  if (actor.head) {
    actor.head.rotation.x += v[9];
    actor.head.rotation.y -= v[1] * 0.18;
    actor.head.rotation.z -= v[2] * 0.3;
  }
  for (const [i, arm] of (actor.arms || []).entries()) {
    const side = i % 2,
      lower = i >= 2;
    const beat = lower ? sampleCharacterDance(hero, kind, Math.max(0, seconds - 0.13)) : v;
    arm.rotation.x += beat[side ? 5 : 3] * (lower ? 0.8 : 1);
    arm.rotation.z += beat[side ? 6 : 4] * (lower ? 0.9 : 1);
  }
  for (const limb of state.extra) {
    const side = limb.userData.performanceLimb;
    limb.rotation.x += v[side ? 3 : 5] * 0.75;
    limb.rotation.z += v[side ? 4 : 6] * 0.8;
  }
  for (const [i, leg] of (actor.legs || []).entries()) {
    leg.rotation.x += v[7] * (i % 2 ? -1 : 1);
    leg.rotation.z += (i % 2 ? 1 : -1) * Math.abs(v[7]) * 0.1;
  }
  for (const knee of actor.knees || []) knee.rotation.x += Math.abs(v[7]) * 0.65;
  for (const [i, elbow] of (actor.elbows || []).entries())
    elbow.rotation.x -= Math.max(0, -v[i % 2 ? 5 : 3]) * 0.32;
  for (const wing of state.wings)
    wing.rotation.y += wing.userData.performanceWing * Math.abs(v[4] - v[6]) * 0.28;
  return seconds < clip.duration;
}
