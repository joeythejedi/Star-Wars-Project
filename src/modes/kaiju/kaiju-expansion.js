import { walkerReady } from './kaiju-walker.js';
import { queenReady } from './kaiju-queen.js';
import { wildsInteractions, wildsReady } from './kaiju-wilds.js';
import { frontierInteractions, frontierReady } from './kaiju-frontier.js';
const phase = (name, role, mechanic, count, instruction, attacks, extra = {}) => ({
  name,
  role,
  mechanic,
  count,
  instruction,
  attacks,
  health: 340,
  ...extra,
});
export const expandedKaijus = [
  {
    id: 'roggwart',
    name: 'Roggwart',
    epithet: 'The scrapyard executioner',
    world: 'Vassek · Dismantling foundry',
    biome: 'scrapyard',
    color: '#8e6052',
    accent: '#ffb482',
    sky: '#34343b',
    ground: '#53535a',
    radius: 35,
    bodyRadius: 4.8,
    height: 15,
    introduction:
      'A cybernetically augmented predator guards the dismantling line. Its control relays must be disconnected in any order before you can strip the leg actuators and turn its own tail discharge against it.',
    phases: [
      phase(
        'Disconnect the command chain',
        'blaster',
        'relay',
        3,
        'Hold F at each command relay in any order. Each relay counts once. Avoid the magnetic sweep, then fire into the opened chest regulator.',
        ['ion-rake', 'rock', 'tail'],
        { target: 'Command relay', weak: 'Chest regulator' }
      ),
      phase(
        'Disable the walking weapons',
        'saber',
        'cut',
        3,
        'Cut the three exposed actuator cables at its legs and tail. Jump the tail sweep and strike the lowered hydraulic hip during recovery.',
        ['tail', 'double-fist', 'shockwave'],
        { target: 'Actuator cable', weak: 'Hydraulic hip', health: 380 }
      ),
      phase(
        'Return the killing current',
        'blaster',
        'overload',
        2,
        'Hold F at each return transformer ONLY after a tail sweep. The feedback opens its cranial regulator; shoot it between attacks.',
        ['tail', 'ion-rake', 'rock'],
        { target: 'Return transformer', weak: 'Cranial regulator', health: 420 }
      ),
    ],
  },
  {
    id: 'rathtar',
    name: 'Rathtar matriarch',
    epithet: 'Cargo with teeth',
    world: 'Trandoshan freighter · Containment hold',
    biome: 'cargo',
    color: '#974d42',
    accent: '#f5ca80',
    sky: '#182533',
    ground: '#414952',
    radius: 31,
    bodyRadius: 5,
    height: 12,
    introduction:
      'The hold has become a rolling feeding ground. Blind the eye clusters, sever the grasping arms and seal the emergency bulkheads while the creature recovers from its rolls.',
    phases: [
      phase(
        'Blind the rolling hunter',
        'blaster',
        'shoot',
        4,
        'Shoot the four eye clusters mounted on its body. Watch the locked rolling lane; fire into the maw when the body stops.',
        ['roll', 'acid-fan', 'tentacle'],
        { target: 'Eye cluster', weak: 'Maw' }
      ),
      phase(
        'Unwind the grasping arms',
        'saber',
        'cut',
        3,
        'Cut three grounded tentacle tips. Jump the whipping arms, then strike the feeding tendon below the maw during recovery.',
        ['tentacle', 'roll', 'pull'],
        { target: 'Grasping tentacle', weak: 'Feeding tendon', health: 360 }
      ),
      phase(
        'Close the containment jaws',
        'blaster',
        'seal',
        3,
        'Hold F at three emergency bulkhead controls during ROLL recovery. The pressure pins the creature and exposes its throat.',
        ['roll', 'acid', 'tentacle'],
        { target: 'Bulkhead control', weak: 'Pinned throat', health: 400 }
      ),
    ],
  },
  {
    id: 'summa',
    name: 'Summa-verminoth',
    epithet: 'The storm beyond the stars',
    world: 'Kessel Run · Storm-lashed salvage platform',
    biome: 'maelstrom',
    color: '#625976',
    accent: '#d0b7ff',
    sky: '#221e3d',
    ground: '#444158',
    radius: 44,
    bodyRadius: 9,
    height: 31,
    stationary: true,
    introduction:
      'A leviathan reaches out of the maelstrom toward a stranded salvage platform. Its feeding arms anchor the storm. Break the gravity anchors, cut the landing tendrils and vent the platform engines into its inhale.',
    phases: [
      phase(
        'Unmoor the storm',
        'blaster',
        'shoot',
        4,
        'Destroy the four gravity anchors. Leave the violet gravity wells before they contract, then shoot the exposed mantle lens.',
        ['gravity-well', 'tentacle', 'lightning'],
        { target: 'Gravity anchor', weak: 'Mantle lens', health: 400 }
      ),
      phase(
        'Cut the landing tendrils',
        'saber',
        'cut',
        3,
        'Sever three tendrils gripping the platform rim. Jump the sweeping arms and slash the grounded nerve knot during recovery.',
        ['tentacle', 'shockwave', 'gravity-well'],
        { target: 'Landing tendril', weak: 'Grounded nerve knot', health: 420 }
      ),
      phase(
        'Vent into the void',
        'blaster',
        'vent',
        3,
        'Hold F at each engine vent DURING INHALE. Three plasma discharges expose the central mantle. Move outward when the gravity surge begins.',
        ['pull', 'gravity-well', 'lightning'],
        { target: 'Plasma vent', weak: 'Central mantle', health: 480 }
      ),
    ],
  },
  {
    id: 'gundark',
    name: 'Gundark elder',
    epithet: 'Four hands of thunder',
    world: 'Vanqor · Avalanche amphitheatre',
    biome: 'canyon',
    color: '#a25e49',
    accent: '#efbd87',
    sky: '#756b67',
    ground: '#806f5b',
    radius: 33,
    bodyRadius: 4.2,
    height: 14,
    introduction:
      'An elder has claimed the canyon’s echo chamber. Four arms punish careless guards. Read the shoulders, use its recovery to bring down the canyon teeth and bait its final rush through the stone braces.',
    phases: [
      phase(
        'Read the four-arm rhythm',
        'saber',
        'parry',
        3,
        'Time a fresh right-mouse guard just before a claw rake lands. Three clean parries open the elder’s forearm. Holding guard is safer but does not count.',
        ['claw', 'four-arm', 'shockwave'],
        { target: 'Timed rake parry', weak: 'Forearm', health: 320 }
      ),
      phase(
        'Shatter the echo chamber',
        'blaster',
        'shatter',
        3,
        'Shoot the three cracked canyon teeth ONLY while the elder recovers from its roar or rake. Falling stone opens its shoulder for blaster fire.',
        ['roar', 'four-arm', 'rock'],
        { target: 'Cracked canyon tooth', weak: 'Shoulder', health: 360 }
      ),
      phase(
        'Bring the canyon down',
        'saber',
        'lure',
        3,
        'Bait locked rushes through the three marked stone braces. Dodge aside after the lane locks, then cut the exposed flank during recovery.',
        ['charge', 'four-arm', 'shockwave'],
        { target: 'Stone brace', weak: 'Flank', health: 400 }
      ),
    ],
  },
  {
    id: 'mythosaur',
    name: 'Mythosaur',
    epithet: 'The living legend',
    world: 'Mandalore · Sunken sanctuary shore',
    biome: 'sanctuary',
    color: '#657d73',
    accent: '#a9e0dc',
    sky: '#3a555e',
    ground: '#556a68',
    radius: 44,
    bodyRadius: 7,
    height: 17,
    cameraPitch: -0.22,
    introduction:
      'A holographic reconstruction of Mandalore’s ancient leviathan. It rises beneath the sanctuary’s shoreline. Anchor it during a breach, cut the exposed neck seams and use the ancient buttresses to break its last charge.',
    phases: [
      phase(
        'Anchor the breaching leviathan',
        'blaster',
        'tether',
        3,
        'Shoot the three shoreline tether spools while the Mythosaur is recovering from a breach. Each tether holds a tusk; shoot the muzzle between waves.',
        ['breach', 'tidal-wave', 'tail'],
        { target: 'Tether spool', weak: 'Muzzle', health: 400 }
      ),
      phase(
        'At the roots of the crown',
        'saber',
        'cut',
        3,
        'Cut three exposed neck seams near the grounded tusks. Jump the tidal fronts, then strike the low neck joint during recovery.',
        ['tidal-wave', 'bite', 'tail'],
        { target: 'Neck seam', weak: 'Low neck joint', health: 420 }
      ),
      phase(
        'The weight of a legend',
        'blaster',
        'lure',
        3,
        'Bait charges through three ancient buttresses. The collapsing stone staggers the creature; fire into the throat while the tusks are lowered.',
        ['charge', 'breach', 'tidal-wave'],
        { target: 'Ancient buttress', weak: 'Lowered throat', health: 480 }
      ),
    ],
  },
];
export const expansionAnatomy = {
  roggwart: {
    1: [
      [-3, 1.4, 1],
      [3, 1.4, 1],
      [0, 1.4, -5],
    ],
  },
  rathtar: {
    0: [
      [-3, 6.8, 3],
      [3, 6.8, 3],
      [-2, 8.4, 1],
      [2, 8.4, 1],
    ],
    1: [
      [-9, 1.2, 3],
      [9, 1.2, 3],
      [0, 1.2, 10],
    ],
  },
  summa: {
    1: [
      [-11, 1.2, 7],
      [11, 1.2, 7],
      [0, 1.2, 13],
    ],
  },
  mythosaur: {
    1: [
      [-4.5, 1.5, 6],
      [4.5, 1.5, 6],
      [0, 1.5, 10],
    ],
  },
};
export const expansionWeakPoints = {
  roggwart: [
    [0, 8, 3],
    [-3, 2, 1.5],
    [0, 12, 5],
  ],
  rathtar: [
    [0, 5, 5],
    [0, 1.6, 6],
    [0, 5, 5],
  ],
  summa: [
    [0, 20, 4],
    [0, 1.6, 12],
    [0, 17, 5],
  ],
  gundark: [
    [4, 1.7, 2],
    [2.5, 9, 1],
    [3.5, 2, 1],
  ],
  mythosaur: [
    [0, 8, 12],
    [4.5, 2, 6],
    [0, 7.5, 12],
  ],
};
export const expansionInteractionMechanics = [
  'hive-bell',
  'hive-purge',
  'relay',
  'overload',
  'seal',
  'vent',
  ...frontierInteractions,
  ...wildsInteractions,
];
export function expansionInteractionReady(s, target) {
  if (!walkerReady(s)) return false;
  if (!queenReady(s, target)) return false;
  if (wildsInteractions.includes(s.beast.phases[s.phase].mechanic)) return wildsReady(s, target);
  if (frontierInteractions.includes(s.beast.phases[s.phase].mechanic))
    return frontierReady(s, target);
  const m = s.beast.phases[s.phase].mechanic;
  if (m === 'relay') return !target.done;
  if (m === 'overload') return s.recovery > 0 && s.recoveryFrom === 'tail';
  if (m === 'seal') return s.recovery > 0 && s.recoveryFrom === 'roll';
  if (m === 'vent') return s.attack?.name === 'pull';
  return true;
}
