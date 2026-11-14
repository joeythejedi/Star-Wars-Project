import test from 'node:test';
import assert from 'node:assert/strict';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import {
  createKaiju,
  beginKaiju,
  fireKaiju,
  currentPhase,
  weakPoint,
} from '../src/modes/kaiju/kaiju-simulation.js';
function ready(beast, blaster = 'rex') {
  const s = createKaiju({ beast, blaster, difficulty: 'training' });
  beginKaiju(s);
  s.phase = s.beast.phases.findIndex((p) => p.role === 'blaster');
  s.transition = 0;
  s.nextAttack = 999;
  return s;
}
test('all Kaiju ranged phases preserve upward and downward free aim instead of firing level', () => {
  for (const beast of kaijus) {
    const s = ready(beast.id);
    for (const y of [45, -12]) {
      s.player.shot = 0;
      s.player.y = 4;
      const point = { x: s.player.x + 8, y, z: s.player.z - 60 };
      assert(fireKaiju(s, null, Math.PI, point), beast.id);
      const effect = s.effects.at(-1);
      assert.deepEqual(effect.to, point);
      assert.equal(effect.y, 5.3);
      assert.equal(s.completed, 0);
      point.y = 999;
      assert.notEqual(effect.to.y, 999, 'shot endpoint is a snapshot');
    }
  }
});
test('elevated target hits, Force effects, legacy calls and action locks retain their rules', () => {
  for (const hero of ['rex', 'plagueis', 'talzin']) {
    const s = ready('gorog', hero);
    const w = weakPoint(s);
    s.completed = currentPhase(s).count;
    s.recovery = 10;
    const hp = s.phaseHp;
    assert(fireKaiju(s, 'weak', Math.PI, { x: 0, y: 99, z: -50 }));
    assert(s.phaseHp < hp);
    assert.deepEqual(s.effects.at(-1).to, { x: w.x, y: w.y, z: w.z });
    assert(!fireKaiju(s, null, 0, { x: 0, y: 10, z: -50 }), 'cooldown');
    s.player.shot = 0;
    s.holdingF = true;
    assert(!fireKaiju(s, null, 0, { x: 0, y: 10, z: -50 }));
    s.holdingF = false;
    s.status = 'paused';
    assert(!fireKaiju(s, null, 0, { x: 0, y: 10, z: -50 }));
    s.status = 'playing';
    assert(fireKaiju(s, null, 0), 'existing callers still fire without a camera endpoint');
    assert(Number.isFinite(s.effects.at(-1).to.y));
  }
});
