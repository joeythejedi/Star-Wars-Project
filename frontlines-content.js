import { storyDeployment } from './frontlines-campaign.js';
// Original Clone Wars operations; mission outcomes do not rewrite named characters' fates.
export const planets = [
  {
    id: 'dathomir',
    name: 'Dathomir',
    biome: 'darkwood',
    sky: '#7c3e39',
    ground: '#645149',
    title: 'Refuge in the red mist',
    rex: 'Refuge signal',
    mode: 'defence',
    foes: ['droid', 'heavy', 'commando'],
    story: 'A shadowed refuge among the twisted trees and Nightsister ruins.',
  },
  {
    id: 'serenno',
    name: 'Serenno',
    biome: 'palace',
    sky: '#a5b4b7',
    ground: '#aaa690',
    title: 'The private archive',
    rex: 'Archive cordon',
    mode: 'sabotage',
    foes: ['probe'],
    story: 'A walled archive courtyard beneath Serenno’s palatial towers.',
  },
  {
    id: 'muunilinst',
    name: 'Muunilinst',
    biome: 'bank',
    sky: '#9eb2a1',
    ground: '#91a698',
    title: 'The shadow vault',
    rex: 'The banking district',
    mode: 'recovery',
    foes: ['security', 'probe'],
    story: 'Colonnades, vault approaches and pale green banking towers.',
  },
  {
    id: 'ilum',
    name: 'Ilum',
    biome: 'cave',
    sky: '#597888',
    ground: '#b3cdd5',
    title: 'Scanners in the frost',
    rex: 'Frozen signal',
    mode: 'sabotage',
    foes: ['security', 'probe'],
    story: 'Ice caverns and blue kyber outcrops border a remote supply landing.',
  },

  {
    id: 'teth',
    name: 'Teth',
    biome: 'monastery',
    sky: '#998bad',
    ground: '#9b8172',
    title: 'Monastery signal',
    rex: 'Cliffside relay',
    mode: 'recovery',
    foes: ['stap', 'commando', 'rocket'],
    hazard: 'ion',
    story:
      'Recover a Separatist transmission from the cliffside monastery. Intermittent power discharges sweep the service terraces.',
  },
  {
    id: 'skako-minor',
    name: 'Skako Minor',
    biome: 'marsh',
    sky: '#809b78',
    ground: '#697866',
    title: 'The signal beneath',
    rex: 'Extraction in the mist',
    mode: 'sabotage',
    foes: ['rocket', 'heavy', 'stap'],
    hazard: 'gas',
    story:
      'Sabotage a Techno Union listening post hidden in the mist. Vented industrial gas leaves dangerous pockets around the equipment.',
  },
  {
    id: 'mandalore',
    name: 'Mandalore',
    biome: 'urban',
    sky: '#879aaa',
    ground: '#7c8d98',
    title: 'The sealed archive',
    rex: 'Evacuation channel',
    mode: 'defence',
    foes: ['commando', 'rocket', 'droideka'],
    hazard: 'ion',
    story:
      'Protect a civilian evacuation frequency in a contested city district. These original operations take place during the Clone Wars, before the Empire.',
  },

  {
    hazard: 'storm',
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
    foes: ['heavy', 'sniper', 'stap'],
    story: 'Cut the Separatist targeting grid concealed between the crystal towers.',
  },
  {
    hazard: 'spores',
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
    hazard: 'ion',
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
  planets.find(
    (p) => p.id === (storyDeployment?.planet || new URLSearchParams(location.search).get('planet'))
  ) || planets.find((p) => p.id === 'geonosis');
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
    title:
      hero === 'rex'
        ? planet.rex
        : hero === 'ahsoka'
          ? `Shadow route: ${planet.title.toLowerCase()}`
          : hero === 'obiwan'
            ? `Guardian: ${planet.title.toLowerCase()}`
            : planet.title,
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
  security: 'Security droid',
  probe: 'Probe droid',
  mandalorian: 'Maul-loyal Mandalorian',
  rocket: 'B1 rocket trooper',
  stap: 'STAP rider',
  droid: 'B1 battle droid',
  heavy: 'B2 super battle droid',
  boss: 'IG-100 MagnaGuard',
  droideka: 'Droideka',
  commando: 'BX commando droid',
  sniper: 'OOM marksman',
  spider: 'DSD1 dwarf spider droid',
  umbaran: 'Umbaran militia',
};
