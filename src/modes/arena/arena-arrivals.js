// Shared multiple-gate selection; co-op simply supplies two player positions.
export function chooseArenaArrival(layout, players, enemies, canStand, recent = []) {
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y || 0) - (b.y || 0), a.z - b.z);
  const candidates = layout.encounters
    .map(([x, z]) => ({ x, y: 0, z }))
    .filter((p) => canStand(p) && players.every((a) => distance(p, a) > 15));
  const separation = (p) =>
    Math.min(...players.map((a) => distance(p, a)), ...enemies.map((a) => distance(p, a)));
  // Rotate gates even when a stationary player defeats each arrival immediately.
  const fresh = candidates.filter((p) => recent.every((a) => distance(p, a) > 4));
  const pool = fresh.length ? fresh : candidates;
  pool.sort((a, b) => separation(b) - separation(a));
  const point = pool[0] || null;
  if (point) {
    recent.push({ ...point });
    if (recent.length > 3) recent.shift();
  }
  return point;
}
