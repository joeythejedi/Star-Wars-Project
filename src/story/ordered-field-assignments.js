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
];
