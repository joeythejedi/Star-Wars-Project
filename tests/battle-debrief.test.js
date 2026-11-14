import test from 'node:test';
import assert from 'node:assert/strict';
import { renderBattleDebrief } from '../src/ui/battle-debrief.js';

function element(tag) {
  return {
    tag,
    children: [],
    dataset: {},
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren() {
      this.children = [];
    },
  };
}

test('mission report shows named squad conditions without changing the roster', () => {
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: element };
  const squad = [
    { name: 'Rook' },
    { name: 'Medic', down: true },
    { name: 'Heavy', dead: true, down: true },
  ];
  const original = JSON.stringify(squad);
  try {
    const root = element('div');
    renderBattleDebrief(root, {
      stats: { shots: 4, blasterHits: 2, parries: 0, damageTaken: 10 },
      elapsed: 90,
      kills: 2,
      hp: 80,
      maxHp: 100,
      objectives: 1,
      won: true,
      squad,
    });
    const heading = root.children.find((child) => child.tag === 'h4');
    const list = root.children.find((child) => child.className === 'debrief-squad');
    assert.match(heading.textContent, /1 ready, 1 down, 1 lost/);
    assert.deepEqual(list.children.map((child) => child.dataset.status), [
      'ready',
      'down',
      'lost',
    ]);
    assert.match(list.children[2].textContent, /Lost in action/);
    assert.equal(JSON.stringify(squad), original);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
