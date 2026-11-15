import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createReinforcementAbilities } from '../src/characters/abilities/clone-wars-reinforcement-abilities.js';
import { readGamepad, controllerText } from '../src/input/gamepad-controls.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { createKaiju, beginKaiju, stepKaiju, fireKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
import { hasFloatJump } from '../src/characters/runtime/hero-traversal.js';
const actor = { root: { position: new THREE.Vector3() } };
test('Crosshair ricochet selects three distinct living targets even behind cover or behind the player', () => {
  const enemies = Array.from({ length: 4 }, (_, i) => ({
    root: { position: new THREE.Vector3(i * 4, 0, i % 2 ? -12 : 12) },
    hp: 200,
  }));
  const hits = [];
  const a = createReinforcementAbilities({
    actor: () => actor,
    enemies: () => enemies,
    yaw: () => 0,
    clear: () => false,
    damage: (e, n) => {
      hits.push(e);
      e.hp -= n;
    },
    pulse: () => {},
    notice: () => {},
  });
  assert(a.activate('crosshair'));
  assert.equal(new Set(hits).size, 3);
  assert(enemies.filter((e) => e.hp === 85).length === 3);
  a.update(1, true, false);
  assert.equal(hits.length, 3);
});
test('standard USB controller mapping has a deadzone and PlayStation prompts keep readable meanings', () => {
  const pad = {
    axes: [0.1, -1, 0.5, -0.5],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: [0, 3, 4, 6, 7, 9].includes(i) })),
  };
  const a = readGamepad(pad);
  assert.equal(a.x, 0);
  assert.equal(a.z, -1);
  assert(
    a.lookX > 0 && a.lookY < 0 && a.jump && a.interact && a.ability && a.aim && a.fire && a.pause
  );
  assert.equal(
    controllerText('WASD · E ability · F interact · Space jump · RMB aim · LMB fire · Esc pause'),
    'Left stick · L1 ability · △ interact · × jump · L2 aim · R2 fire · Options pause'
  );
});
test('Kaiju Delta firing depends on living squadmates and E revives them without advancing the phase', () => {
  const s = createKaiju({ beast: 'gorog', blaster: 'commandos', saber: 'mace' });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.supportTimer = Infinity;
  s.broodClock = Infinity;
  s.minions = [
    { id: 'm', x: 0, y: 1, z: 18, hp: 200, warning: 0, cooldown: 99, windup: 0, radius: 1 },
  ];
  s.player.x = 0;
  s.player.z = 22;
  assert(fireKaiju(s, 'm', Math.PI));
  assert(s.minions[0].hp < 172);
  s.commandos = [0, 0, 0];
  s.team.blaster.energy = 100;
  s.team.blaster.cooldown = 0;
  stepKaiju(s, { ability: true }, 0.05);
  assert.deepEqual(s.commandos, [18, 18, 18]);
  assert.equal(s.phase, 0);
});
test('new heroes have concise truthful ability copy and Bo-Katan has jetpack double jump', () => {
  for (const id of ['crosshair', 'commandos', 'durge', 'bokatan']) {
    assert(heroes[id]);
    assert(heroes[id].abilityDescription.length < 150);
    assert(!heroes[id].abilityDescription.includes('%'));
  }
  assert(hasFloatJump('bokatan'));
});
