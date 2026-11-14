import test from 'node:test';
import assert from 'node:assert/strict';
import {
  controllerSettings,
  controllerAxis,
  controllerLook,
  readControllerSettings,
} from '../src/input/controller-settings.js';
import { readGamepad, controllerText } from '../src/input/gamepad-controls.js';
test('controller drift and precise response stay finite, clamp malformed sticks and preserve full turn', () => {
  const settings = controllerSettings();
  for (const value of [undefined, NaN, Infinity, -Infinity, '1'])
    assert.equal(controllerAxis(value), 0);
  assert.equal(controllerAxis(0.17), 0);
  assert.equal(controllerAxis(-3), -1);
  assert.equal(controllerAxis(3), 1);
  assert(controllerAxis(0.5, 0.18, true) < controllerAxis(0.5));
  const pad = {
    axes: [0, -1, 1, -1],
    buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })),
  };
  pad.buttons[6].value = 0.8;
  const input = readGamepad(pad, settings);
  assert(input.aim);
  const normal = controllerLook({ ...input, aim: false }, settings, 0.02),
    aimed = controllerLook(input, settings, 0.02);
  assert.equal(aimed.x, normal.x / 2);
  assert.equal(aimed.y, normal.y / 2);
  assert.equal(controllerLook(input, { ...settings, invertY: true }, 0.02).y, -aimed.y);
  assert.deepEqual(controllerLook(input, settings, Infinity), { x: 0, y: -0 });
  assert.equal(controllerLook(input, settings, 2).x, controllerLook(input, settings, 0.05).x);
});
test('controller preferences tolerate corrupt or unavailable storage without touching game records', () => {
  const storage = { getItem: () => '{broken' };
  assert.deepEqual(readControllerSettings(storage), controllerSettings());
  assert.deepEqual(
    readControllerSettings({
      getItem() {
        throw Error('denied');
      },
    }),
    controllerSettings()
  );
  assert.deepEqual(controllerSettings(null), controllerSettings());
  const settings = controllerSettings({
    deadzone: 0.9,
    sensitivity: -2,
    invertY: true,
    precision: false,
    aimSlowdown: false,
  });
  assert.equal(settings.deadzone, 0.4);
  assert.equal(settings.sensitivity, 0.4);
  assert(settings.invertY && !settings.precision && !settings.aimSlowdown);
});

test('controller capture and practice prompts describe the active device', () => {
  assert.equal(
    controllerText('Click the battlefield to capture the mouse.'),
    'Right stick look · R2 attack · Options menu'
  );
  assert.equal(controllerText('Esc to reset or leave'), 'Options to reset or leave');
});
