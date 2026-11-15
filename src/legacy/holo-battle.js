import { createArena, stepArena, WIDTH, HEIGHT } from './arena.js';
import { heroes, getMission } from '../story/campaign.js';

const archives = {
  anakin: 'geonosis',
  maul: 'dathomir',
  rex: 'rex-christophsis',
  ventress: 'ventress-sullust',
};
export function createHoloBattle({
  hero = 'anakin',
  difficulty = 'medium',
  token = 1,
  enemyFaction,
} = {}) {
  const pilot = archives[hero] ? hero : enemyFaction === 'republic' ? 'maul' : 'anakin';
  const level =
    { easy: 'story', medium: 'standard', hard: 'master', nightmare: 'nightmare' }[difficulty] ||
    'standard';
  const state = createArena(pilot, archives[pilot], 0, undefined, level);
  state.seed = token >>> 0;
  // Disposable simulation only: never call campaign settlement or write a classic save.
  return {
    state,
    hero: heroes.find((h) => h.id === pilot),
    chapter: getMission(state.chapterId),
    aim: null,
    width: WIDTH,
    height: HEIGHT,
  };
}
export function stepHoloBattle(battle, input, dt) {
  if (battle.state.status !== 'active') return;
  const s = battle.state;
  const target = s.enemies
    .filter((e) => !e.dead)
    .sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
  const aim = input.aim || (target ? { x: target.x, y: target.y } : { x: s.x, y: s.y - 100 });
  battle.aim = aim;
  stepArena(s, { ...input, aim }, dt);
}
