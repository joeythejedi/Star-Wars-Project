// Built once for a flat survey map. Cached clearance keeps all three trails bounded and consistent.
export function createTrailPaths(safe) {
  const minX = -46,
    minZ = -52,
    width = 93,
    height = 93,
    total = width * height;
  const clearance = new Int8Array(total);
  clearance.fill(-1);
  const index = (x, z) => x - minX + (z - minZ) * width;
  const point = (id) => ({ x: (id % width) + minX, z: Math.floor(id / width) + minZ });
  function cell(x, z) {
    if (x < minX || x >= minX + width || z < minZ || z >= minZ + height) return false;
    const id = index(x, z);
    if (clearance[id] < 0) clearance[id] = safe(x, z) ? 1 : 0;
    return clearance[id] === 1;
  }
  function nearest(p) {
    const x = Math.round(p.x),
      z = Math.round(p.z);
    if (cell(x, z)) return index(x, z);
    let best = null,
      distance = Infinity;
    for (let a = x - 5; a <= x + 5; a++)
      for (let b = z - 5; b <= z + 5; b++) {
        const d = (a - p.x) ** 2 + (b - p.z) ** 2;
        if (d < distance && cell(a, b)) {
          best = index(a, b);
          distance = d;
        }
      }
    return best;
  }
  function segment(a, b) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.35));
    for (let i = 0; i <= n; i++)
      if (!safe(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
    return true;
  }
  return {
    route(from, to) {
      const start = nearest(from),
        end = nearest(to);
      if (start === null || end === null) return null;
      const parent = new Int32Array(total);
      parent.fill(-1);
      const queue = new Int32Array(total);
      let count = 1;
      queue[0] = start;
      parent[start] = start;
      for (let n = 0; n < count && parent[end] < 0; n++) {
        const id = queue[n],
          { x, z } = point(id);
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const a = x + dx,
            b = z + dz;
          if (!cell(a, b)) continue;
          const next = index(a, b);
          if (parent[next] >= 0 || !safe(x + dx * 0.5, z + dz * 0.5)) continue;
          parent[next] = id;
          queue[count++] = next;
        }
      }
      if (parent[end] < 0) return null;
      const raw = [];
      for (let id = end; ; id = parent[id]) {
        raw.push(point(id));
        if (id === start) break;
      }
      raw.reverse();
      const smooth = [raw[0]];
      for (let i = 0; i < raw.length - 1; ) {
        let next = i + 1;
        for (let j = Math.min(raw.length - 1, i + 28); j > i + 1; j--)
          if (segment(raw[i], raw[j])) {
            next = j;
            break;
          }
        smooth.push(raw[next]);
        i = next;
      }
      return smooth;
    },
  };
}
