import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentHero,
  activeHealth,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { hasFloatJump, jumpLimit, fallingSpeed } from '../src/characters/runtime/hero-traversal.js';
import { heroAbilitySpecs } from '../src/modes/kaiju/kaiju-abilities.js';
function encounter(id = 'gorog') {
  const s = createKaiju({ beast: id, blaster: 'talzin', saber: 'plo' });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.supportTimer = Infinity;
  s.broodClock = Infinity;
  s.player.invulnerable = 0;
  return s;
}
test('Talzin floats on her second jump and her held secondary deals weak damage, obeying F and shared shot recovery', () => {
  assert(hasFloatJump('talzin'));
  assert.equal(jumpLimit('talzin', false), 2);
  assert.equal(fallingSpeed('talzin', -8, 0.05, true), -2.5);
  const s = encounter();
  s.player.x = 0;
  s.player.z = 22;
  s.player.yaw = Math.PI;
  s.minions = [
    { id: 'm', x: 0, z: 16, y: 1, hp: 50, warning: 0, cooldown: 99, windup: 0, radius: 1 },
  ];
  stepKaiju(s, { guard: true }, 0.05);
  assert.equal(s.minions[0].hp, 45);
  assert(s.effects.some((e) => e.type === 'lightning' && e.color === '#67ef8a'));
  const hp = s.minions[0].hp;
  stepKaiju(s, { guard: true }, 0.05);
  assert.equal(s.minions[0].hp, hp);
  s.player.shot = 0;
  stepKaiju(s, { guard: true, interact: true }, 0.05);
  assert.equal(s.minions[0].hp, hp);
});
test('standing deeply inside ground creatures drains a little HP continuously without granting contact invulnerability; melee edge stays safe', () => {
  for (const id of ['gorog', 'krayt', 'rancor']) {
    const s = encounter(id);
    s.player.x = s.boss.x;
    s.player.z = s.boss.z;
    const h = activeHealth(s);
    const before = h.hp;
    for (let i = 0; i < 20; i++) stepKaiju(s, {}, 0.05);
    assert(h.hp < before && h.hp > before - 6, id);
    assert.equal(s.player.invulnerable, 0);
    s.player.x = s.boss.x + s.beast.bodyRadius * 0.95;
    s.player.z = s.boss.z;
    const safe = h.hp;
    for (let i = 0; i < 10; i++) stepKaiju(s, {}, 0.05);
    assert.equal(h.hp, safe, id + ' melee edge');
  }
});
test('Plo has offensive yellow-lightning semantics and Echo has five-second support instead of ion overload', () => {
  assert.equal(heroAbilitySpecs.plo.kind, 'lightning');
  assert.equal(heroAbilitySpecs.plo.range, 18);
  assert.equal(heroAbilitySpecs.echo.kind, 'support');
  assert.equal(heroAbilitySpecs.echo.duration, 5);
});
