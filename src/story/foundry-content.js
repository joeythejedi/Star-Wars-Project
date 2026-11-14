export const foundryWorld = {
  id: 'geonosis-foundry',
  name: 'Geonosis · Furnace Nine',
  biome: 'foundry',
  sky: '#634638',
  ground: '#76533d',
  title: 'Furnace Nine',
  rex: 'Furnace Nine',
  mode: 'foundry',
  foes: ['droid', 'heavy', 'commando', 'droideka'],
  story:
    'An original Clone Wars foundry assault. Anakin and Rex breach an assembly line, disable the presses, cross a failing service bridge and bring down the furnace guardian before extraction.',
};
export const foundryLayout = {
  name: 'Furnace Nine · assault / assembly / reactor',
  spawn: [-27, 33],
  exit: [31, 31],
  uplink: [-24, 18],
  nodes: [
    [-24, 15],
    [-20, -10],
    [29, -25],
  ],
  decks: [
    [-27, 29, 28, 22],
    [-24, 10, 30, 22],
    [-20, -12, 22, 24],
    [4, -18, 29, 7],
    [28, -24, 30, 31],
    [30, 7, 12, 32],
    [31, 29, 25, 20],
  ],
  walls: [],
};
