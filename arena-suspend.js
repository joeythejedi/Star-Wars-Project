import { arenaSetup } from './arena-setup.js';
import { arenaPerks } from './survival-arena-rules.js';
export const arenaSuspendKey = 'outer-rim-arena-suspend-v1';
const number = (value, max = 1e9) =>
  Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
export function validateArenaSuspension(value) {
  if (
    !value ||
    value.version !== 1 ||
    typeof value.id !== 'string' ||
    !value.id ||
    value.id.length > 100 ||
    !value.config ||
    !value.player
  )
    return null;
  const config = arenaSetup(value.config);
  if (
    config.hero === 'random' ||
    config.map === 'random' ||
    ['hero', 'map', 'difficulty', 'modifier'].some((k) => config[k] !== value.config[k])
  )
    return null;
  const cleared = Math.floor(number(value.cleared, 100000));
  if (cleared < 1 || (value.expedition && cleared >= 6)) return null;
  const stacks = {};
  for (const perk of arenaPerks) {
    const count = Math.floor(
      number(value.stacks?.[perk.id], Number.isFinite(perk.cap) ? perk.cap : 100000)
    );
    if (count) stacks[perk.id] = count;
  }
  const stats = Object.fromEntries(
    ['shots', 'hits', 'blasterHits', 'precisionHits', 'parries', 'damageTaken'].map((k) => [
      k,
      number(value.player.stats?.[k]),
    ])
  );
  const defeated = Object.fromEntries(
    ['troops', 'rivals', 'giants'].map((k) => [k, Math.floor(number(value.report?.defeated?.[k]))])
  );
  return {
    version: 1,
    id: value.id,
    config,
    expedition: !!value.expedition,
    cleared,
    stacks,
    offered: [...new Set(Array.isArray(value.offered) ? value.offered : [])]
      .filter((id) => arenaPerks.some((p) => p.id === id && !p.legacyOnly))
      .slice(0, 6),
    report: { damage: number(value.report?.damage), defeated },
    player: {
      hp: number(value.player.hp, 100000),
      energy: number(value.player.energy, 100),
      ammo: Math.floor(number(value.player.ammo, 100)),
      ability: number(value.player.ability, 600),
      reload: number(value.player.reload, 10),
      elapsed: number(value.player.elapsed),
      kills: Math.floor(number(value.player.kills)),
      stats,
      squad: (Array.isArray(value.player.squad) ? value.player.squad : [])
        .slice(0, 3)
        .map((m) => ({ hp: number(m.hp, 1000), down: !!m.down })),
    },
  };
}
export function readArenaSuspension(storage) {
  try {
    return validateArenaSuspension(JSON.parse(storage.getItem(arenaSuspendKey) || 'null'));
  } catch {
    return null;
  }
}
export function storeArenaSuspension(storage, value) {
  const saved = validateArenaSuspension(value);
  if (!saved) throw Error('This Arena run cannot be suspended.');
  storage.setItem(arenaSuspendKey, JSON.stringify(saved));
  return saved;
}
export function takeArenaSuspension(storage, id) {
  const saved = readArenaSuspension(storage);
  if (!saved || saved.id !== id) return null;
  storage.removeItem(arenaSuspendKey);
  return saved;
}
export function arenaResumeURL(saved, auto = false) {
  return (
    'geonosis.html?' +
    new URLSearchParams({
      arena: '1',
      ...(auto ? { autodeploy: '1' } : {}),
      resumeArena: saved.id,
      hero: saved.config.hero,
      planet: saved.config.map,
      combatDifficulty: saved.config.difficulty,
      modifier: saved.config.modifier,
      ...(saved.expedition ? { expedition: '1' } : {}),
    })
  );
}
