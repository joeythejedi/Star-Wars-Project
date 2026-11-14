export const tutorialLessons = [
  {
    hero: 'rex',
    planet: 'geonosis',
    title: 'Boots on Geonosis',
    text: 'Learn movement and blaster handling with Rex.',
    checks: [
      ['move', 'Move 8 metres · WASD'],
      ['look', 'Look around · mouse'],
      ['sprint', 'Sprint for one second · hold Shift'],
      ['shoot', 'Fire three shots · left click'],
      ['reload', 'Reload your blaster · R'],
      ['kill', 'Defeat a training droid'],
    ],
    foes: ['droid', 'droid'],
  },
  {
    hero: 'anakin',
    planet: 'kamino',
    title: 'A Jedi on the storm decks',
    text: 'Practise jumps, guard and aimed bolt returns. Optional: T focuses a visible opponent; the mouse wheel switches targets. Stay inside the illuminated deck edges.',
    checks: [
      ['jump', 'Jump · Space'],
      ['double', 'Double jump · Space again in the air'],
      ['guard', 'Guard for two seconds · right click'],
      ['deflect', 'Deflect a bolt · face a droid and hold right click'],
    ],
    foes: ['droid', 'droid'],
  },
  {
    hero: 'obiwan',
    planet: 'ryloth',
    title: 'Make room for the rescue',
    text: 'Obi-Wan uses Force push to clear space. Approach a hostile, face it, then press E.',
    checks: [
      ['ability', 'Push an enemy back · E within 15 metres'],
      ['kill', 'Defeat a hostile during recovery'],
    ],
    foes: ['droid', 'heavy'],
  },
  {
    hero: 'rex',
    planet: 'anaxes',
    title: 'Lead the fireteam',
    text: 'Give squad orders and slice a field terminal. Squad fire can help clear the approach.',
    checks: [
      ['rally', 'Rally the squad · 1'],
      ['hold', 'Order the squad to hold · 2'],
      ['focus', 'Aim at an enemy and order focus fire · 3'],
      ['interact', 'Follow the terminal marker; hold F and finish the slicing challenge'],
    ],
    foes: ['heavy', 'droid', 'droid'],
  },
  {
    hero: 'ahsoka',
    planet: 'felucia',
    title: 'Read the battlefield',
    text: 'Use Ahsoka’s acrobatic ability and the tactical map. Amber hazard rings are dangerous even while guarding.',
    checks: [
      ['map', 'Expand the tactical map · M'],
      ['ability', 'Use Ahsoka’s acrobatic crossing · E'],
      ['interact', 'Follow the terminal marker; hold F and finish the tracking challenge'],
    ],
    foes: ['droid', 'droid'],
  },
  {
    hero: 'obiwan',
    planet: 'utapau',
    title: 'Read the general',
    text: 'Grievous climbs before a pounce and warns his landing area. Move clear, then attack while he recovers. This training phase does not change the story.',
    checks: [['boss', 'Defeat Grievous’s training phase']],
    foes: ['boss-grievous'],
  },
  {
    hero: 'rex',
    planet: 'geonosis',
    title: 'No trooper left behind',
    text: 'Approach your marked partner and hold F to start the rescue drill. Keep holding for 2.5 seconds to revive them. Letting go, moving out of range or losing line of sight restarts the hold and resumes the five-second rescue deadline. This safe exercise has no hostile waves or campaign losses.',
    checks: [['revive', 'Revive your training partner · hold F nearby with a clear path']],
    rescue: true,
    foes: [],
  },
];
export const tutorialURL = (index = 0) => {
  const lesson = tutorialLessons[index];
  return lesson
    ? `geonosis.html?${new URLSearchParams({ tutorial: index, hero: lesson.hero, planet: lesson.planet, combatDifficulty: 'easy' })}`
    : 'index.html';
};
const requested = new URLSearchParams(location.search).get('tutorial');
export const tutorialIndex =
  requested !== null && /^\d+$/.test(requested) && Number(requested) < tutorialLessons.length
    ? Number(requested)
    : -1;
export const tutorialLesson = tutorialLessons[tutorialIndex] || null;
export function createTutorial(api) {
  let completed = new Set(),
    distance = 0,
    sprint = 0,
    guard = 0,
    last = null,
    baseline = null,
    challengeProgress = 0,
    rescueStarted = false;
  const panel = document.getElementById('tutorial-panel');
  function reset() {
    completed = new Set();
    distance = sprint = guard = challengeProgress = 0;
    last = null;
    baseline = null;
    rescueStarted = false;
    panel.hidden = !tutorialLesson;
    if (tutorialLesson) draw();
  }
  function event(name) {
    if (tutorialLesson) completed.add(name);
  }
  function draw() {
    panel.querySelector('strong').textContent =
      `FIELD TRAINING · ${tutorialIndex + 1}/${tutorialLessons.length}`;
    const list = panel.querySelector('ul');
    list.replaceChildren();
    for (const [key, text] of tutorialLesson.checks) {
      const li = document.createElement('li');
      li.textContent = `${completed.has(key) ? '✓' : '○'} ${text}`;
      li.classList.toggle('complete', completed.has(key));
      list.append(li);
    }
  }
  function update(dt, context) {
    if (!tutorialLesson) return false;
    const { position, yaw, sprinting, aiming, stats, enemies, working } = context;
    if (last) distance += position.distanceTo(last);
    last = position.clone();
    baseline ??= yaw;
    if (distance >= 8) event('move');
    if (Math.abs(yaw - baseline) > 0.2) event('look');
    if (sprinting) sprint += dt;
    if (sprint >= 1) event('sprint');
    if (aiming) guard += dt;
    if (guard >= 2) event('guard');
    if (stats.shots >= 3) event('shoot');
    if (enemies.some((e) => e.dead)) event('kill');
    if (tutorialIndex === 5 && enemies.some((e) => e.objectiveBoss && e.dead)) event('boss');
    api.text(tutorialLesson.title, tutorialLesson.text);
    if (tutorialLesson.rescue) {
      const partner = api.partner();
      if (!partner || partner.dead) {
        api.finish(
          false,
          'The rescue deadline expired. Retry the drill: stay within reach and keep holding F until the revival is complete. No campaign casualty was recorded.'
        );
        return true;
      }
      if (!rescueStarted) {
        api.prompt('Approach the marked partner · hold F to begin the rescue drill');
        if (
          working &&
          position.distanceTo(partner.root.position) < 2.8 &&
          api.clear(position, partner.root.position)
        ) {
          api.downPartner(partner);
          rescueStarted = true;
        }
      } else if (!partner.down && partner.hp > 0) event('revive');
    }
    if (tutorialLesson.checks.some(([key]) => key === 'interact') && !completed.has('interact')) {
      const terminal = api.terminal();
      if (position.distanceTo(terminal.group.position) < 3.5) {
        api.prompt('Hold F · start the field exercise');
        if (working) challengeProgress += dt;
        if (challengeProgress >= 0.6) {
          challengeProgress = 0;
          api.challenge(terminal, tutorialIndex === 4 ? 'precision' : 'splice');
        }
      }
    }
    draw();
    if (tutorialLesson.checks.every(([key]) => completed.has(key)))
      api.finish(true, 'Training exercise complete. Continue to the next hero and planet.');
    return true;
  }
  function finish() {
    if (!tutorialLesson) return;
    try {
      const saved = JSON.parse(localStorage.getItem('outer-rim-training-v1') || '[]');
      if (Array.isArray(saved))
        localStorage.setItem(
          'outer-rim-training-v1',
          JSON.stringify(
            [...new Set([...saved, tutorialIndex])].filter(
              (n) => Number.isInteger(n) && n >= 0 && n < tutorialLessons.length
            )
          )
        );
    } catch {}
  }
  return {
    reset,
    event,
    update,
    finish,
    target() {
      const partner = tutorialLesson?.rescue && api.partner();
      return partner && !partner.dead
        ? {
            position: partner.root.position,
            name: rescueStarted ? 'REVIVE PARTNER · HOLD F' : 'RESCUE DRILL · HOLD F',
            height: 2.5,
          }
        : null;
    },
    has: (name) => completed.has(name),
  };
}
