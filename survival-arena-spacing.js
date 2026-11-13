// Soft separation keeps several enormous bodies readable without making them solid player walls.
export function spaceArenaGiants(enemies, dt, constrain = null) {
  const giants = enemies.filter((e) => e.arenaGiant && !e.dead);
  for (let i = 0; i < giants.length; i++)
    for (let j = i + 1; j < giants.length; j++) {
      const a = giants[i],
        b = giants[j],
        p = a.arenaGiant.state.boss,
        q = b.arenaGiant.state.boss;
      let dx = q.x - p.x,
        dz = q.z - p.z,
        d = Math.hypot(dx, dz);
      const gap = Math.min(16, (a.arenaGiant.radius + b.arenaGiant.radius) * 0.9);
      if (d >= gap) continue;
      if (d < 0.001) {
        dx = 1;
        dz = 0;
        d = 1;
      }
      const shift = Math.min((gap - Math.hypot(q.x - p.x, q.z - p.z)) * 0.5, Math.max(0, dt) * 3);
      p.x -= (dx / d) * shift;
      p.z -= (dz / d) * shift;
      q.x += (dx / d) * shift;
      q.z += (dz / d) * shift;
      a.root.position.x = p.x;
      a.root.position.z = p.z;
      b.root.position.x = q.x;
      b.root.position.z = q.z;
    }
  if (constrain)
    for (const giant of giants) {
      const point = giant.arenaGiant.state.boss;
      constrain(point, giant.arenaGiant.radius);
      giant.root.position.x = point.x;
      giant.root.position.z = point.z;
    }
}
