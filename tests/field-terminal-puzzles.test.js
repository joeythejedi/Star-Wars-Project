import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLightGrid,
  toggleLightGrid,
  solveLightGrid,
  lightGridHint,
  createTerminalPuzzle,
  terminalPuzzleInput,
  stepTerminalPuzzle,
} from '../src/story/field-puzzle-rules.js';
import {
  storyTerminalChallenges,
  fieldChallengeKinds,
} from '../src/story/field-challenge-content.js';
import { createHoloBattle, stepHoloBattle } from '../src/legacy/holo-battle.js';
import { getMission } from '../src/story/campaign.js';

test('every possible nine-square board has a hint that leads to a valid solution', () => {
  for (let mask = 0; mask < 512; mask++) {
    const board = Array.from({ length: 9 }, (_, i) => !!(mask & (1 << i)));
    const copy = [...board],
      solution = solveLightGrid(board);
    assert(solution);
    assert(solution.reduce(toggleLightGrid, board).every((v) => !v));
    assert.deepEqual(board, copy);
    if (mask) {
      const hint = lightGridHint(board, 3);
      assert.equal(hint.index, solution[0]);
      assert(solveLightGrid(toggleLightGrid(board, hint.index)).length < solution.length);
    }
  }
  assert.deepEqual(toggleLightGrid(Array(9).fill(false), 0), [
    true,
    true,
    false,
    true,
    false,
    false,
    false,
    false,
    false,
  ]);
  assert(createLightGrid(() => 0).some(Boolean));
  assert.match(lightGridHint(Array(9).fill(true), 1).text, /Diagonals/);
  assert.match(lightGridHint(Array(9).fill(true), 2).text, /twice cancels/);
});
test('memory locks input during playback and replays errors without replacing the pattern', () => {
  const s = createTerminalPuzzle('memory', () => 0.6, 'easy');
  terminalPuzzleInput(s, 2);
  assert.equal(s.entered, 0);
  stepTerminalPuzzle(s, 4);
  assert.match(s.feedback, /Your turn/);
  const pattern = [...s.sequence];
  terminalPuzzleInput(s, 1);
  assert.equal(s.entered, 0);
  assert(s.showing > 0);
  assert.deepEqual(s.sequence, pattern);
  for (let round = 0; round < 2; round++) {
    stepTerminalPuzzle(s, 10);
    for (const panel of s.sequence.slice(0, s.length)) terminalPuzzleInput(s, panel);
  }
  assert(s.won);
  assert.equal(s.round, 2);
});
test('signal tuning needs a continuous accurate hold and separate targets; timing retains secured pins', () => {
  const s = createTerminalPuzzle('frequency', () => 0.5);
  stepTerminalPuzzle(s, 0.5, { submit: true });
  assert.equal(s.round, 0);
  assert.equal(s.charge, 0);
  for (let i = 0; i < 3; i++) {
    s.needle = s.targets[i];
    stepTerminalPuzzle(s, 0.5, { submit: true });
    stepTerminalPuzzle(s, 0.1);
    assert.equal(s.charge, 0);
    stepTerminalPuzzle(s, 0.71, { submit: true });
  }
  assert(s.won);
  const t = createTerminalPuzzle('timing', () => 0.5, 'easy');
  t.phase = t.center;
  terminalPuzzleInput(t, 'submit');
  assert.equal(t.round, 1);
  terminalPuzzleInput(t, 'submit');
  assert.equal(t.round, 1);
  assert.equal(t.mistakes, 1);
  for (let i = 0; i < 2; i++) {
    t.phase = t.center;
    terminalPuzzleInput(t, 'submit');
  }
  assert(t.won);
  assert(
    createTerminalPuzzle('timing', () => 0.5, 'easy').width >
      createTerminalPuzzle('timing', () => 0.5, 'nightmare').width
  );
});
test('archived combat uses the existing engine in a disposable state and preserves source chapters', () => {
  for (const difficulty of ['easy', 'medium', 'hard', 'nightmare']) {
    const original = JSON.stringify(getMission('geonosis'));
    const battle = createHoloBattle({ hero: 'anakin', difficulty, token: 17 });
    const other = createHoloBattle({ hero: 'anakin', difficulty, token: 17 });
    for (let i = 0; i < 150; i++) stepHoloBattle(battle, { attack: true, x: 1 }, 0.02);
    assert(battle.state.time > 2);
    assert(battle.state.spawned > 0);
    assert(battle.state.x !== other.state.x);
    assert.equal(other.state.time, 0);
    assert.equal(JSON.stringify(getMission('geonosis')), original);
    battle.state.status = 'won';
    const time = battle.state.time;
    stepHoloBattle(battle, { attack: true }, 1);
    assert.equal(battle.state.time, time);
  }
});
test('new challenges are assigned to real Story deployments without replacing the other puzzle types', async () => {
  globalThis.location = { search: '', href: 'http://localhost/frontlines.html' };
  const { campaignDeployment } = await import('../src/story/frontlines-campaign.js');
  for (const [chapter, kind] of Object.entries(storyTerminalChallenges)) {
    assert.equal(campaignDeployment(getMission(chapter)).challenge, kind);
    assert(fieldChallengeKinds[kind]);
    assert(['sabotage','recovery','foundry'].includes(campaignDeployment(getMission(chapter)).mode),chapter+' needs a real relay interaction');
  }
  assert.equal(Object.keys(fieldChallengeKinds).length, 18);
  assert(fieldChallengeKinds.puzzle);
  assert(fieldChallengeKinds.splice);
});
