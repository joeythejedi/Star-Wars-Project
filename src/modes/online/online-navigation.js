import { solidAt, moveOnline, onlineFloorAt } from './online-rules.js';
// Static occupancy is shared across moving targets. Bounded LRU fields avoid rebuilding
// expensive scenery tests for every soldier and every moving squadmate.
export function createOnlineNavigation(solids) {
  const size = 47,
    count = size * size,
    fields = new Map(),
    occupancy = new Map();
  let builds = 0;
  const cell = (x, z) => [Math.round((x + 46) / 2), Math.round((z + 46) / 2)];
  const point = (x, z) => ({ x: x * 2 - 46, z: z * 2 - 46 });
  function grid(radius) {
    if (occupancy.has(radius)) return occupancy.get(radius);
    const open = new Uint8Array(count);
    for (let z = 0; z < size; z++)
      for (let x = 0; x < size; x++) {
        const p = point(x, z);
        open[z * size + x] =
          !solidAt(solids, p.x, p.z, radius + 0.15) &&
          onlineFloorAt(solids, p.x, p.z, radius + 0.15) !== null;
      }
    occupancy.set(radius, open);
    return open;
  }
  return {
    reset() {
      fields.clear();
    },
    get stats() {
      return { fields: fields.size, occupancyGrids: occupancy.size, builds };
    },
    step(unit, target, speed, dt) {
      const radius = unit.radius || 0.65,
        open = grid(radius),
        [tx, tz] = cell(target.x, target.z),
        tag = tx + ':' + tz + ':' + radius;
      let field = fields.get(tag);
      if (field) {
        fields.delete(tag);
        fields.set(tag, field);
      } else {
        builds++;
        field = new Int16Array(count).fill(-1);
        const queue = new Int16Array(count);
        let tail = 0;
        const valid = (x, z) => x >= 0 && x < size && z >= 0 && z < size && open[z * size + x];
        for (let r = 0; r < 5 && !tail; r++)
          for (let x = tx - r; x <= tx + r; x++)
            for (let z = tz - r; z <= tz + r; z++)
              if (valid(x, z)) {
                const key = z * size + x;
                queue[tail++] = key;
                field[key] = 0;
              }
        for (let head = 0; head < tail; head++) {
          const key = queue[head],
            x = key % size,
            z = Math.floor(key / size);
          for (const [a, b] of [
            [x + 1, z],
            [x - 1, z],
            [x, z + 1],
            [x, z - 1],
          ])
            if (valid(a, b)) {
              const next = b * size + a;
              if (field[next] < 0) {
                field[next] = field[key] + 1;
                queue[tail++] = next;
              }
            }
        }
        if (fields.size >= 24) fields.delete(fields.keys().next().value);
        fields.set(tag, field);
      }
      let destination = target;
      const [ux, uz] = cell(unit.x, unit.z),
        validCell = (x, z) => x >= 0 && x < size && z >= 0 && z < size;
      const value = (x, z) =>
        validCell(x, z) && field[z * size + x] >= 0 ? field[z * size + x] : Infinity;
      let best = value(ux, uz);
      if (best > 1)
        for (const [x, z] of [
          [ux, uz],
          [ux + 1, uz],
          [ux - 1, uz],
          [ux, uz + 1],
          [ux, uz - 1],
        ]) {
          const d = value(x, z);
          if (d < best) {
            best = d;
            destination = point(x, z);
          }
        }
      const dx = destination.x - unit.x,
        dz = destination.z - unit.z,
        len = Math.hypot(dx, dz);
      if (len > 0.15) {
        const before = { x: unit.x, z: unit.z };
        moveOnline(unit, (dx / len) * speed * dt, (dz / len) * speed * dt, solids, radius);
        if (onlineFloorAt(solids, unit.x, unit.z, radius) === null) Object.assign(unit, before);
      }
    },
  };
}
