// Non-combatant deck contacts; historical figures appear as archived projections.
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
export const crewRoster = { light: [...archiveContacts], dark: [] };
