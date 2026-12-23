import { validateOperation } from '../src/ui/ship/operation-builder.js';
import { chapters, getMission } from '../src/story/campaign.js';
import test from 'node:test';
import assert from 'node:assert/strict';

test('operations export only known mission settings and reject invalid or excessive stages', () => {
  const chapter = chapters[0].id;
  const row = { chapter, route: getMission(chapter).routeId, difficulty: 'standard' };
  const draft = (stages) => validateOperation({ version: 1, stages });
  assert.deepEqual(draft([{ ...row, irrelevant: 123 }]).stages, [row]);
  assert.throws(() => draft([{ ...row, route: 'unavailable' }]));
  assert.throws(() => draft([{ ...row, chapter: 'missing' }]));
  assert.throws(() => draft(Array(13).fill(row)));
});
