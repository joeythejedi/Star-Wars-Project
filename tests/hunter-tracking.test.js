import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createReinforcementAbilities } from '../src/characters/abilities/clone-wars-reinforcement-abilities.js';
import { createHunterTracking, inSearchCone } from '../src/modes/trails/hunter-tracking.js';
import { abilityTargetInReach } from '../src/modes/kaiju/kaiju-hero-abilities.js';

test('ambush knife contacts after wind-up, pauses with F, rechecks cover/reach and caps boss rear hits', () => {
  for (const [rear, boss, damage] of [
    [false, false, 80],
    [true, false, 150],
    [true, true, 80],
  ]) {
    const p = new THREE.Vector3(),
      target = { root: new THREE.Group(), hp: 300, objectiveBoss: boss };
    target.root.position.z = -2.5;
    target.root.rotation.y = rear ? 0 : Math.PI;
    let cover = false;
    const a = createReinforcementAbilities({
      actor: () => ({ root: { position: p } }),
      enemies: () => [target],
      yaw: () => 0,
      clear: () => !cover,
      damage: (e, n) => (e.hp -= n),
      notice() {},
      pulse() {},
    });
    assert(a.activate('hunter'));
    assert.equal(target.hp, 300);
    a.update(1, true, false);
    assert.equal(target.hp, 300);
    assert.equal(a.presentation().remaining, 0.55);
    a.update(0.21, false, false);
    assert.equal(target.hp, 300);
    a.update(0.02, false, false);
    assert.equal(target.hp, 300 - damage);
    a.update(1, false, false);
    assert.equal(a.presentation(), null);
    target.hp = 300;
    a.activate('hunter');
    cover = true;
    a.update(0.3, false, false);
    assert.equal(target.hp, 300);
    cover = false;
    a.activate('hunter');
    target.root.position.z = -8;
    a.update(0.3, false, false);
    assert.equal(target.hp, 300);
    a.reset();
    assert.equal(a.presentation(), null);
  }
  const s = { player: { x: 0, y: 0, z: 0, yaw: 0 } },
    a = { kind: 'knife' };
  assert(abilityTargetInReach(s, a, { x: 0, y: 1, z: 2 }));
  assert(
    !abilityTargetInReach(s, a, { x: 0, y: 12, z: 2, radius: 5 }),
    'no remote hit on a high giant weak point'
  );
  assert(!abilityTargetInReach(s, a, { x: 0, y: 1, z: -2 }));
});
test('sentry vision respects facing, cover and height; tracking pauses, alerts on noise and restores without respawning', () => {
  const p = new THREE.Vector3(0, 0, 20),
    scene = new THREE.Scene(),
    enemies = [];
  const relays = [-20, 0, 20].map((x) => ({
    group: { position: new THREE.Vector3(x, 0, -20) },
    active: true,
  }));
  let blocked = false,
    spawns = 0;
  const api = {
    player: () => p,
    enemies: () => enemies,
    spawn(x, z) {
      spawns++;
      const e = { variant: 'trail-commando', root: new THREE.Group(), hp: 105, maxHp: 105 };
      e.root.position.set(x, 0, z);
      enemies.push(e);
      return e;
    },
    safe: () => true,
    direction: (a, b) => b.clone().sub(a).normalize(),
    clear: () => !blocked,
    notice() {},
  };
  const t = createHunterTracking(scene, relays, 'story-hunter-1', api);
  t.reset();
  assert.equal(spawns, 6);
  assert(t.watching(enemies[0]));
  const e = enemies[0];
  p.copy(e.root.position).add(new THREE.Vector3(0, 0, 6));
  blocked = true;
  t.update(0.01);
  assert(!e.trailAlerted);
  blocked = false;
  t.update(0);
  assert(!e.trailAlerted);
  t.update(0.01);
  assert(e.trailAlerted);
  assert(!t.watching(e));
  p.z = 30;
  t.noise(enemies[4].root.position);
  assert(enemies[4].trailAlerted);
  enemies[1].dead = true;
  t.restored();
  assert.equal(spawns, 6);
  assert(!t.watching(enemies[1]));
  t.dispose();
  assert.equal(scene.children.length, 0);
  assert(!inSearchCone(new THREE.Vector3(), 0, new THREE.Vector3(0, 0, 6), () => true));
  assert(inSearchCone(new THREE.Vector3(), 0, new THREE.Vector3(0, 0, -6), () => true));
  assert(!inSearchCone(new THREE.Vector3(), 0, new THREE.Vector3(0, 8, -6), () => true));
});

test('Kaiju knife keeps its short reach and single-target contact against adjacent minions', async () => {
  const { createKaiju, beginKaiju, stepKaiju } = await import('../src/modes/kaiju/kaiju-simulation.js');
  const s = createKaiju({
    beast: 'gorog',
    blaster: 'hunter',
    saber: 'mace',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = s.supportTimer = s.broodClock = 999;
  Object.assign(s.player, { x: 0, y: 0, z: 22, yaw: Math.PI });
  s.minions = [0, 1].map((i) => ({
    id: 'knife-' + i,
    x: i * 0.5,
    y: 1,
    z: 20,
    hp: 300,
    warning: 0,
    cooldown: 999,
    windup: 0,
    radius: 0.5,
  }));
  stepKaiju(s, { ability: true }, 0.01);
  for (let i = 0; i < 10; i++) stepKaiju(s, {}, 0.05);
  assert.equal(s.minions.filter((m) => m.hp < 300).length, 1);
  assert.equal(s.minions.filter((m) => m.hp === 300).length, 1);
});
