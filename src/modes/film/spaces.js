// Subsets of a location share its architecture, climate and lighting.
export const layouts = {
  Cantina: ['Taproom', 'Music lounge'],
  Spaceport: ['Landing pad', 'Freight terminal'],
  'Lava fields': ['Foundry', 'Lava bridge'],
  Swamp: ['Wetlands', 'Hut'],
  'Ocean platform': ['Sea deck', 'Research station'],
  Starship: ['Bridge', 'Passage', 'Quarters', 'Reactor', 'Cargo bay', 'Infirmary', 'Archive'],
  Laboratory: ['Infirmary', 'Reactor', 'Archive', 'Passage', 'Quarters'],
  Palace: ['Great hall', 'Archive', 'Quarters', 'Gallery', 'Courtyard'],
  Temple: ['Great hall', 'Archive', 'Sanctum', 'Gallery', 'Courtyard'],
  Cavern: ['Tunnel', 'Pool', 'Sanctum', 'Camp'],
  City: ['Terrace', 'Market', 'Passage', 'Quarters', 'Cargo bay', 'Infirmary'],
  Forest: ['Clearing', 'Camp', 'Pool', 'Sanctum'],
  Desert: ['Dunes', 'Camp', 'Market', 'Courtyard'],
  Highlands: ['Ridge', 'Camp', 'Pool', 'Sanctum'],
  'Ice field': ['Glacier', 'Camp', 'Tunnel', 'Cargo bay'],
  Orbit: ['Open space', 'Bridge', 'Reactor'],
};
const labels = [
  ['Music lounge', /\b(?:music lounge|dance floor)\b/i],
  ['Freight terminal', /\b(?:freight terminal|cargo terminal)\b/i],
  ['Lava bridge', /\blava bridge\b/i],
  ['Hut', /\b(?:swamp hut|hut on dagobah)\b/i],
  ['Research station', /\b(?:cloning (?:facility|lab|centre|center)|ocean research station)\b/i],
  ['Infirmary', /\b(?:medical bay|med[- ]?bay|sickbay|infirmary|medical ward|hospital ward)\b/i],
  ['Reactor', /\b(?:reactor(?: room| core)?|engineering|engine room|power core|generator room)\b/i],
  ['Quarters', /\b(?:quarters|bedroom|dormitory|bunk room|cabin|barracks|sleeping chamber)\b/i],
  ['Cargo bay', /\b(?:hangar|cargo (?:bay|hold)|loading bay|storeroom|warehouse)\b/i],
  ['Archive', /\b(?:archives?|library|vault|records room)\b/i],
  ['Passage', /\b(?:corridors?|passageway|hallway|passage)\b/i],
  ['Bridge', /\b(?:bridge|cockpit|command (?:deck|room|centre|center)|control room)\b/i],
  ['Great hall', /\b(?:throne room|great hall|council chamber)\b/i],
  ['Sanctum', /\b(?:sanctum|sanctuary|shrine|meditation chamber|altar)\b/i],
  ['Courtyard', /\b(?:courtyard|atrium|cloister)\b/i],
  ['Gallery', /\b(?:gallery|colonnade)\b/i],
  ['Market', /\b(?:market(?:place)?|bazaar)\b/i],
  ['Camp', /\b(?:camp|campsite|encampment|outpost)\b/i],
  ['Pool', /\b(?:pool|pond|spring|lake|waterfall)\b/i],
  ['Tunnel', /\b(?:tunnel|shaft|mine)\b/i],
  ['Clearing', /\b(?:clearing|grove)\b/i],
  ['Terrace', /\b(?:balcony|terrace|rooftop)\b/i],
];
export function namedSpace(text) {
  return labels.find(([, pattern]) => pattern.test(text))?.[0];
}
export function roomPlace(space, current) {
  if (layouts[current]?.includes(space)) return current;
  return (
    {
      Archive: 'Temple',
      Sanctum: 'Temple',
      Infirmary: 'Laboratory',
      Camp: 'Highlands',
      Pool: 'Forest',
      Market: 'City',
      Tunnel: 'Cavern',
    }[space] || Object.keys(layouts).find((key) => layouts[key].includes(space))
  );
}
export function layoutOf(scene) {
  return layouts[scene.place]?.includes(scene.layout) ? scene.layout : layouts[scene.place]?.[0];
}

export function roomFor(setting, rooms) {
  const key = setting.room || setting.label.split(/\s+[—–-]/)[0];
  return Object.hasOwn(rooms || {}, key) ? rooms[key] : undefined;
}
export function usesAirlock(setting, rooms) {
  return layoutOf(setting) === 'Passage' && roomFor(setting, rooms)?.door !== 'None';
}
