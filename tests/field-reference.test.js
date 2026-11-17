import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceEntries } from '../src/ui/field-reference-content.js';
import { referenceDetails, referenceMatches, arenaPlan } from '../src/ui/field-reference-rules.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { arenaMaps } from '../src/modes/arena/arena-content.js';

test('reference additions have stable unique IDs and ten complete entries per published batch', () => {
  const ids = new Set();
  const last = Math.max(...referenceEntries.map((e) => e.batch));
  for (let b = 10; b <= last; b++)
    assert.equal(referenceEntries.filter((e) => e.batch === b).length, 10);
  for (const entry of referenceEntries) {
    assert(!ids.has(entry.id));
    ids.add(entry.id);
    const details = referenceDetails(entry);
    assert(details?.name);
    assert(details.lines.length);
    assert(details.lines.every((line) => typeof line === 'string' && line.length > 5));
    if (['heroes', 'enemies', 'basics'].includes(entry.category)) assert(entry.tip.length > 85);
  }
});
test('reference search combines words and categories without changing the catalogue', () => {
  const before = JSON.stringify(referenceEntries);
  assert.equal(referenceMatches(referenceEntries, 'heroes', 'Mace Shatterpoint').length, 1);
  assert.equal(referenceMatches(referenceEntries, 'maps', 'Mace').length, 0);
  assert.equal(
    referenceMatches(referenceEntries, '', 'a phrase that cannot be a tactic').length,
    0
  );
  assert.equal(
    referenceMatches(referenceEntries, 'heroes', '  MACE   shatterpoint ')[0].entry.subject,
    'mace'
  );
  assert.equal(JSON.stringify(referenceEntries), before);
});
test('published arena plans show canonical supported floor, cover and arrival', () => {
  for (const entry of referenceEntries.filter((e) => e.category === 'maps')) {
    assert(arenaMaps.some(([id]) => id === entry.subject));
    const p = arenaPlan(entry.subject);
    assert(p.floor.startsWith('M'));
    assert(p.cover.every((c) => c.slice(0, 4).every(Number.isFinite)));
    assert(p.spawn.every(Number.isFinite));
    assert(!p.floor.includes('NaN'));
  }
});
test('each published Kaiju reference includes every current phase instruction', () => {
  for (const entry of referenceEntries.filter((e) => e.category === 'kaiju')) {
    const k = kaijus.find((k) => k.id === entry.subject);
    const d = referenceDetails(entry);
    assert(k.phases.length >= 3);
    for (const phase of k.phases)
      assert(d.lines.some((line) => line.includes(phase.name) && line.includes(phase.instruction)));
    assert(d.lines[0].includes('Arena'));
  }
});

test('arena diagrams preserve real chasms and lava gaps instead of filling their bounding rectangle', () => {
  const ice = arenaPlan('arena-ilum-caves'),
    lava = arenaPlan('arena-mustafar-river');
  assert(!ice.floor.includes('M0 -6h'));
  assert(ice.floor.includes('M-30 -6h'));
  assert(!lava.floor.includes('M0 8h'));
  assert(lava.floor.includes('M0 -6h'));
});

// Complete coverage is checked when the last scheduled group is published.
if (Math.max(...referenceEntries.map((e) => e.batch)) === 30) {
  test('the completed field reference covers every playable hero, Arena floor and Kaiju', async () => {
    const { heroes } = await import('../src/characters/definitions/hero-catalog.js');
    const subjects = (category) =>
      referenceEntries
        .filter((e) => e.category === category)
        .map((e) => e.subject)
        .sort();
    assert.deepEqual(subjects('heroes'), Object.keys(heroes).sort());
    assert.deepEqual(subjects('maps'), arenaMaps.map(([id]) => id).sort());
    assert.deepEqual(subjects('kaiju'), kaijus.map((k) => k.id).sort());
    assert.equal(subjects('enemies').length, 70);
    assert.equal(referenceEntries.filter((e) => e.category === 'basics').length, 4);
    assert.equal(referenceEntries.length, 210);
  });
}
