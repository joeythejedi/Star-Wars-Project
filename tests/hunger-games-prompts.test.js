import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import {
  applyHungerGamesAbility,
  applyHungerGamesEnvironmentTick,
  applyHungerGamesHazard,
  applyHungerGamesEvent,
  createHungerGames,
  expandHungerGamesAllianceSides,
  finishHungerGamesDuel,
  hungerGamesCapabilities,
  parseHungerGamesCommand,
  resolveArenaReferences,
  resolveHungerGamesDuel,
  resolveHungerGamesEvent,
  summarizeHungerGamesAction,
  hungerGamesSectionForPosition,
  triggerHungerGamesEnvironment,
  unresolvedHungerGamesClauses,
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

test('segmented arena maps positions and environmental hazards persist then expire', () => {
  assert.equal(hungerGamesSectionForPosition(-40, -40), 1);
  assert.equal(hungerGamesSectionForPosition(0, 0), 5);
  assert.equal(hungerGamesSectionForPosition(40, 40), 9);

  const state = createHungerGames(roster, { count: 2, picks: ['yoda', 'malgus'] });
  state.tributes[0].x = -40;
  state.tributes[0].z = -40;
  state.tributes[1].x = 40;
  state.tributes[1].z = 40;
  const remoteHp = state.tributes[1].hp;
  const { event, affectedSlots } = triggerHungerGamesEnvironment(state, {
    kind: 'gas',
    sections: [1],
    source: 'Poison gas hits section 1.',
  });
  assert.deepEqual(affectedSlots, [1]);
  assert.match(event.details, /takes \d+ damage/);
  assert.ok(state.tributes[0].hp < state.tributes[0].maxHp);
  assert.equal(state.tributes[1].hp, remoteHp);
  assert.equal(state.environmentEvents[0].expiresAtRound, 3);

  state.round++;
  const gasTick = applyHungerGamesEnvironmentTick(state);
  assert.deepEqual(
    gasTick.map(({ event: active }) => active.kind),
    ['gas']
  );
  assert.match(gasTick[0].details, /Yoda takes \d+ damage \(\d+\/\d+ HP\)/);
  state.round = state.environmentEvents[0].expiresAtRound + 1;
  assert.deepEqual(applyHungerGamesEnvironmentTick(state), []);
  assert.equal(state.environmentEvents.length, 0);
});

test('initial gas, fire, meteor and raider hits leave a chance to escape and meteor/fire effects cover each selected section', () => {
  for (const kind of ['gas', 'meteor', 'raiders', 'fire']) {
    const state = createHungerGames(roster, { count: 2, picks: ['yoda', 'malgus'] });
    const tribute = state.tributes[0];
    tribute.x = -40;
    tribute.z = -40;
    tribute.hp = 5;
    const { affectedSlots } = triggerHungerGamesEnvironment(state, {
      kind,
      sections: [1, 1, 2],
    });

    assert.deepEqual(affectedSlots, [tribute.slot], kind);
    assert.equal(tribute.hp, 1, kind);
    assert.equal(tribute.alive, true, kind);
    assert.ok(
      state.environmentEvents.every((event) => event.sections.includes(1)),
      kind
    );
  }

  const meteor = createHungerGames(roster, { count: 2, picks: ['yoda', 'malgus'] });
  triggerHungerGamesEnvironment(meteor, { kind: 'meteor', sections: [1, 9] });
  assert.deepEqual(meteor.environmentEvents[0].sections, [1, 9]);
  assert.equal(meteor.environmentEvents[0].kind, 'fire');
});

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

test('character abilities are capability-gated and apply validated arena effects', () => {
  const state = createHungerGames(roster, {
    count: 7,
    picks: ['yoda', 'malgus', 'talzin', 'padme', 'cadbane', 'barriss', 'vader'],
  });
  const heroById = (id) => ({ id, ...heroes[id] });
  assert.ok(hungerGamesCapabilities(heroes.yoda).includes('forcePush'));
  assert.ok(!hungerGamesCapabilities(heroes.padme).includes('forcePush'));
  assert.deepEqual(
    hungerGamesCapabilities(heroById('talzin')).filter((ability) => ability === 'revive'),
    ['revive']
  );
  assert.ok(!hungerGamesCapabilities(heroById('barriss')).includes('revive'));

  const [push] = parseHungerGamesCommand(state, 'Yoda force-pushes Malgus');
  assert.equal(push.kind, 'forcePush');
  assert.equal(
    parseHungerGamesCommand(state, 'Yoda uses the Force to push Malgus')[0].kind,
    'forcePush'
  );
  const [passivePush] = parseHungerGamesCommand(state, 'Malgus is force-pushed by Yoda');
  assert.equal(passivePush.caster, 1);
  assert.deepEqual(passivePush.targets, [2]);
  assert.throws(
    () => parseHungerGamesCommand(state, 'Force-push Malgus'),
    /Name the character who attempts to forcePush/
  );
  const malgus = state.tributes[1];
  const startingHealth = malgus.hp;
  applyHungerGamesAbility(state, push);
  assert.ok(malgus.hp < startingHealth);

  const [lightning] = parseHungerGamesCommand(state, 'Malgus uses Force lightning on Yoda');
  const yoda = state.tributes[0];
  const beforeLightning = yoda.hp;
  applyHungerGamesAbility(state, lightning);
  assert.ok(yoda.hp < beforeLightning);
  const [choke] = parseHungerGamesCommand(state, 'Vader force-chokes Malgus');
  assert.equal(choke.kind, 'forceChoke');
  const lethalState = createHungerGames(roster, {
    count: 2,
    picks: ['malgus', 'yoda'],
  });
  const [lethalLightning] = parseHungerGamesCommand(
    lethalState,
    'Malgus uses Force lightning on Yoda and kills him'
  );
  applyHungerGamesAbility(lethalState, lethalLightning);
  assert.equal(lethalState.tributes[1].alive, false);

  const [speed] = parseHungerGamesCommand(state, 'Yoda uses Force speed to run into the trees');
  assert.equal(speed.kind, 'forceSpeed');
  assert.throws(
    () => parseHungerGamesCommand(state, 'Padme uses Force speed to escape'),
    /Padm.*cannot use force speed/
  );
  assert.throws(
    () => parseHungerGamesCommand(state, 'Padme force-pushes Yoda'),
    /Padm.*cannot use force push/
  );
  assert.throws(
    () => parseHungerGamesCommand(state, 'Yoda uses Force lightning on Malgus'),
    /Yoda cannot use force lightning/
  );
  assert.throws(
    () => parseHungerGamesCommand(state, 'Padme turns invisible'),
    /Padm.*cannot use stealth/
  );

  const [cloak] = parseHungerGamesCommand(state, 'Cad Bane turns invisible');
  assert.equal(cloak.kind, 'stealth');
  applyHungerGamesAbility(state, cloak);
  assert.equal(state.tributes[4].hidden, true);

  const padme = state.tributes[3];
  padme.alive = false;
  padme.hp = 0;
  state.finished = true;
  state.winner = state.tributes[0];
  const [revive] = parseHungerGamesCommand(state, 'Talzin revives Padme');
  assert.equal(revive.kind, 'revive');
  assert.equal(applyHungerGamesEvent(state, 'Talzin revives Padme').actions[0].kind, 'revive');
  applyHungerGamesAbility(state, revive);
  assert.equal(padme.alive, true);
  assert.ok(padme.hp > 0);
  assert.equal(state.finished, false);

  const [heal] = parseHungerGamesCommand(state, 'Barriss heals Yoda');
  yoda.hp -= 20;
  const injuredHealth = yoda.hp;
  applyHungerGamesAbility(state, heal);
  assert.ok(yoda.hp > injuredHealth);
  assert.throws(
    () => parseHungerGamesCommand(state, 'Yoda revives Padme'),
    /Yoda cannot use revive/
  );
});

test('fate suggestions can choose only abilities present in the acting tribute capabilities', () => {
  const pushState = createHungerGames(roster, {
    count: 2,
    picks: ['yoda', 'malgus'],
  });

  pushState.tributes.forEach((t, i) => Object.assign(t, { x: i * 3, z: 0 }));
  const draws = [0, 0, 0.94];
  const suggestion = resolveHungerGamesEvent(pushState, {
    random: () => draws.shift() ?? 0.94,
  });
  assert.equal(suggestion.actions[0].kind, 'forcePush');
  assert.equal(applyHungerGamesEvent(pushState, suggestion.text).actions[0].kind, 'forcePush');

  const reviveState = createHungerGames(roster, {
    count: 3,
    picks: ['talzin', 'yoda', 'maul'],
  });
  reviveState.tributes[2].alive = false;
  reviveState.tributes[2].hp = 0;
  reviveState.tributes.forEach((t, i) => Object.assign(t, { x: i * 3, z: 0 }));
  const reviveDraws = [0, 0, 0.995];
  const revival = resolveHungerGamesEvent(reviveState, {
    random: () => reviveDraws.shift() ?? 0.995,
  });
  assert.equal(revival.actions[0].kind, 'revive');
  assert.equal(applyHungerGamesEvent(reviveState, revival.text).actions[0].kind, 'revive');
});

test('broad action verbs resolve to arena actions and preview leaves unclear clauses visible', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['malgus', 'yoda', 'padme'],
  });
  const sabotage = parseHungerGamesCommand(state, 'Malgus sabotages Padme')[0];
  assert.equal(sabotage.kind, 'fight');
  assert.equal(sabotage.forcedElimination, false);

  const negotiation = parseHungerGamesCommand(state, 'Yoda negotiates with Padme')[0];
  assert.equal(negotiation.kind, 'alliance');
  const rescue = parseHungerGamesCommand(state, 'Yoda rescues Padme')[0];
  assert.equal(rescue.kind, 'alliance');
  const movement = parseHungerGamesCommand(state, 'Yoda moves north')[0];
  assert.equal(movement.kind, 'move');
  assert.equal(movement.location, 'north');
  const groupMovement = parseHungerGamesCommand(state, 'All remaining tributes head west')[0];
  assert.equal(groupMovement.kind, 'move');
  assert.deepEqual(groupMovement.participants, [1, 2, 3]);
  const groupHazard = parseHungerGamesCommand(state, 'A rockslide injures everyone')[0];
  assert.equal(groupHazard.kind, 'hazard');
  assert.deepEqual(groupHazard.participants, [1, 2, 3]);
  const everyoneHides = parseHungerGamesCommand(state, 'Everyone hides')[0];
  assert.equal(everyoneHides.kind, 'hide');
  assert.deepEqual(everyoneHides.participants, [1, 2, 3]);
  const everyoneAttacks = parseHungerGamesCommand(state, 'Everyone fights Malgus')[0];
  assert.deepEqual(everyoneAttacks.sides, [[2, 3], [1]]);

  const attemptedKill = parseHungerGamesCommand(state, 'Malgus tries to kill Yoda')[0];
  assert.equal(attemptedKill.kind, 'fight');
  assert.equal(attemptedKill.forcedWinner, null);
  assert.equal(attemptedKill.forcedElimination, false);

  const command = applyHungerGamesEvent(state, 'Malgus fights Yoda. The sky turns red.');
  assert.deepEqual(unresolvedHungerGamesClauses(state, command.text, command.actions), [
    'The sky turns red',
  ]);
  assert.equal(
    summarizeHungerGamesAction(state, command.actions[0]),
    'Fight: Darth Malgus vs. Yoda'
  );

  const factionState = createHungerGames(roster, {
    count: 3,
    picks: ['yoda', 'obiwan', 'maul'],
  });
  const factionFight = parseHungerGamesCommand(factionState, 'The Jedi fight Maul')[0];
  assert.deepEqual(factionFight.sides, [[1, 2], [3]]);
});

test('improvise mode creates more varied, locally executable proposals', () => {
  const state = createHungerGames(roster, {
    count: 3,
    picks: ['malgus', 'yoda', 'padme'],
  });
  state.tributes.forEach((t, i) => Object.assign(t, { x: i * 3, z: 0 }));
  const draws = [0, 0, 0.1];
  const suggestion = resolveHungerGamesEvent(state, {
    improvise: true,
    random: () => draws.shift() ?? 0,
  });
  assert.match(suggestion.text, /ambushes/);
  assert.equal(applyHungerGamesEvent(state, suggestion.text).actions[0].kind, 'fight');

  const hazardDraws = [0, 0, 0.88];
  const hazardSuggestion = resolveHungerGamesEvent(state, {
    improvise: true,
    random: () => hazardDraws.shift() ?? 0,
  });
  const [hazard] = applyHungerGamesEvent(state, hazardSuggestion.text).actions;
  assert.equal(hazard.kind, 'hazard');
  const originalHealth = state.tributes[0].hp;
  const event = applyHungerGamesHazard(state, hazard);
  assert.equal(event.kind, 'hazard');
  assert.ok(state.tributes[0].hp < originalHealth);
  assert.ok(state.tributes[0].alive);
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

test('References need a clear living subject and follow earlier clauses', () => {
  const state = createHungerGames(roster, { count: 3, picks: ['yoda', 'maul', 'dooku'] });
  const resolve = (text, slots) => resolveArenaReferences(state, text, slots);
  assert.throws(
    () => resolve('They fight each other'),
    (e) => e.reference.count === 2
  );
  assert.throws(
    () => resolve('He hides', [1, 2]),
    (e) => e.reference.count === 1
  );
  assert.equal(resolve('Yoda and Maul fight each other'), 'Yoda and Maul fight each other');
  const command = parseHungerGamesCommand(
    state,
    resolve('Yoda and Maul team up then they fight Dooku')
  );
  assert.deepEqual(
    command.map((a) => a.kind),
    ['alliance', 'fight']
  );
  assert.deepEqual(command[1].sides, [[1, 2], [3]]);
  assert.deepEqual(
    parseHungerGamesCommand(state, resolve('They hide', [1, 2]))[0].participants,
    [1, 2]
  );
  assert.deepEqual(
    parseHungerGamesCommand(state, resolve('Everyone hides then Yoda attacks Maul')).map(
      (a) => a.kind
    ),
    ['hide', 'fight']
  );
  assert.throws(
    () => parseHungerGamesCommand(state, 'Yoda attacks Zorblax'),
    (e) => e.reference.token === 'Zorblax'
  );
  assert.throws(() => parseHungerGamesCommand(state, "Yoda doesn't kill Maul"), /rules out/);
  state.tributes[0].alive = false;
  assert.throws(() => resolve('They fight', [1, 2]), /Which two/);
});
