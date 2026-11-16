import test from 'node:test';
import assert from 'node:assert/strict';
import { expansionInteractionMechanics } from '../src/modes/kaiju/kaiju-expansion.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentPhase,
  currentHero,
  activeHealth,
  hitKaijuTarget,
  fireKaiju,
  vulnerable,
  weakPoint,
  setKaijuPaused,
  kaijuConfig,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { readKaijuRecords, recordKaijuClear, kaijuRecordKey } from '../src/modes/kaiju/kaiju-records.js';
import { isSaberHero } from '../src/modes/boss-battle/boss-battle-rules.js';
import { isKaijuRangedHero as isBlasterHero } from '../src/modes/kaiju/kaiju-abilities.js';
const advance = (s, seconds, input = {}) => {
  for (let i = 0; i < Math.ceil(seconds / 0.05); i++) stepKaiju(s, input, 0.05);
};
const live = (id) => {
  const s = createKaiju({ beast: id, difficulty: 'training' });
  beginKaiju(s);
  advance(s, 3);
  return s;
};
function finishCounter(s) {
  const p = currentPhase(s);
  for (const t of s.targets) {
    if (t.done) continue;
    s.player.invulnerable = 50;
    if (
      ['activate', 'mine', 'detonate', 'gate', 'winch', ...expansionInteractionMechanics].includes(
        p.mechanic
      )
    ) {
      Object.assign(s.player, { x: t.x, z: t.z });
      if (['gate', 'winch'].includes(p.mechanic)) {
        s.recovery = 4;
        s.nextAttack = 6;
        s.attack = null;
        s.recoveryFrom = p.mechanic === 'gate' ? 'charge' : 'fist';
      }
      if (['overload', 'seal'].includes(p.mechanic)) {
        s.attack = null;
        s.recovery = 4;
        s.nextAttack = 6;
        s.recoveryFrom = p.mechanic === 'overload' ? 'tail' : 'roll';
      }
      const opening = {
        drain: 'acid',
        ward: 'roar',
        ground: 'swoop',
        pressure: 'hydrojet',
        beacon: 'sonic-hiss',
        steam: 'mud-fling',
        gantry: 'timber-slam',
        'hive-bell': 'royal-screech',
        'hive-purge': 'egg-volley',
      }[p.mechanic];
      if (opening) {
        s.attack = null;
        s.recovery = 5;
        s.nextAttack = 7;
        s.recoveryFrom = opening;
      }
      if (p.mechanic === 'fumigate')
        s.attack = {
          name: 'spore-roar',
          age: 0,
          duration: 5,
          from: { ...s.boss },
          to: { ...s.player },
        };
      if (p.mechanic === 'vent')
        s.attack = { name: 'pull', age: 0, duration: 5, from: { ...s.boss }, to: { ...s.player } };
      if (p.mechanic === 'hive-purge') s.minions = [];
      if(s.beast.id==='atst'){s.attack=null;s.recovery=5;s.nextAttack=7;s.recoveryFrom='atst-barrage';}
      advance(s, 1.7, { interact: true });
      assert.equal(
        p.mechanic === 'circuit'
          ? t.armed || t.done
          : p.mechanic === 'mine' || p.mechanic === 'detonate'
            ? t.armed
            : t.done,
        true,
        `${s.beast.id}: arm/use ${p.mechanic} ${JSON.stringify({ status: s.status, interaction: s.interaction, recovery: s.recovery, attack: s.attack, time: s.phaseTime, target: t, player: s.player })}`
      );
    }
    if (['lure', 'mine', 'conductor'].includes(p.mechanic)) {
      // Put the hero beyond the prop, let the actual warned attack trace over it, then dodge.
      s.attack = null;
      s.hazards = [];
      s.nextAttack = 0;
      s.recovery = 0;
      s.attackIndex = 0;
      s.boss.x = 0;
      s.boss.z = -7;
      const dx = t.x - s.boss.x,
        dz = t.z - s.boss.z,
        d = Math.hypot(dx, dz);
      s.player.x = t.x + (dx / d) * 2;
      s.player.z = t.z + (dz / d) * 2;
      advance(s, 0.05);
      assert.ok(['charge', 'shield-ram', 'hydrojet', 'lightning'].includes(s.attack.name));
      s.player.x = 0;
      s.player.z = 25;
      advance(s, 3.5);
      assert.equal(t.done, true, `${s.beast.id}: ${p.mechanic} must resolve from a locked attack`);
    } else if (p.mechanic === 'parry') {
      s.attack = null;
      s.hazards = [];
      s.nextAttack = 0;
      s.attackIndex = 0;
      s.recovery = 0;
      Object.assign(s.boss, { x: 0, z: -7 });
      Object.assign(s.player, { x: 0, z: 5, invulnerable: 0, guarding: false });
      advance(s, 0.05);
      const h = s.hazards[0];
      advance(s, h.warning - 0.2);
      advance(s, 0.35, { guard: true });
      assert.equal(t.done, true, 'A fresh, timed guard must count exactly once');
    } else if (
      [
        'web-anchor',
        'carapace',
        'bell',
        'capacitor',
        'tongue-lock',
        'rune',
        'shoot',
        'cut',
        'icicle',
        'horn',
        'reveal',
        'detonate',
        'shatter',
        'tether',
      ].includes(p.mechanic)
    ) {
      if (p.mechanic === 'detonate') {
        s.attack = { name: 'pull', age: 0, duration: 4, from: { ...s.boss }, to: { ...s.player } };
      }
      if (['web-anchor', 'carapace'].includes(p.mechanic))
        s.attack = {
          name: p.mechanic === 'web-anchor' ? 'webcast' : 'molt',
          age: 0,
          duration: 6,
          from: { ...s.boss },
          to: { ...s.player },
        };
      else if (p.mechanic === 'tongue-lock')
        s.attack = {
          name: 'tongue-lash',
          age: 0,
          duration: 5,
          from: { ...s.boss },
          to: { ...s.player },
        };
      else if (p.mechanic !== 'detonate') s.attack = null;
      s.nextAttack = 5;
      if (['icicle', 'reveal'].includes(p.mechanic)) Object.assign(s.boss, { x: t.x, z: t.z - 1 });
      s.recovery = 4;
      if(s.beast.id==='atst')s.recoveryFrom='atst-stomp';
      if (s.beast.id === 'geonosian-queen') s.recoveryFrom = 'royal-slam';
      if (p.mechanic === 'bell') s.recoveryFrom = 'boulder-roar';
      if (p.mechanic === 'capacitor') s.recoveryFrom = 'ion-bloom';
      if (p.mechanic === 'rune') s.recoveryFrom = 'sith-pulse';
      if (p.mechanic === 'shatter') s.recoveryFrom = 'roar';
      if (p.mechanic === 'tether') s.recoveryFrom = 'breach';
      Object.assign(s.player, { x: t.x, z: t.z + 2 });
      // Only real weapon attacks, with cooldown advanced between them, can cut/shoot the prop.
      for (let i = 0; i < 6 && !t.done; i++) {
        s.holdingF = false;
        fireKaiju(s, t.id);
        advance(s, 0.5);
      }
      assert.equal(
        t.done,
        true,
        `${s.beast.id}: ${p.mechanic} target damaged by the correct hero ${JSON.stringify({ hp: t.hp, boss: s.boss, player: s.player, transition: s.transition, status: s.status })}`
      );
    }
  }
  assert.equal(s.completed, p.count, `${s.beast.id} phase ${s.phase + 1} counter complete`);
}
test('twenty-seven distinct encounters have three mechanically authored phases and valid two-role teams', () => {
  assert.equal(kaijus.length, 27);
  assert.equal(new Set(kaijus.map((k) => k.world)).size, 27);
  assert.equal(new Set(kaijus.map((k) => k.phases.map((p) => p.mechanic).join(':'))).size, 27);
  for (const beast of kaijus) {
    assert.ok(beast.phases.length >= 3);
    assert.equal(new Set(beast.phases.map((p) => p.role)).size, 2);
    for (const p of beast.phases) assert.ok(p.instruction && p.attacks.length >= 3 && p.health > 0);
  }
  const c = kaijuConfig({ saber: 'rex', blaster: 'sidious', difficulty: 'fake', beast: 'fake' });
  assert.ok(isSaberHero(c.saber));
  assert.ok(isBlasterHero(c.blaster));
  assert.equal(c.difficulty, 'standard');
  for (const n of [0, 0.5, 0.999]) {
    const c = kaijuConfig({ saber: 'random', blaster: 'random' }, () => n);
    assert.ok(isSaberHero(c.saber));
    assert.ok(isBlasterHero(c.blaster));
  }
});
test('all seventy-eight phases can complete their real environmental counters and reach a settled victory', () => {
  for (const beast of kaijus) {
    const s = live(beast.id);
    for (let phase = 0; phase < 3; phase++) {
      assert.equal(s.phase, phase);
      const expectedHero = s.config[currentPhase(s).role];
      assert.equal(currentHero(s), expectedHero);
      const originalHealth = s.phaseHp;
      assert.equal(hitKaijuTarget(s, 'weak', 120), false);
      assert.equal(s.phaseHp, originalHealth, 'armour cannot skip mechanics');
      finishCounter(s);
      s.recovery = 20;
      const weak = weakPoint(s);
      Object.assign(s.player, { x: weak.x, z: weak.z + 1 });
      for (
        let i = 0;
        i < 100 && s.phase === phase && s.status === 'playing' && !s.finalObjective;
        i++
      ) {
        s.holdingF = false;
        fireKaiju(s, 'weak');
        advance(s, 0.5);
      }
      if (phase < 2) {
        assert.equal(s.phase, phase + 1, `${beast.id} handoff`);
        advance(s, 4.1);
      }
    }
    if (s.finalObjective) {
      assert.equal(
        s.status,
        'playing',
        'weak-point damage alone does not bypass extraction/capture'
      );
      Object.assign(s.player, { x: s.finalObjective.x, z: s.finalObjective.z, y: 0 });
      advance(s, 5.1);
    }
    assert.equal(s.status, 'won', beast.id);
    assert.equal(s.hazards.length, 0);
    const snapshot = structuredClone(s);
    advance(s, 10, { x: 1, ability: true });
    assert.deepEqual(s, snapshot, 'victory cannot keep taking damage or changing progress');
  }
});
test('F locks movement, guard, dodge, attack and technique, while pause freezes every encounter clock', () => {
  const s = live('gorog'),
    p = { ...s.player },
    energy = activeHealth(s).energy;
  advance(s, 0.5, { interact: true, x: 1, guard: true, dodge: true, ability: true, jump: true });
  assert.equal(s.player.x, p.x);
  assert.equal(s.player.z, p.z);
  assert.equal(s.player.guarding, false);
  assert.equal(activeHealth(s).energy, energy);
  assert.equal(fireKaiju(s, s.targets[0].id), false);
  s.team.saber.cooldown = 5;
  s.team.saber.energy = 50;
  advance(s, 0.5, { interact: true });
  assert.ok(
    s.team.saber.cooldown < 5 && s.team.saber.energy > 50,
    'reserve resources recover during combat'
  );
  advance(s, 0.1, { guard: true });
  advance(s, 1, { guard: true, interact: true });
  advance(s, 0.05, { guard: true });
  assert.ok(
    s.player.guardAge > 1,
    'releasing F with guard already held must not create a fresh parry'
  );
  setKaijuPaused(s, true);
  const snapshot = structuredClone(s);
  advance(s, 5, { x: 1 });
  assert.deepEqual(s, snapshot);
  setKaijuPaused(s, false);
  advance(s, 0.2, { x: 1 });
  assert.ok(s.player.x > p.x);
});
test('warnings precede damage, dodge/jump avoid their matching footprints and failure settles once', () => {
  const s = live('gorog');
  s.player.invulnerable = 0;
  s.nextAttack = 0;
  advance(s, 0.05);
  const h = s.hazards[0],
    hp = activeHealth(s).hp;
  advance(s, h.warning - 0.15);
  assert.equal(activeHealth(s).hp, hp);
  advance(s, 0.2, { dodge: true, x: 1 });
  assert.equal(activeHealth(s).hp, hp);
  s.hazards = [
    {
      shape: 'ring',
      x: s.player.x,
      z: s.player.z,
      radius: 4,
      age: 0,
      warning: 0.01,
      duration: 0.4,
      damage: 80,
      jumpable: true,
    },
  ];
  s.player.dodge = 0;
  s.player.invulnerable = 0;
  s.player.y = 2;
  s.player.vy = 4;
  advance(s, 0.2);
  assert.equal(activeHealth(s).hp, hp);
  s.player.y = 0;
  s.player.vy = 0;
  activeHealth(s).hp = 1;
  s.hazards = [
    {
      shape: 'circle',
      x: s.player.x,
      z: s.player.z,
      radius: 5,
      age: 0,
      warning: 0.01,
      duration: 0.4,
      damage: 80,
    },
  ];
  advance(s, 0.1);
  assert.equal(s.status, 'lost');
  const snapshot = structuredClone(s);
  advance(s, 2);
  assert.deepEqual(s, snapshot);
});
test('charges and their weak points remain inside the combat boundary across edge bearings', () => {
  for (const id of ['reek', 'rancor', 'krayt'])
    for (let i = 0; i < 12; i++) {
      const s = live(id);
      s.phase = 1;
      s.nextAttack = 0;
      s.attackIndex = 0;
      const a = (i * Math.PI) / 6;
      s.player.x = Math.sin(a) * (s.beast.radius - 2);
      s.player.z = Math.cos(a) * (s.beast.radius - 2);
      advance(s, 4);
      assert.ok(Math.hypot(s.boss.x, s.boss.z) <= s.beast.radius - s.beast.bodyRadius - 4.9);
      const w = weakPoint(s);
      assert.ok(Math.hypot(w.x, w.z) <= s.beast.radius - 2 + 0.01);
    }
});
test('simulator records are bounded, reject unfinished fights and never write campaign saves', () => {
  const data = new Map([
    ['outer-rim-campaign-v2', 'untouched'],
    ['outer-rim-fleet-v1', 'untouched'],
  ]);
  const storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) },
    s = live('gorog');
  assert.equal(recordKaijuClear(s, storage), false);
  s.status = 'won';
  s.time = 200;
  assert.equal(recordKaijuClear(s, storage), true);
  assert.equal(recordKaijuClear(s, storage), false);
  assert.equal(readKaijuRecords(storage).encounters['gorog:training'].clears, 1);
  assert.equal(data.get('outer-rim-campaign-v2'), 'untouched');
  assert.equal(data.get('outer-rim-fleet-v1'), 'untouched');
  const raw = JSON.parse(data.get(kaijuRecordKey));
  raw.encounters['fake:training'] = { best: 1 };
  raw.encounters['rancor:training'] = { best: null };
  storage.setItem(kaijuRecordKey, JSON.stringify(raw));
  assert.deepEqual(Object.keys(readKaijuRecords(storage).encounters), ['gorog:training']);
});

test('every authored monster attack emits a bounded warning before any impact', () => {
  for (const beast of kaijus)
    for (let phase = 0; phase < beast.phases.length; phase++)
      for (let i = 0; i < beast.phases[phase].attacks.length; i++) {
        const s = live(beast.id);
        for (let j = 0; j < phase; j++) {
          finishCounter(s);
          s.recovery = 20;
          while (s.phase === j) hitKaijuTarget(s, 'weak', 120);
          advance(s, 4.2);
        }
        s.attackIndex = i;
        s.nextAttack = 0;
        s.hazards = [];
        advance(s, 0.05);
        assert.equal(s.attack?.name, beast.phases[phase].attacks[i]);
        assert.ok(
          s.hazards.length > 0,
          `${beast.id}: ${s.attack.name} needs a real attack footprint`
        );
        for (const h of s.hazards) {
          assert.ok(h.warning >= 0.8 && Number.isFinite(h.radius));
          assert.ok(h.age < h.warning);
        }
      }
});

test('the portcullis and prison winches require their specific recovery opening', () => {
  for (const [id, phase, correct, wrong] of [
    ['rancor', 2, 'charge', 'rock'],
    ['gorog', 2, 'fist', 'debris'],
  ]) {
    const s = live(id);
    s.phase = phase;
    // Clear the previous two phases through the production phase initializer.
    s.phase = 0;
    for (let j = 0; j < phase; j++) {
      finishCounter(s);
      s.recovery = 20;
      while (s.phase === j) {
        hitKaijuTarget(s, 'weak', 120);
      }
      advance(s, 4.2);
    }
    const t = s.targets[0];
    Object.assign(s.player, { x: t.x, z: t.z });
    s.recovery = 5;
    s.nextAttack = 8;
    s.recoveryFrom = wrong;
    advance(s, 1.8, { interact: true });
    assert.equal(t.done, false);
    s.recovery = 5;
    s.recoveryFrom = correct;
    advance(s, 1.8, { interact: true });
    assert.equal(t.done, true);
  }
});

test('creature rigs are distinct, articulated, finite and do not accumulate attack roll', async () => {
  const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
  const { buildKaiju, animateKaiju } = await import('../src/modes/kaiju/kaiju-models.js');
  const signatures = new Set();
  for (const beast of kaijus) {
    const scene = new THREE.Scene(),
      rig = buildKaiju(beast, scene),
      s = live(beast.id);
    const bounds = new THREE.Box3().setFromObject(rig.root),
      size = bounds.getSize(new THREE.Vector3());
    assert.ok(size.y >= beast.height * 0.6, `${beast.id} must have a giant silhouette`);
    signatures.add(
      `${rig.arms.length}:${rig.legs.length}:${rig.tails.length}:${size.x.toFixed(1)}:${size.y.toFixed(1)}`
    );
    for (let i = 0; i < 180; i++) {
      stepKaiju(s, {}, 0.05);
      animateKaiju(rig, s, 0.05);
    }
    assert.equal(rig.root.rotation.x, 0);
    assert.equal(rig.root.rotation.z, 0);
    rig.root.traverse((o) => {
      for (const value of [
        ...o.position.toArray(),
        ...o.quaternion.toArray(),
        ...o.scale.toArray(),
      ])
        assert.ok(Number.isFinite(value), beast.id);
    });
    s.status = 'won';
    for (let i = 0; i < 90; i++) animateKaiju(rig, s, 0.05);
    assert.ok(rig.defeatTime >= 4.4);
    const textures = new Set(),
      materials = new Set();
    rig.root.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        materials.add(o.material);
        for (const v of Object.values(o.material)) if (v?.isTexture) textures.add(v);
      }
    });
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
  assert.equal(signatures.size, 27);
});

test('all attached objectives stay reachable after the beast moves to each arena edge', () => {
  for (const beast of kaijus) {
    const s = live(beast.id);
    for (let phase = 0; phase < 3; phase++) {
      const clean = structuredClone(s);
      for (let i = 0; i < 8; i++) {
        Object.assign(s.boss, {
          x: Math.sin((i * Math.PI) / 4) * beast.radius,
          z: Math.cos((i * Math.PI) / 4) * beast.radius,
        });
        s.nextAttack = 20;
        s.recovery = 10;
        stepKaiju(s, {}, 0.05);
        for (const t of s.targets.filter((t) => t.attached))
          assert.ok(
            Math.hypot(t.x, t.z) <= beast.radius - 2,
            `${beast.id} phase${phase + 1}: ${t.name} outside the arena`
          );
      }
      Object.assign(s, clean);
      finishCounter(s);
      s.recovery = 20;
      while (s.status === 'playing' && s.phase === phase && !s.finalObjective)
        hitKaijuTarget(s, 'weak', 120);
      if (phase < 2) advance(s, 4.2);
    }
  }
});

test('rendered charge lanes and bite cones point at the same threatened ground as the simulation', async () => {
  const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
  const { orientKaijuWarning } = await import('../src/modes/kaiju/kaiju-telegraphs.js');
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      end = { x: Math.sin(a) * 30, z: Math.cos(a) * 30 };
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(4, 30));
    orientKaijuWarning(lane, { shape: 'line', x: 0, z: 0, end });
    lane.position.set(end.x / 2, 0, end.z / 2);
    lane.updateMatrixWorld();
    const endpoint = new THREE.Vector3(0, 15, 0).applyMatrix4(lane.matrixWorld);
    assert.ok(
      Math.min(endpoint.length(), endpoint.distanceTo(new THREE.Vector3(end.x, 0, end.z))) < 1e-5,
      'lane must end at a threatened endpoint'
    );
    const cone = new THREE.Mesh(new THREE.CircleGeometry(20, 20, -0.7, 1.4));
    orientKaijuWarning(cone, { shape: 'cone', angle: a });
    cone.updateMatrixWorld();
    const center = new THREE.Vector3(20, 0, 0).applyMatrix4(cone.matrixWorld);
    assert.ok(
      center.distanceTo(new THREE.Vector3(Math.sin(a) * 20, 0, Math.cos(a) * 20)) < 1e-5,
      'cone center must face its actual bite target'
    );
    lane.geometry.dispose();
    cone.geometry.dispose();
    lane.material.dispose();
    cone.material.dispose();
  }
});

test('partial console holds cancel on release and cosmetic impact scars stay bounded', () => {
  const s = live('zillo'),
    t = s.targets[0];
  s.player.x = t.x;
  s.player.z = t.z;
  s.player.invulnerable = 30;
  advance(s, 0.7, { interact: true });
  assert.ok(s.interaction.progress > 0.6 && !t.done);
  advance(s, 0.05);
  assert.equal(s.interaction, null);
  advance(s, 0.9, { interact: true });
  assert.equal(t.done, false, 'a new hold must start from zero');
  advance(s, 0.8, { interact: true });
  assert.equal(t.done, true);
  for (let i = 0; i < 30; i++) {
    s.hazards = [
      {
        id: i + 1000,
        shape: 'circle',
        x: 0,
        z: 0,
        radius: 4,
        age: 0,
        warning: 0.01,
        duration: 0.1,
        damage: 1,
      },
    ];
    advance(s, 0.05);
  }
  assert.equal(s.scars.length, 16);
  assert.equal(new Set(s.scars.map((x) => x.id)).size, 16);
});

test('body armour and locked counters reject damage with visible contact rather than pass-through shots', () => {
  const s = live('gorog'),
    hp = s.phaseHp,
    point = { x: 0, y: 14, z: -7 };
  assert(fireKaiju(s, 'armour', 0, point));
  assert.equal(s.phaseHp, hp);
  assert(s.effects.some((e) => e.type === 'deflect' && e.y === 14));
  assert.match(s.message, /ARMOURED/);
  const bolt = s.effects.find((e) => e.type === 'bolt');
  assert.deepEqual(bolt.to, point);
  s.player.shot = 0;
  const t = s.targets[0];
  s.beast = {
    ...s.beast,
    phases: s.beast.phases.map((p, i) => (i ? p : { ...p, mechanic: 'winch' })),
  };
  const before = t.hp;
  assert(fireKaiju(s, t.id, 0, t));
  assert.equal(t.hp, before);
  assert(s.effects.filter((e) => e.type === 'deflect').length >= 2);
});
