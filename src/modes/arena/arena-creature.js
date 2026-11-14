import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  setArenaKaijuPhase,
} from '../kaiju/kaiju-simulation.js';
export function createArenaCreature(beast, hero, point) {
  const state = createKaiju({
    beast: beast.id,
    saber: 'mace',
    blaster: 'rex',
    difficulty: 'standard',
  });
  state.arena = true;
  state.config.saber = state.config.blaster = hero;
  beginKaiju(state);
  state.transition = 0;
  state.boss.x = point.x;
  state.boss.z = point.z;
  return state;
}
// Rendering, multiplayer targeting and actual player health stay with the owning mode.
export function stepArenaCreature(
  state,
  enemy,
  player,
  dt,
  { allowAttack = true, constrain, supported } = {}
) {
  const previous = { ...state.boss };
  const phase = Math.min(2, Math.floor((1 - enemy.hp / enemy.maxHp) * 3));
  if (phase !== state.phase) setArenaKaijuPhase(state, phase);
  state.phaseHp = enemy.hp;
  state.maxPhaseHp = enemy.maxHp;
  state.broodClock = Infinity;
  state.supportTimer = Infinity;
  state.minions = [];
  if (player.hero) state.config.saber = state.config.blaster = player.hero;
  Object.assign(state.player, {
    x: player.position.x,
    z: player.position.z,
    y: player.position.y,
    vy: player.velocity,
    guarding: player.guard,
  });
  if (player.invulnerable !== undefined) state.player.invulnerable = player.invulnerable;
  const health = state.team[state.beast.phases[state.phase].role];
  health.hp = 180;
  health.quiet = 0;
  state.arenaDeferAttack = !allowAttack;
  stepKaiju(state, { x: 0, z: 0, guard: player.guard }, dt);
  const damage = 180 - health.hp;
  if (state.status === 'lost') state.status = 'playing';
  constrain?.(state.boss);
  if (supported && !supported(state.boss)) Object.assign(state.boss, previous);
  return damage;
}
