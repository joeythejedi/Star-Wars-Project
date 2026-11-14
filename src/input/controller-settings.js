export const controllerSettingsKey = 'outer-rim-controller-v1';
export function controllerSettings(value = {}) {
  const bounded = (n, min, max, fallback) =>
    Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  return {
    deadzone: bounded(value?.deadzone, 0.08, 0.4, 0.18),
    sensitivity: bounded(value?.sensitivity, 0.4, 2, 1),
    precision: value?.precision !== false,
    invertY: value?.invertY === true,
    aimSlowdown: value?.aimSlowdown !== false,
  };
}
export function readControllerSettings(storage = globalThis.localStorage) {
  try {
    return controllerSettings(JSON.parse(storage.getItem(controllerSettingsKey) || '{}'));
  } catch {
    return controllerSettings();
  }
}
export function controllerAxis(value, deadzone = 0.18, precision = false) {
  if (!Number.isFinite(value)) return 0;
  const v = Math.max(-1, Math.min(1, value)),
    magnitude = Math.max(0, (Math.abs(v) - deadzone) / (1 - deadzone));
  return Math.sign(v) * Math.pow(magnitude, precision ? 1.6 : 1);
}
export function controllerLook(input, settings, dt) {
  const scale =
    settings.sensitivity *
    (settings.aimSlowdown && input.aim ? 0.5 : 1) *
    Math.max(0, Math.min(0.05, Number.isFinite(dt) ? dt : 0));
  return {
    x: input.lookX * scale * 550,
    y: input.lookY * scale * 420 * (settings.invertY ? -1 : 1),
  };
}
export function createControllerSettings(onChange, storage = globalThis.localStorage) {
  let settings = readControllerSettings(storage);
  const root = document.createElement('details');
  root.className = 'controller-settings';
  const title = document.createElement('summary');
  title.textContent = 'Controller';
  const note = document.createElement('p');
  note.textContent =
    'USB or Bluetooth standard controller. Press a button to connect. Left stick moves; right stick looks. L2 slows aiming; Options pauses. D-pad selects menus, × confirms, ○ returns. In ground combat: D-pad ↑ rally, ← hold, → focus, ↓ shoulder.';
  root.append(title, note);
  const controls = new Map();
  function draw() {
    for (const [key, el] of controls) el.value = String(settings[key]);
  }
  for (const [key, label, options] of [
    [
      'deadzone',
      'Stick drift deadzone',
      [
        [0.08, 'Small'],
        [0.18, 'Normal'],
        [0.28, 'Large'],
        [0.4, 'Very large'],
      ],
    ],
    [
      'sensitivity',
      'Controller look speed',
      [
        [0.4, 'Very slow'],
        [0.7, 'Slow'],
        [1, 'Normal'],
        [1.4, 'Fast'],
        [2, 'Very fast'],
      ],
    ],
    [
      'precision',
      'Look response',
      [
        [true, 'Precise near centre'],
        [false, 'Linear'],
      ],
    ],
    [
      'aimSlowdown',
      'L2 aiming assistance',
      [
        [true, 'Steadier look'],
        [false, 'Off'],
      ],
    ],
    [
      'invertY',
      'Controller vertical look',
      [
        [false, 'Normal'],
        [true, 'Inverted'],
      ],
    ],
  ]) {
    const wrap = document.createElement('label'),
      select = document.createElement('select');
    select.id = 'controller-' + key;
    wrap.textContent = label;
    for (const [value, text] of options) select.add(new Option(text, String(value)));
    select.onchange = () => {
      settings[key] = ['precision', 'aimSlowdown', 'invertY'].includes(key)
        ? select.value === 'true'
        : Number(select.value);
      settings = controllerSettings(settings);
      try {
        storage.setItem(controllerSettingsKey, JSON.stringify(settings));
      } catch {
        note.textContent =
          'Controller settings active for this visit; browser storage is unavailable.';
      }
      onChange(settings);
    };
    controls.set(key, select);
    wrap.append(select);
    root.append(wrap);
  }
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Restore controller defaults';
  reset.onclick = () => {
    settings = controllerSettings();
    try {
      storage.setItem(controllerSettingsKey, JSON.stringify(settings));
    } catch {}
    draw();
    onChange(settings);
  };
  root.append(reset);
  draw();
  return root;
}
