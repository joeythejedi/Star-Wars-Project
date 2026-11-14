import test from 'node:test';
import assert from 'node:assert/strict';
import { tacticalLineAllowed as allowed } from '../src/audio/voice-tactical-context.js';
import { missionLineAllowed } from '../src/audio/voice-mission-context.js';
test('directional, shield, reload and flank barks require the corresponding real situation', () => {
  const enemy = { x: 0, z: 0, yaw: 0 };
  assert(allowed('Contact front!', enemy, { x: 0, z: -10 }));
  assert(!allowed('Contact left!', enemy, { x: 0, z: -10 }));
  assert(allowed('Contact right!', enemy, { x: 10, z: 0 }));
  assert(!allowed('Reloading!', enemy, { x: 0, z: 0 }));
  assert(allowed('Reloading!', { ...enemy, reload: 1 }, { x: 0, z: 0 }));
  assert(!allowed('Rolling into position.', enemy, { x: 0, z: 0 }));
  assert(allowed('Open fire!', enemy, { x: 0, z: 0 }));
});
test('authored calm/travel/escort reflections stay out of the wrong context', () => {
  const profile = {
    lines: { mission: ['Our people need shelter.', 'Duty requires resolve.'] },
    missionContexts: ['escort', 'any'],
  };
  assert(!missionLineAllowed(profile, 0, 'combat'));
  assert(missionLineAllowed(profile, 0, 'escort'));
  assert(missionLineAllowed(profile, 1, 'combat'));
  assert(!missionLineAllowed(profile, 1, 'danger'));
});
