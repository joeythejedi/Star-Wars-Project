import test from 'node:test';
import assert from 'node:assert/strict';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { createKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
import {
  defaultKaijuView,
  defaultKaijuPitch,
  kaijuCameraPose,
  kaijuMovement,
  kaijuHealthSegments,
} from '../src/modes/kaiju/kaiju-camera.js';

test('mobile kaiju use a grounded shoulder camera; the Sarlacc pit keeps a raised rim view', () => {
  for (const beast of kaijus) {
    const mode = defaultKaijuView(beast),
      pitch = defaultKaijuPitch(beast, mode);
    const { position, forward } = kaijuCameraPose({ x: 0, z: 20, y: 0 }, { yaw: 0, pitch, mode });
    assert.equal(mode, beast.id === 'sarlacc' ? 'raised' : 'grounded');
    assert.ok(position.y >= 0.95 && position.y < (mode === 'raised' ? 10 : 3));
    assert.ok(position.z > 20 && forward.z < 0);
    if (beast.height > 20 && mode === 'grounded')
      assert.ok(forward.y > 0, 'large beasts should be framed looking up');
  }
});
test('movement follows the camera without changing distance, and looking up cannot put the camera underground', () => {
  for (let i = 0; i < 16; i++) {
    const yaw = (i * Math.PI) / 8,
      input = kaijuMovement(0, -1, yaw);
    const { position, forward } = kaijuCameraPose(
      { x: 3, z: 4, y: 0 },
      { yaw, pitch: -1.12, zoom: 1.4 }
    );
    assert.ok(position.y >= 0.95);
    assert.ok(input.x * forward.x + input.z * forward.z > 0);
    assert.ok(Math.abs(Math.hypot(input.x, input.z) - 1) < 1e-10);
  }
});
test('yellow dividers coincide with real phase transitions for differently weighted creature stages', () => {
  for (const beast of kaijus) {
    const s = createKaiju({ beast: beast.id });
    assert.equal(kaijuHealthSegments(s).value, 1);
    for (let phase = 0; phase < 3; phase++) {
      s.phase = phase;
      s.phaseHp = 0;
      const segments = kaijuHealthSegments(s);
      if (phase < 2) {
        assert.equal(segments.value, segments.boundaries[phase]);
        s.phase++;
        s.phaseHp = s.maxPhaseHp;
        assert.equal(kaijuHealthSegments(s).value, segments.value);
      } else assert.equal(segments.value, 0);
    }
  }
});

test('shared sensitivity scales both axes and invert-Y reverses only pitch', async () => {
  const { kaijuLookDelta } = await import('../src/modes/kaiju/kaiju-camera.js');
  const a = kaijuLookDelta(100, 50, { sensitivity: 1, invertY: false });
  const b = kaijuLookDelta(100, 50, { sensitivity: 2, invertY: true });
  assert.equal(b.yaw, a.yaw * 2);
  assert.equal(b.pitch, -a.pitch * 2);
});

test('phase view blending follows the short turn with gentle endpoints', async () => {
  const { blendKaijuView } = await import('../src/modes/kaiju/kaiju-camera.js');
  const from = { yaw: Math.PI - 0.1, pitch: -0.4 },
    to = { yaw: -Math.PI + 0.1, pitch: -0.08 };
  assert.deepEqual(blendKaijuView(from, to, 0), from);
  const halfway = blendKaijuView(from, to, 0.5);
  assert(Math.abs(halfway.yaw - Math.PI) < 0.00001);
  assert(Math.abs(halfway.pitch + 0.24) < 0.00001);
  const end = blendKaijuView(from, to, 1);
  assert(Math.abs(Math.sin(end.yaw - to.yaw)) < 0.00001);
  assert(Math.abs(end.pitch - to.pitch) < 1e-10);
  assert(Math.abs(blendKaijuView(from, to, 0.01).yaw - from.yaw) < 0.0001);
});
