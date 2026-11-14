import { cloneWarsLightIds } from './clone-wars-roster.js';

export const lightHeroes = new Set([
  ...cloneWarsLightIds,
  'anakin',
  'obiwan',
  'ahsoka',
  'rex',
  'plo',
  'padme',
  'yoda',
  'tarfful',
]);
export const sideFor = (hero) => (lightHeroes.has(hero) ? 'light' : 'dark');
