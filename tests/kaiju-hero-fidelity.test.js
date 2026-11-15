import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { isSaberHero } from '../src/modes/boss-battle/boss-battle-rules.js';
import { kaijuAbility, heroAbilitySpecs } from '../src/modes/kaiju/kaiju-abilities.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentPhase,
  currentHero,
  weakPoint,
  stationReady,
  kaijuTargetColor,
  nextKaijuObjective,
  hitKaijuTarget,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { createHeroAbilityVisuals } from '../src/characters/effects/hero-ability-visuals.js';
import { drawKaijuAttack } from '../src/modes/kaiju/kaiju-attack-effects.js';
import { kaijuAttackReadout } from '../src/modes/kaiju/kaiju-threats.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < n; i++) stepKaiju(s, input, 0.05);
};
function ready(id = 'anakin', exposed = true) {
  const role = isSaberHero(id) ? 'saber' : 'blaster';
  const s = createKaiju({
    beast: 'gorog',
    saber: role === 'saber' ? id : 'anakin',
    blaster: role === 'blaster' ? id : 'rex',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.phase = s.beast.phases.findIndex((p) => p.role === role);
  s.targets = [];
  s.transition = 0;
  s.nextAttack = 999;
  s.attack = null;
  s.hazards = [];
  s.phaseHp = s.maxPhaseHp = 10000;
  s.completed = exposed ? currentPhase(s).count : 0;
  s.recovery = 99;
  s.recoveryFrom = 'royal-slam';
  s.team[role].hp = 100;
  s.supportTimer = 999;
  const w = weakPoint(s);
  Object.assign(s.player, { x: w.x, z: w.z + 8, yaw: Math.PI, y: 0, vy: 0, jumps: 0 });
  return { s, role };
}
test('all forty heroes retain their own named E, cost and cooldown and cast a matching signature', () => {
  for (const [id, p] of Object.entries(heroes)) {
    const a = kaijuAbility(id),
      { s, role } = ready(id);
    assert.equal(a.name, p.ability, id);
    assert.equal(a.cost, p.cost, id);
    assert.equal(a.cooldown, p.cooldown, id);
    assert(heroAbilitySpecs[id], id);
    if (id === 'commandos') s.commandos[0] = 0;
    stepKaiju(s, { ability: true }, 0.05);
    assert.equal(s.team[role].cooldown, p.cooldown, id);
    assert.equal(
      s.team[role].energy,
      100 -
        p.cost +
        (heroAbilitySpecs[id].kind === 'focus' ? heroAbilitySpecs[id].energy * 0.05 : 0),
      id
    );
    assert.equal(s.abilityVisual.hero, id);
    assert(s.heroAbility, id);
  }
});
test('personal abilities preserve armour gates, F locks and cooldowns across the entire roster', () => {
  for (const id of Object.keys(heroes)) {
    const { s, role } = ready(id, false),
      hp = s.phaseHp;
    stepKaiju(s, { ability: true }, 0.05);
    advance(s, 50);
    assert.equal(s.phaseHp, hp, id + ' armour');
    const locked = ready(id);
    const snapshot = { energy: locked.s.team[locked.role].energy, hp: locked.s.phaseHp };
    stepKaiju(locked.s, { ability: true, interact: true }, 0.05);
    assert.equal(locked.s.team[locked.role].energy, snapshot.energy, id);
    assert.equal(locked.s.phaseHp, snapshot.hp, id);
    assert(!locked.s.heroAbility);
  }
});
test('Force users double jump normally, shooters retain one jump and floating boosts retain their second jump', () => {
  for (const id of [
    'anakin',
    'ahsoka',
    'yoda',
    'vader',
    'sidious',
    'plagueis',
    'vizsla',
    'rex',
    'jango',
  ]) {
    const { s } = ready(id);
    stepKaiju(s, { jump: true }, 0.05);
    advance(s, 2);
    stepKaiju(s, { jump: true }, 0.05);
    const two = heroes[id].force || ['vader', 'sidious', 'plagueis', 'vizsla'].includes(id);
    assert.equal(s.player.jumps, two ? 2 : 1, id);
    if (['vader', 'sidious', 'plagueis', 'vizsla'].includes(id))
      assert(s.player.flipElapsed == null);
    else if (two) assert(s.player.flipElapsed > 0, id);
  }
});
test('healing, defence, rocket flight, weapon swap and delayed explosives have distinct actual behaviour', () => {
  let q = ready('yoda');
  stepKaiju(q.s, { ability: true }, 0.05);
  assert.equal(q.s.team[q.role].hp, 136);
  q = ready('grievous');
  stepKaiju(q.s, { ability: true }, 0.05);
  const hp = q.s.team.saber.hp;
  q.s.player.invulnerable = 0;
  q.s.hazards = [
    {
      shape: 'circle',
      id: 98,
      x: q.s.player.x,
      z: q.s.player.z,
      age: 0,
      warning: 0,
      duration: 1,
      radius: 2,
      damage: 50,
    },
  ];
  stepKaiju(q.s, {}, 0.05);
  assert(q.s.team.saber.hp < hp && q.s.team.saber.hp > hp - 15);
  q = ready('jango');
  stepKaiju(q.s, { ability: true, jump: true }, 0.05);
  advance(q.s, 10, { jump: true });
  assert(q.s.player.y > 2);
  q = ready('vizsla');
  stepKaiju(q.s, { ability: true }, 0.05);
  assert(q.s.player.blasterMode);
  q = ready('rex');
  const before = q.s.phaseHp;
  stepKaiju(q.s, { ability: true }, 0.05);
  assert.equal(q.s.phaseHp, before);
  advance(q.s, 18);
  assert(q.s.phaseHp < before);
});
test('Queen gong availability, blue/red markers and actual F progress use the same gate', () => {
  const s = createKaiju({
    beast: 'geonosian-queen',
    saber: 'anakin',
    blaster: 'rex',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.phase = 0;
  s.completed = 0;
  s.recovery = 0;
  s.recoveryFrom = 'royal-screech';
  const t = s.targets.find((t) => !t.done);
  Object.assign(s.player, { x: t.x, z: t.z });
  assert.equal(stationReady(s, t), false);
  assert.equal(kaijuTargetColor(s, t), '#ff5364');
  stepKaiju(s, { interact: true }, 0.05);
  assert.equal(s.interaction, null);
  s.recovery = 5;
  assert(stationReady(s, t));
  assert.equal(kaijuTargetColor(s, t), '#69dfff');
  stepKaiju(s, { interact: true }, 0.05);
  assert(s.interaction?.progress > 0);
});
test('ability presentation is finite and cosmetic, and scream cues match the committed danger bearing/deadline', (t) => {
  const paint = new Proxy(
    {
      createRadialGradient: () => ({ addColorStop() {} }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    },
    { get: (o, k) => o[k] || (() => {}) }
  );
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
  t.after(() => {
    globalThis.document = previousDocument;
  });
  const scene = new THREE.Scene(),
    fx = createHeroAbilityVisuals(scene);
  for (const id of Object.keys(heroes)) {
    const visual = {
      hero: id,
      origin: { x: 0, y: 0, z: 0 },
      target: { x: 2, y: 1, z: 7 },
      elapsed: 0.5,
      duration: 2,
      radius: 6,
    };
    const before = JSON.stringify(visual);
    fx.update(visual);
    assert.equal(JSON.stringify(visual), before);
    fx.root.traverse((o) =>
      assert(
        [...o.position.toArray(), ...o.scale.toArray(), ...o.quaternion.toArray()].every(
          Number.isFinite
        )
      )
    );
  }
  const { s } = ready('rex');
  const h = {
    shape: 'cone',
    attackName: 'royal-screech',
    x: 0,
    z: 0,
    radius: 31,
    spread: 0.65,
    angle: 0.9,
    warning: 2,
    duration: 0.45,
    age: 1,
  };
  s.hazards = [h];
  const group = new THREE.Group();
  drawKaijuAttack(s, h, group);
  assert(group.getObjectByName('sonic-wavefront'));
  assert(group.getObjectByName('attack-boundary'));
  const read = kaijuAttackReadout(s);
  assert.equal(read.remaining, 1);
  assert.match(read.counter, /SIDEWAYS/);
  assert(!read.active);
  h.age = 2;
  assert(kaijuAttackReadout(s).active);
  fx.dispose();
});

test('delayed hero damage hands off a phase once, then freezes the fresh phase during transition', () => {
  const { s } = ready('rex');
  s.phaseHp = 1;
  stepKaiju(s, { ability: true }, 0.05);
  const old = s.phase;
  advance(s, 18);
  assert.equal(s.phase, old + 1);
  assert(s.transition > 0);
  assert.equal(s.heroAbility, null);
  assert.equal(s.player.x, 0);
  assert.equal(s.player.z, 22);
  assert.equal(s.hazards.length, 0);
});

test('Rancor gate and Gorog winch turn blue only after their specific attack recovery', () => {
  for (const [beast, mechanic, attack] of [
    ['rancor', 'gate', 'charge'],
    ['gorog', 'winch', 'fist'],
  ]) {
    const s = createKaiju({ beast });
    beginKaiju(s);
    s.transition = 0;
    s.phase = s.beast.phases.findIndex((p) => p.mechanic === mechanic);
    const t = { id: 'fixture', done: false, armed: false };
    s.targets = [t];
    s.recovery = 0;
    s.recoveryFrom = attack;
    assert.equal(kaijuTargetColor(s, t), '#ff5364');
    s.recovery = 4;
    s.recoveryFrom = 'unrelated';
    assert.equal(kaijuTargetColor(s, t), '#ff5364');
    s.recoveryFrom = attack;
    assert.equal(kaijuTargetColor(s, t), '#69dfff');
  }
});

test('guidance selects a ready nearest counter, follows ordered/paired rules and switches to the actual weak point', () => {
  const s = createKaiju({ beast: 'geonosian-queen', difficulty: 'training' });
  beginKaiju(s);
  s.transition = 0;
  s.recovery = 10;
  s.recoveryFrom = 'royal-screech';
  const t = s.targets[2];
  Object.assign(s.player, { x: t.x, z: t.z });
  assert.equal(nextKaijuObjective(s).id, t.id);
  t.done = true;
  assert.notEqual(nextKaijuObjective(s).id, t.id);
  s.completed = currentPhase(s).count;
  assert.equal(nextKaijuObjective(s).id, 'weak');
});
