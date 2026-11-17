import test from 'node:test';
import assert from 'node:assert/strict';
import { journalMatches } from '../src/ui/field-journal.js';
const entries = [
  {
    id: 'one',
    title: 'Storm lamp',
    planet: 'kamino',
    text: 'The nursery keeper records a quiet night.',
  },
  { id: 'two', title: 'Water route', planet: 'ryloth', text: 'The old canal remains shaded.' },
  {
    id: 'three',
    title: 'Repair tools',
    planet: 'kamino',
    text: 'A technician leaves a spare coupling.',
  },
];
test('journal reads unique collected records newest first and never leaks uncollected stories', () => {
  assert.deepEqual(
    journalMatches(entries, ['one', 'unknown', 'two', 'one']).map((e) => e.id),
    ['two', 'one']
  );
  assert.deepEqual(journalMatches(entries, []), []);
});
test('journal searches title, actual location name and story text while grouping by location', () => {
  const known = ['one', 'two', 'three'],
    names = { kamino: 'Kamino archive', ryloth: 'Ryloth canals' };
  assert.deepEqual(
    journalMatches(entries, known, 'NURSERY').map((e) => e.id),
    ['one']
  );
  assert.equal(journalMatches(entries, known, 'archive', 'recent', names).length, 2);
  assert.deepEqual(
    journalMatches(entries, known, '', 'location', names).map((e) => e.id),
    ['three', 'one', 'two']
  );
  assert.deepEqual(journalMatches(entries, known, 'absent'), []);
});
test('browsing journal order and filters leaves definitions and collected order untouched', () => {
  const known = ['one', 'two', 'three'],
    before = JSON.stringify({ entries, known });
  journalMatches(entries, known, '', 'location');
  assert.equal(JSON.stringify({ entries, known }), before);
});
