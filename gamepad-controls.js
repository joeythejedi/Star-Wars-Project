import {
  readControllerSettings,
  controllerAxis,
  controllerLook,
  createControllerSettings,
} from './controller-settings.js';
let stick = null;
export function controllerMovement(x, z) {
  return stick && Math.hypot(stick.x, stick.z) > 0 ? stick : { x, z };
}
// Standard browser mapping covers USB DualSense and other standard-mapped controllers.
export function readGamepad(pad, settings = readControllerSettings()) {
  const down = (i) => !!pad?.buttons?.[i]?.pressed || Number(pad?.buttons?.[i]?.value) > 0.55;
  const axis = (i) =>
    controllerAxis(pad?.axes?.[i], settings.deadzone, i >= 2 && settings.precision);
  return {
    x: axis(0),
    z: axis(1),
    lookX: axis(2),
    lookY: axis(3),
    jump: down(0),
    dodge: down(1),
    reload: down(2),
    interact: down(3),
    ability: down(4),
    focus: down(5),
    aim: down(6),
    fire: down(7),
    map: down(8),
    pause: down(9),
    sprint: down(10),
    reset: down(11),
    up: down(12),
    right: down(15),
    down: down(13),
    left: down(14),
  };
}
export const controllerLabels = {
  KeyE: 'L1',
  KeyF: '△',
  Space: '×',
  KeyR: '□',
  ShiftLeft: 'L3',
  Escape: 'Options',
  KeyT: 'R1',
  KeyP: 'R3',
  KeyM: 'Create',
  KeyV: 'D-pad ↓',
  Digit1: 'D-pad ↑',
  Digit2: 'D-pad ←',
  Digit3: 'D-pad →',
  KeyW: 'Left stick',
  KeyA: 'Left stick',
  KeyS: 'Left stick',
  KeyD: 'Left stick',
};
export function controllerText(text) {
  return text
    .replace(
      'Click the battlefield to capture the mouse.',
      'Right stick look · R2 attack · Options menu'
    )
    .replace(/\bWASD(?:\s*\/\s*arrows)?\b/gi, 'Left stick')
    .replace(/\b(?:LMB|left click)\b/gi, 'R2')
    .replace(/\b(?:RMB|right click)\b/gi, 'L2')
    .replace(/\b(?:Escape|Esc)\b/g, 'Options')
    .replace(/\bSpace\b/g, '×')
    .replace(/\bShift\b/g, 'L3')
    .replace(/\bE(?=\s|:|·|$)/g, 'L1')
    .replace(/\bF(?=\s|:|·|$)/g, '△')
    .replace(/\bR(?=\s|:|·|$)/g, '□')
    .replace(/\bT(?=\s|:|·|$)/g, 'R1')
    .replace(/\bP(?=\s|:|·|$)/g, 'R3');
}
export function installGamepad(canvas) {
  if (!canvas || !navigator.getGamepads) return;
  let held = new Set(),
    last = {},
    previous = performance.now(),
    connected = false,
    lastNav = 0,
    suspended = false,
    needsNeutral = true,
    padIndex = null,
    settings = readControllerSettings();
  const settingsPanel = createControllerSettings((value) => {
    settings = value;
  });
  const originals = new WeakMap();
  const mark = (e) => {
    Object.defineProperty(e, 'gamepad', { value: true });
    return e;
  };
  const motion = (event, props) => {
    // MouseEvent's native integer movement fields would erase fine stick input.
    Object.defineProperties(event, {
      movementX: { value: props.movementX },
      movementY: { value: props.movementY },
    });
    return mark(event);
  };
  const key = (type, code) => {
    const key =
      code === 'Space'
        ? ' '
        : code === 'Escape'
          ? 'Escape'
          : code.replace(/^Key/, '').toLowerCase();
    (document.activeElement || window).dispatchEvent(
      mark(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }))
    );
  };
  function release() {
    stick = null;
    for (const code of held) key('keyup', code);
    held.clear();
    last = {};
    for (const button of [0, 2]) {
      window.dispatchEvent(mark(new MouseEvent('mouseup', { button, bubbles: true })));
      window.dispatchEvent(mark(new PointerEvent('pointerup', { button, bubbles: true })));
    }
  }
  const badge = document.createElement('p');
  badge.className = 'controller-status';
  badge.style.cssText =
    'position:fixed;right:16px;bottom:4px;z-index:12;font:11px system-ui;color:#c9e5f1;background:#102331d9;padding:5px 9px;pointer-events:none';
  badge.hidden = true;
  document.body.append(badge);
  const style = document.createElement('style');
  style.textContent =
    '.controller-settings{width:100%;max-width:650px}.controller-settings label{display:inline-flex;flex-direction:column;gap:5px;margin:10px 16px 10px 0}.controller-settings select{min-width:145px}.controller-settings p{max-width:65ch}';
  document.head.append(style);
  function prompts(enabled) {
    for (const root of document.querySelectorAll(
      'p,small,span,label,summary,button,h2,.controls,.subtle,#prompt,.practice-status'
    )) {
      if (root === badge || root.closest('select,input,textarea')) continue;
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walk.nextNode())) {
        const current = node.nodeValue,
          old = originals.get(node);
        if (enabled) {
          if (!old || current !== old.display) {
            const display = controllerText(current);
            originals.set(node, { source: current, display });
            if (display !== current) node.nodeValue = display;
          }
        } else if (old) {
          if (current === old.display) node.nodeValue = old.source;
          originals.delete(node);
        }
      }
    }
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const settingsHost = document.querySelector('.pause-settings');
    if (settingsHost && settingsPanel.parentElement !== settingsHost)
      settingsHost.append(settingsPanel);
    const pad = [...navigator.getGamepads()].find((p) => p?.connected && p.mapping === 'standard');
    if (!pad || document.hidden || suspended) {
      if (connected) {
        release();
        connected = false;
        padIndex = null;
        needsNeutral = true;
        badge.hidden = true;
        prompts(false);
      }
      requestAnimationFrame(frame);
      return;
    }
    if (connected && padIndex !== pad.index) {
      release();
      needsNeutral = true;
    }
    padIndex = pad.index;
    if (!connected) {
      connected = true;
      badge.hidden = false;
      badge.textContent =
        canvas.id === 'ship-view'
          ? 'Controller · Left stick move · △ interact · Options menu'
          : 'Controller · L1 ability · △ interact · × jump · L2 guard / aim · R2 attack · Options pause';
    }
    if (needsNeutral) {
      if (pad.buttons.some((b) => b?.pressed || b?.value > 0.55)) {
        requestAnimationFrame(frame);
        return;
      }
      needsNeutral = false;
    }
    const a = readGamepad(pad, settings),
      edge = (k) => a[k] && !last[k];
    const menu =
      document.querySelector('dialog[open]') ||
      document.querySelector('.field-challenge:not([hidden]) .field-challenge-card') ||
      [...document.querySelectorAll('#arena-config')].find((e) => e.getClientRects().length) ||
      [
        ...document.querySelectorAll(
          '#briefing,#pause-panel,#result,#pause-menu,#kaiju-briefing,#space-panel'
        ),
      ].find((e) => !e.hidden && getComputedStyle(e).display !== 'none');
    const wanted = new Set();
    if (menu) {
      stick = null;
      if (held.size || last.fire || last.aim) {
        const snapshot = last;
        release();
        last = snapshot;
      }
      const items = [...menu.querySelectorAll('button,a[href],select,input,summary')].filter(
        (e) => !e.disabled && e.getClientRects().length
      );
      if (
        (edge('down') || edge('up') || (Math.abs(a.z) > 0.6 && now - lastNav > 230)) &&
        items.length
      ) {
        lastNav = now;
        const index = items.indexOf(document.activeElement),
          direction = a.up || a.z < -0.6 ? -1 : 1;
        const next =
          index < 0
            ? direction > 0
              ? 0
              : items.length - 1
            : (index + direction + items.length) % items.length;
        items[next].focus();
      }
      if (edge('left') || edge('right')) {
        const el = document.activeElement;
        if (el?.tagName === 'INPUT' && el.type === 'range') {
          if (a.left) el.stepDown();
          else el.stepUp();
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (el?.tagName === 'SELECT') {
          el.selectedIndex = Math.max(
            0,
            Math.min(el.options.length - 1, el.selectedIndex + (a.left ? -1 : 1))
          );
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      if (edge('jump')) {
        const el = items.includes(document.activeElement) ? document.activeElement : items[0];
        if (el?.tagName !== 'SELECT') el?.click();
      }
      if (edge('dodge') || edge('pause')) {
        const close = menu.querySelector('#close-dialog,#resume,#resume-kaiju,[data-resume]');
        if (close) close.click();
        else {
          key('keydown', 'Escape');
          key('keyup', 'Escape');
        }
      }
    } else {
      const length = Math.max(1, Math.hypot(a.x, a.z));
      stick = { x: a.x / length, z: a.z / length };
      if (a.x < -0.12) wanted.add('KeyA');
      if (a.x > 0.12) wanted.add('KeyD');
      if (a.z < -0.12) wanted.add('KeyW');
      if (a.z > 0.12) wanted.add('KeyS');
      for (const [name, code] of Object.entries({
        jump: 'Space',
        dodge: 'ShiftLeft',
        reload: 'KeyR',
        interact: 'KeyF',
        ability: 'KeyE',
        focus: 'KeyT',
        map: 'KeyM',
        pause: 'Escape',
        sprint: 'ShiftLeft',
        reset: 'KeyP',
        up: 'Digit1',
        left: 'Digit2',
        right: 'Digit3',
        down: 'KeyV',
      }))
        if (a[name]) wanted.add(code);
      for (const code of held) if (!wanted.has(code)) key('keyup', code);
      for (const code of wanted) if (!held.has(code)) key('keydown', code);
      for (const [action, button] of [
        ['fire', 0],
        ['aim', 2],
      ])
        if (a[action] !== !!last[action]) {
          const type = a[action] ? 'down' : 'up';
          canvas.dispatchEvent(
            mark(
              new MouseEvent('mouse' + type, {
                button,
                clientX: innerWidth / 2,
                clientY: innerHeight / 2,
                bubbles: true,
                cancelable: true,
              })
            )
          );
          canvas.dispatchEvent(
            mark(
              new PointerEvent('pointer' + type, {
                button,
                clientX: innerWidth / 2,
                clientY: innerHeight / 2,
                bubbles: true,
                cancelable: true,
              })
            )
          );
        }
      if (a.lookX || a.lookY) {
        const look = controllerLook(a, settings, dt);
        const props = {
          bubbles: true,
          clientX: innerWidth / 2,
          clientY: innerHeight / 2,
          movementX: look.x,
          movementY: look.y,
        };
        window.dispatchEvent(motion(new MouseEvent('mousemove', props), props));
        window.dispatchEvent(motion(new PointerEvent('pointermove', props), props));
      }
    }
    held = wanted;
    last = a;
    badge.hidden = !!menu;
    prompts(true);
    requestAnimationFrame(frame);
  }
  addEventListener('gamepaddisconnected', () => {
    needsNeutral = true;
    release();
  });
  addEventListener('blur', () => {
    suspended = true;
    needsNeutral = true;
    release();
  });
  addEventListener('focus', () => {
    suspended = false;
  });
  addEventListener('pagehide', () => {
    needsNeutral = true;
    release();
  });
  requestAnimationFrame(frame);
}
