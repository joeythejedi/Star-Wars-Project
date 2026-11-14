import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeSquad } from '../src/ui/battle-debrief-summary.js';

test('squad report distinguishes ready, down and lost without mutating the roster', () => {
  const squad = [
    { name: 'Rook', hp: 70 },
    { name: 'Medic', down: true, hp: 0 },
    { name: 'Heavy', dead: true, down: true, hp: 0 },
  ];
  const original = JSON.stringify(squad);
  assert.deepEqual(summarizeSquad(squad), {
    members: [
      { name: 'Rook', status: 'ready' },
      { name: 'Medic', status: 'down' },
      { name: 'Heavy', status: 'lost' },
    ],
    ready: 1,
    down: 1,
    lost: 1,
  });
  assert.equal(JSON.stringify(squad), original);
  assert.deepEqual(summarizeSquad(), { members: [], ready: 0, down: 0, lost: 0 });
});
