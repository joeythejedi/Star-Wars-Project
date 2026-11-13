// A translating friendly vehicle must not imprison a player inside its new footprint.
export function leavingEscortOverlap(from, to, obstacles, clearOthers, radius = 0.45) {
  return obstacles.some((o) => {
    if (!o.frontlineCarrier || o.disabled) return false;
    const extent = (p) =>
      Math.max(Math.abs(p.x - o.x) / (o.w + radius), Math.abs(p.z - o.z) / (o.d + radius));
    const old = extent(from),
      next = extent(to);
    return old < 1 && next >= old && clearOthers(o);
  });
}
