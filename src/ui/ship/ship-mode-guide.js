// Shared by the first-visit explanation and the searchable ship directory.
export const shipModes = [
  {
    id: 'briefing',
    name: 'Story · start here',
    summary: 'Follow the main campaign through varied missions and a changing cast of heroes.',
  },
  {
    id: 'freeplay',
    name: 'Freeplay',
    summary: 'Choose a hero and revisit missions without changing your Story progress.',
  },
  {
    id: 'bossBattle',
    name: 'Boss Battle',
    summary: 'Choose your hero, an AI-controlled rival and a map for a duel.',
  },
  {
    id: 'hungerGames',
    name: 'Hunger Games',
    summary:
      'Watch familiar heroes form alliances, fight, hide and try to survive a customizable arena.',
  },
  {
    id: 'filmCreator',
    name: 'Film Creator',
    summary: 'Paste a story, direct your cast and watch it as a 3D film with spoken dialogue.',
  },
  {
    id: 'kaijuClash',
    name: 'Kaiju Clash',
    summary: 'Switch between two heroes to defeat giant monsters across different battle stages.',
  },
  {
    id: 'arena',
    name: 'Arena · Survival',
    summary:
      'Survive increasingly difficult enemy waves and choose one of three perks every three waves.',
  },
  {
    id: 'frontline',
    name: 'Frontline Assault',
    summary: 'Capture posts, protect supplies and push through an enemy front.',
  },
  {
    id: 'space',
    name: 'Starfighter Operations',
    summary: 'Pilot a fighter through space missions and assault enemy capital ships.',
  },
  {
    id: 'online',
    name: 'Online · two players',
    summary: 'Join a friend in a private room for co-op Arena, hero duels or capital-ship battles.',
  },
];
export const stationPurposes = Object.fromEntries([
  ...shipModes.map((mode) => [mode.id, mode.summary]),
  ['transfer', 'Visit the other command ship.'],
]);
