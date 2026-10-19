export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function blocked(x, y, radius, obstacles) {
  return obstacles.some(
    (rect) =>
      Math.hypot(x - clamp(x, rect.x, rect.x + rect.w), y - clamp(y, rect.y, rect.y + rect.h)) <
      radius
  );
}
export function move(entity, dx, dy, obstacles, radius = 16) {
  const x = clamp(entity.x + dx, radius + 8, 900 - radius - 8),
    y = clamp(entity.y + dy, radius + 8, 560 - radius - 8);
  if (!blocked(x, entity.y, radius, obstacles)) entity.x = x;
  if (!blocked(entity.x, y, radius, obstacles)) entity.y = y;
}
export function lineBlocked(a, b, obstacles) {
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    if (blocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1, obstacles)) return true;
  }
  return false;
}
