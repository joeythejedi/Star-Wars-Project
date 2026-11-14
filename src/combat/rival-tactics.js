const profiles = {
  pressure: {
    name: 'PRESSURE',
    moves: ['rush', 'burststep', 'rush', 'flank-left'],
    interval: 0.75,
    close: 2.3,
    range: 3.6,
  },
  bruiser: {
    name: 'CLOSE PRESSURE',
    moves: ['advance', 'rush', 'flank-left'],
    interval: 1,
    close: 5,
    range: 24,
  },
  patient: {
    name: 'MEASURED ADVANCE',
    moves: ['advance', 'advance', 'flank-right'],
    interval: 1.5,
    close: 2.8,
    range: 3.8,
    counter: true,
  },
  counter: {
    name: 'COUNTER DUELLIST',
    moves: ['feint', 'flank-left', 'advance', 'flank-right'],
    interval: 1.1,
    close: 2.7,
    range: 3.7,
    counter: true,
  },
  hunter: {
    name: 'FIRING LANE',
    moves: ['flank-left', 'flank-right', 'advance'],
    interval: 1.4,
    close: 13,
    range: 46,
  },
  skirmish: {
    name: 'MOBILE SKIRMISHER',
    moves: ['flank-left', 'flank-right', 'burststep', 'retreat'],
    interval: 0.7,
    close: 9,
    range: 34,
  },
  support: {
    name: 'SUPPORT SCREEN',
    moves: ['flank-left', 'advance', 'flank-right'],
    interval: 1.25,
    close: 11,
    range: 30,
  },
  caster: {
    name: 'FORCE PRESSURE',
    moves: ['flank-left', 'advance', 'flank-right'],
    interval: 1.2,
    close: 10,
    range: 32,
    counter: true,
  },
};
const families = {
  malgus: 'patient',
  revan: 'counter',
  bastila: 'counter',
  satele: 'pressure',
  hk47: 'hunter',
  quigon: 'patient',
  anakin: 'pressure',
  maul: 'pressure',
  savage: 'pressure',
  grievous: 'pressure',
  krell: 'pressure',
  durge: 'bruiser',
  vader: 'patient',
  dooku: 'counter',
  obiwan: 'counter',
  luminara: 'counter',
  shaakti: 'counter',
  plo: 'counter',
  mace: 'counter',
  crosshair: 'hunter',
  aurra: 'hunter',
  bossk: 'hunter',
  jango: 'skirmish',
  cadbane: 'skirmish',
  bokatan: 'skirmish',
  embo: 'skirmish',
  hondo: 'skirmish',
  ahsoka: 'skirmish',
  aayla: 'skirmish',
  yoda: 'skirmish',
  echo: 'support',
  commandos: 'support',
  tambor: 'support',
  poggle: 'support',
  trench: 'support',
  sidious: 'caster',
  plagueis: 'caster',
  talzin: 'caster',
};
export function rivalTactic(hero, melee = false) {
  return profiles[families[hero] || (melee ? 'pressure' : 'support')];
}
export function rivalManoeuvre(
  hero,
  { distance, health = 1, recentHit = false, melee = false },
  random = Math.random
) {
  const tactic = rivalTactic(hero, melee);
  const close = melee ? Math.min(2.8, tactic.close) : tactic.close;
  if (distance < close) return 'retreat';
  if (!melee && recentHit && health < 0.45) return 'retreat';
  if (distance > (melee ? 7 : tactic.range * 0.7))
    return hero === 'vader' ? 'advance' : melee ? 'rush' : 'advance';
  const pool = tactic.moves;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
