// Pure shared thrust; callers retain collision, gravity and their mode's resource state.
// E boosts fuel efficiency, while ordinary held-Space flight uses the energy meter.
export function jetpackFlight(
  { hero, held, boosted, velocity, height, energy, exhausted = false },
  dt
) {
  if (!['jango', 'sabine'].includes(hero)) return null;
  if (!held) exhausted = false;
  if (held && energy < 1) exhausted = true;
  const thrust = held && !exhausted && energy >= 1;
  if (!thrust && !boosted) return { velocity, energy, exhausted, jetting: false };
  const target = thrust ? 6 : -2.5;
  return {
    velocity:
      thrust && height >= 14
        ? Math.min(0, velocity)
        : velocity + (target - velocity) * (1 - Math.exp(-8 * dt)),
    energy: Math.max(0, energy - (thrust ? (boosted ? 3 : 14) : 0) * dt),
    exhausted,
    jetting: thrust || boosted,
  };
}
