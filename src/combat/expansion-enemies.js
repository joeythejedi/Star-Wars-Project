import { orderedEnemies } from './ordered-enemies.js';
import { reinforcementEnemies } from './reinforcement-enemies.js';
import { chronicleEnemies } from './chronicle-enemies.js';
import { frontierEnemies } from './frontier-enemies.js';
import { secondEnemies } from './second-expansion-enemies.js';
const soldier = (name, hp, hero, colour, role, tip, extra = {}) => ({
  name,
  hp,
  hero,
  colour,
  role,
  tip,
  eraUnit: true,
  expansionUnit: true,
  base: ['duelist', 'sentinel', 'guardian'].includes(role) ? 'commando' : 'security',
  speed: 4,
  stopRange: ['duelist', 'sentinel', 'guardian'].includes(role) ? 2.8 : 16,
  fireRange: ['duelist', 'sentinel', 'guardian'].includes(role) ? 5 : 50,
  ...extra,
});
export const expansionEnemies = {
  'brotherhood-warblade': soldier(
    'Brotherhood warblade',
    135,
    'malgus',
    '#934b58',
    'sentinel',
    'Two committed cuts; guard the second before counterattacking.',
    { voice: 'enemy-sith', gear: 'sith', cast: 0.82, meleeDamage: 20, recoveryTime: 1.3 }
  ),
  'sith-ritual-adept': soldier(
    'Sith ritual adept',
    85,
    'revan',
    '#b38bce',
    'caster',
    'A slow violet bolt commits to your position. Step off its line.',
    {
      voice: 'enemy-sith',
      gear: 'ritual',
      cast: 1,
      shotSpeed: 19,
      attackDamage: 18,
      interval: 2.1,
      stopRange: 19,
    }
  ),
  'mandalorian-shieldbearer': soldier(
    'Mandalorian shieldbearer',
    155,
    'vizsla',
    '#728ba1',
    'vanguard',
    'Break its blue frontal shield or flank it during the slow two-shot volley.',
    {
      voice: 'enemy-mandalorian',
      gear: 'mando',
      speed: 2.8,
      cast: 0.8,
      attackDamage: 12,
      burst: 2,
      interval: 2,
    }
  ),
  'mandalorian-sapper': soldier(
    'Mandalorian rocket sapper',
    100,
    'vizsla',
    '#b18557',
    'grenadier',
    'A large amber projectile has a long warning. Block it or leave the lane.',
    {
      voice: 'enemy-mandalorian',
      gear: 'sapper',
      cast: 1.25,
      attackDamage: 26,
      shotSpeed: 17,
      interval: 2.5,
    }
  ),
  'aqua-lancer': soldier(
    'Aqua droid lancer',
    125,
    'hk47',
    '#6faaa5',
    'guardian',
    'Its long pike has a deliberate thrust. Dodge sideways, then close on the recovery.',
    {
      voice: 'enemy-commando',
      gear: 'aqua',
      cast: 1.05,
      meleeDamage: 25,
      meleeRange: 4.7,
      speed: 3.4,
      recoveryTime: 1.5,
    }
  ),
  'moncala-rifleman': soldier(
    'Mon Calamari security rifleman',
    90,
    'rex',
    '#72b6c3',
    'rifle',
    'A measured blue two-shot patrol burst. Use cover between its warnings.',
    {
      voice: 'enemy-republic-old',
      gear: 'moncal',
      cast: 0.65,
      attackDamage: 10,
      burst: 2,
      shotSpeed: 34,
      interval: 1.8,
    }
  ),
  'clone-shock-trooper': soldier(
    'Clone shock trooper',
    110,
    'rex',
    '#bd6767',
    'rifle',
    'A disciplined three-shot burst commits to one lane. Guard or break line of sight.',
    { voice: 'enemy-clone', gear: 'shock', cast: 0.7, attackDamage: 9, burst: 3, interval: 1.9 }
  ),
  'senate-pike-guard': soldier(
    'Senate pike guard',
    145,
    'rex',
    '#5678b4',
    'guardian',
    'A blue-armoured guard commits to a long pike strike. Circle during its recovery.',
    {
      voice: 'enemy-republic-old',
      gear: 'senate',
      cast: 1.2,
      meleeDamage: 23,
      meleeRange: 4.5,
      speed: 3,
      recoveryTime: 1.6,
    }
  ),
  'shore-trooper': soldier(
    'Imperial shore trooper',
    95,
    'rex',
    '#c7b999',
    'rifle',
    'A sand-armoured patrol fires a fast pair of red bolts. Deflect the burst or flank it.',
    {
      voice: 'enemy-republic-old',
      gear: 'shore',
      cast: 0.55,
      attackDamage: 10,
      burst: 2,
      shotSpeed: 36,
      interval: 1.6,
    }
  ),
  'imperial-scout': soldier(
    'Imperial scout marksman',
    75,
    'crosshair',
    '#d0d3ca',
    'sniper',
    'A thin red sight line precedes a precise shot. Move after the aim commits.',
    {
      voice: 'enemy-republic-old',
      gear: 'scout',
      cast: 1.45,
      attackDamage: 25,
      shotSpeed: 48,
      stopRange: 32,
      interval: 2.3,
    }
  ),
  'pyke-enforcer': soldier(
    'Pyke blaster enforcer',
    115,
    'hondo',
    '#7f9d8b',
    'scatter',
    'Three slow green bolts fan across the lane. Guard the spread or step behind cover.',
    {
      voice: 'enemy-exchange',
      gear: 'pyke',
      cast: 0.85,
      attackDamage: 9,
      pellets: 3,
      spread: 1.7,
      shotSpeed: 25,
      interval: 2,
    }
  ),
  'pyke-stunner': soldier(
    'Pyke stun specialist',
    85,
    'tech',
    '#8aa8c4',
    'caster',
    'Its blue ion ring is blockable but cannot be reflected. Wait for its long reload.',
    {
      voice: 'enemy-exchange',
      gear: 'stunner',
      cast: 1.1,
      attackDamage: 16,
      shotSpeed: 21,
      unreflectable: true,
      interval: 2.3,
    }
  ),
  'subverted-training-droid': soldier(
    'Subverted Temple training droid',
    70,
    'hk47',
    '#a7a994',
    'probe',
    'A light floating target fires slow practice pulses. Its amber eye warns before firing.',
    {
      voice: 'enemy-commando',
      gear: 'training',
      cast: 0.9,
      attackDamage: 8,
      shotSpeed: 22,
      speed: 4.8,
      stopRange: 13,
    }
  ),
  'archive-sentinel': soldier(
    'Fallen archive sentinel',
    165,
    'bastila',
    '#a88d72',
    'duelist',
    'A bronze-masked sentinel makes one heavy cut, then leaves a generous opening.',
    {
      voice: 'enemy-sith',
      gear: 'archive',
      cast: 1.15,
      meleeDamage: 27,
      recoveryTime: 1.7,
      speed: 3.6,
    }
  ),
  'refinery-loader': soldier(
    'Refinery security loader',
    230,
    'hk47',
    '#bd8854',
    'guardian',
    'Heavy lifting claws telegraph a short slam. Back away and punish the slow reset.',
    {
      voice: 'enemy-commando',
      gear: 'loader',
      cast: 1.4,
      meleeDamage: 31,
      meleeRange: 3.8,
      recoveryTime: 2,
      speed: 2.3,
    }
  ),
  'scrap-skirmisher': soldier(
    'Scrap-yard skirmisher',
    80,
    'hondo',
    '#ac8a69',
    'scatter',
    'A light scatter weapon sprays weak amber bolts. Keep distance from its rushing flank.',
    {
      voice: 'enemy-exchange',
      gear: 'scrap',
      cast: 0.6,
      attackDamage: 7,
      pellets: 4,
      spread: 1.2,
      shotSpeed: 29,
      speed: 5.1,
      stopRange: 10,
      interval: 1.7,
    }
  ),
};

Object.assign(
  expansionEnemies,
  secondEnemies,
  frontierEnemies,
  chronicleEnemies,
  reinforcementEnemies,
  orderedEnemies
);
