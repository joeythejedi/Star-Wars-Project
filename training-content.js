export const drills = {
  basics: {
    name: 'First steps (optional)',
    copy: 'A short guided introduction to movement, guard, attacks, your Q ability and interaction. No lives, rewards or story changes.',
  },
  threats: {
    name: 'Specialist enemy practice',
    copy: 'Fight a spider droid, mortar team and MagnaGuard in a safe arena. Interrupt beams, leave salvo markers and break staff guards.',
  },
  move: {
    name: 'Movement and cover',
    copy: 'Walk through the three gold markers. Use WASD/arrows; hold F to feel the movement lock.',
  },
  heavy: {
    name: 'Committed heavy attacks',
    copy: 'Approach the training dummy and land three G heavy attacks. Watch stamina and the wind-up.',
  },
  reflect: {
    name: 'Aim a returned bolt',
    copy: 'Guard with Shift and aim with mouse/drag. Return three enemy bolts. Raise guard just before impact for a timed parry.',
  },
  splice: {
    name: 'Droid-splicing workshop',
    copy: 'WASD selects tiles, Space rotates, F runs the route. Connect IN to OUT through three layers.',
  },
  squad: {
    name: 'Rex squad commands',
    copy: 'E calls the fire team. Issue 1 advance, 2 defend and 3 focus. Aim at a target before focus.',
  },
  flight: {
    name: 'Flight familiarization',
    copy: 'Fly for 15 seconds and fire ten shots. Try B afterburners, E missiles and H countermeasures.',
  },
};
export const trainingMissions = [];
for (const hero of [
  'plo',
  'anakin',
  'maul',
  'ahsoka',
  'plagueis',
  'padme',
  'rex',
  'obiwan',
  'dooku',
  'ventress',
])
  for (const [lesson, drill] of Object.entries(drills))
    trainingMissions.push({
      id: `training-${hero}-${lesson}`,
      hero,
      mode: lesson === 'flight' ? 'flight' : lesson === 'splice' ? 'minigame' : 'training',
      game: lesson === 'splice' ? 'splice' : undefined,
      flightGoal: 'strike',
      practice: true,
      trainingLesson: lesson,
      objective: drill.copy,
      title: drill.name,
      location: 'REPUBLIC HOLOTRAINING SIMULATOR',
      era: 'Safe practice · No story consequences',
      universe: hero === 'plagueis' ? 'plagueis-what-if' : 'canon',
      act: 'DRILL',
      reward: 0,
      backdrop: 'hangar',
      deadline: 9999,
      count: lesson === 'reflect' ? 100 : 0,
      difficulty: 1,
    });
// Engine creation lives in a separate module to keep campaign content free of import cycles.
