// Face and body type are separate from clothing. Older saves stored droids as an outfit.
export const species = {
  Human: { skin: '#cb855c', hair: true },
  Bith: { skin: '#e6c49e', height: 0.99, width: 0.93, crown: 0.19 },
  Muun: { skin: '#b3b6ac', height: 1.12, width: 0.84, crown: 0.21 },
  "Twi'lek": { skin: '#55b9bc' },
  Togruta: { skin: '#d97849', crown: 0.23 },
  Rodian: { skin: '#719953', crown: 0.1 },
  Zabrak: { skin: '#b68362', crown: 0.065 },
  Nautolan: { skin: '#5fac93' },
  Chiss: { skin: '#437fbd', hair: true },
  Duros: { skin: '#5bada7', crown: 0.06 },
  'Mon Calamari': { skin: '#cd7951', width: 1.06, crown: 0.05 },
  'Kel Dor': { skin: '#c5794b', crown: 0.07 },
  Trandoshan: { skin: '#92a263', height: 1.09, width: 1.12 },
  Mirialan: { skin: '#a4b96b', hair: true },
  Pantoran: { skin: '#599ad3', hair: true },
  Droid: { skin: '#849697', height: 0.93 },
};
export function speciesOf(person) {
  return person.species || (person.outfit === 'Automaton' ? 'Droid' : 'Human');
}
export function changeSpecies(person, value) {
  person.species = value;
  person.skin = species[value].skin;
  if (person.outfit === 'Automaton') person.outfit = 'Scout';
}
const clean = (word) => word.toLowerCase().replace(/[\s’'-]/g, '');
const lookup = new Map(Object.keys(species).map((s) => [clean(s), s]));
lookup.set('moncala', 'Mon Calamari');
export function mentionedSpecies(word) {
  return lookup.get(clean(word)) || (/^(?:robot|android)$/i.test(word) ? 'Droid' : '');
}
