import { orderedWildlife } from './ordered-wildlife.js';
import { chronicleWildlife } from './chronicle-wildlife.js';
import { frontierWildlife } from './frontier-wildlife.js';
import { secondWildlife } from './second-expansion-wildlife.js';
// Additive populations: the original nine ambient actors keep their checkpoint indices.
export const wildlifeAdditions = {
  ryloth: {
    species: 'blurrg',
    name: 'Blurrg',
    color: '#8d9677',
    accent: '#c9b49b',
    count: 3,
    clearance: 1.3,
    scales: [1, 0.94, 0.68],
  },
  naboo: {
    species: 'peko',
    name: 'Peko-peko',
    color: '#598fba',
    accent: '#d2a767',
    count: 3,
    clearance: 1.05,
    scales: [1, 0.88, 0.94],
  },
  utapau: {
    species: 'varactyl',
    name: 'Young varactyl',
    color: '#4d9c8b',
    accent: '#c99dcb',
    count: 3,
    clearance: 0.65,
    scales: [0.78, 0.7, 0.62],
  },
  kashyyyk: {
    species: 'wyyyschokk',
    name: 'Wyyyschokk hatchling',
    color: '#576d48',
    accent: '#bd9a5c',
    count: 3,
    clearance: 1.15,
    scales: [1, 0.82, 0.9],
  },
  felucia: {
    species: 'sporewing',
    name: 'Nysillin sporewing',
    color: '#a9c96f',
    accent: '#d8a0e0',
    count: 3,
    clearance: 1.05,
    scales: [1, 0.86, 0.72],
  },
  rodia: {
    species: 'bog-hopper',
    name: 'Rodian bog hopper',
    color: '#5e987c',
    accent: '#c8b96e',
    count: 3,
    clearance: 1.2,
    scales: [1, 0.84, 0.72],
  },
  ilum: {
    species: 'frost-burrower',
    name: 'Ilum frost burrower',
    color: '#9ebcc8',
    accent: '#d7e6ed',
    count: 3,
    clearance: 1.1,
    scales: [1, 0.86, 0.75],
  },
};

// New peripheral populations append after existing residents, retaining checkpoint indices.
Object.assign(wildlifeAdditions, {
  'dantooine-outpost': {
    species: 'kath-hound',
    name: 'Dantooine kath hound',
    color: '#9e8766',
    accent: '#c9ba8d',
    count: 3,
    clearance: 0.9,
    scales: [1, 0.86, 0.7],
  },
  'maridun-refuge': {
    species: 'mesa-glider',
    name: 'Maridun mesa glider',
    color: '#ad9770',
    accent: '#e0c891',
    count: 3,
    clearance: 0.8,
    scales: [1, 0.87, 0.73],
  },
  'florrum-salvage': {
    species: 'scurrier',
    name: 'Florrum scurrier',
    color: '#ac8c67',
    accent: '#dcc59f',
    count: 3,
    clearance: 0.7,
    scales: [1, 0.83, 0.7],
  },
  'florrum-pirate-haven': {
    species: 'scurrier',
    name: 'Haven scurrier',
    color: '#a58768',
    accent: '#d0b789',
    count: 3,
    clearance: 0.7,
    scales: [1, 0.9, 0.74],
  },
  'felucia-farmstead': { ...wildlifeAdditions.felucia },
});

// Multiple habitats append after the original population, preserving checkpoint indices.
const fauna = (species, name, color, accent, clearance = 0.8) => ({
  species,
  name,
  color,
  accent,
  clearance,
  count: 2,
  scales: [1, 0.78],
});
export const expansionWildlife = {
  'exp-dagobah-bog': [fauna('bogwing', 'Dagobah bogwing', '#968e69', '#c6bb8a')],
  'exp-corellia-tram': [fauna('mynock', 'Corellian mynock', '#8b766a', '#c6ad91')],
  'dantooine-outpost': [fauna('gizka', 'Gizka', '#91a76e', '#c8cc8b', 0.6)],
  'exp-temple-cloister': [fauna('tooka', 'Temple tooka', '#a18aaf', '#e1bd99', 0.6)],
  'exp-council-arboretum': [fauna('tooka', 'Arboretum tooka', '#9986a9', '#e1bd99', 0.6)],
  'naboo-theed-palace': [fauna('voorpak', 'Naboo voorpak', '#bba17a', '#e7d5b4', 0.6)],
  naboo: [fauna('kaadu', 'Kaadu', '#b99a72', '#d4c399', 1.15)],
  'tatooine-basin-trail': [fauna('bantha-calf', 'Bantha calf', '#92735c', '#c9b59a', 1.2)],
  'tatooine-lars-homestead': [fauna('eopie', 'Eopie', '#b5ac92', '#d6ceb3', 1.1)],
  mustafar: [fauna('lava-flea', 'Lava flea', '#665849', '#db9b55', 1)],
  kamino: [fauna('aiwha', 'Aiwha', '#7198ad', '#a6bdcd', 1.2)],
};
Object.assign(expansionWildlife, secondWildlife, frontierWildlife, chronicleWildlife);
export function wildlifeProfilesFor(id) {
  const key = id === 'utapau-basin' ? 'utapau' : id;
  return [
    wildlifeAdditions[key],
    ...(expansionWildlife[key] || []),
    ...(orderedWildlife[key] || []),
  ].filter(Boolean);
}
