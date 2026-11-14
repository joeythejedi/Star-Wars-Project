import test from 'node:test';
import assert from 'node:assert/strict';
import { createSlicingBoard, traceSlicingCircuit, slicingRules } from '../src/legacy/slicing-circuit.js';

test('every slicing layer starts disconnected and has a valid multi-turn solution across seeds and sizes', () => {
  for (const difficulty of ['easy', 'medium', 'hard', 'nightmare'])
    for (let seed = 1; seed <= 60; seed++) {
      let state = seed;
      const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
      const rules = slicingRules(difficulty),
        board = createSlicingBoard(random, rules.width, rules.height);
      assert.equal(traceSlicingCircuit(board).complete, false);
      board.tiles.forEach((tile, i) => (tile.rotation = board.solution[i]));
      const trace = traceSlicingCircuit(board);
      assert.equal(trace.complete, true, `${difficulty} seed ${seed}`);
      assert(trace.lit.length >= rules.width + 2);
    }
});
test('combat difficulty adds security layers and larger boards while training stays gentler', () => {
  assert(
    slicingRules('hard').width * slicingRules('hard').height >
      slicingRules('easy').width * slicingRules('easy').height
  );
  assert(slicingRules('nightmare').layers > slicingRules('medium').layers);
  assert(slicingRules('hard', true).layers < slicingRules('easy').layers);
  assert.deepEqual(slicingRules('invalid'), slicingRules('medium'));
});
