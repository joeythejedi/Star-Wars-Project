import { THREE } from '../../world/geometry/frontlines-primitives.js';
export function poseCharacterDefeat(actor, dt, kneeling = false) {
  const pivot = actor.flipPivot || actor.body;
  if (!pivot) return;
  const state = (actor.presentationDefeat ||= {
    time: 0,
    side: actor.impactSide || 1,
    pivot,
    position: pivot.position.clone(),
    rotation: pivot.rotation.clone(),
    body: actor.body.rotation.clone(),
    bodyY: actor.body.position.y,
    arms: actor.arms?.map((a) => a.rotation.clone()) || [],
    knees: actor.knees?.map((k) => k.rotation.clone()) || [],
  });
  state.time += Math.max(0, Math.min(0.05, dt));
  const settle = THREE.MathUtils.smoothstep(state.time, 0, kneeling ? 0.65 : 0.85);
  pivot.position.copy(state.position);
  pivot.rotation.copy(state.rotation);
  if (actor.body !== pivot) {
    actor.body.rotation.copy(state.body);
    actor.body.position.y = state.bodyY;
  }
  if (kneeling) {
    actor.body.rotation.x = state.body.x + settle * 0.45;
    actor.body.position.y = state.bodyY - settle * 0.35;
  } else {
    pivot.rotation.z += settle * state.side * 1.35;
    pivot.position.y -= settle * (actor.flipPivot ? state.position.y * 0.82 : 0.25);
  }
  actor.arms?.forEach((arm, i) => {
    arm.rotation.copy(state.arms[i]);
    arm.rotation.z += settle * (i % 2 ? -0.35 : 0.35);
  });
  actor.knees?.forEach(
    (knee, i) => (knee.rotation.x = state.knees[i].x + settle * (kneeling ? 0.8 : 0.3))
  );
}

export function fadeDefeatedCharacter(actor, remaining) {
  const alpha = THREE.MathUtils.clamp(remaining / 0.25, 0, 1);
  if (alpha >= 1) return;
  actor.root.traverse((part) => {
    for (const surface of Array.isArray(part.material) ? part.material : [part.material]) {
      if (!surface) continue;
      if (!surface.transparent) {
        surface.transparent = true;
        surface.needsUpdate = true;
      }
      surface.opacity = Math.min(surface.opacity, alpha);
    }
  });
}
