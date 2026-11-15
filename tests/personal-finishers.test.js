import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { heroFinisherSets } from '../src/combat/blade-finisher-content.js';
import { createBladeDuel, stepBladeDuel, publicBladeDuel } from '../src/combat/blade-duel-rules.js';

test('every character has three named, distinct personal finishers with finite complete poses', () => {
  assert.deepEqual(Object.keys(heroFinisherSets).sort(), Object.keys(heroes).sort());
  const movements = new Set(),
    names = new Set();
  for (const [hero, set] of Object.entries(heroFinisherSets)) {
    assert.equal(set.length, 3, hero);
    for (const p of set) {
      assert(p.name.length > 5 && !names.has(p.name), hero + ' name');
      names.add(p.name);
      assert(p.lift >= 0 && p.lift < 1.5);
      assert.equal(p.poses.length, 3);
      for (const v of p.poses) assert(v.length === 9 && v.every(Number.isFinite));
      const shape = JSON.stringify([p.vault, p.lift, p.turn, p.poses]);
      assert(!movements.has(shape), hero + ' duplicate movement');
      movements.add(shape);
    }
  }
  assert.equal(movements.size, 189);
});
test('authority selects all three variants across wins, publishes the choice once and keeps it fixed through pause/render snapshots', () => {
  const seen = new Set();
  for (let i = 1; i <= 120; i++) {
    const d = createBladeDuel({
      kind: 'clash',
      fighters: [
        { id: 'a', hero: 'marr' },
        { id: 'b', hero: 'obiwan' },
      ],
      random: () => i / 121,
    });
    d.phase = 'clash';
    d.phaseTime = 5;
    d.clicks = [10, 0];
    stepBladeDuel(d, 0.05);
    assert.equal(d.phase, 'finish');
    assert.equal(d.winner, 0);
    assert([0, 1, 2].includes(d.finisherVariant));
    seen.add(d.finisherVariant);
    const variant = d.finisherVariant;
    for (let n = 0; n < 5; n++) {
      stepBladeDuel(d, 0);
      assert.equal(publicBladeDuel(d).finisherVariant, variant);
    }
    const copy = JSON.parse(JSON.stringify(publicBladeDuel(d)));
    assert.equal(copy.finisherVariant, variant);
    assert(!('_seed' in copy));
  }
  assert.equal(seen.size, 3);
});
