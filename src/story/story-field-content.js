import { orderedFieldAssignments } from './ordered-field-assignments.js';
import { chronicleFieldAssignments } from './chronicle-field-assignments.js';
import { expansionLocationById } from '../world/catalog/expansion-locations.js';
import { landmarkById } from '../world/catalog/landmark-content.js';
// Additive main-fleet chapters. They never rewrite a hero's established ending or old chapter ID.
export const storyFieldAssignments = [
  {
    id: 'field-ilum-pilgrims',
    hero: 'plo',
    side: 'light',
    world: 'ilum-jedi-sanctuary',
    title: 'The last pilgrims',
    kind: 'escort',
    person: 'Temple caretaker',
    briefing:
      'Find the stranded caretaker in the crystal sanctuary. Hold F to begin the escort, clear the search patrols and bring them to the gunship.',
  },
  {
    id: 'field-lars-vigil',
    hero: 'obiwan',
    side: 'light',
    world: 'tatooine-lars-homestead',
    title: 'A quiet watch',
    kind: 'waves',
    waves: 3,
    foes: ['security', 'sniper', 'heavy'],
    briefing:
      'An earlier Imperial-era vigil. Keep a raiding party away from the homestead through three short attacks, then leave without drawing further attention.',
  },
  {
    id: 'field-office-secrets',
    hero: 'sidious',
    side: 'dark',
    world: 'coruscant-chancellor-office',
    title: 'No record of this meeting',
    kind: 'flag',
    flags: 1,
    foes: ['security', 'commando'],
    briefing:
      'An original secret wartime assignment. Recover the compromised cipher from the executive desk, then carry it to the departure transmitter. Your movement is slower while carrying it.',
  },
  {
    id: 'field-gunga-shields',
    hero: 'kit',
    side: 'light',
    world: 'naboo-otoh-gunga',
    title: 'Beneath the shield bubbles',
    kind: 'flag',
    flags: 2,
    briefing:
      'Recover two stolen shield cells from the outer city. Carry each one back to the transit lock. Clear defenders before picking up a cell; expect an interception patrol on the return.',
  },
  {
    id: 'field-theed-signals',
    hero: 'padme',
    side: 'light',
    world: 'naboo-theed-palace',
    title: 'The royal signal',
    kind: 'capture',
    briefing:
      'Restore three palace signal courts in any order. Stand in each cleared court to raise the royal banner, then extract. Reinforcements contest the remaining courts.',
  },
  {
    id: 'field-hangar-departure',
    hero: 'anakin',
    side: 'light',
    world: 'naboo-palace-hangar',
    title: 'The last fighters out',
    kind: 'waves',
    waves: 4,
    briefing:
      'Hold the palace hangar while the last fighter crews prepare to launch. Survive four escalating attacks, then board your transport.',
  },
  {
    id: 'field-theed-relief-front',
    hero: 'rex',
    side: 'light',
    world: 'theed-liberation-front',
    title: 'Supplies for Theed',
    kind: 'frontline',
    operation: 'theed-liberation',
    briefing:
      'Capture the royal arcade, escort the relief carrier through the palace grounds, and defeat the commander at the communications cordon. Secured sectors survive defeat.',
  },
  {
    id: 'field-ryloth-relief-flight',
    hero: 'ahsoka',
    side: 'light',
    world: 'ryloth',
    title: 'An open sky for Ryloth',
    kind: 'flight',
    operation: 'ryloth',
    craft: 'delta7',
    briefing:
      'Fly a full relief sortie above Ryloth. Defend the relief station, escort its supply ship and break the blockade. Secured flight stages survive defeat.',
  },
];
storyFieldAssignments.push(...chronicleFieldAssignments, ...orderedFieldAssignments);
export const storyFieldFor = (id) => storyFieldAssignments.find((a) => a.id === id) || null;
export const storyFieldChapters = storyFieldAssignments.map((a) => ({
  id: a.id,
  hero: a.hero,
  storyField: true,
  act: 'FIELD ASSIGNMENT',
  title: a.title,
  location:
    a.location ||
    landmarkById(a.world)?.name ||
    expansionLocationById[a.world]?.name ||
    (a.chronicleAddition
      ? a.title
      : a.kind === 'flight'
        ? 'Ryloth · Relief corridor'
        : 'Naboo · Theed relief front'),
  era:
    a.era ||
    (a.hero === 'obiwan'
      ? 'Imperial era · original vigil'
      : 'Clone Wars · original field assignment'),
  mode: a.kind === 'flight' ? 'flight' : 'recovery',
  reward: 3,
  health: 100,
  attack: 14,
  count: 0,
  deadline: 0,
  difficulty: 2,
  backdrop: 'city',
  enemy: 'Hostile patrol',
  briefing: a.briefing,
  victory: a.victory || 'The assignment is complete. The fleet can continue to the next briefing.',
  deployment: {
    planet: a.world,
    mode: 'elimination',
    count: 0,
    seconds: 3,
    deadline: 0,
    label: a.title,
    briefing: a.briefing,
    foes: a.foes || ['droid', 'heavy', 'commando'],
    enemyFaction: a.side === 'dark' ? 'independent' : 'separatist',
    field: a,
  },
}));
export const storyFieldEntries = (side, additions = false) =>
  storyFieldAssignments
    .filter((a) => a.side === side && !!a.chronicleAddition === additions)
    .map((a) => ({
      chapter: a.id,
      year:
        a.era || (a.hero === 'obiwan' ? 'IMPERIAL FIELD ARCHIVE' : 'CLONE WARS FIELD ASSIGNMENT'),
      title: a.title,
      text: a.briefing,
      next: 'Continue to the next field assignment.',
    }));
