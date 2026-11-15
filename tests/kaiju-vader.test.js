import test from 'node:test';
import assert from 'node:assert/strict';
import { vaderProfile } from '../src/characters/definitions/vader-content.js';
import { kaijuAbility } from '../src/modes/kaiju/kaiju-abilities.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  weakPoint,
  setKaijuPaused,
} from '../src/modes/kaiju/kaiju-simulation.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < Math.ceil(n / 0.05); i++) stepKaiju(s, input, 0.05);
};
function ready(exposed = true) {
  const s = createKaiju({ beast: 'gundark', saber: 'vader', difficulty: 'training' });
  beginKaiju(s);
  advance(s, 3);
  if (exposed) {
    s.targets.forEach((t) => (t.done = true));
    s.completed = s.targets.length;
    s.recovery = 10;
    s.nextAttack = 12;
    s.attack = null;
  }
  const target = weakPoint(s);
  s.player.x = target.x;
  s.player.z = target.z + 8;
  s.player.yaw = Math.PI;
  s.player.invulnerable = 0;
  s.supportTimer = 10;
  return s;
}
test('Vader uses his named Force Choke with the story profile cost/cooldown instead of generic protection', () => {
  const ability = kaijuAbility('vader', 'saber');
  assert.equal(ability.name, vaderProfile.ability);
  assert.equal(ability.cost, 45);
  assert.equal(ability.cooldown, 16);
  assert.equal(kaijuAbility('anakin', 'saber').id, 'anakin');
  assert.equal(kaijuAbility('rex', 'blaster').id, 'rex');
});
test('Force Choke damages an exposed giant once, keeps it grounded and cannot be spammed', () => {
  const s = ready(),
    hp = s.phaseHp,
    boss = { ...s.boss };
  stepKaiju(s, { ability: true }, 0.05);
  assert.equal(s.phaseHp, hp - 100);
  assert.equal(s.team.saber.energy, 55);
  assert.equal(s.team.saber.cooldown, 16);
  assert.equal(s.player.invulnerable, 0);
  assert.deepEqual(s.boss, boss);
  assert.ok(s.effects.some((e) => e.type === 'choke' && e.life === 3));
  const after = s.phaseHp;
  advance(s, 0.5, { ability: true });
  assert.equal(s.phaseHp, after);
  assert.ok(s.team.saber.cooldown > 15);
});
test('armour counters, range, facing, F and pause cannot be bypassed by choking', () => {
  for (const mode of ['armour', 'range', 'facing', 'interact', 'paused', 'energy']) {
    const s = ready(mode !== 'armour');
    if (mode === 'range') s.player.z += 22;
    if (mode === 'facing') s.player.yaw = 0;
    if (mode === 'energy') s.team.saber.energy = 30;
    if (mode === 'paused') setKaijuPaused(s, true);
    const hp = s.phaseHp,
      energy = s.team.saber.energy;
    stepKaiju(s, { ability: true, interact: mode === 'interact' }, 0.05);
    assert.equal(s.phaseHp, hp, mode);
    assert.equal(s.team.saber.cooldown, 0, mode);
    assert.ok(s.team.saber.energy >= energy, mode);
    assert.ok(!s.effects.some((e) => e.type === 'choke'), mode);
  }
});
test('choke duration and cooldown freeze with the encounter and expire normally after resuming', () => {
  const s = ready();
  stepKaiju(s, { ability: true }, 0.05);
  setKaijuPaused(s, true);
  const snapshot = structuredClone(s);
  advance(s, 2);
  assert.deepEqual(s, snapshot);
  setKaijuPaused(s, false);
  advance(s, 3.1);
  assert.ok(!s.effects.some((e) => e.type === 'choke'));
  assert.ok(s.team.saber.cooldown < 13 && s.team.saber.cooldown > 12);
});
