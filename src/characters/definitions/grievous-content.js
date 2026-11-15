export const grievousHero = {
  id: 'grievous',
  name: 'General Grievous',
  title: 'THE CYBORG GENERAL',
  faction: 'Kaleesh cyborg · Separatist commander',
  color: '#a8ce9b',
  health: 140,
  attack: 22,
  combatStyle: 'power',
  special: 'Whirling defense',
  specialText:
    'Four spinning lightsabers make Grievous invulnerable to attacks for six seconds. He is not a Force user and cannot double jump.',
  specialDamage: 35,
  lore: 'A four-armed cyborg who collects Jedi lightsabers. E activates a six-second invulnerable saber whirlwind. His original operations follow the Separatist side of the Clone Wars; his death at Obi-Wan’s hands on Utapau remains fixed.',
};
const base = {
  hero: 'grievous',
  mode: 'sabotage',
  health: 100,
  attack: 13,
  reward: 3,
  count: 10,
  difficulty: 2,
  deadline: 200,
  backdrop: 'hangar',
  pattern: ['strike', 'heavy', 'guard'],
  enemy: 'Republic clone detachment',
};
export const grievousChapters = [
  {
    ...base,
    id: 'grievous-geonosis',
    act: 'I',
    location: 'GEONOSIS FOUNDRY',
    title: 'The general takes command',
    era: 'Early war · Original Separatist operation',
    briefing:
      'A Republic boarding team has seized the local foundry controls. Break its three command links and reclaim the evacuation lane. This original mission introduces the cyborg general after the outbreak of war.',
    victory: 'The local factory channel is restored. The war continues beyond this outpost.',
  },
  {
    ...base,
    id: 'grievous-naboo',
    act: 'I',
    location: 'NABOO PALACE GARDENS',
    title: 'An unwelcome visitor',
    era: 'During the war · Original Separatist raid',
    briefing:
      'A small Republic relay team is sheltering in a garden service district. Sever its communications and extract before the city defense closes in. This invented raid does not claim a Separatist conquest of Naboo.',
    victory: 'The relay is silent. Naboo remains defended; the raiding party withdraws.',
  },
  {
    ...base,
    id: 'grievous-kamino',
    act: 'II',
    location: 'KAMINO STORM DECKS',
    title: 'Storm over Tipoca',
    era: '21 BBY · ARC Troopers',
    source: 'The Clone Wars · S3 E2 · ARC Troopers',
    briefing:
      'During the Separatist assault, sabotage three peripheral clone defense stations. This local encounter takes place around Grievous’s established attack. Tipoca City survives and the Separatists do not capture Kamino.',
    victory:
      'The peripheral stations are disabled, but the larger assault fails. Grievous withdraws from Kamino.',
  },
  {
    ...base,
    id: 'grievous-malastare',
    act: 'II',
    location: 'MALASTARE FUEL FIELDS',
    title: 'Fuel for the war machine',
    era: 'During the war · Original supply interdiction',
    briefing:
      'Republic clone specialists are rerouting a fuel transfer. Clear their refinery detail and restore the loading records. This is an original side operation; it does not alter the Zillo Beast incident.',
    victory:
      'The local transfer records are recovered. Malastare’s wider history remains unchanged.',
  },
  {
    ...base,
    id: 'grievous-kashyyyk',
    act: 'III',
    location: 'KASHYYYK CANOPY VILLAGE',
    title: 'Above the forest floor',
    era: 'Late war · Original Separatist incursion',
    briefing:
      'A clone communications squad is using a Wookiee canopy settlement. Cut its relay network across the suspended bridges. Open edges are fatal: Grievous can jump once, but has no Force-assisted second jump.',
    victory: 'The local relay is disrupted. The Wookiees continue defending their homeworld.',
  },
  {
    ...base,
    id: 'grievous-utapau',
    act: 'III',
    location: 'UTAPAU SINKHOLE GANTRIES',
    title: 'The last command',
    era: '19 BBY · Revenge of the Sith',
    briefing:
      'Clear a clone advance team from a local evacuation gantry while the Republic attacks Utapau. This invented final playable encounter ends before Grievous confronts Obi-Wan. Winning cannot prevent his established death.',
    victory:
      'The gantry team is cleared. Later on Utapau, Obi-Wan destroys Grievous’s exposed organs with a blaster. The general dies; his campaign ends here.',
  },
];
