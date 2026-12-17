import { paintedPortraits } from './portrait-collection.js';
// Original SVGs remain available as local fallbacks.
const sourcedPortraits = {
  sabine: 'png',
  nihilus: 'png',
  wrecker: 'png',
  tech: 'png',
  barriss: 'png',
  hunter: 'png',
  fives: 'png',
  crosshair: 'png',
  commandos: 'png',
  durge: 'png',
  bokatan: 'png',
  quinlan: 'png',
  gallia: 'jpg',
  saesee: 'png',
  wolffe: 'png',
  echo: 'png',
  krell: 'png',
  hondo: 'png',
  bossk: 'png',
  tambor: 'png',
  poggle: 'png',

  mace: 'jpg',
  aayla: 'png',
  kit: 'jpg',
  kiadi: 'jpg',
  luminara: 'jpg',
  shaakti: 'jpg',
  cody: 'png',
  aurra: 'png',
  vizsla: 'png',
  trench: 'png',
  yoda: 'jpg',
  jango: 'jpg',
  cadbane: 'png',
  savage: 'png',
  sidious: 'jpg',
  grievous: 'jpg',
  plo: 'jpg',
  anakin: 'jpg',
  obiwan: 'jpg',
  padme: 'jpg',
  maul: 'png',
  dooku: 'jpg',
  ahsoka: 'jpg',
  rex: 'jpg',
  ventress: 'png',
  plagueis: 'png',
};
const projectPortraits = new Set([
  'bokatan',
  'commandos',
  'crosshair',
  'durge',
  'quigon',
  'yaddle',
  'bane',
  'zannah',
  'vader',
  'nihilus',
]);
const illustratedPortraits = new Set(['commandos', 'yaddle', 'bane', 'zannah', 'vader', 'nihilus']);
const unavailablePortraits = new Set(['depa', 'jocasta', 'marr', 'sifodyas', 'traya']);
const modelPortraitAlternatives = new Set(['bokatan', 'quigon']);
export function portraitFor(id) {
  if (unavailablePortraits.has(id)) return 'assets/portraits/artwork-needed.svg';
  if (modelPortraitAlternatives.has(id)) return `assets/portraits/${id}.svg`;
  if (illustratedPortraits.has(id)) return `assets/portraits/${id}.svg`;
  if (paintedPortraits.has(id)) return `assets/portraits/repainted/${id}.webp`;
  if (['savage', 'rex', 'ahsoka'].includes(id))
    return `assets/portraits/repainted/${id}-framed.svg`;
  if (Object.hasOwn(sourcedPortraits, id)) return `assets/portraits/${id}.${sourcedPortraits[id]}`;
  if (projectPortraits.has(id)) return `assets/portraits/${id}.svg`;
  return `assets/${id}.svg`;
}
export function originalPortraitFor(id) {
  if (projectPortraits.has(id)) return `assets/portraits/${id}.svg`;
  return Object.hasOwn(sourcedPortraits, id)
    ? `assets/portraits/${id}.${sourcedPortraits[id]}`
    : null;
}
export function portraitAlt(id, name) {
  if (unavailablePortraits.has(id)) return `Character portrait artwork needed for ${name}`;
  if (id === 'commandos')
    return `Original illustrated portrait of ${name} with all four squad members`;
  if (['vader', 'nihilus'].includes(id)) return `Original illustrated fan-art portrait of ${name}`;
  if (modelPortraitAlternatives.has(id)) return `Original illustrated portrait of ${name}`;
  if (paintedPortraits.has(id) && Object.hasOwn(sourcedPortraits, id))
    return `Locally sourced character portrait of ${name}`;
  if (paintedPortraits.has(id)) return `Original generated game portrait of ${name}`;
  if (['fives', 'hunter', 'barriss', 'tech', 'wrecker'].includes(id))
    return `Original illustrated portrait of ${name}`;
  if (
    [
      'cody',
      'aurra',
      'vizsla',
      'trench',
      'quinlan',
      'wolffe',
      'echo',
      'krell',
      'hondo',
      'bossk',
      'tambor',
      'poggle',
    ].includes(id)
  )
    return `Generated cinematic portrait of ${name}`;
  if (id === 'shaakti') return `Clone Wars animated portrait of ${name}`;
  return Object.hasOwn(sourcedPortraits, id)
    ? id === 'plagueis'
      ? `Illustrated portrait of ${name}, artwork credited to Merton Antal`
      : id === 'ventress'
        ? `Illustrated portrait of ${name}, artwork credited to Adam Fisher`
        : id === 'cadbane'
          ? `Portrait of ${name}, community card artwork credited to Victor Gomez`
          : id === 'savage'
            ? `Portrait of ${name}, community card artwork credited to Darth Serberus`
            : ['ahsoka', 'rex'].includes(id)
              ? `Live-action Clone Wars-era portrait of ${name}`
              : `Film portrait of ${name}`
    : `Original illustration of ${name}`;
}
