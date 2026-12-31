export const practiceTargets = {
  droid: { name: 'Training droid', type: 'troop', id: 'droid' },
  heavy: { name: 'Heavy droid', type: 'troop', id: 'heavy' },
  shield: { name: 'Shielded droideka', type: 'troop', id: 'droideka' },
  rival: { name: 'Darth Maul', type: 'hero', id: 'maul' },
  duelist: { name: 'Count Dooku', type: 'hero', id: 'dooku' },
  hunter: { name: 'Jango Fett', type: 'hero', id: 'jango' },
};
export const drills = {
  free: {
    name: 'Free practice',
    tip: 'Experiment with attacks and abilities. Targets respawn until you end the session.',
  },
  sprint: {
    name: 'Three eliminations',
    tip: 'Defeat three targets as quickly as possible. The clock starts on your first hit.',
    goal: 3,
  },
  damage: {
    name: '60-second challenge',
    tip: 'Deal as much health damage as possible in 60 seconds. Your first hit starts the clock.',
    duration: 60,
  },
  guard: {
    name: 'Parry challenge',
    tip: 'Face the attacker and press guard just before impact. Make three parries as quickly as possible.',
    goal: 3,
  },
};
function bestKey({ hero, planet, target, live, drill }) {
  return ['battlefront-practice-v1', hero, planet, target, live ? 'active' : 'passive', drill].join(
    '/'
  );
}
export function personalBest(setup) {
  try {
    const best = Number(localStorage.getItem(bestKey(setup)));
    return best > 0 && Number.isFinite(best) ? best : null;
  } catch {
    return null;
  }
}
export function scoreLabel(drill, score) {
  return drill === 'damage' ? score + ' damage' : score.toFixed(1) + 's';
}
export function recordPractice(setup, score) {
  const best = personalBest(setup);
  const label = scoreLabel(setup.drill, score);
  if (best && (setup.drill === 'damage' ? best >= score : best <= score))
    return label + ' · Best ' + scoreLabel(setup.drill, best);
  try {
    localStorage.setItem(bestKey(setup), String(score));
    return label + ' · New personal best';
  } catch {
    return label + ' · Browser storage unavailable';
  }
}
