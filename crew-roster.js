// Original non-combatant crew. They decorate the deck and do not open chat.
const crew = [
  {
    id: 'rook',
    name: 'CT-4821 “Rook”',
    kind: 'clone-trooper',
    species: 'clone',
    role: 'Republic clone sergeant',
    x: -7,
    z: 3,
  },
  {
    id: 'tala',
    name: 'Tala Venn',
    kind: 'padme',
    species: 'twilek',
    age: 29,
    role: 'Twi’lek pilot',
    x: 7,
    z: 1,
  },
  {
    id: 'officer',
    name: 'Commander Varo',
    kind: 'anakin',
    species: 'human',
    role: 'Fleet operations officer',
    x: 6,
    z: -10,
  },
  {
    id: 'nima',
    name: 'Nima Sorel',
    kind: 'ahsoka',
    species: 'togruta',
    age: 28,
    role: 'Togruta communications specialist',
    x: -9,
    z: -7,
  },
];
// The opposing ship is a simulator deck; these contacts retain their own allegiances.
export const crewRoster = { light: crew, dark: crew };
