import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import {
  applyHungerGamesEvent,
  triggerHungerGamesEnvironment,
  applyHungerGamesEnvironmentTick,
  createHungerGames,
  finishHungerGamesDuel,
  finishHungerGamesSkirmish,
  parseHungerGamesCommand,
  recoverHungerGamesBetweenEvents,
  restoreHungerGamesHealth,
  resolveHungerGamesDuel,
  resolveHungerGamesSkirmish,
  resolveHungerGamesEvent,
  settleHungerGames,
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

test('parses confrontations as fights, forest retreats as movement, and rejected alliances', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['ahsoka', 'maul', 'rex'],
  });
  assert.equal(parseHungerGamesCommand(state, 'Ahsoka confronts Darth Maul.')[0].kind, 'fight');
  assert.equal(
    parseHungerGamesCommand(state, 'Ahsoka and Captain Rex run into the trees.')[0].kind,
    'hide'
  );
  assert.equal(
    parseHungerGamesCommand(state, 'Ahsoka refuses Darth Maul’s offer to team up.')[0].kind,
    'refusal'
  );
  const [duel] = parseHungerGamesCommand(state, 'Ahsoka and Darth Maul fight each other.');
  assert.equal(duel.kind, 'fight');
  assert.deepEqual(duel.participants, [1, 2]);
  assert.equal(
    parseHungerGamesCommand(state, 'Ahsoka and Darth Maul team up.')[0].kind,
    'alliance'
  );
  assert.deepEqual(
    parseHungerGamesCommand(state, 'Ahsoka fights Darth Maul and Captain Rex attacks Ahsoka.').map(
      (action) => action.participants
    ),
    [
      [1, 2],
      [3, 1],
    ]
  );
});

test('parses multi-member alliances, nicknames, typos, and alliance travel', () => {
  const state = createHungerGames(
    [
      { id: 'plo', name: 'Plo Koon' },
      { id: 'luminara', name: 'Luminara Unduli' },
      { id: 'obiwan', name: 'Obi-Wan Kenobi' },
      { id: 'fives', name: 'Fives' },
    ],
    { count: 4, picks: ['plo', 'luminara', 'obiwan', 'fives'] }
  );
  const [alliance] = parseHungerGamesCommand(
    state,
    'Plo, Luminaa, Kenobi and Fives join an alliance.'
  );
  assert.equal(alliance.kind, 'alliance');
  assert.deepEqual(alliance.participants, [1, 2, 3, 4]);
  const [travel] = parseHungerGamesCommand(state, "Plo's alliance moves into the trees.");
  assert.equal(travel.kind, 'hide');
  assert.equal(travel.group, true);
});

test('parses a multi-sided battle and an explicit health correction', () => {
  const state = createHungerGames(
    [
      { id: 'plo', name: 'Plo Koon' },
      { id: 'luminara', name: 'Luminara Unduli' },
      { id: 'obiwan', name: 'Obi-Wan Kenobi' },
      { id: 'fives', name: 'Fives' },
    ],
    { count: 4, picks: ['plo', 'luminara', 'obiwan', 'fives'] }
  );
  const [battle] = parseHungerGamesCommand(state, 'Plo and Luminara fight Kenobi and Fives.');
  assert.equal(battle.kind, 'fight');
  assert.deepEqual(battle.sides, [
    [1, 2],
    [3, 4],
  ]);
  assert.equal(
    parseHungerGamesCommand(state, 'Kenobi did not lose any health.')[0].kind,
    'healthOverride'
  );
});

test('multi-party fights damage all sides, report conditions, and can be overridden', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['ahsoka', 'maul', 'rex'],
  });
  const action = {
    kind: 'fight',
    participants: [1, 2, 3],
    sides: [[1], [2], [3]],
    forcedWinner: 1,
  };
  const result = resolveHungerGamesSkirmish(state, action, { random: () => 0.5 });
  const event = finishHungerGamesSkirmish(state, action, result);
  assert.ok(state.tributes.some((tribute) => tribute.hp < tribute.maxHp));
  assert.ok(state.tributes.every((tribute) => tribute.fights === 1));
  assert.match(event.details, /Condition after battle/);
  assert.equal(state.winner?.slot, undefined);
  const restored = restoreHungerGamesHealth(state, [2]);
  assert.deepEqual(restored, [2]);
  assert.equal(state.tributes[1].hp, state.tributes[1].maxHp);
  assert.equal(state.tributes[1].alive, true);
  assert.deepEqual(
    parseHungerGamesCommand(state, 'Ahsoka did not lose any health.')[0].kind,
    'healthOverride'
  );
});

test('Aayla is favored over Crosshair without making the matchup certain', () => {
  const state = createHungerGames(
    Object.entries(heroes).map(([id, hero]) => ({ id, ...hero })),
    { count: 2, picks: ['aayla', 'crosshair'] }
  );
  const result = resolveHungerGamesDuel(
    state,
    { participants: [1, 2], forcedWinner: null },
    { random: () => 0.5 }
  );
  assert.ok(result.probability > 0.75 && result.probability < 0.99);
  assert.equal(result.winner.heroId, 'aayla');
});

test('power odds strongly favor Yoda over Sabine while remaining probabilistic', () => {
  const state = createHungerGames(
    Object.entries(heroes).map(([id, hero]) => ({ id, ...hero })),
    { count: 2, picks: ['yoda', 'sabine'] }
  );
  const result = resolveHungerGamesDuel(
    state,
    { participants: [1, 2], forcedWinner: null },
    { random: () => 0.5 }
  );
  assert.ok(result.probability > 0.85 && result.probability < 1);
  assert.equal(result.winner.heroId, 'yoda');
});

test('close victories cost the winner health, while healer allies restore idle health', () => {
  const state = createHungerGames(
    Object.entries(heroes).map(([id, hero]) => ({ id, ...hero })),
    { count: 3, picks: ['aayla', 'crosshair', 'barriss'] }
  );
  state.tributes[0].alliance = state.tributes[2].alliance = 'blue-team';
  Object.assign(state.tributes[2], { x: 23, z: 0 });
  state.tributes[0].hp -= 35;
  const action = { participants: [1, 2], forcedWinner: 1 };
  const result = resolveHungerGamesDuel(state, action, { random: () => 0.5 });
  const winnerHpBefore = state.tributes[0].hp;
  finishHungerGamesDuel(state, action, result);
  assert.ok(state.tributes[0].hp < winnerHpBefore);
  assert.ok(state.tributes[0].damageTaken > 0);
  const injuredIdleHealth = state.tributes[0].hp;
  recoverHungerGamesBetweenEvents(state, [2]);
  assert.ok(state.tributes[0].hp > injuredIdleHealth);
  assert.match(state.tributes[0].status, /medical support/);
});

test('ordinary duels can leave both tributes alive with reduced health', () => {
  const state = createHungerGames(roster, { count: 2, picks: ['ahsoka', 'rex'] });
  const action = { participants: [1, 2], forcedWinner: 1 };
  const loserHp = state.tributes[1].hp;
  const result = resolveHungerGamesDuel(state, action, { random: () => 0.5 });
  finishHungerGamesDuel(state, action, result);
  assert.equal(state.tributes[0].alive, true);
  assert.equal(state.tributes[1].alive, true);
  assert.ok(state.tributes[1].hp < loserHp);
  assert.ok(state.tributes[1].hp > 0);
});

test('fate proposes team behaviour rather than applying a random outcome', () => {
  const state = createHungerGames(
    Object.entries(heroes).map(([id, hero]) => ({ id, ...hero })),
    { count: 2, picks: ['aayla', 'yoda'] }
  );
  Object.assign(state.tributes[1], { x: 23, z: 0 });
  const suggestion = resolveHungerGamesEvent(state, { random: () => 0 });
  assert.equal(suggestion.actions[0].kind, 'proposal');
  assert.match(suggestion.text, /team up/);
  assert.equal(
    state.tributes.every((tribute) => !tribute.alliance),
    true
  );
});

test('settling a zero-survivor arena ends without inventing a winner', () => {
  const state = createHungerGames(roster, { count: 2, picks: ['ahsoka', 'rex'] });
  for (const tribute of state.tributes) tribute.alive = false;
  settleHungerGames(state);
  assert.equal(state.finished, true);
  assert.equal(state.winner, null);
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

test('director hazards target occupied sections and apply the initial hit only once', () => {
  for (const [prompt, kind] of [
    ['Acid rain on Maul', 'acid'],
    ['Wild animals attack Maul', 'beasts'],
  ]) {
    const state = createHungerGames(roster, { count: 3, picks: ['ahsoka', 'maul', 'rex'] });
    const [action] = parseHungerGamesCommand(state, prompt);
    assert.equal(action.environmentKind, kind);
    assert.deepEqual(action.participants, [2]);
    const target = state.tributes[1];
    triggerHungerGamesEnvironment(state, { kind, sections: action.sections });
    const afterImpact = target.hp;
    assert.ok(afterImpact < target.maxHp);
    applyHungerGamesEnvironmentTick(state);
    assert.equal(target.hp, afterImpact);
    state.round++;
    applyHungerGamesEnvironmentTick(state);
    assert.ok(target.hp < afterImpact);
  }
});

test('betrayals require living allies and preserve the order of names', () => {
  const state = createHungerGames(roster, { count: 3, picks: ['ahsoka', 'maul', 'rex'] });
  assert.throws(() => parseHungerGamesCommand(state, 'Maul betrays Ahsoka'), /allies/);
  state.tributes[0].alliance = state.tributes[1].alliance = 'team';
  const [action] = parseHungerGamesCommand(state, 'Maul betrays Ahsoka');
  assert.equal(action.kind, 'betrayal');
  assert.deepEqual(action.participants, [2, 1]);
});
