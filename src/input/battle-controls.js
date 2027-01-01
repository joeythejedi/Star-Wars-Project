const storageKey = 'outer-rim-controls-v1';
const actions = {
  KeyW: 'Forward',
  KeyS: 'Backward',
  KeyA: 'Left',
  KeyD: 'Right',
  Space: 'Jump / jetpack climb',
  ShiftLeft: 'Sprint',
  KeyF: 'Interact',
  KeyE: 'Ability',
  KeyT: 'Toggle duel focus',
  KeyR: 'Reload',
  KeyM: 'Tactical map',
  KeyC: 'Cycle camera view',
  KeyV: 'Camera shoulder',
  KeyP: 'Reset stuck position',
  Digit1: 'Squad rally',
  Digit2: 'Squad hold',
  Digit3: 'Squad focus',
  Digit4: 'Squad flank',
  KeyJ: 'Squad order wheel',
};
const valid = (code) =>
  /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|ShiftLeft|ShiftRight)$/.test(code);
const label = (code) =>
  String(code || '')
    .replace(/^Key|^Digit/, '')
    .replace('Left', ' L')
    .replace('Right', ' R')
    .replace('Arrow', '');
export function createBattleControls(panel, onChange) {
  let bindings = Object.fromEntries(Object.keys(actions).map((code) => [code, code]));
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (
      saved &&
      Object.values(saved).every(valid) &&
      new Set(Object.values(saved)).size === Object.values(saved).length
    ) {
      const used = new Set(Object.values(saved));
      for (const code of Object.keys(actions)) {
        if (valid(saved[code])) bindings[code] = saved[code];
        else {
          const free = [
            code,
            'KeyX',
            'KeyC',
            'KeyB',
            'KeyZ',
            ...Array.from({ length: 26 }, (_, i) => `Key${String.fromCharCode(65 + i)}`),
          ].find((k) => !used.has(k));
          bindings[code] = free || code;
          used.add(bindings[code]);
        }
      }
    }
  } catch {
    /* Default keys remain available. */
  }
  let waiting = null;
  panel.dataset.controls = '';
  const heading = document.createElement('summary');
  heading.textContent = 'Remap keyboard controls';
  const grid = document.createElement('div');
  grid.className = 'controls-grid';
  const note = document.createElement('p');
  note.className = 'note';
  note.setAttribute('role', 'status');
  note.textContent =
    'Select an action, then press a key. Escape cancels. Assigning an occupied key swaps the two actions.';
  const buttons = new Map();
  function draw() {
    for (const [code, button] of buttons)
      button.textContent = `${actions[code]}: ${waiting === code ? 'Press a key…' : label(bindings[code])}`;
  }
  for (const code of Object.keys(actions)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.onclick = () => {
      waiting = code;
      draw();
    };
    buttons.set(code, button);
    grid.append(button);
  }
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(bindings));
    } catch {
      note.textContent = 'Controls changed for this visit; browser storage is unavailable.';
    }
    onChange();
    draw();
  }
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Restore default keys';
  reset.onclick = () => {
    waiting = null;
    bindings = Object.fromEntries(Object.keys(actions).map((code) => [code, code]));
    persist();
  };
  panel.append(heading, note, grid, reset);
  draw();
  addEventListener(
    'keydown',
    (event) => {
      if (!waiting || panel.closest('[hidden]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.code === 'Escape') {
        waiting = null;
        draw();
        return;
      }
      if (!valid(event.code) || event.ctrlKey || event.altKey || event.metaKey) {
        note.textContent = 'Use a letter, number, arrow, Space or Shift. Escape cancels.';
        return;
      }
      const occupied = Object.keys(actions).find((k) => bindings[k] === event.code);
      if (occupied) bindings[occupied] = bindings[waiting];
      bindings[waiting] = event.code;
      waiting = null;
      persist();
    },
    true
  );
  const originals = new WeakMap();
  return {
    code(physical) {
      if (
        physical === 'ShiftRight' &&
        bindings.ShiftLeft === 'ShiftLeft' &&
        !Object.values(bindings).includes('ShiftRight')
      )
        return 'ShiftLeft';
      return Object.keys(actions).find((k) => bindings[k] === physical) || null;
    },
    key(code) {
      return label(bindings[code] || code);
    },
    cancel() {
      waiting = null;
      draw();
    },
    refreshHints(root) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.parentElement.closest('[data-controls], select, input, script, .debrief'))
          continue;
        let entry = originals.get(node);
        if (!entry || node.nodeValue !== entry.rendered) entry = { original: node.nodeValue };
        entry.rendered = entry.original.replace(
          /\b(WASD|Shift|Space|F|E|R|M|C|V|T|P|1\/2\/3)\b/g,
          (token) => {
            if (token === 'WASD')
              return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((k) => label(bindings[k])).join('/');
            if (token === '1/2/3')
              return ['Digit1', 'Digit2', 'Digit3'].map((k) => label(bindings[k])).join('/');
            const code =
              token === 'Shift' ? 'ShiftLeft' : token === 'Space' ? 'Space' : `Key${token}`;
            return label(bindings[code] || code);
          }
        );
        if (node.nodeValue !== entry.rendered) node.nodeValue = entry.rendered;
        originals.set(node, entry);
      }
    },
  };
}
