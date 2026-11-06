const p = (name, role, mechanic, count, instruction, attacks, target, weak, health = 360) => ({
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
export const frontierKaijus = [
  {
    id: 'oggdo',
    name: 'Oggdo brood patriarch',
    epithet: 'The sinkhole ambusher',
    world: 'Bogano · Sunken aqueduct',
    biome: 'aqueduct',
    color: '#607d52',
    accent: '#b7de7b',
    sky: '#a1b6bb',
    ground: '#78856b',
    radius: 34,
    bodyRadius: 5,
    height: 8,
    introduction:
      'A giant three-eyed predator nests below an abandoned aqueduct. Its armoured hide opens only when its tongue is committed. Break its feeding grip, cut the exhausted tongue and drain the flooded nest.',
    phases: [
      p(
        'Catch the feeding tongue',
        'blaster',
        'tongue-lock',
        2,
        'Shoot the two tongue nodes ONLY during the warned tongue lash. Sidestep the thin lane, then fire into the exposed throat during recovery.',
        ['tongue-lash', 'leap', 'acid'],
        'Tongue node',
        'Open throat'
      ),
      p(
        'Sever the exhausted grip',
        'saber',
        'cut',
        2,
        'Wait for an attack to finish, cut the two grounded tongue ligaments, then strike the lower jaw. Jump the nest shockwaves.',
        ['tongue-lash', 'shockwave', 'bite'],
        'Tongue ligament',
        'Lower jaw',
        380
      ),
      p(
        'Drain the breeding pool',
        'blaster',
        'drain',
        3,
        'After an acid volley, hold F at each drainage sluice. Drain all three to expose the dorsal breathing sac; shoot it during recovery.',
        ['acid', 'tongue-lash', 'leap'],
        'Drainage sluice',
        'Breathing sac',
        420
      ),
    ],
  },
  {
    id: 'terentatek',
    name: 'Terentatek tomb guardian',
    epithet: 'The Force-resistant devourer',
    world: 'Korriban · Buried ward chamber',
    biome: 'tomb',
    color: '#78665c',
    accent: '#cf8af2',
    sky: '#30212e',
    ground: '#63544d',
    radius: 35,
    bodyRadius: 5.5,
    height: 13,
    introduction:
      'A Sith tomb has awakened its ancient predator. Force Choke cannot harm its resistant hide. Disrupt the binding runes in order, break the back spines and seal the feeding wards with weapons and machinery.',
    phases: [
      p(
        'Disrupt the binding runes',
        'blaster',
        'rune',
        3,
        'Shoot the numbered runes IN ORDER while the guardian recovers from a Sith pulse. Other attacks do not open the runes. Then fire at its throat.',
        ['sith-pulse', 'claw', 'rock'],
        'Binding rune',
        'Throat fissure'
      ),
      p(
        'Break the dorsal armour',
        'saber',
        'cut',
        3,
        'Cut the three low dorsal spine roots during recovery, then strike the exposed flank. Avoid the paired claw lanes; Force Choke is ineffective.',
        ['triple-claw', 'sith-pulse', 'tail'],
        'Dorsal spine root',
        'Exposed flank',
        400
      ),
      p(
        'Seal the feeding wards',
        'blaster',
        'ward',
        3,
        'Hold F at a tomb ward ONLY after a roar. Seal all three to expose its cranial scar; shoot during recovery before the next pulse.',
        ['roar', 'sith-pulse', 'double-fist'],
        'Feeding ward',
        'Cranial scar',
        440
      ),
    ],
  },
  {
    id: 'drexl',
    name: 'Drexl sky matriarch',
    epithet: 'The venom-wing sovereign',
    world: 'Onderon · Broken rookery',
    biome: 'rookery',
    color: '#79688a',
    accent: '#e6ae67',
    sky: '#aa8d91',
    ground: '#716b5c',
    radius: 38,
    bodyRadius: 5,
    height: 16,
    introduction:
      'A winged predator circles a shattered cliff rookery. Harpoons can only be fired after a committed dive. Ground its wings, disable their joints and survive the final aerial venom barrage.',
    phases: [
      p(
        'Fire the ground harpoons',
        'blaster',
        'ground',
        3,
        'Wait for a swoop to finish, then hold F at a harpoon crank. Three cables pull it down. Fire into the opened breastplate during recovery.',
        ['swoop', 'acid-fan', 'rock'],
        'Harpoon crank',
        'Breastplate seam'
      ),
      p(
        'Disable the grounded wings',
        'saber',
        'cut',
        2,
        'Cut both lowered wing joints during recovery, then strike the grounded breast. Jump the wing-generated shockwaves and dodge the beak.',
        ['swoop', 'shockwave', 'bite'],
        'Wing joint',
        'Grounded breast',
        380
      ),
      p(
        'The last venom flight',
        'blaster',
        'shoot',
        4,
        'Shoot four glowing venom sacs beneath the wings, then its throat during recovery. Alternating dive lanes leave narrow safe gaps.',
        ['swoop', 'acid-fan', 'triple-claw'],
        'Venom sac',
        'Throat membrane',
        420
      ),
    ],
  },
  {
    id: 'colo',
    name: 'Colo claw fish',
    epithet: 'The deepwater breaker',
    world: 'Naboo · Abyssal observatory',
    biome: 'observatory',
    color: '#446f80',
    accent: '#83deed',
    sky: '#183e52',
    ground: '#3f6168',
    radius: 38,
    bodyRadius: 7,
    height: 19,
    stationary: true,
    introduction:
      'The observatory deck remains dry, but a huge aquatic predator has breached its central moonpool. Relieve the pressure, break the reaching pincers and redirect its water jets into the failing intake towers.',
    phases: [
      p(
        'Relieve the pressure',
        'blaster',
        'pressure',
        3,
        'After a hydrojet attack, hold F at a pressure pump. Three pumps expose its gill slits. Shoot during recovery; the beast stays in its moonpool.',
        ['hydrojet', 'tentacle', 'bite'],
        'Pressure pump',
        'Gill slit'
      ),
      p(
        'Break the reaching pincers',
        'saber',
        'cut',
        2,
        'Cut both pincer tendons reaching onto the deck during recovery. Strike the lowered pincer joint while avoiding water shockwaves.',
        ['claw', 'shockwave', 'hydrojet'],
        'Pincer tendon',
        'Pincer joint',
        400
      ),
      p(
        'Short the intake towers',
        'blaster',
        'conductor',
        3,
        'Stand beside each intake tower until the hydrojet warning locks, then dodge. A jet striking a tower shorts it. Destroy all three circuits, then shoot the eye during recovery.',
        ['hydrojet', 'acid-fan', 'tentacle'],
        'Intake tower',
        'Eye socket',
        440
      ),
    ],
  },
  {
    id: 'fambaa',
    name: 'Fambaa shield carrier',
    epithet: 'The runaway war platform',
    world: 'Naboo · Abandoned shield caravan',
    biome: 'caravan',
    color: '#87977d',
    accent: '#83c1f4',
    sky: '#a4b9ab',
    ground: '#7c8767',
    radius: 39,
    bodyRadius: 7,
    height: 15,
    introduction:
      'A damaged automated harness has driven an enormous Fambaa into a frenzy. Disable its shield capacitors, lure it through broken pylons and cut the remaining harness free to end the simulation.',
    phases: [
      p(
        'Collapse the shield circuit',
        'blaster',
        'shoot',
        4,
        'Shoot the four bright shield capacitors on its harness. The generator opens after all four fail; shoot it during recovery, between warned tramples.',
        ['shield-ram', 'trample', 'shockwave'],
        'Shield capacitor',
        'Generator coil'
      ),
      p(
        'Bring down the war platform',
        'blaster',
        'lure',
        3,
        'Bait the broad shield ram THROUGH each marked support pylon, then dodge sideways. The animal must physically reach the pylon. Shoot its exposed harness regulator during recovery.',
        ['shield-ram', 'tail', 'trample'],
        'Support pylon',
        'Harness regulator',
        400
      ),
      p(
        'Free the carrier',
        'saber',
        'cut',
        3,
        'Cut three grounded harness straps during recovery, then strike the release lock. Avoid the final tail sweeps; this simulation ends with the carrier subdued.',
        ['tail', 'shockwave', 'trample'],
        'Harness strap',
        'Release lock',
        420
      ),
    ],
  },
];
export const frontierAnatomy = {
  oggdo: {
    0: [
      [-1.2, 2.4, 5],
      [1.2, 2.4, 5],
    ],
    1: [
      [-1.5, 1.1, 5],
      [1.5, 1.1, 5],
    ],
  },
  terentatek: {
    1: [
      [-3.5, 1.3, 1],
      [3.5, 1.3, 1],
      [0, 1.3, -3],
    ],
  },
  drexl: {
    1: [
      [-6, 1.2, 2],
      [6, 1.2, 2],
    ],
    2: [
      [-5, 8, 2],
      [5, 8, 2],
      [-8, 6, 0],
      [8, 6, 0],
    ],
  },
  colo: {
    1: [
      [-6, 1.3, 7],
      [6, 1.3, 7],
    ],
  },
  fambaa: {
    0: [
      [-3, 9, 1],
      [3, 9, 1],
      [-3, 9, -3],
      [3, 9, -3],
    ],
    2: [
      [-4, 1.3, 2],
      [4, 1.3, 2],
      [0, 1.3, 7],
    ],
  },
};
export const frontierWeakPoints = {
  oggdo: [
    [0, 3, 5],
    [0, 1.7, 5],
    [0, 6, 1],
  ],
  terentatek: [
    [0, 9, 3],
    [3.5, 1.8, 2],
    [0, 11, 3],
  ],
  drexl: [
    [0, 9, 3],
    [0, 1.8, 4],
    [0, 10, 4],
  ],
  colo: [
    [0, 10, 7],
    [6, 1.8, 7],
    [0, 15, 6],
  ],
  fambaa: [
    [0, 11, -1],
    [0, 9, 2],
    [0, 1.8, 7],
  ],
};
export const frontierInteractions = ['drain', 'ward', 'ground', 'pressure'];
export function frontierReady(s, target) {
  const m = s.beast.phases[s.phase].mechanic;
  const opening = {
    drain: 'acid',
    ward: 'roar',
    ground: 'swoop',
    pressure: 'hydrojet',
    rune: 'sith-pulse',
  }[m];
  if (opening)
    return (
      s.recovery > 0 &&
      s.recoveryFrom === opening &&
      (m !== 'rune' || s.targets.find((t) => !t.done)?.id === target.id)
    );
  if (m === 'tongue-lock') return s.attack?.name === 'tongue-lash';
  if (s.beast.phases[s.phase].mechanic === 'cut' && frontierKaijus.some((k) => k.id === s.beast.id))
    return s.recovery > 0;
  return true;
}
export function frontierAttack(s, name, addHazard) {
  const b = s.boss,
    p = s.player,
    t = s.difficulty.tempo;
  const h = (shape, x, z, r, w, d, extra = {}) => addHazard(s, shape, x, z, r, w, d, extra);
  if (name === 'tongue-lash') {
    h('line', b.x, b.z, 1.4, 1.8, 34, { end: { x: p.x, z: p.z }, duration: 1.2 * t, tongue: true });
    s.attack.duration = 3.3 * t;
  } else if (name === 'sith-pulse') {
    h('ring', b.x, b.z, 20, 1.8, 30, { inner: 8, jumpable: true });
    h('ring', b.x, b.z, 31, 2.7, 30, { inner: 23, jumpable: true });
    s.attack.duration = 3.4 * t;
  } else if (name === 'swoop') {
    for (let i = -1; i <= 1; i++)
      h('line', b.x + i * 7, b.z, 1.8, 1.6 + (i + 1) * 0.25, 30, {
        end: { x: p.x + i * 7, z: p.z + 5 },
        duration: 0.6 * t,
      });
    s.attack.duration = 3.1 * t;
  } else if (name === 'hydrojet') {
    h('circle', p.x, p.z, 3.2, 1.8, 30, { water: true, conductor: true, duration: 0.8 * t });
    h('circle', p.x + 6, p.z - 3, 2.5, 2.5, 24, { water: true, conductor: true });
    s.attack.duration = 3.1 * t;
  } else return false;
  return true;
}
