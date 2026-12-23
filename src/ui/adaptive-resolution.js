// Measure rendered frames only. Ignore tab switches and recover more slowly than we step down.
export function adaptiveResolution(renderer) {
  const maximum = renderer.getPixelRatio(),
    shadows = renderer.shadowMap.enabled;
  let start = 0,
    last = 0,
    frames = 0,
    good = 0,
    level = 0;
  function apply(next) {
    if (level === next) return;
    level = next;
    renderer.setPixelRatio(maximum * [1, 0.82, 0.66][level]);
    renderer.shadowMap.enabled = shadows && level < 2;
  }
  return function sample(now, enabled = true) {
    if (!enabled) apply(0);
    if (!enabled || !start || now - last > 900) {
      start = last = now;
      frames = good = 0;
      return;
    }
    last = now;
    frames++;
    if (now - start < 2400) return;
    const ms = (now - start) / frames;
    good = ms < 24 ? good + 1 : 0;
    if (ms > 43) apply(Math.min(2, level + 1));
    if (good === 3) {
      apply(Math.max(0, level - 1));
      good = 0;
    }
    start = now;
    frames = 0;
  };
}
