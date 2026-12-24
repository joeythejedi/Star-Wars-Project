import { heroes } from '../../characters/definitions/hero-catalog.js';

// Only list performers with a matching local portrait and the shared humanoid rig.
const portraits = {
  grievous: 'grievous.jpg',
  sidious: 'sidious.jpg',
  jocasta: 'archive/jocasta.jpg',
  poggle: 'archive/poggle.jpg',
  tambor: 'archive/tambor.jpg',
  tarfful: 'archive/tarfful.png',
  aayla: 'aayla.png',
  gallia: 'gallia.jpg',
  anakin: 'anakin.jpg',
  barriss: 'archive/barriss.jpg',
  bossk: 'archive/bossk.png',
  dooku: 'dooku.jpg',
  maul: 'maul.png',
  vader: 'archive/vader.jpg',
  jango: 'jango.jpg',
  kiadi: 'kiadi.jpg',
  kit: 'kit.jpg',
  luminara: 'luminara.jpg',
  mace: 'mace.jpg',
  obiwan: 'obiwan.jpg',
  padme: 'padme.jpg',
  plo: 'plo.jpg',
  quigon: 'archive/quigon.jpg',
  saesee: 'saesee.png',
  shaakti: 'shaakti.jpg',
  yoda: 'yoda.jpg',
};
export const gameCast = Object.entries(portraits).map(([id, file]) => ({
  id,
  name: heroes[id].name,
  portrait: 'assets/portraits/' + file,
}));
export const gameModel = (id) => gameCast.find((role) => role.id === id);
export function matchingModel(name) {
  const normal = (text) =>
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[‐‑–-]/g, ' ');
  const match = gameCast.find((role) => normal(role.name) === normal(name));
  return match?.id || '';
}
