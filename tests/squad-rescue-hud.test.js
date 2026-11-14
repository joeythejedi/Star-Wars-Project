import test from 'node:test';
import assert from 'node:assert/strict';
import { squadRescueEntries } from '../src/ui/squad-rescue-hud.js';

const casualty = (name, bleedout, x, extra = {}) => ({
  name,
  bleedout,
  down: true,
  dead: false,
  reviveProgress: 0,
  root: { position: { x, y: 0, z: 0 } },
  ...extra,
});

test('rescue alerts prioritise deadlines, break ties by distance and ignore recovered or lost units', () => {
  const urgent = casualty('Urgent', 1, 20);
  const near = casualty('Near', 3, 2);
  const far = casualty('Far', 3, 9);
  const revived = casualty('Revived', 5, 1, { down: false });
  const lost = casualty('Lost', 0, 1, { dead: true });
  const entries = squadRescueEntries([far, revived, near, lost, urgent], { x: 0, y: 0, z: 0 });
  assert.deepEqual(
    entries.map(({ name }) => name),
    ['Urgent', 'Near', 'Far']
  );
  assert.equal(entries[1].distance, 2);
  near.reviving = true;
  near.reviveProgress = 1.25;
  const active = squadRescueEntries([near], { x: 0, y: 0, z: 0 })[0];
  assert.equal(active.reviving, true);
  assert.equal(active.progress, 0.5);
  assert.equal(active.remaining, 3);
  near.dead = true;
  assert.deepEqual(squadRescueEntries([near], { x: 0, y: 0, z: 0 }), []);
});
