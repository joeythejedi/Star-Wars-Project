const overlaps = (p, b, r, height) =>
  p.y < b.maxY - 0.05 &&
  p.y + height > b.minY + 0.05 &&
  Math.hypot(
    p.x - Math.max(b.minX, Math.min(b.maxX, p.x)),
    p.z - Math.max(b.minZ, Math.min(b.maxZ, p.z))
  ) < r;
const depth = (p, b, r) =>
  Math.min(p.x - b.minX + r, b.maxX - p.x + r, p.z - b.minZ + r, b.maxZ - p.z + r);
export function resolveKaijuScenery(
  from,
  to,
  obstacles = [],
  height = 2,
  radius = 0.45,
  limit = Infinity
) {
  if (!obstacles.length) return { x: to.x, z: to.z };
  let p = { x: from.x, y: to.y || 0, z: from.z };
  const steps = Math.min(
      128,
      Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.25))
    ),
    dx = (to.x - from.x) / steps,
    dz = (to.z - from.z) / steps;
  const blocked = (next) =>
    obstacles.some(
      (b) =>
        overlaps(next, b, radius, height) &&
        (!overlaps(p, b, radius, height) || depth(next, b, radius) >= depth(p, b, radius) - 1e-6)
    );
  for (let i = 0; i < steps; i++) {
    let next = { ...p, x: p.x + dx };
    if (!blocked(next)) p = next;
    next = { ...p, z: p.z + dz };
    if (!blocked(next)) p = next;
  }
  // A moving gate or a landing must never leave the fighter embedded in scenery.
  for (const b of obstacles) {
    if (!overlaps(p, b, radius, height)) continue;
    const candidates = [
      { ...p, x: b.minX - radius - 0.01 },
      { ...p, x: b.maxX + radius + 0.01 },
      { ...p, z: b.minZ - radius - 0.01 },
      { ...p, z: b.maxZ + radius + 0.01 },
    ].sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z));
    const safe = candidates.find(
      (q) =>
        Math.hypot(q.x, q.z) <= limit && !obstacles.some((box) => overlaps(q, box, radius, height))
    );
    if (safe) p = safe;
  }
  return { x: p.x, z: p.z };
}

export function kaijuSceneryBlocksSegment(from, to, obstacles = [], clearance = 0) {
  return obstacles.some((b) => {
    let enter = 0,
      exit = 1;
    for (const [axis, min, max] of [
      ['x', b.minX - clearance, b.maxX + clearance],
      ['y', b.minY, b.maxY],
      ['z', b.minZ - clearance, b.maxZ + clearance],
    ]) {
      const delta = to[axis] - from[axis];
      if (Math.abs(delta) < 1e-8) {
        if (from[axis] < min || from[axis] > max) return false;
        continue;
      }
      const a = (min - from[axis]) / delta,
        c = (max - from[axis]) / delta;
      enter = Math.max(enter, Math.min(a, c));
      exit = Math.min(exit, Math.max(a, c));
      if (enter > exit) return false;
    }
    return exit > 0.001 && enter < 0.999;
  });
}
