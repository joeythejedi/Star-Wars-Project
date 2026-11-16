import { atstEncounter } from './kaiju-walker.js';
import { geonosianQueen } from './kaiju-queen.js';
import { wildsKaijus } from './kaiju-wilds.js';
import { frontierKaijus } from './kaiju-frontier.js';
import { expandedKaijus } from './kaiju-expansion.js';
// Encounter scripts are authored independently: mechanics unlock damage, not HP thresholds.
const phase = (name, role, mechanic, count, instruction, attacks, extra = {}) => ({
  name,
  role,
  mechanic,
  count,
  instruction,
  attacks,
  health: 300,
  ...extra,
});
export const kaijus = [
  {
    id: 'gorog',
    name: 'Gorog',
    epithet: 'The chained colossus',
    world: 'Cato Neimoidia · Hanging prison',
    biome: 'prison',
    color: '#706e67',
    accent: '#65d8ed',
    sky: '#768998',
    ground: '#363c43',
    scale: 1,
    radius: 42,
    bodyRadius: 8,
    height: 29,
    introduction:
      'A prison suspended above the clouds. Restraint towers are failing. Free the wrists from their housings, bring the giant down, then stop its final ascent.',
    phases: [
      phase(
        'Break the restraint housings',
        'blaster',
        'shoot',
        4,
        'Shoot the four blue restraint couplings. Keep moving: its fists track you until the warning locks. Then shoot the exposed chest.',
        ['fist', 'sweep', 'debris'],
        { target: 'Restraint coupling', weak: 'Chest scar', health: 420 }
      ),
      phase(
        'Bring the colossus to its knees',
        'saber',
        'cut',
        2,
        'Cut both grounded wrist chains with your saber. Jump the shockwaves and strike the lowered wrist wound while it recovers.',
        ['double-fist', 'shockwave', 'sweep'],
        { target: 'Wrist chain', weak: 'Wrist wound', health: 400 }
      ),
      phase(
        'The last ascent',
        'blaster',
        'winch',
        3,
        'Hold F at each emergency winch while a fist is recovering. Their cables force the Gorog to roar: shoot its mouth during recovery. Watch the collapsing prison floor.',
        ['debris', 'fist', 'collapse'],
        { target: 'Emergency winch', weak: 'Open maw', health: 480 }
      ),
    ],
  },
  {
    id: 'rancor',
    name: 'Rancor',
    epithet: 'Beneath the palace',
    world: 'Tatooine · Palace menagerie',
    biome: 'palace',
    color: '#8e7051',
    accent: '#e5b765',
    sky: '#30241f',
    ground: '#71604b',
    radius: 30,
    bodyRadius: 4.6,
    height: 12,
    introduction:
      'The palace gate is jammed and the keeper’s cages are still locked. The rancor can smash the old columns, but only the gate can finish the hunt.',
    phases: [
      phase(
        'Open the keeper cages',
        'blaster',
        'shoot',
        3,
        'Shoot the cage locks to distract the rancor, then fire at its exposed throat between bites. Do not stand inside the bite cone.',
        ['bite', 'fist', 'rock'],
        { target: 'Cage lock', weak: 'Throat' }
      ),
      phase(
        'Break the supports',
        'saber',
        'lure',
        2,
        'Stand beyond a marked sandstone support. Dodge aside after the charge warning locks: the rancor must crash into both pillars. Cut its lowered hand after each charge.',
        ['charge', 'sweep', 'shockwave'],
        { target: 'Cracked support', weak: 'Lowered hand', health: 360 }
      ),
      phase(
        'Drop the portcullis',
        'blaster',
        'gate',
        1,
        'Bait a charge toward the gate. While the rancor is recovering, hold F at the gate lever to pin it; finish by shooting its exposed throat.',
        ['charge', 'bite', 'rock'],
        { target: 'Gate lever', weak: 'Pinned throat', health: 400 }
      ),
    ],
  },
  {
    id: 'sarlacc',
    name: 'Sarlacc',
    epithet: 'A thousand years of hunger',
    world: 'Tatooine · Great Pit of Carkoon',
    biome: 'dunes',
    color: '#b88d68',
    accent: '#ffbb72',
    sky: '#a77b56',
    ground: '#c79e64',
    radius: 36,
    bodyRadius: 9,
    height: 10,
    stationary: true,
    introduction:
      'A living pit stretches beneath the dunes. Stay on the rim. Sever the feeding limbs, cut the anchors and ignite the salvage fuel while the beak inhales.',
    phases: [
      phase(
        'Silence the feeding tentacles',
        'blaster',
        'shoot',
        4,
        'Shoot the glowing sacs on four feeding tentacles. Jump over sweeping roots; the central pit cannot be crossed. Fire into the beak during recovery.',
        ['tentacle', 'acid', 'sweep'],
        { target: 'Feeding sac', weak: 'Beak' }
      ),
      phase(
        'Cut the rim anchors',
        'saber',
        'cut',
        3,
        'Follow the rim and sever three anchored tendrils. Keep out of the acid pools, then cut the exposed root beside the pit.',
        ['tentacle', 'acid', 'pull'],
        { target: 'Anchored tendril', weak: 'Exposed root' }
      ),
      phase(
        'Feed it fire',
        'blaster',
        'detonate',
        3,
        'Arm salvage canisters with F. During INHALE, shoot an armed canister to feed the fire to the pit. Three successful detonations expose the beak.',
        ['pull', 'acid', 'tentacle'],
        { target: 'Salvage fuel', weak: 'Burning beak', health: 400 }
      ),
    ],
  },
  {
    id: 'wampa',
    name: 'Wampa matriarch',
    epithet: 'Whiteout',
    world: 'Hoth · Glacial hunting den',
    biome: 'ice',
    color: '#dedbd0',
    accent: '#95e5ff',
    sky: '#527184',
    ground: '#adc6d0',
    radius: 29,
    bodyRadius: 3.1,
    height: 8,
    introduction:
      'The matriarch hunts by sound in a fractured ice cave. Read its shoulders, turn its aggression against the ceiling and lure it onto the thawed ice.',
    phases: [
      phase(
        'Meet the matriarch',
        'saber',
        'parry',
        3,
        'Tap right mouse just before a claw strike lands to parry it (blue flash). Three timed parries break its guard; cut the lowered forearm.',
        ['claw', 'leap', 'shockwave'],
        { target: 'Timed claw parry', weak: 'Forearm', health: 260 }
      ),
      phase(
        'Bring down the ceiling',
        'blaster',
        'icicle',
        3,
        'Shoot marked ceiling icicles while the wampa is beneath them (green target). Use its leap to bring it under the hanging ice; then fire at the exposed shoulder.',
        ['leap', 'blizzard', 'claw'],
        { target: 'Hanging icicle', weak: 'Shoulder', health: 300 }
      ),
      phase(
        'Crack the frozen lake',
        'saber',
        'lure',
        2,
        'Lure two lunges through the blue brittle-ice patches. Dodge away when the leap marker locks, then cut the staggered matriarch’s leg.',
        ['charge', 'leap', 'blizzard'],
        { target: 'Brittle ice', weak: 'Staggered leg', health: 340 }
      ),
    ],
  },
  {
    id: 'zillo',
    name: 'Zillo Beast',
    epithet: 'Armour without equal',
    world: 'Malastare · Excavation quarantine',
    biome: 'excavation',
    color: '#64765b',
    accent: '#b8f182',
    sky: '#68705c',
    ground: '#565b45',
    radius: 40,
    bodyRadius: 6,
    height: 27,
    introduction:
      'Blaster fire cannot pierce its scales. The excavation’s ion grid can separate them for a moment. Cross three arms, venom vents and a lashing tail to reach the seams.',
    phases: [
      phase(
        'Charge the ion grid',
        'blaster',
        'activate',
        3,
        'Hold F at three ion capacitors. The charged grid opens a ventral scale during attack recovery. Shoot the green seam, not the armour.',
        ['tail', 'triple-claw', 'gas'],
        { target: 'Ion capacitor', weak: 'Ventral scale seam', health: 380 }
      ),
      phase(
        'Under the armour',
        'saber',
        'cut',
        3,
        'Cut the three exposed grounding tendons near its feet. Evade the three-arm rake and poison vents, then strike the lowered leg seam.',
        ['triple-claw', 'shockwave', 'gas'],
        { target: 'Grounding tendon', weak: 'Leg seam', health: 400 }
      ),
      phase(
        'The lightning conductor',
        'blaster',
        'conductor',
        2,
        'Stand near a marked conductor to attract a lightning strike. Leave after the warning locks. Two strikes power the grid and expose the dorsal seam. Once subdued, stay in the blue capture zone to contain it alive.',
        ['lightning', 'tail', 'gas'],
        { target: 'Lightning conductor', weak: 'Dorsal seam', health: 440 }
      ),
    ],
  },
  {
    id: 'krayt',
    name: 'Greater Krayt Dragon',
    epithet: 'The dune sea wakes',
    world: 'Tatooine · Buried caravan',
    biome: 'desert',
    color: '#b9a079',
    accent: '#f5cf86',
    sky: '#b28a64',
    ground: '#b99a65',
    radius: 40,
    bodyRadius: 6,
    height: 11,
    introduction:
      'A long-bodied dragon moves under the caravan graveyard. Sonic lures break its burrow rhythm. A pale belly and a carefully prepared minefield are your only openings.',
    phases: [
      phase(
        'Call it out of the sand',
        'blaster',
        'shoot',
        3,
        'Shoot three sonic thumpers to force the dragon above ground. Avoid the moving burrow wake, then shoot its throat during the emergence recovery.',
        ['burrow', 'acid', 'tail'],
        { target: 'Sonic thumper', weak: 'Throat', health: 360 }
      ),
      phase(
        'The pale underbelly',
        'saber',
        'cut',
        3,
        'Sever the three exposed belly plates. The dragon resurfaces between burrows: close in during recovery, then strike the pale belly.',
        ['burrow', 'tail', 'bite'],
        { target: 'Belly plate', weak: 'Pale belly', health: 400 }
      ),
      phase(
        'A pearl paid in fire',
        'blaster',
        'mine',
        3,
        'Arm mines with F, then bait a charge through them. Each mine detonates only when the dragon crosses it. Three blasts expose the throat.',
        ['charge', 'burrow', 'acid'],
        { target: 'Caravan mine', weak: 'Scorched throat', health: 440 }
      ),
    ],
  },
  {
    id: 'acklay',
    name: 'Acklay broodmother',
    epithet: 'Six blades in the rain',
    world: 'Felucia · Flooded fungal basin',
    biome: 'fungal',
    color: '#63895c',
    accent: '#c0ee8b',
    sky: '#445c6b',
    ground: '#4f6250',
    radius: 32,
    bodyRadius: 4.5,
    height: 11,
    introduction:
      'Six articulated blades keep the broodmother above the flooded basin. Her armour must be dismantled before you can approach; venom and stabbing legs deny the obvious route.',
    phases: [
      phase(
        'Dismantle the stilts',
        'saber',
        'cut',
        3,
        'Cut three outer leg joints. Stay between the marked stabbing lanes, then strike the lowered abdomen while the broodmother recovers.',
        ['leg-stab', 'acid', 'sweep'],
        { target: 'Outer leg joint', weak: 'Abdomen', health: 320 }
      ),
      phase(
        'Blind the hunter',
        'blaster',
        'shoot',
        3,
        'Shoot the three sensory nodules while avoiding the acid fan. Damaged nodules reveal the throat between attacks.',
        ['acid-fan', 'leg-stab', 'leap'],
        { target: 'Sensory nodule', weak: 'Throat', health: 340 }
      ),
      phase(
        'Pin the last claws',
        'saber',
        'lure',
        2,
        'Bait lunges across the two resin beds. Move aside after the lane locks; resin traps the claws. Cut the exposed heart during recovery.',
        ['charge', 'leg-stab', 'acid-fan'],
        { target: 'Sticky resin bed', weak: 'Exposed heart', health: 380 }
      ),
    ],
  },
  {
    id: 'reek',
    name: 'Reek warbull',
    epithet: 'Thunder of the arena',
    world: 'Geonosis · Abandoned execution ring',
    biome: 'arena',
    color: '#925a45',
    accent: '#ffce8c',
    sky: '#8a5d48',
    ground: '#9b6b49',
    radius: 32,
    bodyRadius: 4.5,
    height: 8,
    introduction:
      'A scarred arena champion, still wearing its execution harness. Use the arena’s broken barriers against it: the reek will never be beaten by trading blows head-on.',
    phases: [
      phase(
        'Remove the war harness',
        'blaster',
        'shoot',
        3,
        'Shoot the three red harness clasps. Sidestep the triple charge; fire at its lowered muzzle between runs.',
        ['charge', 'trample', 'rock'],
        { target: 'Harness clasp', weak: 'Muzzle', health: 300 }
      ),
      phase(
        'Break its charge',
        'saber',
        'lure',
        3,
        'Bait charges through three fractured arena barriers. Move after the lane locks, then cut the exposed flank during recovery.',
        ['charge', 'charge', 'shockwave'],
        { target: 'Fractured barrier', weak: 'Flank', health: 360 }
      ),
      phase(
        'The broken crown',
        'blaster',
        'horn',
        2,
        'Shoot each horn root only while the bull recovers from a charge (green targets). Two broken horns expose the forehead for the final volley.',
        ['charge', 'trample', 'rock'],
        { target: 'Horn root', weak: 'Forehead', health: 400 }
      ),
    ],
  },
  {
    id: 'nexu',
    name: 'Nexu alpha',
    epithet: 'Four eyes in the canopy',
    world: 'Cholganna · Wrecked survey camp',
    biome: 'jungle',
    color: '#887960',
    accent: '#e4ff98',
    sky: '#283e3b',
    ground: '#3e5041',
    radius: 31,
    bodyRadius: 3.4,
    height: 7,
    introduction:
      'The alpha disappears into the canopy between pounces. Restore the survey lights to track its four eyes. Do not chase the decoys: watch where the real hunter lands.',
    phases: [
      phase(
        'Light the hunting ground',
        'blaster',
        'activate',
        3,
        'Hold F at three survey beacons. Their light reveals the alpha; shoot its chest after a pounce. Shadow pounces land in sequence—keep moving.',
        ['pounce', 'decoys', 'claw'],
        { target: 'Survey beacon', weak: 'Lit chest', health: 280 }
      ),
      phase(
        'Clip the barbed tail',
        'saber',
        'cut',
        3,
        'Sever three tail barbs while it is grounded. Jump the tail sweep and strike its flank during recovery before it leaps back into the canopy.',
        ['pounce', 'tail', 'claw'],
        { target: 'Tail barb', weak: 'Flank', health: 320 }
      ),
      phase(
        'The last hunt',
        'blaster',
        'reveal',
        3,
        'Follow the blue-lit tracking posts. Shoot a post only when the real nexu is nearby (green). Three flares trap it in the light; finish the chest between pounces.',
        ['decoys', 'pounce', 'tail'],
        { target: 'Tracking flare', weak: 'Revealed chest', health: 360 }
      ),
    ],
  },
  {
    id: 'exogorth',
    name: 'Exogorth',
    epithet: 'This is no cave',
    world: 'Hoth asteroid field · Living cavern',
    biome: 'asteroid',
    color: '#878184',
    accent: '#a7d7f0',
    sky: '#151b29',
    ground: '#625b66',
    radius: 38,
    bodyRadius: 9,
    height: 25,
    stationary: true,
    introduction:
      'The rescue team landed inside a space slug. A breathing cavern, mynock nests and closing jaws stand between the team and its shuttle. Shut down the throat before it swallows the exit.',
    phases: [
      phase(
        'Clear the mynock nests',
        'blaster',
        'shoot',
        4,
        'Shoot four mynock nests that power the throat membrane. The cavern spits debris and corrosive bile. Fire into the exposed nerve ring.',
        ['debris', 'acid-fan', 'pull'],
        { target: 'Mynock nest', weak: 'Nerve ring', health: 340 }
      ),
      phase(
        'Sever the swallowing tendons',
        'saber',
        'cut',
        3,
        'Cut the three tendons anchoring the inner jaw. Jump the contracting throat waves, then cut the exposed nerve at ground level.',
        ['shockwave', 'tentacle', 'pull'],
        { target: 'Jaw tendon', weak: 'Exposed nerve', health: 380 }
      ),
      phase(
        'Freeze the throat',
        'blaster',
        'activate',
        3,
        'Hold F to open three wrecked shuttle coolant valves. The frozen throat exposes its nerve ring. Shoot during recovery; avoid the closing-jaw lanes. Once the throat freezes, reach the blue extraction beacon.',
        ['collapse', 'acid-fan', 'pull'],
        { target: 'Coolant valve', weak: 'Frozen nerve ring', health: 420 }
      ),
    ],
  },
  ...expandedKaijus,
  ...frontierKaijus,
  ...wildsKaijus,
  geonosianQueen,
  atstEncounter,
];
export const kaijuDifficulties = {
  training: { name: 'Easy', damage: 0.45, health: 0.7, tempo: 1.2, parry: 0.65 },
  standard: { name: 'Medium', damage: 1, health: 1, tempo: 1, parry: 0.4 },
  veteran: { name: 'Hard', damage: 1.4, health: 1.2, tempo: 0.85, parry: 0.3 },
  nightmare: { name: 'Nightmare', damage: 1.8, health: 1.4, tempo: 0.75, parry: 0.24 },
};
export const kaijuById = (id) => kaijus.find((k) => k.id === id) || kaijus[0];
