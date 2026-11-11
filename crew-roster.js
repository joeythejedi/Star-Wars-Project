// Non-combatant deck contacts; historical figures appear as archived projections.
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
export const archiveContacts = [
  {
    id: 'yularen',
    name: 'Admiral Wullf Yularen',
    kind: 'anakin',
    species: 'human',
    role: 'Fleet orders · command archive',
    archive: true,
    style: 'admiral',
    x: 10,
    z: -13,
  },
  {
    id: 'satine',
    name: 'Duchess Satine Kryze',
    kind: 'padme',
    species: 'human',
    role: 'Civilian relief · diplomatic archive',
    archive: true,
    style: 'duchess',
    x: -10,
    z: -13,
  },
];
export const crewRoster = { light: [...crew, ...archiveContacts], dark: crew };
