import { personalFinisherStyles } from './personal-finisher-styles.js';
// Three exchanges: descending breaker, low-to-high return, then a deceptive reverse.
// Each personal stance changes reach, compression, footwork and both shoulder chains.
const exchanges = [
  [
    [0.1, -0.32, -0.06, 1.0, 2.35, 0.25, -0.45, 0.24, -0.1],
    [0.08, 0.4, 0.04, 1.55, 0.55, 0.4, -0.35, -0.2, -0.06],
    [0.3, -0.22, -0.06, 0.85, -0.35, 0.3, -0.55, 0.32, -0.14],
  ],
  [
    [0.22, 0.42, 0.09, 1.8, 0.9, 0.5, -0.65, -0.3, 0.04],
    [-0.07, -0.48, -0.1, 0.55, 2.0, -0.2, 0.45, 0.32, 0.06],
    [0.1, 0.35, 0.06, 1.55, 0.18, 0.55, -0.25, -0.24, -0.08],
  ],
  [
    [-0.04, -0.18, 0.12, 0.65, 1.65, -0.35, 0.2, 0.16, 0.07],
    [0.16, 0.58, -0.09, 2.0, 1.25, 0.65, -0.75, -0.34, -0.1],
    [0.24, -0.48, 0.04, -0.1, 0.75, -0.2, -0.65, 0.38, -0.16],
  ],
];
const families = {
  aggressive: { vaults: ['forward', 'side', 'back'], lift: 0.65, twist: 1, spread: 1, lean: 1 },
  defensive: {
    vaults: ['side', 'brace', 'back'],
    lift: 0.25,
    twist: 0.65,
    spread: 0.65,
    lean: 0.65,
  },
  flowing: { vaults: ['side', 'back', 'forward'], lift: 0.5, twist: 1.1, spread: 0.85, lean: 0.85 },
  paired: { vaults: ['side', 'forward', 'back'], lift: 0.8, twist: 1.2, spread: 1.35, lean: 0.9 },
  staff: { vaults: ['side', 'back', 'forward'], lift: 0.75, twist: 1.15, spread: 1.15, lean: 0.8 },
  acrobatic: { vaults: ['side', 'back', 'forward'], lift: 1.05, twist: 1.2, spread: 1.1, lean: 1 },
  small: { vaults: ['forward', 'side', 'back'], lift: 1.15, twist: 1.3, spread: 1.05, lean: 0.8 },
  heavy: { vaults: ['brace', 'brace', 'brace'], lift: 0.08, twist: 0.35, spread: 0.75, lean: 1.35 },
  tendril: { vaults: ['brace', 'side', 'brace'], lift: 0.18, twist: 0.55, spread: 1.5, lean: 1.2 },
  sorcery: { vaults: ['side', 'brace', 'back'], lift: 0.3, twist: 0.7, spread: 1.25, lean: 0.6 },
  fencer: { vaults: ['side', 'brace', 'back'], lift: 0.2, twist: 0.55, spread: 0.55, lean: 0.6 },
  rifle: { vaults: ['brace', 'side', 'brace'], lift: 0.12, twist: 0.45, spread: 0.65, lean: 0.85 },
};
export function buildPersonalFinisherSets(legacy) {
  return Object.fromEntries(
    Object.entries(personalFinisherStyles).map(([hero, s]) => {
      const f = families[s.family];
      return [
        hero,
        s.names.map((name, index) => {
          if (index === 0 && legacy[hero]) return { ...legacy[hero], name };
          const direction = s.side * (index === 1 ? -1 : 1);
          return {
            name,
            vault: f.vaults[index],
            lift: f.lift * (index === 1 ? 0.8 : index === 2 ? 1.05 : 1),
            turn: direction,
            spin: ['heavy', 'defensive', 'fencer', 'rifle', 'tendril', 'sorcery'].includes(s.family)
              ? 'pivot'
              : 'turn',
            pivotTurn: direction * f.twist,
            poses: exchanges[index].map((v) => [
              v[0] * f.lean + s.weight * 0.12,
              v[1] * direction * f.twist,
              v[2] * direction,
              v[3] * s.reach,
              v[4] * (0.85 + s.weight * 0.35),
              v[5] * f.spread * direction,
              v[6] * f.spread * direction,
              v[7] * s.reach * (1 - s.weight * 0.25),
              v[8] * (0.8 + s.weight),
            ]),
          };
        }),
      ];
    })
  );
}
