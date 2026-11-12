import { recoveryRate, whirlingDefenceMitigation } from './hero-balance.js';
import { isSaberHero } from './boss-battle-rules.js';
import { heroes } from './frontlines-heroes.js';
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
    description: `${p.abilityDescription || p.ability}. Giants resist displacement; damage requires an exposed weak point. Minions can be affected normally.`,
  };
}
export const heroAbilitySpecs = {
  barriss: { kind: 'triage', range: 10, duration: 2.4 },
  hunter: { kind: 'knife', range: 3.2, damage: 80, delay: 0.22, duration: 0.55 },
  fives: { kind: 'recon', radius: 24, stun: 1.2, duration: 6 },
  crosshair: { kind: 'ricochet', range: 1000, damage: 115 },
  commandos: { kind: 'revive' },
  durge: { kind: 'regrow', duration: 5, heal: recoveryRate('durge'), radius: 8, damage: 60 },
  bokatan: { kind: 'rocket', range: 26, damage: 65, delay: 0.35, volleys: 3, interval: 0.15 },
  mace: { kind: 'mark', range: 14, damage: 115 },
  aayla: { kind: 'dash', duration: 6, mitigation: 0.65, speed: 1.3 },
  kit: { kind: 'wave', range: 7, damage: 65, stun: 1.5 },
  kiadi: { kind: 'focus', duration: 8, energy: 7, mitigation: 0.8 },
  luminara: { kind: 'shield', duration: 8, radius: 5, mitigation: 0.45 },
  shaakti: { kind: 'heal', duration: 6, heal: recoveryRate('shaakti'), still: true },
  cody: {
    kind: 'rocket',
    range: 22,
    damage: 95,
    delay: 1.2,
    volleys: 3,
    interval: 0.15,
    radius: 2.5,
  },
  aurra: { kind: 'shot', range: 35, damage: 170 },
  vizsla: { kind: 'swap' },
  trench: { kind: 'ion', duration: 6, radius: 7, tick: 14 },
  quinlan: { kind: 'decoy', duration: 5, radius: 4 },
  gallia: { kind: 'sweep', range: 11, damage: 45, volleys: 2, interval: 1 },
  saesee: { kind: 'premonition', range: 20, damage: 55, stun: 4 },
  wolffe: { kind: 'mark', duration: 7, range: 24, boost: 1.45 },
  echo: { kind: 'support', duration: 5, range: 24, tick: 14 },
  krell: { kind: 'sweep', range: 5, damage: 125, radius: 5, exert: 10, stun: 1 },
  hondo: { kind: 'shot', range: 16, damage: 40, volleys: 3, interval: 0.5 },
  bossk: { kind: 'hunt', duration: 8, boost: 1.25 },
  tambor: { kind: 'shield', duration: 8, reserve: 65 },
  poggle: { kind: 'beacon', duration: 5, radius: 4, tick: 12, forward: 10 },
  tarfful: { kind: 'roar', duration: 6, radius: 8, stun: 1.2, rally: 1.25 },
  vader: { kind: 'choke', range: 18, damage: 100, duration: 3 },
  yoda: { kind: 'heal', heal: 36 },
  talzin: { kind: 'snare', duration: 5, radius: 5, tick: 14, forward: 12, stun: 1 },
  embo: { kind: 'hat', range: 20, damage: 85, delay: 0.55 },
  cadbane: { kind: 'jet', duration: 1, speed: 2.4 },
  jango: { kind: 'jet', duration: 6 },
  savage: { kind: 'wave', radius: 8, damage: 105, stun: 1.5 },
  sidious: { kind: 'storm', radius: 8, damage: 120, stun: 1 },
  grievous: { kind: 'spin', duration: 6, mitigation: whirlingDefenceMitigation },
  plo: { kind: 'lightning', range: 18, damage: 95, stun: 1 },
  anakin: { kind: 'pull', range: 18, damage: 20, stun: 1.25 },
  rex: { kind: 'grenade', range: 22, radius: 5, damage: 95, delay: 0.85 },
  ahsoka: { kind: 'dash', damage: 45, radius: 3, evade: 0.45 },
  obiwan: { kind: 'push', range: 13, damage: 35, stun: 1.25 },
  maul: { kind: 'saber', range: 20, damage: 85, delay: 0.55 },
  dooku: { kind: 'lightning', range: 18, damage: 130, stun: 1 },
  ventress: { kind: 'strike', radius: 3.5, damage: 65, stun: 1 },
  plagueis: { kind: 'storm', radius: 6, damage: 50, stun: 1 },
  padme: { kind: 'grenade', range: 22, radius: 5, damage: 45, delay: 0.85, stun: 3 },
};
