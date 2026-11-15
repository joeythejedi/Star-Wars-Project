import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  activeHealth,
  setKaijuPaused,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { shockwaveRadius, shockwaveCrosses } from '../src/modes/kaiju/kaiju-shockwaves.js';
import { drawKaijuAttack } from '../src/modes/kaiju/kaiju-attack-effects.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
function wave() {
  const s = createKaiju({ beast: 'wampa', difficulty: 'training' });
  s.beast = structuredClone(s.beast);
  s.beast.phases[0].attacks = ['shockwave'];
  beginKaiju(s);
  for (let i = 0; i < 62; i++) stepKaiju(s, {}, 0.05);
  s.transition = 0;
  s.nextAttack = 0;
  stepKaiju(s, {}, 0.05);
  const h = s.hazards.find((h) => h.travellingWave);
  assert(h);
  s.nextAttack = 999;
  s.player.invulnerable = 0;
  s.player.x = h.x;
  s.player.z = h.z + 15;
  return { s, h };
}
test('one continuous wave replaces the three area pulses and visible crest uses its exact radius', () => {
  const { s, h } = wave();
  assert.equal(s.hazards.length, 1);
  for (let i = 0; i <= 120; i++) {
    h.age = h.warning + (h.duration * i) / 120;
    assert(Math.abs(shockwaveRadius(h) - (31 * i) / 120) < 1e-9);
    const group = new THREE.Group();
    const before = JSON.stringify(h);
    drawKaijuAttack(s, h, group);
    assert.equal(JSON.stringify(h), before);
    const crest = group.getObjectByName('shockwave-crest');
    assert(Math.abs(crest.geometry.parameters.radius - Math.max(0.08, shockwaveRadius(h))) < 1e-9);
    assert.equal(crest.geometry.parameters.tubularSegments, 128);
    group.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
  h.age = h.warning + h.duration / 2;
  assert(shockwaveCrosses(h, 15.5, 0.05));
  assert(!shockwaveCrosses(h, 5, 0.05));
  assert(!shockwaveCrosses(h, 25, 0.05));
});
test('grounded damage arrives with the crest, not at the warning deadline or inside the passed wave', () => {
  const { s, h } = wave();
  const hp = activeHealth(s).hp;
  h.age = h.warning - 0.02;
  stepKaiju(s, {}, 0.05);
  assert.equal(activeHealth(s).hp, hp);
  h.age = h.warning + (h.duration * 15) / 31 - 0.05;
  stepKaiju(s, {}, 0.05);
  assert(activeHealth(s).hp < hp);
  const hitHp = activeHealth(s).hp;
  s.player.invulnerable = 0;
  h.age = h.warning + (h.duration * 24) / 31;
  stepKaiju(s, {}, 0.05);
  assert.equal(activeHealth(s).hp, hitHp);
});
test('jumping clears the crest and pause freezes its exact arrival clock', () => {
  const { s, h } = wave();
  const hp = activeHealth(s).hp;
  h.age = h.warning + (h.duration * 15) / 31 - 0.05;
  s.player.y = 2;
  s.player.vy = 0;
  stepKaiju(s, {}, 0.05);
  assert.equal(activeHealth(s).hp, hp);
  const radius = shockwaveRadius(h);
  setKaijuPaused(s, true);
  stepKaiju(s, {}, 0.05);
  assert.equal(shockwaveRadius(h), radius);
});
