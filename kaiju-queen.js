export const geonosianQueen = {
  id: 'geonosian-queen',
  name: 'Karina the Great',
  epithet: 'The Geonosian Queen',
  world: 'Geonosis · Royal catacomb nursery',
  biome: 'royalhive',
  color: '#bca78e',
  accent: '#e2b75d',
  sky: '#2b1e1a',
  ground: '#875b43',
  radius: 40,
  bodyRadius: 7,
  height: 21,
  stationary: true,
  introduction:
    'Beneath Geonosis, Karina rules a cavern of eggs and resin. Silence the royal resonance gongs in order, sever the breeding cords when her abdomen rests, then clear her brood and purge the nursery. Read her lifted foreclaws, swelling throat and falling egg clusters: every strike has a visible wind-up.',
  phases: [
    {
      name: 'Silence the royal chorus',
      role: 'blaster',
      mechanic: 'hive-bell',
      count: 3,
      health: 400,
      target: 'Resonance gong',
      weak: 'Throat membrane',
      attacks: ['royal-screech', 'egg-volley', 'royal-slam'],
      instruction:
        'After a ROYAL SCREECH, hold F at the numbered resonance gongs in order. Three silenced gongs expose her throat during recovery. Dodge the raised foreclaws and falling egg clusters.',
    },
    {
      name: 'Sever the breeding cords',
      role: 'saber',
      mechanic: 'cut',
      count: 3,
      health: 440,
      target: 'Breeding cord',
      weak: 'Lowered royal mandible',
      attacks: ['royal-slam', 'egg-volley', 'royal-screech'],
      instruction:
        'After a ROYAL SLAM, cut the three grounded breeding cords. Her head lowers for this stage: strike the mandible during recovery once all cords are cut. Shoot or slash any approaching brood guards.',
    },
    {
      name: 'Purge the royal nursery',
      role: 'blaster',
      mechanic: 'hive-purge',
      count: 2,
      health: 480,
      target: 'Nursery fumigator',
      weak: 'Crown nerve cluster',
      attacks: ['egg-volley', 'royal-screech', 'royal-slam'],
      instruction:
        'Clear every brood guard, then hold F at both nursery fumigators during EGG-VOLLEY recovery. Completed fumigators stay active. Shoot the exposed crown between attacks to end the Queen’s command.',
    },
  ],
};
export const queenAnatomy = {
  'geonosian-queen': {
    1: [
      [-8, 1.3, 3],
      [8, 1.3, 3],
      [0, 1.3, 10],
    ],
  },
};
export const queenWeakPoints = {
  'geonosian-queen': [
    [0, 11, 6],
    [0, 1.8, 8],
    [0, 15, 5],
  ],
};
export function queenReady(s, t) {
  if (s.beast.id !== geonosianQueen.id || s.minions.includes(t)) return true;
  const m = s.beast.phases[s.phase].mechanic;
  if (m === 'hive-bell')
    return (
      s.recovery > 0 &&
      s.recoveryFrom === 'royal-screech' &&
      s.targets.find((q) => !q.done)?.id === t.id
    );
  if (m === 'hive-purge')
    return s.recovery > 0 && s.recoveryFrom === 'egg-volley' && s.minions.length === 0;
  if (m === 'cut') return s.recovery > 0 && s.recoveryFrom === 'royal-slam';
  return true;
}
export function queenAttack(s, name, addHazard) {
  const b = s.boss,
    p = s.player,
    t = s.difficulty.tempo;
  if (name === 'royal-screech') {
    addHazard(s, 'cone', b.x, b.z, 31, 2, 28, {
      angle: Math.atan2(p.x - b.x, p.z - b.z),
      spread: 0.65,
      royal: true,
    });
    s.attack.duration = 2.9 * t;
  } else if (name === 'egg-volley') {
    for (let i = 0; i < 4; i++)
      addHazard(
        s,
        'circle',
        p.x + Math.sin(i * 2.4) * 7,
        p.z + Math.cos(i * 2.4) * 7,
        3,
        1.8 + i * 0.3,
        25,
        { falling: true, egg: true }
      );
    s.attack.duration = 3.5 * t;
  } else if (name === 'royal-slam') {
    for (let i = 0; i < 2; i++)
      addHazard(s, 'circle', p.x + (i ? 4 : -4), p.z + i * 3, 4.5, 1.6 + i * 0.6, 32, {
        parryable: true,
      });
    s.attack.duration = 3 * t;
  } else return false;
  return true;
}
