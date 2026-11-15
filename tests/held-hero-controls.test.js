import test from 'node:test';
import assert from 'node:assert/strict';
import { jetpackFlight } from '../src/characters/runtime/jetpack-flight.js';
import { createLightningStream } from '../src/combat/lightning-stream.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  createOnlineMatch,
  onlineInput,
  stepOnlineMatch,
  clearOnlineInputs,
} from '../src/modes/online/online-simulation.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentHero,
} from '../src/modes/kaiju/kaiju-simulation.js';
test('jetpack holds thrust, respects height/fuel, and requires release after exhaustion', () => {
  let p = { hero: 'jango', held: true, boosted: false, velocity: 0, height: 0, energy: 100 };
  for (let i = 0; i < 40; i++) {
    const r = jetpackFlight(p, 0.05);
    p = { ...p, ...r, height: p.height + r.velocity * 0.05 };
  }
  assert.ok(p.height > 8);
  assert.ok(p.energy < 75);
  assert.equal(jetpackFlight({ ...p, energy: 0 }, 0.05).exhausted, true);
  assert.equal(jetpackFlight({ ...p, energy: 50, exhausted: true }, 0.05).jetting, false);
  assert.equal(jetpackFlight({ ...p, held: false, exhausted: true }, 0.05).exhausted, false);
  assert.ok(jetpackFlight({ ...p, height: 15 }, 0.05).velocity <= 0);
  assert.equal(jetpackFlight({ ...p, hero: 'rex' }, 0.05), null);
});
test('online held Space flies without repeated jump counters, F stops thrust and stale input releases it', () => {
  const s = createOnlineMatch({ mode: 'duel', map: 'geonosis' }, [
    { id: 'a', name: 'A', hero: 'jango' },
    { id: 'b', name: 'B', hero: 'rex' },
  ]);
  s.stage = 'combat';
  const p = s.players[0];
  const input = (seq, extra = {}) => ({
    seq,
    x: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    jumpHeld: true,
    ...extra,
  });
  for (let i = 0; i < 40; i++) {
    onlineInput(s, 'a', input(i));
    stepOnlineMatch(s, 0.05);
  }
  assert.ok(p.y > 8);
  assert.equal(p.input.jump, 0);
  assert.ok(p.jetting);
  const before = p.y;
  for (let i = 40; i < 80; i++) {
    onlineInput(s, 'a', input(i, { revive: true }));
    stepOnlineMatch(s, 0.05);
  }
  assert.ok(p.y < before);
  assert.equal(p.jetting, false);
  clearOnlineInputs(s);
  for (let i = 0; i < 30; i++) stepOnlineMatch(s, 0.05);
  assert.equal(p.jetting, false);
});
test('Kaiju held jump stays airborne without additional jump edges and releases safely', () => {
  const s = createKaiju({
    beast: 'gorog',
    blaster: 'jango',
    saber: 'anakin',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.attack = null;
  s.hazards = [];
  assert.equal(currentHero(s), 'jango');
  for (let i = 0; i < 40; i++) stepKaiju(s, { jump: true }, 0.05);
  assert.ok(s.player.y > 8);
  assert.equal(s.player.jetting, true);
  for (let i = 0; i < 80; i++) stepKaiju(s, { jump: false }, 0.05);
  assert.equal(s.player.jetting, false);
  assert.equal(s.player.y, 0);
});
test('continuous lightning reuses one finite geometry, connects endpoints, releases and disposes', () => {
  const scene = new THREE.Scene(),
    s = createLightningStream(scene),
    geometry = s.root.geometry,
    buffer = geometry.attributes.position.array,
    from = { x: 1, y: 2, z: 3 },
    to = { x: 10, y: 5, z: 22 };
  for (let i = 0; i < 120; i++) {
    s.update(true, from, to, i / 60);
    assert.equal(s.root.visible, true);
    assert.equal(s.root.geometry, geometry);
    assert.equal(geometry.attributes.position.array, buffer);
    assert.ok([...buffer].every(Number.isFinite));
  }
  assert.ok(Math.abs(buffer.at(-1) - to.z) < 1e-5);
  s.update(false);
  assert.equal(s.root.visible, false);
  s.dispose();
  assert.equal(scene.children.length, 0);
});
