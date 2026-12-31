import { customArt } from './custom-art.js';
import { paintedPortraits } from './portrait-collection.js';
// Only live portrait sources belong here. Archived character rig exports stay out of the picker.
const sourcedPortraits = {
  sabine: 'png',
  nihilus: 'png',
  wrecker: 'png',
  tech: 'png',
  barriss: 'png',
  hunter: 'png',
  fives: 'png',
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
const archivePortraits = new Map(
  Object.entries({
    vader: 'assets/portraits/archive/vader.jpg',
    bossk: 'assets/portraits/archive/bossk.png',
    quigon: 'assets/portraits/archive/quigon.jpg',
    poggle: 'assets/portraits/archive/poggle.jpg',
    barriss: 'assets/portraits/archive/barriss.jpg',
    jocasta: 'assets/portraits/archive/jocasta.jpg',
    tambor: 'assets/portraits/archive/tambor.jpg',
    tarfful: 'assets/portraits/archive/tarfful.png',
    dooku: 'assets/portraits/dooku.jpg',
    gallia: 'assets/portraits/gallia.jpg',
    kiadi: 'assets/portraits/kiadi.jpg',
    kit: 'assets/portraits/kit.jpg',
    luminara: 'assets/portraits/luminara.jpg',
    mace: 'assets/portraits/mace.jpg',
    padme: 'assets/portraits/padme.jpg',
    plo: 'assets/portraits/plo.jpg',
    saesee: 'assets/portraits/saesee.png',
    shaakti: 'assets/portraits/shaakti.jpg',
  })
);
const illustratedHeadshots = new Set([
  'bane',
  'depa',
  'marr',
  'sifodyas',
  'traya',
  'yaddle',
  'zannah',
]);
function usesVectorPortrait(id) {
  return projectPortraits.has(id) && !['commandos', 'crosshair', 'durge'].includes(id);
}
export function portraitFor(id) {
  if (customArt['hero_' + id]) return customArt['hero_' + id];
  if (archivePortraits.has(id)) return archivePortraits.get(id);
  if (illustratedHeadshots.has(id)) return `assets/portraits/illustrated/${id}.svg`;
  if (id === 'commandos') return 'assets/portraits/repainted/commandos.webp';
  if (usesVectorPortrait(id)) return originalPortraitFor(id);
  if (paintedPortraits.has(id)) return `assets/portraits/repainted/${id}.webp`;
  if (['savage', 'rex', 'ahsoka'].includes(id))
    return `assets/portraits/repainted/${id}-framed.svg`;
  if (Object.hasOwn(sourcedPortraits, id)) return `assets/portraits/${id}.${sourcedPortraits[id]}`;
  return `assets/${id}.svg`;
}
export function originalPortraitFor(id) {
  if (projectPortraits.has(id)) return `assets/portraits/${id}.svg`;
  return Object.hasOwn(sourcedPortraits, id)
    ? `assets/portraits/${id}.${sourcedPortraits[id]}`
    : null;
}
export function portraitAlt(id, name) {
  if (customArt['hero_' + id]) return 'Portrait of ' + name;
  if (archivePortraits.has(id)) return 'Archive portrait of ' + name;
  if (id === 'commandos') return `Painted group portrait of ${name}`;
  if (illustratedHeadshots.has(id) || usesVectorPortrait(id))
    return `Illustrated portrait of ${name}`;
  if (paintedPortraits.has(id) && (Object.hasOwn(sourcedPortraits, id) || projectPortraits.has(id)))
    return `Locally sourced character portrait of ${name}`;
  if (paintedPortraits.has(id)) return `Original generated game portrait of ${name}`;
  if (['fives', 'sabine', 'tech', 'wrecker'].includes(id))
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

// Small slots use local WebP copies. Keep the original src for crop rules
// and non-WebP clients, and never substitute a different character.
const thumbnails = new Set(
  'aayla anakin aurra barriss bossk cadbane cody commandos crosshair dooku durge echo embo fives grievous hondo hunter jango jocasta kiadi kit krell luminara mace maul padme plagueis plo poggle quigon quinlan sabine saesee shaakti talzin tambor tarfful tech trench vader ventress vizsla wolffe wrecker yoda'.split(
    ' '
  )
);
function useFullPortrait(event) {
  if (!event.currentTarget.hasAttribute('srcset')) return;
  // Let the original load before a mode-specific placeholder replaces this image.
  event.stopImmediatePropagation();
  event.currentTarget.removeAttribute('srcset');
}
export function setPortraitThumbnail(image, src) {
  const key = src?.match(/\/([^/]+)\.(?:png|webp|jpg)$/i)?.[1];
  if (thumbnails.has(key)) {
    image.srcset = 'assets/portraits/small/' + key + '.webp 1x';
    // A stale or missing thumbnail should still show the same character.
    image.addEventListener('error', useFullPortrait, { once: true });
  } else image.removeAttribute('srcset');
  image.decoding = 'async';
  image.src = src;
}
