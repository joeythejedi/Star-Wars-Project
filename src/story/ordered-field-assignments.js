// New assignments append after the complete 6.57 fleet sequence.
export const orderedFieldAssignments = [
  {
    id: 'field-echo-factory-shutdown',
    hero: 'echo',
    side: 'light',
    world: 'ordered-geonosis-assembly',
    title: 'The assembly line falls silent',
    kind: 'factory',
    chronicleAddition: true,
    era: 'Clone Wars · original field assignment',
    foes: ['droid', 'heavy', 'commando'],
    location: 'Geonosis · Assembly annex',
    briefing:
      'Three fabricators are still building battle droids. Clear their guards and hold F at each console in any order. Active lines keep producing reinforcements. Shut all three down, then return to the gunship. Each disabled line stays offline at your checkpoint.',
    victory:
      'All three production lines are offline. Echo brings the assembly records and his team back to the fleet.',
  },
  {
    id: 'field-rex-downed-pilot',
    hero: 'rex',
    side: 'light',
    world: 'ryloth',
    title: 'Blue Seven is still transmitting',
    kind: 'escort',
    chronicleAddition: true,
    pilotRescue: true,
    pilotHealth: 180,
    person: 'Blue Seven',
    era: 'Clone Wars · original field assignment',
    location: 'Ryloth · Courier crash site',
    foes: ['droid', 'heavy', 'commando'],
    briefing:
      'A courier has been brought down over Ryloth. Blue Seven is wounded but sheltered beside the wreck. Recover the ejected flight recorder from the patrol position, then hold F to stabilise Blue Seven beside the wreck. Escort the injured pilot to the gunship and watch for an interception patrol. Recorder recovery and rescue stages are checkpointed.',
    victory:
      'Blue Seven and the recovered flight recorder reach the gunship. Rex passes the courier route to the relief crews.',
  },
  {
    id: 'field-cody-supply-defense',
    hero: 'cody',
    side: 'light',
    world: 'anaxes',
    title: 'The relief stores must hold',
    kind: 'supplies',
    chronicleAddition: true,
    era: 'Clone Wars · original field assignment',
    location: 'Anaxes · Relief depot',
    briefing:
      'Defend the ammunition depot, medical stores and power cells against separate attacks. Move to the marked store to begin each defence. Enemy fire can destroy the supplies. Hold F beside a damaged store to repair it using ability energy. Secured stores remain safe; cleared stages checkpoint.',
    victory:
      'The ammunition, medical stores and power cells survive the raids. Cody opens the depot for the relief column.',
    foes: ['droid', 'droid', 'heavy'],
  },
  {
    id: 'field-wolffe-shield-assault',
    hero: 'wolffe',
    side: 'light',
    world: 'umbara',
    title: 'Two relays, one opening',
    kind: 'capture',
    shieldAssault: true,
    chronicleAddition: true,
    era: 'Clone Wars · original field assignment',
    location: 'Umbara · Shield installation',
    foes: ['droid', 'commando', 'heavy'],
    briefing:
      'A shield protects the generator. Clear the guards and hold F at both linked relay installations, in either order. The shield then drops and the generator guards counterattack. Clear them, hold F at the exposed generator to overload it, then extract. Each isolated relay checkpoints.',
    victory:
      'Both shield links are isolated and the generator is disabled. Wolffe opens the route for the Republic column.',
  },
];
