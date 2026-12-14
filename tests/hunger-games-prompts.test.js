import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import {
  applyHungerGamesEvent,
  createHungerGames,
  expandHungerGamesAllianceSides,
  finishHungerGamesDuel,
  parseHungerGamesCommand,
  resolveHungerGamesDuel,
  resolveHungerGamesEvent,
} from '../src/modes/hunger-games/hunger-games-rules.js';

const roster = Object.entries(heroes).map(([id, hero]) => ({ id, ...hero }));
const picks = [
  'depa',
  'satele',
  'padme',
  'yoda',
  'yaddle',
  'malgus',
  'krell',
  'plo',
  'luminara',
  'obiwan',
  'fives',
  'rex',
  'ahsoka',
  'maul',
  'crosshair',
  'cadbane',
  'grievous',
  'embo',
  'durge',
  'barriss',
  'dooku',
  'ventress',
  'cody',
  'revan',
];

const promptCases = [
  ['Depa and Satele team up to fight Padme', 'allianceFight'],
  [
    'Pong wants to team up with Yoda and Yaddle to survive Malgus attacks. What do they do?',
    'allianceFight',
  ],
  ['Pong, Yoda, and Yaddle form an alliance', 'alliance'],
  ['Fives joins Plo and Luminara alliance', 'alliance'],
  ['Yoda refuses Maul offer to team up', 'refusal'],
  ['Malgus attacks Padme', 'fight'],
  ['Malgus and Padme fight', 'fight'],
  ['Padme fights Malgus', 'fight'],
  ['Ahsoka duels Maul', 'fight'],
  ['Dooku confronts Obi-Wan', 'fight'],
  ['Rex clashes with Grievous', 'fight'],
  ['Cad Bane challenges Ahsoka', 'fight'],
  ['Yoda faces off against Malgus', 'fight'],
  ['Plo versus Ventress', 'fight'],
  ['Yoda defeats Malgus', 'fight'],
  ['Maul wins against Dooku', 'fight'],
  ['Yoda kills Maul', 'fight'],
  ['Padme is killed by Malgus', 'fight'],
  ['Malgus eliminates Padme', 'fight'],
  ['Yoda injures Maul', 'fight'],
  ['Padme gets hurt by Crosshair', 'fight'],
  ['Ahsoka takes damage from Maul', 'fight'],
  ['Padme is wounded', 'injure'],
  ['Rex is eliminated', 'eliminate'],
  ['Yoda hides', 'hide'],
  ['Yaddle runs into the trees', 'hide'],
  ['Plo retreats to the forest', 'hide'],
  ['Yoda and Padme travel together into the woods', 'hide'],
  ['Malgus chases Yaddle', 'chase'],
  ['Malgus tracks down Yaddle', 'chase'],
  ['Malgus pursues Yaddle', 'chase'],
  ['Ahsoka runs away from Malgus', 'chase'],
  ['Malgus attacks Padme and her alliance defends her', 'fight'],
  ['Padme did not lose any health', 'healthOverride'],
  ['Yoda did not take any damage', 'healthOverride'],
  ['Fives moves to the trees', 'hide'],
  ['Pong and Yaddle ally', 'alliance'],
  ['Malgus fights Yoda and Padme', 'fight'],
  ['Yoda and Padme vs Malgus', 'fight'],
  ['Yoda and Padme fight Malgus and Maul', 'fight'],
  ['Malgus fights Yoda. Padme attacks Maul.', 'fight+fight'],
  ['Plo, Luminaa, Kenobi and Fives join an alliance', 'alliance'],
  ['Yoda confronts Malgus, then Ahsoka attacks Maul', 'fight+fight'],
  ['Padme escapes into cover', 'hide'],
  ['Yaddle heals while hiding in the forest', 'hide'],
  ['Yoda and Malgus battle each other', 'fight'],
  ['Crosshair takes out Cad Bane', 'fight'],
  ['Yoda protects Padme from Malgus', 'allianceFight'],
  ['Pong joins Yoda and Yaddle to confront Malgus', 'allianceFight'],
  ['Plo and Luminara retreat together to the outskirts', 'hide'],
];

test('50 varied event prompts resolve into the requested action types', () => {
  assert.equal(promptCases.length, 50);
  const state = createHungerGames(roster, { count: picks.length, picks });
  for (const [prompt, expected] of promptCases) {
    const command = applyHungerGamesEvent(state, prompt);
    assert.equal(command.actions.map((action) => action.kind).join('+'), expected, prompt);
  }
});

test('final shorthand and a one-name kill resolve against the living roster', () => {
  const finalTwo = createHungerGames(roster, { count: 2, picks: ['yoda', 'malgus'] });
  const finalFight = parseHungerGamesCommand(finalTwo, 'final fight')[0];
  assert.equal(finalFight.kind, 'fight');
  assert.deepEqual(finalFight.participants, [1, 2]);

  const finalThree = createHungerGames(roster, { count: 3, picks: ['yoda', 'malgus', 'padme'] });
  const threeWay = parseHungerGamesCommand(finalThree, '2v1 fight for the final 3')[0];
  assert.equal(threeWay.kind, 'fight');
  assert.equal(threeWay.finalFight, true);
  assert.deepEqual(threeWay.sides.map((side) => side.length).sort(), [1, 2]);

  const oneShan = createHungerGames(roster, { count: 3, picks: ['satele', 'yoda', 'malgus'] });
  const kill = parseHungerGamesCommand(oneShan, 'Shan kills')[0];
  assert.equal(kill.kind, 'fight');
  assert.equal(kill.forcedWinner, 1);
  assert.equal(kill.forcedEliminationTarget, 2);

  const twoShans = createHungerGames(roster, { count: 3, picks: ['satele', 'bastila', 'yoda'] });
  assert.throws(
    () => parseHungerGamesCommand(twoShans, 'Shan kills'),
    /could mean.*Please specify/
  );
});

test('attacks draw the target tribute’s full alliance into the defending side', () => {
  const state = createHungerGames(roster, { count: 4, picks: ['malgus', 'padme', 'rex', 'yoda'] });
  state.tributes[1].alliance = state.tributes[2].alliance = 'blue-team';
  const attack = parseHungerGamesCommand(state, 'Malgus attacks Padme')[0];
  expandHungerGamesAllianceSides(state, attack);
  assert.deepEqual(attack.sides, [[1], [2, 3]]);
  assert.deepEqual(attack.participants, [1, 2, 3]);
});

test('faction shorthand forms separate Jedi and Sith teams and fights both alliances', () => {
  const state = createHungerGames(roster, {
    count: 6,
    picks: ['ahsoka', 'yoda', 'obiwan', 'malgus', 'bane', 'zannah'],
  });
  const [jedi, sith] = parseHungerGamesCommand(state, 'the Jedi team up, and so do the Sith');
  assert.equal(jedi.kind, 'alliance');
  assert.equal(sith.kind, 'alliance');
  assert.deepEqual(jedi.participants, [1, 2, 3]);
  assert.deepEqual(sith.participants, [4, 5, 6]);

  state.tributes.slice(0, 3).forEach((tribute) => (tribute.alliance = 'jedi-alliance'));
  state.tributes.slice(3).forEach((tribute) => (tribute.alliance = 'sith-alliance'));
  const [battle] = parseHungerGamesCommand(state, 'the 2 alliances fight');
  assert.equal(battle.kind, 'fight');
  assert.equal(battle.explicitSides, true);
  assert.deepEqual(battle.sides, [
    [1, 2, 3],
    [4, 5, 6],
  ]);
});

test('Jedi and clone groups form one coalition against a named target', () => {
  const state = createHungerGames(roster, {
    count: 5,
    picks: ['yoda', 'obiwan', 'rex', 'fives', 'tambor'],
  });
  const [action] = parseHungerGamesCommand(state, 'the Jedi and the clone team up to fight Tambor');
  assert.equal(action.kind, 'allianceFight');
  assert.deepEqual(action.sides, [[1, 2, 3, 4], [5]]);
  assert.deepEqual(action.participants, [1, 2, 3, 4, 5]);
});

test('misspelled names normalize and an instruction to continue repeats the previous battle', () => {
  const typoState = createHungerGames(roster, {
    count: 3,
    picks: ['talzin', 'yoda', 'padme'],
  });
  const [movement] = parseHungerGamesCommand(typoState, 'Talzini runs into the trees');
  assert.equal(movement.kind, 'hide');
  assert.deepEqual(movement.participants, [1]);
  assert.match(movement.source, /Talzin/);
  assert.doesNotMatch(movement.source, /Talzini/i);

  const state = createHungerGames(roster, {
    count: 3,
    picks: ['yoda', 'malgus', 'padme'],
  });
  const [firstFight] = parseHungerGamesCommand(state, 'Yoda fights Malgus');
  const result = resolveHungerGamesDuel(state, firstFight, { random: () => 0.5 });
  finishHungerGamesDuel(state, firstFight, result);
  const [continuedFight] = parseHungerGamesCommand(state, 'fight continues');
  assert.equal(continuedFight.kind, 'fight');
  assert.deepEqual([...continuedFight.participants].sort(), [1, 2]);
  assert.deepEqual(
    continuedFight.sides.map((side) => side.length),
    [1, 1]
  );
});

test('nicknames, transposed typos, and explicit kills keep the user-selected target', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['bane', 'ahsoka', 'maul'],
  });
  const [snipsFight] = parseHungerGamesCommand(state, 'Snips fights Maul');
  assert.deepEqual(snipsFight.participants, [2, 3]);

  const [kill] = parseHungerGamesCommand(state, 'Bane kills Ahoska');
  assert.equal(kill.forcedWinner, 1);
  assert.equal(kill.forcedEliminationTarget, 2);
  state.tributes[1].alliance = state.tributes[2].alliance = 'ahsoka-alliance';
  expandHungerGamesAllianceSides(state, kill);
  assert.deepEqual(kill.participants, [1, 2]);
  const result = resolveHungerGamesDuel(state, kill, { random: () => 0.5 });
  finishHungerGamesDuel(state, kill, result);
  assert.equal(state.tributes[1].alive, false);
  assert.equal(state.tributes[2].alive, true);
});

test('allied random events almost never betray and nearby opponents are strongly preferred', () => {
  const allies = createHungerGames(roster, { count: 3, picks: ['yoda', 'padme', 'rex'] });
  for (const tribute of allies.tributes) tribute.alliance = 'one-team';
  let seed = 0x12345678;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  let betrayals = 0;
  for (let iteration = 0; iteration < 2000; iteration++) {
    if (resolveHungerGamesEvent(allies, { random }).text.includes('betrays')) betrayals++;
  }
  assert.ok(betrayals < 80, `${betrayals} betrayals out of 2000 suggestions`);

  const nearby = createHungerGames(roster, { count: 3, picks: ['yoda', 'padme', 'rex'] });
  nearby.tributes[0].x = nearby.tributes[0].z = 0;
  nearby.tributes[1].x = 2;
  nearby.tributes[1].z = 0;
  nearby.tributes[2].x = 90;
  nearby.tributes[2].z = 0;
  let nearTargets = 0;
  for (let iteration = 0; iteration < 300; iteration++) {
    let calls = 0;
    let localSeed = iteration + 1;
    const localRandom = () => {
      calls++;
      if (calls === 1) return 0;
      localSeed = (1664525 * localSeed + 1013904223) >>> 0;
      return localSeed / 2 ** 32;
    };
    const event = resolveHungerGamesEvent(nearby, { random: localRandom });
    if (event.actions[0].participants[1] === 2) nearTargets++;
  }
  assert.ok(nearTargets > 270, `${nearTargets} of 300 events targeted the nearby tribute`);
});

test('successive duels carry critical damage forward and account for current health', () => {
  const state = createHungerGames(roster, { count: 2, picks: ['yoda', 'malgus'] });
  const action = { participants: [1, 2], forcedWinner: 1 };
  const originalLoserHealth = state.tributes[1].hp;
  const firstResult = resolveHungerGamesDuel(state, action, { random: () => 0.5 });
  assert.ok(firstResult.losingHealth > state.tributes[1].maxHp * 0.3);
  finishHungerGamesDuel(state, action, firstResult);
  const afterFirstFight = state.tributes[1].hp;
  assert.ok(afterFirstFight < originalLoserHealth);

  const secondResult = resolveHungerGamesDuel(state, action, { random: () => 0.5 });
  finishHungerGamesDuel(state, action, secondResult);
  assert.ok(state.tributes[1].hp < afterFirstFight);
  assert.ok(state.tributes[1].hp > 0);
});
