// Horizontal displacement only: jumping in a trapped corner never resets the reminder.
export function createStillnessTracker() {
  let anchor = null,
    seconds = 0;
  return {
    reset(p) {
      anchor = { x: p.x, z: p.z };
      seconds = 0;
    },
    update(p, dt, attemptingMovement = true) {
      if (!anchor || Math.hypot(p.x - anchor.x, p.z - anchor.z) > 0.35) {
        anchor = { x: p.x, z: p.z };
        seconds = 0;
      } else if (attemptingMovement) seconds += dt;
      else seconds = 0;
      return seconds >= 10;
    },
  };
}
export function findUnstuckPosition(origin, api) {
  // Prefer walking backwards along a known safe route, not through a mission gate.
  const candidates = [...api.history].reverse();
  for (const radius of [2, 3, 4, 6, 8])
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12;
      candidates.push({
        x: origin.x + Math.sin(angle) * radius,
        z: origin.z + Math.cos(angle) * radius,
      });
    }
  return (
    candidates.find((p) => {
      const d = Math.hypot(p.x - origin.x, p.z - origin.z);
      if (d < 1 || d > 12) return false;
      const y = api.floor(p.x, p.z);
      if (y === null || Math.abs(y - origin.y) > 2.5 || api.blocked(p.x, p.z, y)) return false;
      // Discard positions without room to walk in at least two directions.
      if (
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].filter(([x, z]) => {
          const exit = { x: p.x + x, z: p.z + z };
          const floor = api.floor(exit.x, exit.z);
          return (
            floor !== null &&
            Math.abs(floor - y) <= 0.6 &&
            !api.blocked(exit.x, exit.z, floor) &&
            api.clear({ ...p, y }, { ...exit, y: floor })
          );
        }).length < 2
      )
        return false;
      // Never pass through a solid barrier on the route to the candidate.
      return api.clear(origin, { ...p, y });
    }) || null
  );
}
