const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function validShieldAssault(s) {
  return (
    s.wave === 0 &&
    !s.started &&
    s.carrying === -1 &&
    (!s.captured[2] || (s.captured[0] && s.captured[1])) &&
    s.complete === s.captured[2] &&
    s.progress <= (s.captured[0] && s.captured[1] ? 4 : 6)
  );
}
export function updateShieldAssault(s, dt, player, working, sites, enemies, api) {
  const linked = !s.captured[0] || !s.captured[1];
  const index = sites.findIndex((p, i) => !s.captured[i] && distance(player, p) < 3.8);
  if (index < 0) {
    s.progress = 0;
    return '';
  }
  if (index === 2 && linked) {
    s.progress = 0;
    return 'Generator shielded · isolate both relay installations';
  }
  if (enemies.some((e) => !e.dead && distance(e.root.position, sites[index]) < 8)) {
    s.progress = 0;
    return 'Clear the installation guards';
  }
  const duration = index === 2 ? 4 : 6;
  s.progress = working ? Math.min(duration, s.progress + dt) : 0;
  const prompt = `Hold F · ${index === 2 ? 'Overload generator' : 'Isolate relay ' + (index + 1)} · ${(duration - s.progress).toFixed(1)}s · ${Math.round((s.progress / duration) * 100)}%`;
  if (s.progress === duration) {
    s.captured[index] = true;
    s.progress = 0;
    s.complete = s.captured[2];
    if (!s.complete)
      api.spawn(
        (index === 0 && !s.captured[1]) || (index === 1 && !s.captured[0]) ? 2 : 4,
        sites[2],
        index
      );
    if (s.complete) api.generatorDisabled?.(sites[2]);
    api.objective?.();
    api.checkpoint?.();
  }
  return prompt;
}
