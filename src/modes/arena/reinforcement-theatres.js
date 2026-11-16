export const reinforcementArenaProfiles = {
  'arena-kashyyyk-canopy': {
    name: 'Kashyyyk · Tree-village skywalks',
    rx: 46,
    rz: 46,
    shape: 'rectangle',
    noResidents: true,
    theme: 'canopy-skywalk',
    height: 26,
    sky: '#719e8e',
    ground: '#78674d',
    biome: 'forest',
    story:
      'Four tree platforms circle a deep canopy opening. Follow either wooden skywalk; the central gap is a real fatal drop.',
  },
  'arena-scarif-gantries': {
    name: 'Scarif · Cargo-lift gantries',
    rx: 46,
    rz: 46,
    shape: 'rectangle',
    noResidents: true,
    theme: 'scarif-gantry',
    height: 22,
    sky: '#84b7c3',
    ground: '#7d8c91',
    biome: 'coast',
    story:
      'Cargo platforms and intersecting transfer bridges stand above the sea. Cross the central gantry or take a broad perimeter loading deck. Open water is a fatal fall.',
  },
};
export function reinforcementArenaLayout(id) {
  const p = reinforcementArenaProfiles[id];
  if (!p) return null;
  const tree = id === 'arena-kashyyyk-canopy';
  const decks = (
    tree
      ? [
          [0, 26, 36, 24],
          [0, -36, 36, 24],
          [-29, -5, 24, 50],
          [29, -5, 24, 50],
        ]
      : [
          [0, 26, 80, 20],
          [0, -36, 80, 20],
          [-30, -5, 20, 44],
          [30, -5, 20, 44],
          [0, -5, 64, 8],
          [0, -20, 8, 24],
          [0, 10, 8, 24],
        ]
  ).map(([x, z, w, d]) => ({ x, z, w, d, soundSurface: tree ? 'wood' : 'metal' }));
  return {
    name: p.name,
    variant: 0,
    mirrored: false,
    heading: 0,
    spawn: [0, 27],
    exit: [0, 31],
    uplink: [0, 25],
    nodes: [
      [-29, -5],
      [29, -5],
      [0, -36],
    ],
    sites: ['Western landing platform', 'Eastern landing platform', 'Northern lookout'],
    duelSpawns: [
      [0, 27],
      [0, -36],
    ],
    decks,
    walls: [],
    covers: [
      [-10, 26, 4, 3, 1.3],
      [10, -36, 4, 3, 1.3],
      [-29, -2, 4, 3, 1.5],
      [29, 4, 4, 3, 1.5],
    ],
    encounters: [
      [-12, 31],
      [12, 31],
      [-12, -40],
      [12, -40],
      [-33, -21],
      [-33, 11],
      [33, -21],
      [33, 11],
      [-28, -12],
      [28, -12],
    ],
  };
}
