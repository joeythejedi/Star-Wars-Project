export function findDuelSpawn(origin, heading, floorAt, blocked, clear = () => true) {
  const queue = [[origin.x, origin.z]],
    seen = new Set(['0,0']);
  const points = [];
  for (let i = 0; i < queue.length && i < 5000; i++) {
    const [x, z] = queue[i],
      d = Math.hypot(x - origin.x, z - origin.z);
    if (d >= 12 && d <= 23) points.push([x, z]);
    if (d > 26) continue;
    for (const [dx, dz] of [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ]) {
      const a = x + dx,
        b = z + dz,
        key = `${a - origin.x},${b - origin.z}`;
      if (seen.has(key) || a < -46 || a > 46 || b < -50 || b > 40) continue;
      seen.add(key);
      // Test the midpoint as well: a two-metre search step must not jump a thin wall or gap.
      if (
        floorAt(a, b, 0.8) === null ||
        floorAt(x + dx / 2, z + dz / 2, 0.8) === null ||
        blocked(a, b, 0.85) ||
        blocked(x + dx / 2, z + dz / 2, 0.85)
      )
        continue;
      queue.push([a, b]);
    }
  }
  points.sort((a, b) => score(b) - score(a));
  function score([x, z]) {
    return (
      (clear({ x, z }) ? 30 : 0) -
      Math.abs(Math.hypot(x - origin.x, z - origin.z) - 18) +
      ((x - origin.x) * -Math.sin(heading) + (z - origin.z) * -Math.cos(heading)) * 0.4
    );
  }
  if (!points.length)
    throw new Error('This arena has no safe connected duelling space. Choose another map.');
  return points[0];
}
