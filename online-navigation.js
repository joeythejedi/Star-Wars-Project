import { solidAt, moveOnline } from './online-rules.js';
export function createOnlineNavigation(solids) {
  let cached = new Map();
  const cell = (x, z) => [Math.round((x + 46) / 2), Math.round((z + 51) / 2)];
  const point = (x, z) => ({ x: x * 2 - 46, z: z * 2 - 51 });
  const key = (x, z) => z * 47 + x;
  return {
    reset() {
      cached.clear();
    },
    step(unit, target, speed, dt) {
      const radius = unit.radius || 0.65;
      const valid = (x, z) =>
        x >= 0 &&
        x < 47 &&
        z >= 0 &&
        z < 47 &&
        !solidAt(solids, point(x, z).x, point(x, z).z, radius + 0.15);
      const [tx, tz] = cell(target.x, target.z),
        tag = key(tx, tz) + ':' + radius;
      let field = cached.get(tag);
      if (!field) {
        field = new Map();
        const q = [];
        for (let r = 0; r < 5 && !q.length; r++)
          for (let x = tx - r; x <= tx + r; x++)
            for (let z = tz - r; z <= tz + r; z++)
              if (valid(x, z)) {
                q.push([x, z]);
                field.set(key(x, z), 0);
              }
        for (let i = 0; i < q.length; i++) {
          const [x, z] = q[i],
            d = field.get(key(x, z));
          for (const [a, b] of [
            [x + 1, z],
            [x - 1, z],
            [x, z + 1],
            [x, z - 1],
          ])
            if (valid(a, b) && !field.has(key(a, b))) {
              field.set(key(a, b), d + 1);
              q.push([a, b]);
            }
        }
        if (cached.size >= 4) cached.delete(cached.keys().next().value);
        cached.set(tag, field);
      }
      let destination = target;
      const [ux, uz] = cell(unit.x, unit.z),
        current = field.get(key(ux, uz)) ?? Infinity;
      if (current > 1) {
        let best = current;
        for (const [x, z] of [
          [ux, uz],
          [ux + 1, uz],
          [ux - 1, uz],
          [ux, uz + 1],
          [ux, uz - 1],
        ]) {
          const d = field.get(key(x, z));
          if (d < best) {
            best = d;
            destination = point(x, z);
          }
        }
      }
      const dx = destination.x - unit.x,
        dz = destination.z - unit.z,
        len = Math.hypot(dx, dz);
      if (len > 0.15)
        moveOnline(
          unit,
          (dx / len) * speed * dt,
          (dz / len) * speed * dt,
          solids,
          unit.radius || 0.65
        );
    },
  };
}
