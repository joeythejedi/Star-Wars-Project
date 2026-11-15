import { THREE } from '../world/geometry/frontlines-primitives.js';

// Keep distant and behind-camera targets on the screen edge instead of hiding them.
export function projectWaypoint(position, camera, width, height) {
  const projected = position.clone().project(camera);
  const view = position.clone().applyMatrix4(camera.matrixWorldInverse);
  const behind = view.z > 0;
  const invalidProjection = !Number.isFinite(projected.x) || !Number.isFinite(projected.y);
  let x = projected.x,
    y = -projected.y;
  if (invalidProjection) {
    x = view.x;
    y = -view.y;
    if (Math.hypot(x, y) < 0.1) y = 1;
  }
  if (behind) {
    x = -x;
    y = -y;
    if (Math.hypot(x, y) < 0.1) y = 2;
  }
  const minX = 125,
    maxX = width - 125,
    minY = 155,
    maxY = Math.max(190, height - 190);
  const cx = width / 2,
    cy = height / 2;
  let px = cx + (x * width) / 2,
    py = cy + (y * height) / 2;
  const edge =
    invalidProjection ||
    behind ||
    px < minX ||
    px > maxX ||
    py < minY ||
    py > maxY ||
    projected.z > 1;
  const angle = Math.atan2(py - cy, px - cx);
  if (edge) {
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const tx = dx > 0 ? (maxX - cx) / dx : (minX - cx) / dx;
    const ty = dy > 0 ? (maxY - cy) / dy : (minY - cy) / dy;
    const distance = Math.min(Math.abs(tx), Math.abs(ty));
    px = cx + dx * distance;
    py = cy + dy * distance;
  }
  return {
    x: THREE.MathUtils.clamp(px, minX, maxX),
    y: THREE.MathUtils.clamp(py, minY, maxY),
    edge,
    angle,
  };
}
