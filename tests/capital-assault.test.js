import test from 'node:test';
import assert from 'node:assert/strict';
import { createOnlineMatch, stepOnlineMatch } from '../src/modes/online/online-simulation.js';
import {
  capitalAssault,
  capitalCore,
  insideCapital,
  capitalWallBoxes,
  advanceCapital,
} from '../src/modes/starfighter/capital-assault-rules.js';
const make = () => {
  const s = createOnlineMatch({ mode: 'starfighter' }, [
    { id: 'a', hero: 'rex' },
    { id: 'b', hero: 'maul' },
  ]);
  s.stage = 'combat';
  return s;
};
const step = (s, n) => {
  for (let i = 0; i < n; i++) stepOnlineMatch(s, 0.05);
};
function shot(s, t, damage, interior = null) {
  s.bolts.push({
    id: ++s.entityId,
    owner: 'a',
    x: t.x,
    y: t.y,
    z: t.z,
    dx: 0,
    dy: 0,
    dz: 0,
    speed: 0,
    damage,
    life: 1,
    kind: 'laser',
    interior,
  });
}
test('shield break never overflows into hull and opens an actual doorway after its opening timer', () => {
  const s = make(),
    c = s.capitals[1];
  shot(s, c, 9999);
  step(s, 1);
  assert.equal(c.hp, capitalAssault.hull);
  assert.equal(c.phase, 'opening');
  assert.equal(capitalWallBoxes(c).length, 9);
  step(s, 50);
  assert.equal(c.phase, 'exposed');
  assert.equal(capitalWallBoxes(c).length, 8);
});
test('outside fire cannot damage an exposed core; shots launched inside can, up to each window budget', () => {
  const s = make(),
    c = s.capitals[1];
  c.phase = 'exposed';
  c.phaseTime = 28;
  c.shield = 0;
  const core = capitalCore(c);
  shot(s, core, 1000);
  step(s, 1);
  assert.equal(c.hp, capitalAssault.hull);
  Object.assign(s.players[0], { x: 0, y: 0, z: core.z + 12 });
  shot(s, core, 1000, c.id);
  step(s, 1);
  assert.equal(c.phase, 'evacuate');
  assert.equal(c.hp, capitalAssault.hull * (1 - capitalAssault.windowFraction));
});
test('sealing kills trapped fighters even through spawn protection, but safely clears the chamber and preserves hull progress', () => {
  const s = make(),
    c = s.capitals[1],
    p = s.players[0];
  c.phase = 'evacuate';
  c.phaseTime = 0.05;
  c.shield = 0;
  c.hp = 1700;
  Object.assign(p, { x: 0, y: 0, z: c.z, invulnerable: 999 });
  assert(insideCapital(c, p));
  step(s, 1);
  assert(p.dead);
  assert.equal(p.respawn, 9.95);
  assert.equal(c.phase, 'shield');
  assert.equal(c.shield, c.maxShield);
  assert.equal(c.hp, 1700);
  step(s, 199);
  assert(!p.dead);
  assert(!insideCapital(c, p));
});
test('phase clocks advance once with supplied simulation time and remain inert without a step', () => {
  const c = { phase: 'exposed', phaseTime: 1, dead: false };
  advanceCapital(c, 0.25);
  assert.equal(c.phaseTime, 0.75);
  advanceCapital(c, 0.75);
  assert.equal(c.phase, 'evacuate');
  assert.equal(c.phaseTime, capitalAssault.evacuation);
});

test('braking keeps a turning fighter inside the hangar instead of interpreting reverse as boost while heading catches up', () => {
  const s = make(),
    p = s.players[0],
    c = s.capitals[1];
  Object.assign(c, { phase: 'exposed', phaseTime: 28, shield: 0 });
  Object.assign(p, { x: 0, y: 0, z: c.z + 60, yaw: 0, pitch: 0 });
  for (let i = 0; i < 80; i++) {
    p.input = { seq: i, x: 0, z: -1, yaw: Math.PI, pitch: 0 };
    p.lastInput = s.time;
    stepOnlineMatch(s, 0.05);
  }
  assert(!p.dead);
  assert.equal(p.hp, p.maxHp);
  assert(insideCapital(c, p));
  assert(Math.abs(p.x) < 10);
  for (let i = 0; i < 200 && insideCapital(c, p); i++) {
    p.input = { seq: 80 + i, x: 0, z: 1, yaw: Math.PI, pitch: 0 };
    p.lastInput = s.time;
    stepOnlineMatch(s, 0.05);
  }
  assert(!insideCapital(c, p));
  assert(!p.dead);
});

test('a shallow scrape slides along the hangar wall rather than pinning the pilot away from the exit', () => {
  const s = make(),
    p = s.players[0],
    c = s.capitals[1];
  Object.assign(c, { phase: 'exposed', phaseTime: 28, shield: 0 });
  Object.assign(p, { x: -17.9999, y: 0, z: c.z + 60, yaw: Math.PI - 0.0024, pitch: 0 });
  for (let i = 0; i < 100 && insideCapital(c, p); i++) {
    p.input = { seq: i, x: -Math.sin(p.yaw), z: -Math.cos(p.yaw), yaw: p.yaw, pitch: 0 };
    p.lastInput = s.time;
    stepOnlineMatch(s, 0.05);
  }
  assert(!p.dead);
  assert(!insideCapital(c, p));
  assert(p.x >= -18);
});
