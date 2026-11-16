export const factoryConsoleOffset = { x: 2.8, z: -0.1 };
export const factoryConsolePosition = (site) => ({
  x: site.x + factoryConsoleOffset.x,
  y: 0,
  z: site.z + factoryConsoleOffset.z,
});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function validFactoryShutdown(state) {
  return (
    state.wave < 3 &&
    state.carrying === -1 &&
    !state.started &&
    state.progress <= 3 &&
    state.complete === state.captured.every(Boolean)
  );
}
export function updateFactoryShutdown(state, dt, player, working, sites, enemies, api) {
  const alive = enemies.filter((e) => !e.dead);
  const index = sites.findIndex(
    (p, i) => !state.captured[i] && distance(player, factoryConsolePosition(p)) < 3.5
  );
  state.clock = Math.max(0, state.clock - dt);
  if (state.clock === 0) {
    const line = [0, 1, 2]
      .map((i) => (state.wave + i) % 3)
      .find((i) => !state.captured[i] && !(i === index && working && state.progress > 0));
    if (line !== undefined && alive.length < 6) {
      api.spawn(1, sites[line], line);
      api.production?.(sites[line]);
      state.wave = (line + 1) % 3;
    }
    state.clock = 9;
  }
  const blocked = index >= 0 && alive.some((e) => distance(sites[index], e.root.position) < 6);
  let prompt = '';
  if (index >= 0 && !blocked) {
    state.progress = working ? Math.min(3, state.progress + dt) : 0;
    prompt = `Hold F · Shut down fabricator ${index + 1} · ${(3 - state.progress).toFixed(1)}s · ${Math.round((state.progress / 3) * 100)}%`;
    if (state.progress >= 3) {
      state.captured[index] = true;
      state.progress = 0;
      state.complete = state.captured.every(Boolean);
      api.objective?.();
      api.checkpoint?.();
    }
  } else {
    state.progress = 0;
    if (blocked) prompt = 'Clear the fabricator guards';
  }
  return prompt;
}
