import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import {
  allianceChance,
  collectSupplies,
  distanceBetween,
  safeRoute,
} from '../src/modes/hunger-games/arena-tactics.js';
import {
  createHungerGames,
  resolveHungerGamesEvent,
  triggerHungerGamesEnvironment,
  applyHungerGamesEnvironmentTick,
  resolveHungerGamesSkirmish,
  finishHungerGamesSkirmish,
  resolveHungerGamesDuel,
  finishHungerGamesDuel,
  settleHungerGames,
  restoreHungerGamesHealth,
  parseHungerGamesCommand,
} from '../src/modes/hunger-games/hunger-games-rules.js';
const roster = Object.entries(heroes).map(([id, hero]) => ({ id, ...hero }));
const game = (picks, eraChoices = []) =>
  createHungerGames(roster, { count: picks.length, picks, eraChoices });
test('era choices alter power and alliance odds in both directions', () => {
  const [young, late, palpatine] = game(
    ['anakin', 'anakin', 'sidious'],
    ['Attack of the Clones', 'Revenge of the Sith']
  ).tributes;
  assert.ok(young.power < late.power);
  assert.ok(allianceChance(young, palpatine) < 0.1);
  assert.ok(allianceChance(palpatine, late) > 0.7);
});
test('distant tributes close in over several stages and avoid crossing acid to negotiate', () => {
  const state = game(['anakin', 'obiwan']);
  const [a, b] = state.tributes;
  const pick = () => resolveHungerGamesEvent(state, { random: () => 0 }).actions[0];
  assert.equal(pick().kind, 'advance');
  assert.ok(distanceBetween(a, pick().destination) <= 18);
  Object.assign(a, { x: -21, z: -17 });
  Object.assign(b, { x: -17, z: -21 });
  state.environmentEvents = [{ sections: [1], expiresAtRound: 3 }];
  assert.equal(safeRoute(state, a, b), false);
  assert.equal(pick().kind, 'advance');
  state.environmentEvents = [];
  assert.equal(pick().kind, 'proposal');
});
test('a powerful defender clears only their own pack and sustained acid can kill', () => {
  const state = game(['sidious', 'jocasta']);
  const [a, b] = state.tributes;
  const result = triggerHungerGamesEnvironment(state, { kind: 'beasts', sections: [4, 6] });
  assert.deepEqual(result.flee, [2]);
  assert.deepEqual(state.environmentEvents[0].sections, [4]);
  assert.match(result.event.details, /kills the wild pack/);
  state.environmentEvents = [];
  a.hp = a.maxHp;
  b.hp = b.maxHp;
  triggerHungerGamesEnvironment(state, { kind: 'acid', sections: [4, 6] });
  for (let i = 0; i < 2; i++) {
    state.round++;
    applyHungerGamesEnvironmentTick(state);
  }
  assert.equal(b.alive, false);
  assert.equal(state.winner, a);
  assert.equal(a.eliminations, 0);
});
test('Sidious usually defeats three weaker Jedi and receives credit for finishing hits', () => {
  const state = game(['sidious', 'aayla', 'shaakti', 'sifodyas']);
  const action = { participants: [1, 2, 3, 4], sides: [[1], [2, 3, 4]] };
  let wins = 0;
  for (let i = 0; i < 100; i++) {
    const result = resolveHungerGamesSkirmish(state, action, { random: () => i / 100 });
    if (result.winner.slot === 1) wins++;
  }
  assert.ok(wins >= 98);
  const result = resolveHungerGamesSkirmish(state, action, { random: () => 0.5 });
  finishHungerGamesSkirmish(state, action, result);
  const deaths = state.tributes.filter((t) => !t.alive);
  assert.ok(deaths.length);
  assert.equal(state.tributes[0].eliminations, deaths.length);
});
test('supply drops wait for a suitable user and patrols are spent in combat', () => {
  const state = game(['jocasta', 'tech', 'rex']);
  const [jocasta, tech] = state.tributes;
  const [drop] = parseHungerGamesCommand(state, 'Droid army in section 6');
  assert.equal(drop.kind, 'supply');
  state.supplies = [{ kind: drop.supply, section: 6 }];
  assert.match(collectSupplies(state)[0].text, /cannot decode/);
  assert.equal(collectSupplies(state).length, 0);
  Object.assign(tech, { x: 25, z: 0 });
  collectSupplies(state);
  assert.equal(tech.droids, true);
  const action = { participants: [2, 1], forcedWinner: 2, forcedElimination: true };
  finishHungerGamesDuel(state, action, resolveHungerGamesDuel(state, action));
  assert.equal(tech.droids, false);
  assert.equal(tech.eliminations, 1);
  restoreHungerGamesHealth(state, [1]);
  assert.equal(tech.eliminations, 0);
  jocasta.hp = 10;
  state.supplies = [{ kind: 'bacta', section: 6 }];
  collectSupplies(state);
  assert.ok(jocasta.hp > 10);
  assert.equal(state.supplies.length, 0);
});
test('alliance history survives a break and removes lone members', () => {
  const state = game(['anakin', 'obiwan', 'rex']);
  const [a, b] = state.tributes;
  a.alliance = b.alliance = 'team';
  settleHungerGames(state);
  state.round++;
  b.alliance = null;
  settleHungerGames(state);
  assert.equal(a.alliance, null);
  assert.deepEqual(a.allianceHistory[0].members, [b.displayName]);
  assert.equal(a.allianceHistory[0].end, 1);
});
