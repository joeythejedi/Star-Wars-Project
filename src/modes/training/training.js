import { createArena, stepArena } from '../../legacy/arena.js';
import { createFlight, stepFlight } from '../../legacy/flight.js';
import { createMinigame, stepMinigame } from '../../legacy/minigames.js';
export { drills } from './training-content.js';
export function createTraining(hero, lesson) {
  if (lesson === 'squad') hero = 'rex';
  if (lesson === 'reflect' && ['padme', 'rex'].includes(hero)) hero = 'anakin';
  const id = `training-${hero}-${lesson}`,
    s = (lesson === 'flight' ? createFlight : lesson === 'splice' ? createMinigame : createArena)(
      hero,
      id,
      0,
      undefined,
      'story'
    );
  s.trainingLesson = lesson;
  s.practice = true;
  s.markers = [
    { x: 150, y: 420 },
    { x: 450, y: 130 },
    { x: 750, y: 420 },
  ];
  s.commandsUsed = [];
  if (!['move', 'basics'].includes(lesson)) s.markers = [];
  if (lesson === 'heavy') {
    s.enemies = [
      {
        x: 450,
        y: 270,
        id: -1,
        hp: 9999,
        maxHp: 9999,
        kind: 'dummy',
        dead: false,
        boss: false,
        melee: true,
        cooldown: 99999,
        windup: 0,
        flash: 0,
        angle: 0,
        anchorX: 450,
        anchorY: 270,
        guardBroken: 0,
        stun: 0,
        jetpackCooldown: 999,
      },
    ];
  }
  if (lesson === 'basics' || lesson === 'threats') {
    s.baseWalls = [];
    s.doors = [];
    s.obstacles = [];
    s.terrain = [];
    s.enemies = (lesson === 'basics' ? ['dummy'] : ['spider', 'mortar', 'magnaguard']).map(
      (kind, i) => ({
        x: lesson === 'basics' ? 640 : 180 + i * 250,
        y: lesson === 'basics' ? 360 : 160,
        id: -10 - i,
        hp: lesson === 'basics' ? 9999 : 100,
        maxHp: lesson === 'basics' ? 9999 : 100,
        kind,
        dead: false,
        boss: false,
        melee: kind === 'magnaguard',
        organic: false,
        cooldown: 2 + i,
        windup: 0,
        flash: 0,
        angle: 0,
        guardBroken: 0,
        stun: 0,
        jetpackCooldown: 99,
        anchorX: 180 + i * 250,
        anchorY: 160,
      })
    );
    if (lesson === 'basics') {
      s.tutorial = { stage: 0, guard: 0, use: 0 };
      s.markers = [
        { x: 560, y: 420 },
        { x: 670, y: 220, hidden: true },
      ];
      s.trainingHint = '1/5 · Move to the gold marker with WASD.';
    }
  }
  return s;
}
export function stepTraining(s, input, dt) {
  if (s.status !== 'active') return s;
  const lesson = s.trainingLesson;
  (lesson === 'flight' ? stepFlight : lesson === 'splice' ? stepMinigame : stepArena)(s, input, dt);
  if (s.status === 'lost') {
    s.status = 'active';
    s.hp = s.maxHp;
    s.failureReason = null;
    s.events.push('heal');
  }
  s.force = 100;
  if (lesson === 'basics') stepBasics(s, input, dt);
  if (lesson === 'threats')
    s.trainingHint = `Specialist practice · ${s.kills}/3 defeated · Interrupt beams, leave shell circles, G breaks MagnaGuard defense.`;
  if (lesson === 'move')
    for (const marker of s.markers)
      if (Math.hypot(s.x - marker.x, s.y - marker.y) < 30) marker.done = true;
  if (input.command && !s.commandsUsed.includes(input.command)) s.commandsUsed.push(input.command);
  const done =
    lesson === 'basics'
      ? s.tutorial.stage >= 5
      : lesson === 'threats'
        ? s.kills >= 3
        : lesson === 'move'
          ? s.markers.every((m) => m.done)
          : lesson === 'heavy'
            ? (s.stats.heavyHits || 0) >= 3
            : lesson === 'reflect'
              ? s.deflections >= 3
              : lesson === 'squad'
                ? ['advance', 'defend', 'focus'].every((c) => s.commandsUsed.includes(c)) &&
                  s.squad.length > 0
                : lesson === 'flight'
                  ? s.time >= 15 && (s.shotsFired || 0) >= 10
                  : s.spliceStage >= 3;
  if (done) s.status = 'won';
  else if (s.status === 'won') s.status = 'active';
  return s;
}

function stepBasics(s, input, dt) {
  const t = s.tutorial;
  if (t.stage === 0 && Math.hypot(s.x - 560, s.y - 420) < 32) {
    s.markers[0].done = true;
    t.stage++;
  }
  if (t.stage === 1) {
    t.guard += input.block ? dt : 0;
    if (t.guard > 0.35) t.stage++;
  }
  if (t.stage === 2 && s.enemies[0]?.hp < s.enemies[0]?.maxHp) t.stage++;
  if (t.stage === 3 && (s.stats.signatureUses || 0) > 0) t.stage++;
  if (t.stage === 4 && input.interact && Math.hypot(s.x - 670, s.y - 220) < 45) {
    t.use += dt;
    if (t.use > 0.6) {
      s.markers[1].done = true;
      t.stage++;
    }
  }
  s.markers[1].hidden = t.stage < 4;
  s.trainingHint = [
    '1/5 · Move to the gold marker with WASD.',
    '2/5 · Hold Shift to guard. Face a threat with the mouse.',
    '3/5 · Aim at the practice dummy and attack with Space or left-click.',
    '4/5 · Use Q: your character has a unique signature ability.',
    '5/5 · Walk to the upper marker, then hold F. Interaction locks movement and guard.',
    'Training complete. Choose a mission when you are ready.',
  ][t.stage];
}
