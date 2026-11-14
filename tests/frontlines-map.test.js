import test from 'node:test';
import assert from 'node:assert/strict';

const previousLocation = globalThis.location;
globalThis.location = { search: '' };
const { createTacticalMap } = await import('../src/ui/frontlines-map.js');
if (previousLocation === undefined) delete globalThis.location;
else globalThis.location = previousLocation;

function recordingContext() {
  const calls = [];
  const context = { calls };
  for (const method of [
    'fillRect',
    'drawImage',
    'beginPath',
    'arc',
    'fill',
    'stroke',
    'save',
    'restore',
    'translate',
    'rotate',
    'moveTo',
    'lineTo',
    'closePath',
    'fillText',
    'setLineDash',
  ])
    context[method] = (...args) => calls.push({ method, args });
  return context;
}

test('expanded tactical map marks warning footprints, objectives and extraction', () => {
  const oldDocument = globalThis.document;
  const base = recordingContext();
  const foreground = recordingContext();
  globalThis.document = {
    createElement: () => ({ getContext: () => base }),
  };
  try {
    const classes = [];
    const canvas = {
      parentElement: { classList: { toggle: (...args) => classes.push(args) } },
      getContext: () => foreground,
    };
    const map = createTacticalMap(canvas, { floorAt: () => 0 }, []);
    assert.equal(canvas.width, 240);
    assert.equal(base.calls.filter((call) => call.method === 'stroke').length, 5);
    map.toggle();
    assert.deepEqual(classes.at(-1), ['expanded', true]);
    map.setLandmarks([
      { name: 'Old lookout', position: { x: 8, z: -8 } },
      { name: 'Second lookout', position: { x: 10, z: -8 } },
    ]);
    map.update(
      { x: 0, z: 0 },
      0,
      [{ active: true, group: { position: { x: -8, z: -8 } } }],
      { position: { x: 0, z: 0 } },
      'sabotage',
      false,
      [{ x: 10, z: 10, radius: 3, phase: 'warning' }],
      [
        { name: 'Rook', root: { position: { x: 3, z: 4 } } },
        { name: 'Medic', down: true, root: { position: { x: 5, z: 6 } } },
        { name: 'Lost', dead: true, root: { position: { x: 7, z: 8 } } },
      ]
    );
    assert(
      foreground.calls.some(
        (call) => call.method === 'arc' && Math.abs(call.args[2] - 7.2) < 0.001
      ),
      'the warning ring uses the actual hazard radius'
    );
    assert(
      foreground.calls.some(
        (call) => call.method === 'fillText' && call.args[0] === 'EXIT LOCKED'
      )
    );
    assert(foreground.calls.some((call) => call.args[0] === 'NODE 1'));
    assert(foreground.calls.some((call) => call.args[0] === 'Old lookout'));
    const landmarkLabels = foreground.calls.filter(
      (call) =>
        call.method === 'fillText' &&
        ['Old lookout', 'Second lookout'].includes(call.args[0])
    );
    assert.equal(landmarkLabels.length, 2);
    assert.notEqual(
      landmarkLabels[0].args[2],
      landmarkLabels[1].args[2],
      'nearby landmark captions must not occupy the same row'
    );
    assert(foreground.calls.some((call) => call.args[0] === 'Rook'));
    assert(foreground.calls.some((call) => call.args[0] === 'Medic'));
    assert(!foreground.calls.some((call) => call.args[0] === 'Lost'));
    assert(
      foreground.calls.some(
        (call) => call.method === 'arc' && call.args[2] === 6.5
      ),
      'downed allies have an outlined ring'
    );
    assert(foreground.calls.some((call) => call.args[0] === 'N'));
    foreground.calls.length = 0;
    map.update(
      { x: 0, z: 0 },
      0,
      [],
      { position: { x: 0, z: 0 } },
      'elimination',
      true,
      [{ x: 10, z: 10, radius: 3, phase: 'active' }]
    );
    assert(foreground.calls.some((call) => call.args[0] === 'EXTRACT'));
    assert(foreground.calls.some((call) => call.method === 'setLineDash' && !call.args[0].length));
  } finally {
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  }
});
