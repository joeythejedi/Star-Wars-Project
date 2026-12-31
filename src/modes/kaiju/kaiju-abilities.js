import { isSaberHero } from '../boss-battle/boss-battle-rules.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
export const isKaijuRangedHero = (id) => !!heroes[id] && !isSaberHero(id);
// Character identity/resources match ordinary missions. Giants retain their authored armour gates.
export function kaijuAbility(hero) {
  const p = heroes[hero];
  if (!p) throw Error(`Unknown Kaiju hero: ${hero}`);
  return {
    id: hero === 'vader' ? 'choke' : hero === 'vizsla' ? 'weaponswap' : hero,
    name: p.ability,
    cost: p.cost,
    cooldown: p.cooldown,
    description: `${(p.abilityDescription || p.ability).replace(/\.$/, '')}. Giants resist displacement. Target an exposed weak point to deal damage.`,
  };
}
export { heroAbilitySpecs } from '../../characters/definitions/hero-powers.js';
