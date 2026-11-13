// Arena beasts share one health pool, independent of Clash armour and phase objectives.
export function arenaKaijuHealth(beast) {
  const mass = Math.max(0, beast.height || 0) * 12 + Math.max(0, beast.bodyRadius || 0) * 35;
  const resilience = beast.id === 'zillo' ? 1.35 : beast.id === 'gorog' ? 1.2 : 1;
  return Math.round(Math.min(1600, Math.max(350, (280 + mass) * resilience)) / 10) * 10;
}
