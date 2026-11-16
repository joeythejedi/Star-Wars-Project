// These populations append after all older fauna, preserving their saved indices.
const flock = (name) => ({
  species: 'nuna',
  name,
  color: '#665345',
  accent: '#87956a',
  count: 4,
  clearance: 0.45,
  scales: [0.65, 0.61, 0.55, 0.47],
  habitat: { minX: 25, maxX: 39, minZ: -28, maxZ: 23 },
});
export const orderedWildlife = {
  naboo: [flock('Naboo nuna')],
  'naboo-theed-palace': [flock('Palace-garden nuna')],
};
