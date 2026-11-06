const p = (name, role, mechanic, count, instruction, attacks, target, weak, health = 370) => ({
  name,
  role,
  mechanic,
  count,
  instruction,
  attacks,
  target,
  weak,
  health,
});
export const wildsKaijus = [
  {
    id: 'krykna',
    name: 'Krykna nest sovereign',
    epithet: 'The silk-shrouded sentinel',
    world: 'Atollon · Silk cathedral',
    biome: 'silk',
    color: '#5b6269',
    accent: '#aecbdf',
    sky: '#735958',
    ground: '#9d8268',
    radius: 38,
    bodyRadius: 6,
    height: 14,
    introduction:
      'A giant blind arachnid has woven a nest between Atollon’s stone fingers. Its web anchors harden between volleys. Break them while the silk is being cast, disable the legs and pulse the nest’s sonic beacons in order.',
    phases: [
      p(
        'Break the casting anchors',
        'blaster',
        'web-anchor',
        3,
        'Shoot the three silk anchors ONLY during a web cast. Dodge the crossing strands, then shoot the exposed mouth during recovery.',
        ['webcast', 'leg-stab', 'acid'],
        'Silk anchor',
        'Mouth membrane'
      ),
      p(
        'Bring the long legs down',
        'saber',
        'cut',
        3,
        'Cut the three grounded leg joints during recovery, then strike the lowered abdomen. Jump leg shockwaves and avoid the stabbing lanes.',
        ['leg-stab', 'shockwave', 'webcast'],
        'Leg joint',
        'Lower abdomen',
        400
      ),
      p(
        'Silence the cathedral',
        'blaster',
        'beacon',
        3,
        'After a sonic hiss, hold F at the numbered beacons IN ORDER. Their interference opens the dorsal sac; shoot it during recovery.',
        ['sonic-hiss', 'webcast', 'acid-fan'],
        'Sonic beacon',
        'Dorsal sac',
        430
      ),
    ],
  },
  {
    id: 'mudhorn',
    name: 'Mudhorn basin bull',
    epithet: 'The armoured thunderhead',
    world: 'Arvala-7 · Geothermal sink',
    biome: 'geothermal',
    color: '#867767',
    accent: '#e2c49b',
    sky: '#ac9b87',
    ground: '#8d806f',
    radius: 38,
    bodyRadius: 6,
    height: 12,
    introduction:
      'A huge Mudhorn guards an abandoned geothermal survey camp. Its charge can break the basin’s clay seals. Strip the hardened flank plates, then turn the survey pumps into cooling vents before the final assault.',
    phases: [
      p(
        'Break the clay barricades',
        'blaster',
        'lure',
        3,
        'Stand beyond each clay seal until a charge locks, then dodge sideways. The Mudhorn must physically reach the seal. Shoot its exposed horn root during recovery.',
        ['charge', 'mud-fling', 'trample'],
        'Clay seal',
        'Horn root'
      ),
      p(
        'Strip the hardened flanks',
        'saber',
        'cut',
        2,
        'Cut both low flank seams during recovery, then strike the softened shoulder. Keep clear of the horn and jump the ground tremors.',
        ['bite', 'shockwave', 'mud-fling'],
        'Flank seam',
        'Soft shoulder',
        400
      ),
      p(
        'Cool the final rampage',
        'blaster',
        'steam',
        3,
        'After a mud volley, hold F at a cooling pump. Open all three vents to expose the breathing folds; shoot them during recovery.',
        ['mud-fling', 'charge', 'trample'],
        'Cooling pump',
        'Breathing folds',
        430
      ),
    ],
  },
  {
    id: 'gorax',
    name: 'Gorax woodland giant',
    epithet: 'The treetop breaker',
    world: 'Endor · Fallen canopy camp',
    biome: 'canopycamp',
    color: '#806d5a',
    accent: '#e2ac68',
    sky: '#729386',
    ground: '#64745c',
    radius: 43,
    bodyRadius: 7,
    height: 31,
    introduction:
      'The giant has torn apart an abandoned canopy camp and carries a tree-trunk club. Lower the rope gantries during its committed slam, sever the ankle bindings and use the log bells to break its final roar.',
    phases: [
      p(
        'Lower the rope gantries',
        'blaster',
        'gantry',
        3,
        'After a timber slam, hold F at a gantry winch. Three ropes expose the upper chest. Shoot during recovery; the tree club strikes wide lanes.',
        ['timber-slam', 'rock', 'sweep'],
        'Gantry winch',
        'Upper chest'
      ),
      p(
        'Sever the ankle bindings',
        'saber',
        'cut',
        2,
        'Cut both grounded ankle bindings during recovery, then strike the lowered wrist. Jump the club shockwaves and move out of the falling timber.',
        ['timber-slam', 'shockwave', 'debris'],
        'Ankle binding',
        'Lowered wrist',
        420
      ),
      p(
        'Ring out the last roar',
        'blaster',
        'bell',
        3,
        'Shoot the numbered log bells IN ORDER after a boulder roar. Their resonance exposes the giant’s mouth; shoot it during recovery.',
        ['boulder-roar', 'timber-slam', 'debris'],
        'Log bell',
        'Open mouth',
        460
      ),
    ],
  },
  {
    id: 'klorslug',
    name: 'K’lor’slug brood mother',
    epithet: 'The moulting deep',
    world: 'Korriban · Fungal brood chasm',
    biome: 'broodchasm',
    color: '#8e6c64',
    accent: '#c9d38c',
    sky: '#40383c',
    ground: '#6f5e59',
    radius: 38,
    bodyRadius: 7,
    height: 14,
    introduction:
      'A colossal segmented predator breeds below the old tomb tunnels. Its plates separate only while moulting. Cut the exposed mandibles and drive fumigant through the abandoned survey vents while its spore sacs are open. Small hatchlings defend the brood.',
    phases: [
      p(
        'Crack the separating plates',
        'blaster',
        'carapace',
        4,
        'Shoot the four dorsal plates ONLY during a moult. After all four break, fire into the breathing crest during recovery. Watch for emerging hatchlings.',
        ['molt', 'burrow', 'acid'],
        'Dorsal plate',
        'Breathing crest'
      ),
      p(
        'Disable the feeding mandibles',
        'saber',
        'cut',
        2,
        'Cut both low mandible roots during recovery, then strike the exposed mouth. Jump the crawling tremors and evade the sweeping body.',
        ['bite', 'shockwave', 'tail'],
        'Mandible root',
        'Exposed mouth',
        410
      ),
      p(
        'Vent the brood chamber',
        'blaster',
        'fumigate',
        3,
        'Hold F at a fumigation vent WHILE a spore roar is active. Three vents expose the dorsal gland. Shoot it during recovery and clear the hatchlings.',
        ['spore-roar', 'acid-fan', 'burrow'],
        'Fumigation vent',
        'Dorsal gland',
        440
      ),
    ],
  },
  {
    id: 'mynock',
    name: 'Mynock brood queen',
    epithet: 'The living blackout',
    world: 'Derelict cruiser · Reactor graveyard',
    biome: 'reactorgrave',
    color: '#7c687c',
    accent: '#9fe2df',
    sky: '#182733',
    ground: '#49555c',
    radius: 37,
    bodyRadius: 5,
    height: 13,
    introduction:
      'An immense energy parasite has wrapped its wings around a dead cruiser’s reactor. Disconnect matching feeder pairs before they reconnect, cut the grounded wing roots and attack the charge blisters between ion blooms. Fledglings and energy-draining pulses defend the queen.',
    phases: [
      p(
        'Disconnect paired power feeds',
        'blaster',
        'circuit',
        4,
        'Hold F at a power feeder, then its matching A/B partner within ten seconds. An unfinished pair reconnects. Break both pairs to expose the central siphon.',
        ['ion-bloom', 'tail', 'acid-fan'],
        'Power feeder',
        'Central siphon'
      ),
      p(
        'Cut the grounded wing roots',
        'saber',
        'cut',
        2,
        'Cut both lowered wing roots during recovery, then strike the soft ventral organ. Avoid the ion blooms: valid hits drain ability energy as well as health.',
        ['ion-bloom', 'claw', 'shockwave'],
        'Wing root',
        'Ventral organ',
        400
      ),
      p(
        'The final overload',
        'blaster',
        'capacitor',
        3,
        'Shoot the three charge blisters during ION-BLOOM recovery. Then shoot the throat siphon. Clear the fledglings and stay out of the draining rings.',
        ['ion-bloom', 'acid-fan', 'tail'],
        'Charge blister',
        'Throat siphon',
        440
      ),
    ],
  },
];
export const wildsAnatomy = {
  krykna: {
    1: [
      [-8, 1.3, 2],
      [8, 1.3, 2],
      [-10, 1.3, -3],
    ],
  },
  mudhorn: {
    1: [
      [-4, 1.3, 2],
      [4, 1.3, 2],
    ],
  },
  gorax: {
    1: [
      [-3, 1.2, 0],
      [3, 1.2, 0],
    ],
  },
  klorslug: {
    0: [
      [-3, 9, 0],
      [3, 9, 0],
      [-3, 8, -5],
      [3, 8, -5],
    ],
    1: [
      [-4, 1.3, 6],
      [4, 1.3, 6],
    ],
  },
  mynock: {
    1: [
      [-5, 1.3, 3],
      [5, 1.3, 3],
    ],
    2: [
      [-3, 8, 2],
      [3, 8, 2],
      [0, 10, 3],
    ],
  },
};
export const wildsWeakPoints = {
  krykna: [
    [0, 8, 4],
    [0, 1.8, 6],
    [0, 11, 0],
  ],
  mudhorn: [
    [0, 6, 8],
    [4, 1.8, 2],
    [0, 8, 4],
  ],
  gorax: [
    [0, 21, 3],
    [7.5, 1.8, 3],
    [0, 28, 4],
  ],
  klorslug: [
    [0, 11, 2],
    [0, 1.8, 6],
    [0, 9, 0],
  ],
  mynock: [
    [0, 7, 4],
    [0, 1.8, 4],
    [0, 10, 4],
  ],
};
export const wildsInteractions = ['beacon', 'steam', 'gantry', 'fumigate', 'circuit'];
export function wildsReady(s, target) {
  const m = s.beast.phases[s.phase].mechanic;
  if (m === 'circuit' && s.powerLink) {
    const a = s.targets.findIndex((t) => t.id === s.powerLink.id),
      b = s.targets.indexOf(target);
    return b === (a ^ 1);
  }
  if (m === 'beacon')
    return (
      s.recovery > 0 &&
      s.recoveryFrom === 'sonic-hiss' &&
      s.targets.find((t) => !t.done)?.id === target.id
    );
  const window = {
    steam: 'mud-fling',
    gantry: 'timber-slam',
    bell: 'boulder-roar',
    capacitor: 'ion-bloom',
  }[m];
  if (window)
    return (
      s.recovery > 0 &&
      s.recoveryFrom === window &&
      (m !== 'bell' || s.targets.find((t) => !t.done)?.id === target.id)
    );
  const active = { 'web-anchor': 'webcast', carapace: 'molt', fumigate: 'spore-roar' }[m];
  if (active) return s.attack?.name === active;
  if (m === 'cut' && wildsKaijus.some((k) => k.id === s.beast.id)) return s.recovery > 0;
  return true;
}
export function prepareWildsProps(s) {
  s.powerLink = null;
  if (s.beast.phases[s.phase].mechanic !== 'circuit') return;
  const points = [
    [-14, 10],
    [-14, 20],
    [14, 10],
    [14, 20],
  ];
  s.targets.forEach((t, i) => {
    t.x = points[i][0];
    t.z = points[i][1];
    t.name = `Power feeder ${Math.floor(i / 2) + 1}${i % 2 ? 'B' : 'A'}`;
  });
}
export function stepWilds(s, notice) {
  if (s.powerLink && s.phaseTime >= s.powerLink.expires) {
    const t = s.targets.find((t) => t.id === s.powerLink.id);
    if (t) t.armed = false;
    s.powerLink = null;
    s.interaction = null;
    notice(s, 'POWER LINK RECONNECTED · finish the matching feeder pair before the timer expires');
  }
}
export function wildsInteraction(s, t, complete, notice) {
  if (s.beast.phases[s.phase].mechanic !== 'circuit') return false;
  if (s.powerLink) {
    const first = s.targets.find((q) => q.id === s.powerLink.id);
    if (first) {
      first.armed = false;
      t.armed = false;
      complete(s, first);
      complete(s, t);
    }
    s.powerLink = null;
  } else {
    t.armed = true;
    s.powerLink = { id: t.id, expires: s.phaseTime + 10 * s.difficulty.tempo };
    notice(
      s,
      `POWER LINK HELD · connect its matching feeder within ${(10 * s.difficulty.tempo).toFixed(1)} seconds`
    );
  }
  return true;
}
export function wildsAttack(s, name, addHazard) {
  const b = s.boss,
    p = s.player,
    t = s.difficulty.tempo,
    h = (shape, x, z, r, w, d, extra = {}) => addHazard(s, shape, x, z, r, w, d, extra);
  if (name === 'webcast') {
    for (const side of [-1, 1])
      h('line', b.x + side * 5, b.z, 1.8, 1.7 + (side + 1) * 0.2, 24, {
        end: { x: p.x - side * 4, z: p.z + 4 },
        web: true,
        duration: 1 * t,
      });
    s.attack.duration = 3.5 * t;
  } else if (name === 'sonic-hiss') {
    h('ring', b.x, b.z, 26, 1.8, 26, { inner: 9, jumpable: true });
    s.attack.duration = 2.9 * t;
  } else if (name === 'mud-fling') {
    for (let i = -1; i <= 1; i++)
      h('circle', p.x + i * 5, p.z + Math.abs(i) * 3, 3, 1.6 + (i + 1) * 0.3, 25, {
        mud: true,
        duration: 1 * t,
      });
    s.attack.duration = 3.1 * t;
  } else if (name === 'timber-slam') {
    h('line', b.x + 5, b.z, 4, 1.7, 34, {
      end: { x: p.x, z: p.z + 7 },
      timber: true,
      duration: 0.6 * t,
    });
    h('ring', p.x, p.z + 7, 10, 2.4, 22, { inner: 5, jumpable: true });
    s.attack.duration = 3.2 * t;
  } else if (name === 'boulder-roar') {
    for (let i = 0; i < 4; i++)
      h(
        'circle',
        p.x + Math.sin(i * 1.8) * 9,
        p.z + Math.cos(i * 1.8) * 9,
        3.5,
        1.6 + i * 0.25,
        28,
        { falling: true }
      );
    s.attack.duration = 3.4 * t;
  } else if (name === 'molt') {
    h('ring', b.x, b.z, 18, 2, 30, { inner: 6, jumpable: true });
    s.attack.duration = 4 * t;
  } else if (name === 'spore-roar') {
    for (let i = -1; i <= 1; i++)
      h('circle', p.x + i * 8, p.z + 3, 4, 2.2, 24, { acid: true, duration: 2 * t });
    s.attack.duration = 5 * t;
  } else if (name === 'ion-bloom') {
    h('ring', b.x, b.z, 25, 1.8, 26, { inner: 6, jumpable: true, energyDrain: 18 });
    h('ring', b.x, b.z, 34, 2.7, 24, { inner: 27, jumpable: true, energyDrain: 12 });
    s.attack.duration = 3.4 * t;
  } else return false;
  return true;
}
