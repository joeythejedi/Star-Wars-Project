import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMusicSelector } from '../src/audio/game-soundscape.js';
test('battle transitions require a stable mood and minimum musical hold, with immediate flight and custom overrides', () => {
  const choose = createMusicSelector();
  assert.equal(choose(0.1, 'tension'), 'tension');
  for (let i = 0; i < 200; i++) assert.equal(choose(0.05, i % 2 ? 'battle' : 'tension'), 'tension');
  for (let i = 0; i < 70; i++) choose(0.05, 'battle');
  assert.equal(choose(0.05, 'battle'), 'battle');
  assert.equal(choose(0.05, 'flight'), 'flight');
  assert.equal(choose(0.05, 'ship'), 'ship');
  assert.equal(choose(0.05, 'custom'), 'custom');
  assert.equal(choose(0.05, 'battle'), 'battle');
});
test('all original score and interface/flight cues have real nontruncated MP3 assets and bounded source peaks', () => {
  const manifest = JSON.parse(
    fs.readFileSync(new URL('../assets/audio/manifest.json', import.meta.url))
  );
  for (const id of [
    'ship',
    'canopy',
    'frost',
    'industry',
    'tension',
    'battle',
    'flight',
    'terminal-start',
    'terminal-work',
    'terminal-complete',
    'ship-engine',
    'ship-pass',
    'clash-rise',
    'clash-finale',
    'victory',
    'defeat',
    'saber-hum',
    'jetpack-loop',
    'vader-breath',
    ...['wind', 'forest', 'industrial', 'water'].map((b) => `ambient-${b}`),
    ...['metal', 'stone', 'sand', 'soft'].flatMap((s) => [0, 1, 2].map((v) => `step-${s}-${v}`)),
    ...['gong', 'winch', 'pump'].flatMap((f) =>
      ['start', 'work', 'complete'].map((stage) => `${f}-${stage}`)
    ),
  ]) {
    const m = manifest[id];
    assert(m, id);
    assert(m.duration > 0.1 && m.duration < 180);
    assert.equal(m.sampleRate, 24000);
    assert(m.peak > 0 && m.peak < 1);
    const bytes = fs.readFileSync(new URL('../assets/audio/' + m.file, import.meta.url));
    assert(bytes.length >= m.duration * 16000 * 0.9, id);
    assert.equal(bytes.subarray(0, 3).toString(), 'ID3');
  }
  assert(
    new Set(
      ['ship', 'tension', 'battle', 'flight'].map((id) =>
        fs
          .readFileSync(new URL('../assets/audio/' + manifest[id].file, import.meta.url))
          .toString('base64')
      )
    ).size === 4
  );
});

test('station cues match physical apparatus with electronic fallback', async () => {
  const { stationSoundFamily: family, stationSoundCue: cue } = await import('../src/audio/station-audio.js');
  for (const [mechanic, expected] of [
    ['hive-bell', 'gong'],
    ['winch', 'winch'],
    ['gantry', 'winch'],
    ['drain', 'pump'],
    ['steam', 'pump'],
    ['relay', 'terminal'],
    [undefined, 'terminal'],
  ])
    assert.equal(family(mechanic), expected);
  assert.equal(cue('unknown', 'work'), 'terminal-work');
});

test('Kaiju score escalates at real phase changes and resolves once, with immediate retry changes', async () => {
  const { kaijuScoreMood } = await import('../src/modes/kaiju/kaiju-music.js');
  for (const [status, phase, expected] of [
    ['playing', 0, 'combat'],
    ['playing', 1, 'clashRise'],
    ['playing', 2, 'clashFinale'],
    ['won', 2, 'victory'],
    ['lost', 0, 'defeat'],
    ['briefing', 0, 'hub'],
  ])
    assert.equal(kaijuScoreMood({ status, phase }), expected);
  const choose = createMusicSelector();
  assert.equal(choose(0.05, 'battle'), 'battle');
  assert.equal(choose(0.05, 'clash-rise'), 'clash-rise');
  assert.equal(choose(0.05, 'clash-finale'), 'clash-finale');
  assert.equal(choose(0.05, 'victory'), 'victory');
  assert.equal(choose(0.05, 'battle'), 'battle');
});

test('real combat urgency can enter battle immediately while ordinary proximity retains its musical hold',()=>{
 const choose=createMusicSelector();assert.equal(choose(.05,'dunes'),'dunes');
 assert.equal(choose(.05,'battle'),'dunes');assert.equal(choose(.05,'battle',true),'battle');
 assert.equal(choose(.05,'dunes'),'battle');
 for(let i=0;i<260;i++)choose(.05,'dunes');assert.equal(choose(.05,'dunes'),'dunes');
});
