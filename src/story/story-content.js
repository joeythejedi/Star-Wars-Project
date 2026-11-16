import { expansionLocationById } from '../world/catalog/expansion-locations.js';
import { cloneWarsArcs } from '../characters/definitions/clone-wars-roster.js';
import { tarffulArc } from '../characters/definitions/tarfful-content.js';
import { vaderArc } from '../characters/definitions/vader-content.js';
import { huntersWitchesArcs } from '../characters/definitions/hunters-witches-content.js';
import { yodaArc } from '../characters/definitions/temple-content.js';
import { frontierArcs } from '../characters/definitions/frontier-content.js';
export const sidiousHero = {
  id: 'sidious',
  name: 'Darth Sidious',
  title: 'THE HIDDEN SITH MASTER',
  faction: 'Sith Lord · Secret architect of the war',
  color: '#c0a3ee',
  health: 115,
  attack: 24,
  combatStyle: 'lightning',
  special: 'Sith whirlwind',
  specialText:
    'Long-range lightning and a deadly close-range saber whirlwind. Bosses resist the whirlwind and solid cover blocks it.',
  specialDamage: 1000,
  lore: 'Sidious hides behind the office of Chancellor Palpatine. His original covert operations lead to his established confrontation with Maul on Mandalore. His lightning reaches 32 metres; a short saber whirlwind clears nearby hostiles. These secret encounters do not publicly expose his identity.',
};
const arcs = {
  ...cloneWarsArcs,
  tarfful: tarffulArc,
  vader: vaderArc,
  yoda: yodaArc,
  ...huntersWitchesArcs,
  ...frontierArcs,
  anakin: {
    maps: ['geonosis-foundry', 'christophsis', 'felucia'],
    titles: ['A path through the foundry', 'Behind the shield', 'Bring them home'],
    boss: ['invisible-hand', 'boss-dooku', 'The last duel with the count'],
    ending:
      'Anakin defeats Dooku aboard the Invisible Hand. His later fall to the dark side remains fixed.',
  },
  obiwan: {
    maps: ['ryloth', 'geonosis', 'mandalore'],
    titles: ['A corridor for the villagers', 'The second landing', 'A city under siege'],
    boss: ['utapau', 'boss-grievous', 'Hello there'],
    ending:
      'Obi-Wan defeats Grievous on Utapau; the established chase and fatal blaster shot follow.',
  },
  ahsoka: {
    maps: ['ilum', 'felucia', 'christophsis'],
    titles: ['Signals in the ice', 'The evacuation line', 'The crystal-city evacuation'],
    boss: ['mandalore', 'boss-maul', 'The Siege of Mandalore'],
    ending: 'Maul is captured. Order 66 and Ahsoka’s established escape still follow.',
  },
  rex: {
    maps: ['christophsis', 'umbara', 'kamino'],
    titles: ['Brothers on the line', 'Question the order', 'The brothers’ records'],
    boss: ['anaxes', 'boss-tactical', 'The final tactical relay'],
    ending:
      'The local tactical droid falls. Echo’s rescue and decision to join the Bad Batch remain unchanged.',
  },
  maul: {
    maps: ['dathomir', 'rodia', 'anaxes'],
    titles: ['A mind restored', 'Claim the shadow routes', 'A raid on the war machine'],
    boss: ['mandalore', 'boss-sidious', 'The master returns'],
    ending:
      'Sidious captures Maul after the wider confrontation. Savage’s established death is not undone; winning this playable phase does not overthrow Sidious.',
  },
  dooku: {
    maps: ['serenno', 'geonosis', 'naboo'],
    titles: ['The count’s private archive', 'War production', 'A quiet intelligence raid'],
    boss: ['invisible-hand', 'boss-anakin', 'Aboard the Invisible Hand'],
    ending:
      'Anakin defeats and executes Dooku. This final playable duel phase cannot change the count’s death.',
  },
  ventress: {
    maps: ['dathomir', 'rodia', 'naboo'],
    titles: ['A refuge from betrayal', 'No master’s account', 'An independent contract'],
    boss: ['serenno', 'boss-dooku', 'Escape the count’s shadow'],
    ending:
      'Ventress survives this original escape encounter. Dooku lives until his established death aboard the Invisible Hand.',
  },
  padme: {
    maps: ['ryloth', 'rodia', 'muunilinst'],
    titles: ['The relief charter', 'A route through the domes', 'Follow the war credits'],
    boss: ['naboo', 'boss-security', 'The broker’s armored enforcer'],
    ending:
      'The original security enforcer is defeated. Padmé’s diplomatic work continues; her later death on Polis Massa remains fixed.',
  },
  plagueis: {
    maps: ['skako-minor', 'naboo', 'mustafar'],
    titles: ['The hidden accounts', 'An apprentice’s secret', 'Life above the fire'],
    boss: ['muunilinst', 'boss-sidious', 'The apprentice answers'],
    ending:
      'In Plagueis’s invented What If continuity, Sidious withdraws. This does not alter canonical history.',
  },
  plo: {
    maps: ['rodia', 'felucia', 'kamino'],
    titles: ['The brothers’ signal', 'Roots of the rescue', 'Across the storm decks'],
    boss: ['cato-neimoidia', 'boss-tactical', 'One last rescue'],
    ending:
      'The local saboteur is defeated. Later, Plo is shot down over Cato Neimoidia during Order 66; he remains dead in the chronicle.',
  },
  grievous: {
    maps: ['geonosis', 'naboo', 'kashyyyk'],
    titles: ['The general takes command', 'An unwelcome visitor', 'Above the forest floor'],
    boss: ['utapau', 'boss-obiwan', 'The last command'],
    ending:
      'Obi-Wan defeats Grievous and destroys his exposed organs with a blaster. Grievous dies on Utapau.',
  },
  sidious: {
    maps: ['naboo', 'serenno', 'malastare'],
    titles: ['The concealed hand', 'Secrets of the apprentice', 'Fuel for both sides'],
    boss: ['mandalore', 'boss-maul', 'There is only one master'],
    ending:
      'Sidious defeats and captures Maul. Savage’s established death during the wider confrontation remains permanent.',
  },
};
const missions = [
  ['sabotage', 'Sever the three control links', 'splice'],
  ['recovery', 'Recover the three field records', 'maze'],
  ['defence', 'Hold the evacuation uplink', 'flight'],
];
const operationFor = (arc, i) => arc.operations?.[i] || missions[i];
const approachFor = (hero, i) =>
  cloneWarsArcs[hero]?.era
    ? ''
    : cloneWarsArcs[hero] && i > 0
      ? i === 1
        ? 'Insert at the rear landing zone. Complete the field objectives across the northern site, evacuated landing zone and western site, then extract from the eastern position.'
        : 'Insert at the rear landing zone and advance to the northern uplink. Hold there, then return to the original landing zone for extraction.'
      : '';
export const mainStoryChapters = Object.entries(arcs).flatMap(([hero, arc]) => [
  ...arc.maps.map((planet, i) => ({
    id: `story-${hero}-${i + 1}`,
    hero,
    storyMain: true,
    act: ['I', 'II', 'III'][i],
    title: arc.titles[i],
    location: expansionLocationById[planet]?.name || planet.replaceAll('-', ' ').toUpperCase(),
    era:
      arc.era ||
      (hero === 'durge'
        ? 'Clone Wars · Legends archive'
        : hero === 'vader'
          ? 'Imperial era · Original post–Clone Wars archive'
          : hero === 'jango'
            ? 'Pre-war · Original bounty contract'
            : hero === 'plagueis'
              ? 'What If · Invented alternate continuity'
              : 'Clone Wars · Original local encounter around established events'),
    mode: operationFor(arc, i)[0],
    reward: 3,
    health: 100,
    attack: 13,
    count: 8,
    deadline: 240,
    difficulty: 2,
    backdrop: 'hangar',
    enemy: ['dooku', 'grievous'].includes(hero)
      ? 'Republic clone detachment'
      : 'Hostile security detail',
    briefing: arc.era
      ? `${arc.briefings?.[i] || arc.titles[i]} ${hero === 'malgus' && i === 0 ? 'Break the defenders in three halls, then enter the inner sanctum. Your power is greatly increased for this assault.' : operationFor(arc, i)[1] + '. Follow the objective marker, then extract.'} ${arc.era}. Original playable archive; established outcomes remain unchanged.`
      : hero === 'hunter' && i === 0
        ? `${arc.briefings[0]} Return to the extraction point after finding all three clues. This original earlier assignment preserves established events.`
        : hero === 'wrecker' && i === 0
          ? arc.briefings[0]
          : `${(arc.briefings?.[i] || arc.titles[i]).replace(/[.!?]$/, '')}. ${operationFor(arc, i)[1]}. ${approachFor(hero, i)} Secure the landing zone${i === 0 ? ' and breach the control shutter' : ''}, then complete the field objective. Field objectives can launch short flight, slicing, precision, maze, puzzle or combat challenges. Once the objective is secured, reach the extraction point and hold F to board before the extraction window closes. Finish the side objective to continue this same 3D deployment. This local encounter is original; established events remain unchanged.`,
    victory:
      'The local objective is complete. Continue to the next operation in this character’s four-part story.',
    deployment: {
      ...(hero === 'bastila' && i === 0
        ? { field: { kind: 'capture', title: 'The transit evacuation courts' } }
        : {}),
      ...(hero === 'malgus' && i === 0
        ? { field: { kind: 'assault', waves: 12, title: 'The temple falls' }, powerFantasy: true }
        : {}),
      planet,
      mode:
        hero === 'malgus' && i === 0
          ? 'elimination'
          : hero === 'anakin' && i === 0
            ? 'foundry'
            : operationFor(arc, i)[0],
      label: operationFor(arc, i)[1],
      briefing:
        hero === 'hunter' && i === 0
          ? arc.briefings[0]
          : [arc.briefings?.[i], approachFor(hero, i)].filter(Boolean).join(' ') || undefined,
      duration: operationFor(arc, i)[0] === 'defence' ? (hero === 'embo' ? 65 : 50) : undefined,
      deadline: arc.era ? 0 : i === 0 ? (hero === 'hunter' ? 420 : 240) : 0,
      challenge: ['sabine', 'nihilus'].includes(hero)
        ? operationFor(arc, i)[2]
        : arc.era
          ? undefined
          : operationFor(arc, i)[2],
      foes: arc.foes || (hero === 'vader' ? ['security', 'commando', 'rocket'] : undefined),
      enemyFaction:
        arc.enemyFaction ||
        (['dooku', 'grievous'].includes(hero) ||
        (hero === 'cadbane' && planet === 'venator') ||
        (hero === 'ventress' && planet !== 'dathomir')
          ? 'republic'
          : 'separatist'),
    },
  })),
  {
    id: `story-${hero}-finale`,
    hero,
    storyMain: true,
    finale: true,
    act: 'FINALE',
    title: arc.boss[2],
    location:
      expansionLocationById[arc.boss[0]]?.name || arc.boss[0].replaceAll('-', ' ').toUpperCase(),
    era:
      arc.era ||
      (hero === 'durge'
        ? 'Clone Wars · Legends archive'
        : hero === 'vader'
          ? 'Imperial era · Original post–Clone Wars archive'
          : hero === 'jango'
            ? 'Pre-war · Kamino'
            : hero === 'plagueis'
              ? 'What If · Invented alternate continuity'
              : 'Clone Wars · Boss finale'),
    mode: 'duel',
    reward: 6,
    health: 100,
    attack: 15,
    count: 1,
    deadline: 360,
    difficulty: 3,
    backdrop: 'hangar',
    enemy: arc.boss[1].replace('boss-', ''),
    briefing: `Face the final opponent in a full 3D boss encounter. Read the attack warnings, use recovery windows and survive the second phase. ${arc.ending}`,
    victory: arc.ending,
    deployment: {
      planet: arc.boss[0],
      mode: 'elimination',
      count: 1,
      foes: [arc.boss[1]],
      label: 'Defeat the final boss phase',
      briefing: arc.briefings
        ? `${arc.boss[2]}. Read the warned attacks and counter during recovery. ${arc.ending}`
        : undefined,
      boss: true,
    },
  },
]);
