export function abilityReadout({
  name,
  cooldown = 0,
  cooldownDuration = 1,
  energy = 0,
  cost = 0,
  active = 0,
}) {
  const ready = cooldown <= 0 && energy >= cost;
  return {
    label: `E · ${name}`,
    state: cooldown > 0 ? `CD ${cooldown.toFixed(1)}s` : ready ? 'READY' : `NEEDS ${cost} ENERGY`,
    active: active > 0 ? `ACTIVE ${active.toFixed(1)}s` : '',
    ready,
    progress: Math.max(
      0,
      Math.min(
        1,
        cooldown > 0
          ? 1 - cooldown / Math.max(0.001, cooldownDuration)
          : cost > 0
            ? energy / cost
            : 1
      )
    ),
  };
}
