const animal = (species, name, color, accent, clearance = 1) => ({
  species,
  name,
  color,
  accent,
  clearance,
  count: 2,
  scales: [1, 0.78],
  habitat: { minX: -40, maxX: -34, minZ: -20, maxZ: -9 },
});
export const chronicleWildlife = {
  'chronicle-lothal-court': [
    animal('loth-wolf', 'Loth-wolf', '#b8b2a5', '#e1d6bd'),
    {
      ...animal('tibidee', 'Young tibidee', '#927769', '#b8c3cf'),
      count: 1,
      habitat: { minX: 34, maxX: 40, minZ: -27, maxZ: -15 },
    },
  ],
  'chronicle-atollon-camp': [animal('krykna-hatchling', 'Young krykna', '#c6beb0', '#8a8176')],
  'chronicle-dantooine-waterworks': [
    animal('iriaz', 'Iriaz', '#b7a078', '#e1c9a2', 1.2),
    {
      ...animal('fathier-foal', 'Fathier foal', '#9b9487', '#d6c5a6', 1.3),
      count: 1,
      habitat: { minX: 35, maxX: 41, minZ: -21, maxZ: -10 },
    },
  ],
  'chronicle-dxun-ruins': [animal('ferrazid-hound', 'Ferrazid hound', '#8a7561', '#cfb28a')],
  'chronicle-trayus-court': [animal('shyrack', 'Shyrack', '#766565', '#bc9386', 0.8)],
};
