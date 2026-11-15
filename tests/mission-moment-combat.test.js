import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createMissionMoments } from '../src/ui/mission-moments.js';
test('critical enemy health never opens a combat-pausing tactic cinematic', () => {
  const old = globalThis.document,
    nodes = new Map();
  const panel = {
    hidden: true,
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, {});
      return nodes.get(selector);
    },
  };
  globalThis.document = {
    createElement: () => panel,
    body: { append() {}, classList: { add() {}, remove() {} } },
  };
  try {
    const moments = createMissionMoments(new THREE.PerspectiveCamera(), {
      airborne: () => false,
      done() {},
    });
    const state = {
      stage: 'fight',
      title: 'Fight',
      wave: 12,
      relays: 0,
      final: 'pending',
      boss: 'guarded',
      focus: new THREE.Vector3(),
      location: 'Arena',
    };
    moments.observe(state);
    moments.observe({ ...state, boss: 'critical' });
    assert.equal(moments.active, false);
    assert.equal(panel.hidden, true);
  } finally {
    globalThis.document = old;
  }
});
