import test from 'node:test';
import assert from 'node:assert/strict';
import { voiceContent as v } from '../src/audio/voice-content.js';
test('unrelated cast pairs use distinct stock performances while clone lineage stays coherent', () => {
  for (const [a, b] of [
    ['quinlan', 'cadbane'],
    ['kit', 'tambor'],
    ['gallia', 'luminara'],
    ['aurra', 'ventress'],
    ['talzin', 'shaakti'],
    ['saesee', 'sidious'],
    ['trench', 'dooku'],
    ['plagueis', 'yoda'],
  ])
    assert.notEqual(v[a].voice, v[b].voice, a + ' / ' + b);
  for (const clone of ['cody', 'wolffe', 'rex', 'jango']) assert.equal(v[clone].voice, v.rex.voice);
});
