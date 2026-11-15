import { heroes } from '../../characters/definitions/hero-catalog.js';
import { enemyVariants } from '../../combat/enemy-catalog.js';
import { kaijus } from '../kaiju/kaiju-content.js';
import { isSaberHero } from '../boss-battle/boss-battle-rules.js';
import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
import { arenaWave } from './survival-arena-rules.js';
import { modifyArenaWave, soloArenaIntroduction } from './arena-modifiers.js';
export const arenaRosters = {
  troops: [
    'droid',
    'heavy',
    'security',
    'commando',
    'droideka',
    'spider',
    'stap',
    ...Object.entries(enemyVariants)
      .filter(
        ([id, v]) => !id.startsWith('boss-') && (!v.hero || v.eraUnit) && id !== 'fallen-anakin'
      )
      .map(([id]) => id),
  ],
  heroes: Object.keys(heroes),
  kaijus: kaijus
    .filter((b) => !['sarlacc', 'exogorth', 'colo', 'summa'].includes(b.id))
    .map((b) => b.id),
};
export function arenaWavePlan(wave, difficulty, modifier = 'standard', random = Math.random) {
  return soloArenaIntroduction(
    modifyArenaWave(
      arenaWave(wave, arenaRosters, random, difficulty),
      modifier,
      arenaRosters,
      random
    ),
    difficulty,
    modifier
  );
}
export const arenaHeroFamily = (id) =>
  ['echo', 'commandos'].includes(id)
    ? 'support'
    : isSaberHero(id)
      ? 'blade'
      : ['lightning', 'ichor'].includes(heroes[id].weapon)
        ? 'power'
        : 'ranged';
export function arenaPerkAllowed(id, perk) {
  const h = heroes[id];
  if (['riposte', 'guardfocus'].includes(perk.id)) return canSaberGuard(id, false);
  if (['supportPlating', 'supportFire', 'supportTime'].includes(perk.id))
    return (
      ['echo', 'commandos'].includes(id) &&
      !(perk.id === 'supportPlating' && id === 'echo') &&
      !(perk.id === 'supportTime' && id === 'commandos')
    );
  if (['reload', 'steady', 'killreload'].includes(perk.id))
    return id === 'vizsla' || (!h.force && !h.melee && !['ichor', 'lightning'].includes(h.weapon));
  if (perk.id === 'efficiency') return h.cost > 0;
  return true;
}
