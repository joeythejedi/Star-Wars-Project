export const atstEncounter = {
  id: 'atst',
  name: 'AT-ST siege walker',
  epithet: 'The armoured hunter',
  world: 'Endor · Shield-generator service yard',
  biome: 'forest-yard',
  color: '#828e91',
  accent: '#ff775b',
  sky: '#638572',
  ground: '#69725e',
  radius: 36,
  bodyRadius: 3.5,
  height: 10,
  introduction:
    'An Imperial walker seals the generator service yard. Shoot its cockpit armour couplings, cut the exposed ankle hydraulics and overload the yard power relays after its grenade barrage. Its chin cannons charge red, its legs lift before a stomp and its grenade launcher tracks a committed landing zone.',
  phases: [
    {
      name: 'Break the cockpit armour',
      role: 'blaster',
      mechanic: 'shoot',
      count: 2,
      health: 340,
      target: 'Cockpit armour coupling',
      weak: 'Armoured viewport',
      attacks: ['atst-cannon', 'atst-stomp', 'atst-barrage'],
      instruction:
        'Shoot both glowing armour couplings beside the cockpit. Sidestep the red cannon lanes and jump the stomp wave. Fire through the opened viewport during recovery.',
    },
    {
      name: 'Sever the ankle hydraulics',
      role: 'saber',
      mechanic: 'cut',
      count: 2,
      health: 360,
      target: 'Ankle hydraulic',
      weak: 'Lower drive coupling',
      attacks: ['atst-stomp', 'atst-barrage', 'atst-cannon'],
      instruction:
        'Wait for a STOMP to finish, then cut either ankle hydraulic. Cut both once each. Strike the lower drive coupling while the walker recovers; keep clear of the space directly between its feet.',
    },
    {
      name: 'Overload the command reactor',
      role: 'blaster',
      mechanic: 'relay',
      count: 3,
      health: 420,
      target: 'Generator overload relay',
      weak: 'Exposed neck reactor',
      attacks: ['atst-barrage', 'atst-cannon', 'atst-stomp'],
      instruction:
        'After a GRENADE BARRAGE, hold F at any red-to-blue overload relay. Activate all three once, then shoot the neck reactor during recovery. The relays stay locked during other attacks.',
    },
  ],
};
export const walkerAnatomy = {
  atst: {
    0: [
      [-2.4, 7.4, 1.2],
      [2.4, 7.4, 1.2],
    ],
    1: [
      [-1.5, 1.25, 0.4],
      [1.5, 1.25, 0.4],
    ],
  },
};
export const walkerWeakPoints = {
  atst: [
    [0, 8.7, 2.05],
    [0, 1.5, 2.2],
    [0, 5.8, 1.8],
  ],
};
export function walkerReady(s) {
  if (s.beast.id !== 'atst' || s.arena) return true;
  return s.phase === 1
    ? s.recovery > 0 && s.recoveryFrom === 'atst-stomp'
    : s.phase === 2
      ? s.recovery > 0 && s.recoveryFrom === 'atst-barrage'
      : true;
}
export function walkerAttack(s, name, add) {
  if (!name.startsWith('atst-')) return false;
  const b = s.boss,
    p = s.player,
    t = s.difficulty.tempo;
  if (name === 'atst-cannon') {
    for (const side of [-1, 1])
      add(s, 'line', b.x + side * 0.65, b.z, 1.15, 1.5 + (side + 1) * 0.18, 24, {
        end: { x: p.x + side * 0.75, z: p.z },
        duration: 0.2,
        walker: true,
        barrel: side,
      });
    s.attack.duration = 2.5 * t;
  } else if (name === 'atst-stomp') {
    add(s, 'ring', b.x, b.z, 16, 1.6, 26, { jumpable: true, duration: 1.2, walker: true });
    s.attack.duration = 3.2 * t;
  } else if (name === 'atst-barrage') {
    for (let i = 0; i < 3; i++) {
      const x = Math.max(-s.beast.radius + 5, Math.min(s.beast.radius - 5, p.x + (i - 1) * 4)),
        z = Math.max(-s.beast.radius + 5, Math.min(s.beast.radius - 5, p.z + (i === 1 ? 4 : 0)));
      add(s, 'circle', x, z, 3.2, 1.8 + i * 0.4, 28, {
        falling: true,
        duration: 0.45,
        walker: true,
      });
    }
    s.attack.duration = 3.5 * t;
  }
  return true;
}
