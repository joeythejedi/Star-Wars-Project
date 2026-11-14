// Local travel determines a fixed somersault axis, captured on the second jump.
export function jumpFlipAxis(x = 0, z = 0, yaw = 0) {
  const localX = x * Math.cos(yaw) - z * Math.sin(yaw);
  const localZ = x * Math.sin(yaw) + z * Math.cos(yaw);
  const length = Math.hypot(localX, localZ);
  return length < 0.1 ? { x: -1, z: 0 } : { x: localZ / length, z: -localX / length };
}
export function poseJumpFlip(pivot, elapsed, axis = { x: -1, z: 0 }) {
  if (elapsed == null || elapsed >= 0.48) {
    pivot.quaternion.set(0, 0, 0, 1);
    return;
  }
  const t = Math.max(0, elapsed / 0.48);
  const halfAngle = Math.PI * t * t * (3 - 2 * t);
  const sine = Math.sin(halfAngle);
  pivot.quaternion.set(axis.x * sine, 0, axis.z * sine, Math.cos(halfAngle));
}
