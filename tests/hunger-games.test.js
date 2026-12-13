import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import {
  applyHungerGamesEvent,
  createHungerGames,
  finishHungerGamesDuel,
  parseHungerGamesCommand,
  resolveHungerGamesDuel,
  spinHungerGamesCharacter,
} from '../src/modes/hunger-games/hunger-games-rules.js';

const roster = [
  { id: 'ahsoka', name: 'Ahsoka Tano', damage: 48, speed: 7, health: 100, force: true },
  { id: 'maul', name: 'Darth Maul', damage: 55, speed: 7, health: 105, force: true },
  { id: 'rex', name: 'Captain Rex', damage: 26, speed: 6, health: 100 },
];

test('spins a random roster member and respects unique-character draft slots', () => {
  assert.equal(spinHungerGamesCharacter(roster, [], true, () => 0).id, 'ahsoka');
  assert.equal(spinHungerGamesCharacter(roster, ['ahsoka', 'maul'], false, () => 0).id, 'rex');
  assert.equal(
    spinHungerGamesCharacter(
      roster,
      roster.map((hero) => hero.id),
      false
    ),
    null
  );
});

test('creates picked duplicate tributes and assigns separate combat stats', () => {
  const state = createHungerGames(roster, {
    count: 3,
    duplicates: true,
    picks: ['ahsoka', 'ahsoka', 'rex'],
  });
  assert.equal(state.tributes.length, 3);
  assert.equal(state.tributes[1].displayName, 'Ahsoka Tano · 2');
  assert.ok(state.tributes[0].maxHp > 100);
  assert.equal(state.tributes[0].wins, 0);
});

test('parses consecutive user commands into named fights, team-ups, and outcomes', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['ahsoka', 'maul', 'rex'],
  });
  const [teamUp, fight] = parseHungerGamesCommand(
    state,
    'Ahsoka Tano teams up with Darth Maul. Captain Rex fights Ahsoka Tano.'
  );
  assert.equal(teamUp.kind, 'alliance');
  assert.deepEqual(teamUp.participants, [1, 2]);
  assert.equal(fight.kind, 'fight');
  assert.deepEqual(fight.participants, [3, 1]);
  assert.deepEqual(
    applyHungerGamesEvent(
      state,
      'Ahsoka Tano fights Darth Maul. Captain Rex attacks Ahsoka Tano.'
    ).actions.map((action) => action.kind),
    ['fight', 'fight']
  );
});

test('parses user-declared winners and eliminated tributes', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['ahsoka', 'maul', 'rex'],
  });
  const outcomes = [
    ['Darth Maul wins against Ahsoka Tano.', 2, null],
    ['Captain Rex loses to Darth Maul.', 2, null],
    ['Ahsoka Tano defeats Darth Maul.', 1, null],
    ['Darth Maul kills Captain Rex.', 2, true],
    ['Ahsoka Tano defeats Darth Maul, who dies.', 1, true],
  ];
  for (const [command, winner, elimination] of outcomes) {
    const [action] = parseHungerGamesCommand(state, command);
    assert.equal(action.kind, 'fight', command);
    assert.equal(action.forcedWinner, winner, command);
    if (elimination !== null) assert.equal(action.forcedElimination, elimination, command);
  }
});

test('power odds strongly favor Yoda over Sabine while keeping the result probabilistic', () => {
  const state = createHungerGames(
    Object.entries(heroes).map(([id, hero]) => ({ id, ...hero })),
    { count: 2, picks: ['yoda', 'sabine'] }
  );
  const result = resolveHungerGamesDuel(
    state,
    { participants: [1, 2], forcedWinner: null },
    { random: () => 0.5 }
  );
  assert.ok(result.probability > 0.99);
  assert.equal(result.winner.heroId, 'yoda');
});

test('user-specified fight winner and damage recipient are honored and recorded', () => {
  const state = createHungerGames(roster, {
    count: 2,
    picks: ['ahsoka', 'rex'],
  });
  const command = applyHungerGamesEvent(
    state,
    'Ahsoka Tano fights Captain Rex, Captain Rex takes damage.'
  );
  const action = command.actions[0];
  assert.equal(action.damageTarget, 2);
  const result = resolveHungerGamesDuel(
    state,
    { ...action, forcedWinner: 1 },
    { random: () => 0.99 }
  );
  assert.equal(result.winner.slot, 1);
  const beforeFirst = state.tributes[0].hp;
  const beforeSecond = state.tributes[1].hp;
  const event = finishHungerGamesDuel(state, action, result);
  assert.equal(state.tributes[0].hp, beforeFirst);
  assert.ok(state.tributes[1].hp < beforeSecond);
  assert.equal(state.tributes[0].wins, 1);
  assert.equal(state.tributes[1].fights, 1);
  assert.equal(event.winner, 1);
});

test('explicit kill eliminates its named victim and declares the surviving winner', () => {
  const state = createHungerGames(roster, { count: 2, picks: ['ahsoka', 'rex'] });
  const action = applyHungerGamesEvent(state, 'Ahsoka Tano kills Captain Rex.').actions[0];
  const result = resolveHungerGamesDuel(state, action, { random: () => 0.99 });
  finishHungerGamesDuel(state, action, result);
  assert.equal(state.tributes[0].heroId, 'ahsoka');
  assert.equal(state.winner.slot, 1);
  assert.equal(state.tributes[1].alive, false);
  assert.equal(state.finished, true);
});
