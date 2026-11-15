import { THREE } from '../../world/geometry/frontlines-primitives.js';

export function defaultKaijuView(beast) {
  // The pit needs a view of the rim and tendrils below the player; mobile beasts use shoulder height.
  return beast.id === 'sarlacc' ? 'raised' : 'grounded';
}
export function defaultKaijuPitch(beast, mode) {
  return mode === 'raised' ? 0.36 : (beast.cameraPitch ?? (beast.height > 20 ? -0.4 : -0.08));
}
export function kaijuCameraPose(
  player,
  { yaw, pitch, zoom = 1, mode = 'grounded', short = false, scoped = false }
) {
  const distance = scoped ? 0 : (mode === 'raised' ? 14 : 6.4) * zoom;
  const height = short ? 1.05 : 1.7;
  const shoulder = scoped ? 0 : 0.65;
  const position = new THREE.Vector3(
    player.x + Math.sin(yaw) * distance + Math.cos(yaw) * shoulder,
    scoped
      ? player.y + height
      : Math.max(player.y + 1.25, player.y + height + 1 + Math.sin(pitch) * distance),
    player.z + Math.cos(yaw) * distance - Math.sin(yaw) * shoulder
  );
  const forward = new THREE.Vector3(
    -Math.sin(yaw) * Math.cos(pitch),
    -Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch)
  );
  return { position, forward };
}
export function kaijuMovement(x, z, yaw) {
  return { x: x * Math.cos(yaw) + z * Math.sin(yaw), z: -x * Math.sin(yaw) + z * Math.cos(yaw) };
}
export function kaijuHealthSegments(state) {
  const weights = state.beast.phases.map((p) => p.health);
  const total = weights.reduce((sum, n) => sum + n, 0);
  const remaining = weights.slice(state.phase + 1).reduce((sum, n) => sum + n, 0);
  return {
    value: (remaining + (weights[state.phase] * state.phaseHp) / state.maxPhaseHp) / total,
    boundaries: weights
      .slice(0, -1)
      .map((_, index) => weights.slice(index + 1).reduce((sum, n) => sum + n, 0) / total),
  };
}

export function kaijuLookDelta(dx, dy, preferences) {
  return {
    yaw: -dx * 0.0025 * preferences.sensitivity,
    pitch: dy * 0.002 * preferences.sensitivity * (preferences.invertY ? -1 : 1),
  };
}

export function blendKaijuView(from, to, progress) {
  const t = Math.max(0, Math.min(1, progress));
  const ease = t * t * (3 - 2 * t);
  const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
  return { yaw: from.yaw + turn * ease, pitch: from.pitch + (to.pitch - from.pitch) * ease };
}
