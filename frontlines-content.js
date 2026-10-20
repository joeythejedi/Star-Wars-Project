// Original Clone Wars operations; mission outcomes do not rewrite named characters' fates.
export const planets = [
  {
    id: 'kamino',
    name: 'Kamino',
    biome: 'ocean',
    sky: '#788f9e',
    ground: '#a3b5c0',
    title: 'Storm over Tipoca',
    rex: 'Landing-platform defence',
    mode: 'assault',
    foes: ['droideka', 'commando', 'heavy'],
    story:
      'Secure Tipoca City’s exposed maintenance platforms during a Separatist raid. Keep your footing: unrailed edges drop into the ocean.',
  },
  {
    id: 'geonosis',
    name: 'Geonosis',
    biome: 'desert',
    sky: '#ba7955',
    ground: '#c59e77',
    title: 'Foundry breach',
    rex: 'Signal in the dust',
    mode: 'assault',
    foes: ['droid', 'heavy', 'droideka'],
    story: 'Break the foundry shield network before the next droid shipment launches.',
  },
  {
    id: 'christophsis',
    name: 'Christophsis',
    biome: 'crystal',
    sky: '#91b9bb',
    ground: '#58948e',
    title: 'Crystal corridor',
    rex: 'Convoy signals',
    mode: 'sabotage',
    foes: ['heavy', 'sniper', 'droid'],
    story: 'Cut the Separatist targeting grid concealed between the crystal towers.',
  },
  {
    id: 'felucia',
    name: 'Felucia',
    biome: 'fungal',
    sky: '#73967d',
    ground: '#587249',
    title: 'Spores and shadows',
    rex: 'Lost patrol beacons',
    mode: 'recovery',
    foes: ['commando', 'droid', 'spider'],
    story: 'Recover three patrol data cores before the jungle swallows their last transmission.',
  },
  {
    id: 'umbara',
    name: 'Umbara',
    biome: 'alien',
    sky: '#161c35',
    ground: '#323c58',
    title: 'The dark approach',
    rex: 'Nightfall perimeter',
    mode: 'defence',
    foes: ['umbaran', 'umbaran', 'spider'],
    story: 'Hold a captured relay against Umbaran counterattacks in the luminous darkness.',
  },
  {
    id: 'rishi',
    name: 'Rishi',
    biome: 'coast',
    sky: '#89b6be',
    ground: '#87916a',
    title: 'Listening post',
    rex: 'All stations alert',
    mode: 'defence',
    foes: ['commando', 'droid', 'sniper'],
    story: 'Keep an outer-rim warning station transmitting while infiltrators close in.',
  },
  {
    id: 'ryloth',
    name: 'Ryloth',
    biome: 'mesa',
    sky: '#c59b83',
    ground: '#ba9a78',
    title: 'Break the occupation',
    rex: 'Supply-road interdiction',
    mode: 'sabotage',
    foes: ['heavy', 'droideka', 'droid'],
    story: 'Disable occupation transmitters to open a route for Republic relief supplies.',
  },
  {
    id: 'kashyyyk',
    name: 'Kashyyyk',
    biome: 'forest',
    sky: '#9fb4a0',
    ground: '#676d45',
    title: 'Roots of resistance',
    rex: 'Forest firebreak',
    mode: 'assault',
    foes: ['spider', 'heavy', 'commando'],
    story: 'Breach a Separatist staging area beneath the great trees.',
  },
  {
    id: 'mygeeto',
    name: 'Mygeeto',
    biome: 'ice',
    sky: '#afb8c9',
    ground: '#c5ccd0',
    title: 'Frozen accounts',
    rex: 'Vault extraction',
    mode: 'recovery',
    foes: ['sniper', 'heavy', 'droideka'],
    story: 'Retrieve banking-clan convoy records from three frozen archive terminals.',
  },
  {
    id: 'cato-neimoidia',
    name: 'Cato Neimoidia',
    biome: 'city',
    sky: '#b4b49a',
    ground: '#81877d',
    title: 'Bridgehead',
    rex: 'The last transmission',
    mode: 'defence',
    foes: ['droideka', 'commando', 'sniper'],
    story: 'Defend a bridgehead communications platform as droids advance through the arches.',
  },
  {
    id: 'saleucami',
    name: 'Saleucami',
    biome: 'scrub',
    sky: '#b6aba0',
    ground: '#9d8964',
    title: 'Broken homing signal',
    rex: 'Wreckage recovery',
    mode: 'recovery',
    foes: ['commando', 'spider', 'droid'],
    story: 'Recover navigation fragments scattered around a downed Separatist transport.',
  },
  {
    id: 'anaxes',
    name: 'Anaxes',
    biome: 'industrial',
    sky: '#858f9b',
    ground: '#6b747e',
    title: 'Foundry blackout',
    rex: 'Assembly-line siege',
    mode: 'sabotage',
    foes: ['heavy', 'spider', 'droideka'],
    story: 'Sever the foundry control network before it redirects its production to the enemy.',
  },
];
export const currentPlanet =
  planets.find((p) => p.id === new URLSearchParams(location.search).get('planet')) ||
  planets.find((p) => p.id === 'geonosis');
export function operation(planet, hero) {
  const mode =
    planet.id === 'kamino' && hero === 'rex'
      ? 'defence'
      : planet.id === 'geonosis'
        ? hero === 'rex'
          ? 'defence'
          : 'assault'
        : planet.mode;
  return {
    mode,
    title: hero === 'rex' ? planet.rex : planet.title,
    verb:
      mode === 'recovery'
        ? 'Recover data cores'
        : mode === 'sabotage'
          ? 'Sabotage control nodes'
          : 'Disable shield relays',
    seconds: mode === 'recovery' ? 1.5 : mode === 'sabotage' ? 4 : 2.5,
    waves: planet.id === 'umbara' ? 4 : 3,
    deadline: mode === 'sabotage' ? 240 : 0,
  };
}
export const enemyNames = {
  droid: 'B1 battle droid',
  heavy: 'B2 super battle droid',
  boss: 'IG-100 MagnaGuard',
  droideka: 'Droideka',
  commando: 'BX commando droid',
  sniper: 'OOM marksman',
  spider: 'DSD1 dwarf spider droid',
  umbaran: 'Umbaran militia',
};
