// Save only the three helpers' vitality, never live rigs, AI or render resources.
export function commandoVitals(value, maxHp = 18) {
  if (!Array.isArray(value) || value.length !== 3 || !Number.isFinite(maxHp) || maxHp <= 0)
    return null;
  if (
    value.some(
      (m) =>
        !m ||
        !Number.isFinite(m.hp) ||
        m.hp < 0 ||
        m.hp > 1000 ||
        typeof m.down !== 'boolean' ||
        m.down !== (m.hp === 0)
    )
  )
    return null;
  return value.map((m) => ({ hp: m.down ? 0 : Math.min(maxHp, m.hp), down: m.down }));
}
