export const vaderProfile = {
  name: 'Darth Vader',
  short: 'Vader',
  portrait: 'assets/vader.svg',
  force: true,
  health: 155,
  speed: 5.2,
  swing: 0.65,
  damage: 58,
  color: '#ef474b',
  ability: 'Force choke',
  cost: 45,
  cooldown: 16,
  abilityDescription:
    'A heavy red lightsaber and frontal saber guard. E grips visible enemies in a forward cone up to 18 metres away, dealing 100 base damage and suspending ordinary infantry for three seconds. Bosses resist the suspension. F interactions lock combat.',
  style: 'HEAVY SABER / FORCE CHOKE',
};
export const vaderHero = {
  id: 'vader',
  name: vaderProfile.name,
  title: vaderProfile.style,
  faction: 'Galactic Empire · Post–Clone Wars archive',
  universe: 'imperial-archive',
  color: vaderProfile.color,
  health: vaderProfile.health,
  attack: vaderProfile.damage,
  combatStyle: 'saber',
  special: vaderProfile.ability,
  specialText: vaderProfile.abilityDescription,
  specialDamage: 100,
  lore: 'Anakin becomes Darth Vader after the Clone Wars. These original Imperial-era fortress operations are a later archive, separate from Plagueis’s invented What If continuity. Fortress Vader is on Mustafar; Vader is never placed in a Clone Wars battle as an Imperial Sith.',
};
export const vaderArc = {
  maps: ['vader-fortress', 'mustafar', 'venator'],
  operations: [
    ['sabotage', 'Seal the three fortress security conduits', 'splice'],
    ['recovery', 'Recover the stolen refinery access records', 'maze'],
    ['defence', 'Hold the captured cruiser’s command transmission', 'precision'],
  ],
  titles: ['The fortress awakens', 'Ashes beneath the tower', 'Silence aboard the prize'],
  boss: ['anaxes', 'boss-security', 'The insurgent’s last signal'],
  ending:
    'Vader destroys an original insurgent security automaton. The Imperial archive ends without altering established deaths or the eventual events of the original trilogy.',
};
export const fortressWorld = {
  id: 'vader-fortress',
  name: 'Mustafar · Fortress Vader',
  biome: 'fortress',
  sky: '#33252b',
  ground: '#29272b',
  title: 'The fortress awakens',
  rex: 'Fortress perimeter',
  mode: 'sabotage',
  foes: ['security', 'commando', 'rocket'],
  story:
    'Imperial-era archive. An obsidian causeway leads between lava channels into Vader’s split-tower citadel. Secure three conduits in an original fortress security breach, long after the Clone Wars.',
};
export const fortressLayout = {
  name: 'Obsidian causeway and split citadel',
  spawn: [0, 34],
  exit: [0, 40],
  uplink: [0, 27],
  nodes: [
    [-26, -9],
    [26, -22],
    [0, -46],
  ],
  decks: [
    [0, 32, 16, 24],
    [0, 7, 12, 30],
    [0, -28, 76, 46],
    [-26, -8, 15, 14],
  ],
  walls: [
    [-13, -25, 3, 18, 8],
    [13, -25, 3, 18, 8],
  ],
};
