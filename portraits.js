// Original SVGs remain available as local fallbacks.
const sourcedPortraits = {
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
export function portraitFor(id) {
  return Object.hasOwn(sourcedPortraits, id)
    ? `assets/portraits/${id}.${sourcedPortraits[id]}`
    : `assets/${id}.svg`;
}
export function portraitAlt(id, name) {
  return Object.hasOwn(sourcedPortraits, id)
    ? id === 'plagueis'
      ? `Illustrated portrait of ${name}, artwork credited to Merton Antal`
      : id === 'ventress'
        ? `Illustrated portrait of ${name}, artwork credited to Adam Fisher`
        : ['ahsoka', 'rex'].includes(id)
          ? `Live-action Clone Wars-era portrait of ${name}`
          : `Film portrait of ${name}`
    : `Original illustration of ${name}`;
}
