export const supplyNames = ['Ammunition depot', 'Medical stores', 'Power cells'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function validSupplyDefense(s, maxHp = 600) {
  return (
    Array.isArray(s.supplyHp) &&
    s.supplyHp.length === 3 &&
    s.supplyHp.every((h) => Number.isFinite(h) && h > 0 && h <= maxHp) &&
    s.wave <= 3 &&
    s.carrying === -1 &&
    s.captured.every((v, i) => v === i < s.wave) &&
    s.complete === (s.wave === 3) &&
    (!s.complete || !s.started)
  );
}
export function positionSupplyTarget(s, sites, target) {
  const index = Math.min(2, s.wave);
  target.name = supplyNames[index];
  target.hp = s.supplyHp[index];
  target.root.position.set(sites[index].x, 0, sites[index].z);
  s.escortHp = target.hp;
  s.escort = [sites[index].x, 0, sites[index].z];
}
export function updateSupplyDefense(s, dt, player, working, sites, api) {
  const index = Math.min(2, s.wave),
    target = api.escort,
    max = target.maxHp;
  s.supplyHp[index] = Math.max(0, Math.min(max, target.hp));
  s.escortHp = s.supplyHp[index];
  if (s.supplyHp[index] <= 0) {
    api.finish(
      false,
      `Supplies lost at ${supplyNames[index].toLowerCase()}. Retry from your checkpoint.`
    );
    return '';
  }
  let prompt = '';
  if (working && distance(player, sites[index]) < 4 && target.hp < max) {
    const repair = Math.min(max - target.hp, dt * 18);
    const paid = api.spendEnergy?.((repair / 18) * 10);
    if (paid) target.hp = Math.min(max, target.hp + repair);
    s.supplyHp[index] = target.hp;
    s.escortHp = target.hp;
    prompt = paid
      ? `Hold F · Repair ${supplyNames[index].toLowerCase()} · ${((max - target.hp) / 18).toFixed(1)}s · ${Math.round((target.hp / max) * 100)}%`
      : 'Repair paused · ability energy is too low';
  } else if (distance(player, sites[index]) < 4 && target.hp < max)
    prompt = 'Hold F · Repair supplies · uses ability energy';
  if (!s.started) {
    if (distance(player, sites[index]) < 16) {
      s.clock = Math.max(0, s.clock - dt);
      if (s.clock === 0) {
        api.spawn(2 + index, sites[index], index);
        s.started = true;
      }
    }
  } else if (!api.enemies().some((e) => !e.dead)) {
    s.captured[index] = true;
    s.wave++;
    s.started = false;
    s.clock = 4;
    s.progress = 0;
    s.complete = s.wave === 3;
    if (!s.complete) positionSupplyTarget(s, sites, target);
    api.objective?.();
    api.checkpoint?.();
  }
  return prompt;
}

export function supplyDefenseStatus(state, maxHp) {
  const labels = ['Ammo', 'Medical', 'Power'];
  const summary = state.supplyHp
    .map(
      (hp, i) =>
        `${labels[i]} ${state.captured[i] ? 'secured' : Math.round((hp / maxHp) * 100) + '%'}`
    )
    .join(' · ');
  return `${!state.started && !state.complete ? `Approach the marked store · attack in ${Math.ceil(state.clock)}s · ` : ''}${summary}`;
}
