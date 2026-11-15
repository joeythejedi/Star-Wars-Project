import test from 'node:test';
import assert from 'node:assert/strict';
import { voiceContent } from '../src/audio/voice-content.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { createVoiceDirector } from '../src/audio/voice-director.js';
import { createVoiceObserver } from '../src/audio/voice-observer.js';
import { enemyVoice, residentVoice, createSceneVoices } from '../src/audio/voice-scene.js';
const counts = {
  arrival: 2,
  hurt: 10,
  win: 2,
  fail: 2,
  energy: 2,
  ship: 2,
  kill: 10,
  mission: 15,
  objective: 2,
  attack: 3,
  ability: 2,
};
const advance = (d, seconds, options) => {
  for (let i = 0; i < seconds * 20; i++) d.step(0.05, options);
};
test('all playable heroes have the full requested event pools, with personal dialogue and alien calls', () => {
  assert.equal(Object.keys(heroes).length, 63);
  for (const id of Object.keys(heroes)) {
    assert(voiceContent[id], id);
    for (const [event, count] of Object.entries(counts)) {
      const lines = voiceContent[id].lines[event];
      const extra = [
        'anakin',
        'obiwan',
        'ahsoka',
        'rex',
        'plo',
        'dooku',
        'ventress',
        'maul',
        'vader',
        'padme',
      ].includes(id)
        ? event === 'mission'
          ? 4
          : event === 'objective'
            ? 2
            : 0
        : 0;
      const pack2 =
        event === 'mission' &&
        [
          'mace',
          'kit',
          'shaakti',
          'luminara',
          'aayla',
          'kiadi',
          'cody',
          'echo',
          'bokatan',
          'hondo',
          'bossk',
          'bastila',
        ].includes(id)
          ? 6
          : 0;
      assert.equal(lines.length, count + extra + pack2, `${id} ${event}`);
      assert.equal(new Set(lines).size, count + extra + pack2, `${id} ${event} repeats`);
      assert(lines.every((s) => s.length > 0 && s.length < 150));
    }
    assert(['speech', 'growl', 'alien', 'insect', 'droid'].includes(voiceContent[id].mode));
  }
  for (const id of ['enemy-clone', 'enemy-droid']) {
    assert(voiceContent[id].lines.combat.length >= 50);
    assert.equal(voiceContent[id].lines.death.length, 10);
  }
});
test('50/50 pairs, exact kill chance and low attack chance are independent of frame rate', () => {
  const heard = [];
  let value = 0.49;
  const d = createVoiceDirector({
    content: voiceContent,
    random: () => value,
    play: (line, done) => {
      heard.push(line);
      done();
    },
  });
  d.reset('savage');
  d.emit('arrival');
  d.step(0.05);
  assert.equal(heard[0].index, 0);
  value = 0.5;
  d.emit('win');
  d.step(0.05);
  assert.equal(heard[1].index, 1);
  value = 0.1;
  assert.equal(d.emit('kill'), false);
  value = 0.099;
  assert.equal(d.emit('kill'), true);
  value = 0.025;
  assert.equal(d.emit('attack'), false);
  value = 0.024;
  assert.equal(d.emit('attack'), true);
});
test('damage accumulates ten percent of maximum HP, ignores healing, and limits bursts', () => {
  const heard = [];
  const d = createVoiceDirector({
    content: voiceContent,
    random: () => 0,
    play: (line, done) => {
      heard.push(line);
      done();
    },
  });
  d.reset('rex');
  d.damage(9, 100);
  d.damage(-30, 100);
  d.step(0.05);
  assert.equal(heard.length, 0);
  d.damage(1, 100);
  d.step(0.05);
  assert.equal(heard[0].event, 'hurt');
  d.damage(90, 100);
  advance(d, 1);
  assert.equal(heard.length, 1);
  advance(d, 3);
  d.damage(10, 100);
  advance(d, 1);
  assert.equal(heard.length, 2);
  d.reset('rex');
  heard.length = 0;
  d.damage(9, 100);
  d.damage(4, 400);
  d.step(0.05);
  assert.equal(heard.length, 1, 'changing maximum HP retains the accumulated damage fraction');
});
test('results interrupt chatter; stale media callbacks cannot finish a newer line; queues are bounded', () => {
  const heard = [],
    callbacks = [];
  let stops = 0;
  const d = createVoiceDirector({
    content: voiceContent,
    random: () => 0,
    play: (line, done) => {
      heard.push(line);
      callbacks.push(done);
    },
    stop: () => stops++,
  });
  d.reset('ahsoka');
  d.emit('mission');
  d.step(0.05);
  for (const speaker of Object.keys(heroes)) d.emit('hurt', { speaker });
  assert.equal(d.pending, 4);
  d.emit('win');
  assert.equal(d.pending, 1);
  d.step(0.05);
  assert.equal(heard.at(-1).event, 'win');
  callbacks[0]();
  d.emit('arrival');
  advance(d, 1);
  assert.equal(heard.length, 2);
  callbacks[1]();
  advance(d, 1);
  assert.equal(heard.at(-1).event, 'arrival');
  assert(stops >= 2);
});
test('pause freezes chatter and event expiry, and reset discards the old mission', () => {
  const heard = [];
  const d = createVoiceDirector({
    content: voiceContent,
    random: () => 0,
    play: (line, done) => {
      heard.push(line);
      done();
    },
  });
  d.reset('obiwan');
  d.emit('arrival');
  advance(d, 100, { active: false, chatter: true });
  assert.equal(heard.length, 0);
  d.step(0.05);
  assert.equal(heard[0].event, 'arrival');
  advance(d, 45, { chatter: true });
  assert(heard.some((x) => x.event === 'mission'));
  d.emit('hurt');
  d.reset('vader');
  d.emit('ship');
  d.step(0.05);
  assert.equal(heard.at(-1).speaker, 'vader');
  assert.equal(heard.at(-1).event, 'ship');
});
test('snapshot adapters count real damage, kills, counters and casts, without false phase-handoff damage', () => {
  const events = [];
  const v = { emit: (e) => events.push(e), damage: (d, m) => events.push([d, m]) };
  const o = createVoiceObserver(v),
    s = { hero: 'rex', hp: 180, maxHp: 180, kills: 0, completed: 0, cooldown: 0, attacks: 0 };
  o.observe(s);
  o.observe({ ...s, hp: 160, kills: 1, completed: 1, cooldown: 10, attacks: 1 });
  assert.deepEqual(events, [[20, 180], 'kill', 'objective', 'ability', 'attack']);
  const before = events.length;
  o.observe({ ...s, hero: 'ahsoka', hp: 20 });
  assert.equal(events.length, before);
});
test('enemy and background speakers respect factions and species instead of speaking as generic humans', () => {
  for (const id of ['clone-trooper', 'clone-medic', 'clone-rocket'])
    assert.equal(enemyVoice({ kind: id }), 'enemy-clone');
  assert.equal(enemyVoice({ duelHero: 'dooku' }), 'dooku');
  assert.equal(enemyVoice({ variant: 'boss-vader' }), 'vader');
  assert.equal(enemyVoice({ kind: 'commando' }), 'enemy-commando');
  assert.equal(enemyVoice({ kind: 'droideka' }), 'enemy-droideka');
  assert.equal(residentVoice({ localSpecies: 'kaminoan' }), 'civilian-kaminoan');
  assert.equal(residentVoice({ localSpecies: 'twilek' }), 'civilian-twilek');
  assert.equal(residentVoice({ animal: true, species: 'mesa glider' }), 'wildlife-bird');
  assert.equal(residentVoice({ animal: true, species: 'scurrier' }), 'wildlife-scurrier');
});

test('gunfire alarms only nearby visible residents and shares a bounded cooldown', () => {
  const heard = [];
  const s = createSceneVoices({ emit: (...args) => heard.push(args) }, () => 0);
  const resident = (distance, animal = false) => ({
    animal,
    species: 'scurrier',
    root: { visible: true, position: { distanceTo: () => distance } },
  });
  s.alarm({}, [resident(40)]);
  assert.equal(heard.length, 0);
  s.reset();
  s.alarm({}, [resident(5, true), resident(40)]);
  s.alarm({}, [resident(5)]);
  assert.equal(heard.length, 1);
  assert.equal(heard[0][0], 'death');
  assert.equal(heard[0][1].speaker, 'wildlife-scurrier');
  assert.equal(heard[0][1].gain, 0.22);
  s.update(12, {}, [], [], true);
  s.alarm({}, [resident(5)]);
  assert.equal(heard.length, 2);
});

test('mission chatter defers through danger, filters calm-only filler and discards queued lines when context changes', async () => {
  const { missionLineAllowed, missionVoiceContext } = await import(
    '../src/audio/voice-mission-context.js'
  );
  assert.equal(missionVoiceContext({ danger: true, combat: true }), 'danger');
  assert.equal(missionVoiceContext({ escort: true }), 'escort');
  const profile = { lines: { mission: ['We have time to think.', 'The squad comes first.'] } };
  assert.equal(missionLineAllowed(profile, 0, 'combat'), false);
  assert.equal(missionLineAllowed(profile, 0, 'calm'), true);
  assert.equal(missionLineAllowed(profile, 1, 'danger'), false);
  const heard = [],
    d = createVoiceDirector({
      content: { rex: profile },
      random: () => 0,
      play: (line, done) => {
        heard.push(line);
        done();
      },
    });
  d.reset('rex');
  advance(d, 80, { chatter: true, missionContext: 'danger' });
  assert.equal(heard.length, 0);
  advance(d, 0.1, { chatter: true, missionContext: 'combat' });
  assert.equal(heard[0].text, 'The squad comes first.');
  const queued = createVoiceDirector({
    content: { rex: profile },
    random: () => 0,
    play: (line) => heard.push(line),
  });
  queued.reset('rex');
  queued.emit('mission', { context: 'calm' });
  queued.step(0.05, { missionContext: 'combat' });
  assert.equal(heard.length, 1);
});

test('the new spoken hero mission reflections are original to each character and retain full event pools', () => {
  const lines = new Set();
  let count = 0;
  for (const profile of Object.values(voiceContent)) {
    if (!profile.shortHurt) continue;
    for (const line of profile.lines.mission.slice(5, 10)) {
      assert(!lines.has(line), 'shared character filler: ' + line);
      lines.add(line);
      count++;
    }
  }
  assert.equal(count, 300);
});

test('injury or objective feedback interrupts a long reflection without letting its stale completion stop the new cue', () => {
  const heard = [],
    callbacks = [];
  let stops = 0;
  const d = createVoiceDirector({
    content: voiceContent,
    random: () => 0,
    stop: () => stops++,
    play: (line, done) => {
      heard.push(line.event);
      callbacks.push(done);
    },
  });
  d.reset('rex');
  d.emit('mission');
  d.step(0.05);
  d.damage(10, 100);
  d.step(0.05);
  assert.deepEqual(heard, ['mission', 'hurt']);
  assert(stops >= 2);
  callbacks[0]();
  d.emit('objective');
  d.step(0.05);
  assert.deepEqual(heard, ['mission', 'hurt']);
  callbacks[1]();
  advance(d, 1);
  assert.deepEqual(heard, ['mission', 'hurt', 'objective']);
});

test('authored wildlife and resident species select their own nonverbal recordings', async () => {
  const { wildlifeAdditions } = await import('../src/world/life/wildlife-content.js');
  for (const { species } of Object.values(wildlifeAdditions)) {
    const speaker = residentVoice({ animal: true, species });
    assert.equal(speaker, 'wildlife-' + species);
    assert.equal(voiceContent[speaker].performance, 'world-v1');
  }
  for (const species of [
    'wookiee',
    'trandoshan',
    'ithorian',
    'rodian',
    'geonosian',
    'pauan',
    'quarren',
    'lurmen',
    'gungan',
    'duros',
    'moncal',
    'neimoidian',
    'sullustan',
  ])
    assert.equal(residentVoice({ localSpecies: species }), 'civilian-' + species);
  for (const species of ['utai', 'felucian'])
    assert.equal(residentVoice({ localSpecies: species }), 'civilian-alien');
});
