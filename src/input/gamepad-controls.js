import {
  readControllerSettings,
  controllerAxis,
  controllerLook,
  createControllerSettings,
} from './controller-settings.js';
let stick = null;
let touchMove = null;
export function controllerMovement(x, z) {
  const movement = touchMove || stick;
  return movement && Math.hypot(movement.x, movement.z) > 0 ? movement : { x, z };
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
  if (!canvas) return;
  let held = new Set(),
    last = {},
    previous = performance.now(),
    connected = false,
    lastNav = 0,
    suspended = false,
    needsNeutral = true,
    padIndex = null,
    settings = readControllerSettings();
  const isTouchDevice =
    matchMedia('(pointer: coarse)').matches ||
    matchMedia('(hover: none)').matches ||
    navigator.maxTouchPoints > 0;
  const isPhoneDevice =
    isTouchDevice && Math.min(screen.width || innerWidth, screen.height || innerHeight) <= 600;
  const touchKeys = new Map();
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
  style.textContent = `
    .controller-settings{width:100%;max-width:650px}
    .controller-settings label{display:inline-flex;flex-direction:column;gap:5px;margin:10px 16px 10px 0}
    .controller-settings select{min-width:145px}
    .controller-settings p{max-width:65ch}
    .touch-controls{position:fixed;inset:0;z-index:14;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none;display:none}
    .touch-controls[hidden]{display:none!important}
    .touch-stick{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(132px,calc(env(safe-area-inset-bottom) + 112px));width:132px;height:132px;border-radius:50%;border:2px solid #c6dfeb55;background:#10233178;pointer-events:auto;touch-action:none;backdrop-filter:blur(5px)}
    .touch-stick i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:#d2ebf4cc;border:2px solid #eefaffaa;box-shadow:0 5px 18px #0008}
    .touch-actions{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));width:194px;height:126px;pointer-events:none}
    .touch-action{position:absolute;pointer-events:auto;touch-action:none;width:58px;height:58px;border:1px solid #d7edf4aa;border-radius:50%;background:#102331c7;color:#f7fbff;font-size:13px;font-weight:800;box-shadow:0 5px 18px #0007;-webkit-tap-highlight-color:transparent}
    .touch-action:active,.touch-action.active{background:#d8ad63;color:#17130d;transform:scale(.94)}
    .touch-interact{left:0;top:0}
    .touch-guard{left:64px;top:0;width:58px;font-size:10px}
    .touch-ability{left:128px;top:0}
    .touch-dash{left:0;bottom:0}
    .touch-jump{left:64px;bottom:0}
    .touch-fire{right:0;bottom:0;width:60px;height:60px;font-size:13px}
    .touch-pause{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:44px;height:44px;padding:0;font-size:14px}
    .mobile-orientation-gate{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:24px;background:#06111ef5;color:#f3f8fc;font:16px/1.5 system-ui;text-align:center}
    .mobile-orientation-gate[hidden]{display:none}
    .mobile-orientation-card{width:min(420px,100%);padding:24px;border:1px solid #82a9bf;border-radius:12px;background:#102331}
    .mobile-orientation-card h1{font-size:clamp(24px,6vw,36px);margin:0 0 12px}
    .mobile-orientation-card button{min-height:48px;margin-top:12px;padding:10px 18px;border:1px solid #f0c77e;border-radius:5px;background:#d8ad63;color:#17130d;font:700 15px system-ui}
    @media (pointer:coarse),(hover:none),(max-width:900px){.touch-controls.available{display:block}}
    @media (max-width:900px){
      body{touch-action:manipulation}
      header{padding:10px max(12px,env(safe-area-inset-right)) 10px max(12px,env(safe-area-inset-left))}
      header nav{gap:10px}
      header nav a{font-size:11px}
      #briefing.panel{left:12px;right:12px;top:72px;width:auto;max-height:calc(100dvh - 84px);padding:20px}
      #briefing h1{font-size:48px}
      .quality-label{display:none}
      .roster{margin:12px 0}
      .hero{height:120px}
      #pause-panel.modal,#result.modal,#error.modal{left:12px;right:12px;top:70px;width:auto;max-height:calc(100dvh - 82px);overflow:auto;padding:20px;transform:none}
      #pause-panel #resume,#result #retry{position:absolute;top:10px;right:10px;width:132px;margin:0;z-index:2}
      #pause-panel > .eyebrow,#result > .eyebrow{padding-right:145px}
      #hud .mission{left:8px!important;top:58px!important;max-width:min(220px,29vw);max-height:72px;overflow:hidden}
      #hud .mission h2{font-size:13px;line-height:1.2;margin:3px 0}
      #hud .mission p{font-size:9px;line-height:1.3;margin:2px 0}
      #battle-messages{top:58px;right:8px;width:min(188px,27vw);max-width:27vw;max-height:118px;overflow:hidden;gap:3px}
      #battle-messages > *{padding:4px 6px;font-size:9px;line-height:1.3}
      #battle-messages p,#battle-messages small,#battle-messages li,#battle-messages .eyebrow{font-size:9px;line-height:1.3;margin:2px 0}
      #battle-messages > .transient-hud{max-height:64px}
      .operation-progress{top:58px!important;right:8px!important;width:min(188px,27vw)!important}
      .telemetry{left:8px!important;right:auto!important;bottom:6px!important;width:clamp(126px,22vw,190px)!important;padding:6px!important;transform:none!important}
      .telemetry div{font-size:9px;letter-spacing:0}
      .telemetry meter{height:6px;margin:2px 0 4px}
      .telemetry #ability-readout{font-size:9px;letter-spacing:0}
      .telemetry #ability-progress{height:5px}
      .telemetry #combat-state,.telemetry #map-benefits{display:none!important}
      #prompt{bottom:142px;max-width:34vw;padding:5px 8px;font-size:10px;line-height:1.3}
      .rear-threats,.rear-threat{display:none!important}
      .voice-subtitle,.sound-captions{display:none!important}
      .controller-status{display:none!important}
    }
    @media (orientation:portrait){
      .touch-stick{width:118px;height:118px;bottom:calc(env(safe-area-inset-bottom) + 110px)}
      .touch-actions{right:max(12px,env(safe-area-inset-right));width:194px}
      .telemetry{width:min(190px,45vw)!important}
    }
    @media (max-height:500px) and (max-width:900px){
      .telemetry{width:clamp(126px,22vw,190px)!important}
      #prompt{bottom:142px}
    }`;
  document.head.append(style);
  let touchControls = null;
  let releaseTouchControls = () => {};
  let orientationGate = null;
  if (isPhoneDevice) {
    orientationGate = document.createElement('div');
    orientationGate.className = 'mobile-orientation-gate';
    orientationGate.innerHTML =
      '<div class="mobile-orientation-card"><h1>Play in landscape</h1><p>Rotate your device sideways for the full game layout.</p><p class="orientation-status" role="status">Your browser will switch to landscape where supported.</p><button type="button">Enter landscape</button></div>';
    document.body.append(orientationGate);
    const orientationStatus = orientationGate.querySelector('.orientation-status');
    const updateOrientationGate = () => {
      orientationGate.hidden = !matchMedia('(orientation: portrait)').matches;
    };
    orientationGate.querySelector('button').addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen)
          await document.documentElement.requestFullscreen();
        if (!screen.orientation?.lock)
          throw new Error('Rotate your device sideways; this browser cannot lock orientation.');
        await screen.orientation.lock('landscape');
      } catch {
        orientationStatus.textContent =
          'Rotate your device sideways to continue. Your browser does not allow orientation locking here.';
      }
      updateOrientationGate();
    });
    addEventListener('resize', updateOrientationGate);
    screen.orientation?.addEventListener('change', updateOrientationGate);
    updateOrientationGate();
  }
  if (isTouchDevice && canvas !== document.body) {
    touchControls = document.createElement('div');
    touchControls.className = 'touch-controls';
    touchControls.setAttribute('aria-label', 'Touch controls');
    touchControls.innerHTML =
      '<div class="touch-stick" role="group" aria-label="Movement joystick"><i></i></div>' +
      '<div class="touch-actions" role="group" aria-label="Actions">' +
      '<button type="button" class="touch-action touch-interact" data-touch-code="KeyF" aria-label="Interact">USE</button>' +
      '<button type="button" class="touch-action touch-guard" data-touch-action="guard" aria-label="Block with a melee weapon or aim with a blaster">BLOCK / AIM</button>' +
      '<button type="button" class="touch-action touch-ability" data-touch-code="KeyE" aria-label="Ability">PWR</button>' +
      '<button type="button" class="touch-action touch-dash" data-touch-code="ShiftLeft" aria-label="Sprint or dash">SPRINT</button>' +
      '<button type="button" class="touch-action touch-jump" data-touch-code="Space" aria-label="Jump">JUMP</button>' +
      '<button type="button" class="touch-action touch-fire" data-touch-action="fire" aria-label="Attack">FIRE</button>' +
      '</div>' +
      '<button type="button" class="touch-action touch-pause" data-touch-action="pause" aria-label="Pause">II</button>';
    document.body.append(touchControls);
    touchControls.classList.add('available');

    const dispatchKey = (type, code) => {
      const syntheticKey =
        code === 'Space'
          ? ' '
          : code === 'Escape'
            ? 'Escape'
            : code.replace(/^Key/, '').toLowerCase();
      window.dispatchEvent(
        new KeyboardEvent(type, { code, key: syntheticKey, bubbles: true, cancelable: true })
      );
    };
    const acquireKey = (source, code) => {
      let sources = touchKeys.get(code);
      if (!sources) {
        sources = new Set();
        touchKeys.set(code, sources);
        dispatchKey('keydown', code);
      }
      sources.add(source);
    };
    const releaseKey = (source, code) => {
      const sources = touchKeys.get(code);
      if (!sources?.delete(source)) return;
      if (sources.size === 0) {
        touchKeys.delete(code);
        dispatchKey('keyup', code);
      }
    };
    const stickElement = touchControls.querySelector('.touch-stick');
    const knob = stickElement.querySelector('i');
    let stickPointer = null;
    let stickKeys = new Set();
    const updateStick = (event) => {
      const rect = stickElement.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const max = rect.width * 0.34;
      let dx = event.clientX - cx;
      let dy = event.clientY - cy;
      const distance = Math.hypot(dx, dy);
      if (distance > max) {
        dx = (dx / distance) * max;
        dy = (dy / distance) * max;
      }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      touchMove = { x: dx / max, z: dy / max };
      const wanted = new Set();
      if (touchMove.x < -0.18) wanted.add('KeyA');
      if (touchMove.x > 0.18) wanted.add('KeyD');
      if (touchMove.z < -0.18) wanted.add('KeyW');
      if (touchMove.z > 0.18) wanted.add('KeyS');
      for (const code of stickKeys) if (!wanted.has(code)) releaseKey('stick', code);
      for (const code of wanted) {
        if (!stickKeys.has(code)) acquireKey('stick', code);
      }
      stickKeys = wanted;
    };
    const resetStick = () => {
      stickPointer = null;
      knob.style.transform = 'translate(0,0)';
      touchMove = null;
      for (const code of stickKeys) releaseKey('stick', code);
      stickKeys.clear();
    };
    stickElement.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      stickPointer = event.pointerId;
      stickElement.setPointerCapture(event.pointerId);
      updateStick(event);
    });
    stickElement.addEventListener('pointermove', (event) => {
      if (event.pointerId === stickPointer) updateStick(event);
    });
    stickElement.addEventListener('pointerup', (event) => {
      if (event.pointerId === stickPointer) resetStick();
    });
    stickElement.addEventListener('pointercancel', resetStick);

    for (const button of touchControls.querySelectorAll('[data-touch-code]')) {
      const code = button.dataset.touchCode;
      const press = (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        button.classList.add('active');
        acquireKey(button, code);
      };
      const release = (event) => {
        event.preventDefault();
        button.classList.remove('active');
        releaseKey(button, code);
      };
      button.addEventListener('pointerdown', press);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
    }
    const fireButton = touchControls.querySelector('[data-touch-action="fire"]');
    let firePointer = null;
    const mouseButton = (type, button) => {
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
            pointerType: 'touch',
            clientX: innerWidth / 2,
            clientY: innerHeight / 2,
            bubbles: true,
            cancelable: true,
          })
        )
      );
    };
    fireButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      firePointer = event.pointerId;
      fireButton.setPointerCapture(event.pointerId);
      fireButton.classList.add('active');
      mouseButton('down', 0);
    });
    const releaseFire = (event) => {
      event.preventDefault();
      if (event.pointerId !== firePointer) return;
      firePointer = null;
      fireButton.classList.remove('active');
      mouseButton('up', 0);
    };
    fireButton.addEventListener('pointerup', releaseFire);
    fireButton.addEventListener('pointercancel', releaseFire);

    const pauseButton = touchControls.querySelector('[data-touch-action="pause"]');
    pauseButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      dispatchKey('keydown', 'Escape');
      dispatchKey('keyup', 'Escape');
    });

    const guardButton = touchControls.querySelector('[data-touch-action="guard"]');
    let guardPointer = null;
    guardButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      guardPointer = event.pointerId;
      guardButton.setPointerCapture(event.pointerId);
      guardButton.classList.add('active');
      mouseButton('down', 2);
    });
    const releaseGuard = (event) => {
      event.preventDefault();
      if (event.pointerId !== guardPointer) return;
      guardPointer = null;
      guardButton.classList.remove('active');
      mouseButton('up', 2);
    };
    guardButton.addEventListener('pointerup', releaseGuard);
    guardButton.addEventListener('pointercancel', releaseGuard);

    releaseTouchControls = () => {
      resetStick();
      for (const code of touchKeys.keys()) dispatchKey('keyup', code);
      touchKeys.clear();
      if (firePointer !== null) mouseButton('up', 0);
      if (guardPointer !== null) mouseButton('up', 2);
      firePointer = guardPointer = null;
      touchControls
        .querySelectorAll('.active')
        .forEach((button) => button.classList.remove('active'));
    };
    addEventListener('blur', releaseTouchControls);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseTouchControls();
    });

    if (canvas.id === 'battlefield') {
      let lookPointer = null;
      let lookX = 0;
      let lookY = 0;
      canvas.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch') return;
        lookPointer = event.pointerId;
        lookX = event.clientX;
        lookY = event.clientY;
      });
      addEventListener('pointermove', (event) => {
        if (event.pointerId !== lookPointer) return;
        event.preventDefault();
        const dx = event.clientX - lookX;
        const dy = event.clientY - lookY;
        lookX = event.clientX;
        lookY = event.clientY;
        const props = {
          bubbles: true,
          clientX: innerWidth / 2,
          clientY: innerHeight / 2,
          movementX: dx,
          movementY: dy,
        };
        window.dispatchEvent(motion(new MouseEvent('mousemove', props), props));
        window.dispatchEvent(motion(new PointerEvent('pointermove', props), props));
      });
      addEventListener('pointerup', (event) => {
        if (event.pointerId === lookPointer) lookPointer = null;
      });
      addEventListener('pointercancel', (event) => {
        if (event.pointerId !== lookPointer) return;
        lookPointer = null;
      });
    }
  }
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
    if (touchControls) {
      const menu =
        document.querySelector('dialog[open]') ||
        document.querySelector('.field-challenge:not([hidden]) .field-challenge-card') ||
        document.querySelector(
          '.mission-arrival:not([hidden]),.blade-duel:not([hidden]),.mission-moment:not([hidden])'
        ) ||
        [
          ...document.querySelectorAll(
            '#briefing,#pause-panel,#result,#error,#pause-menu,#kaiju-briefing,#space-panel,#arena-config'
          ),
        ].find(
          (element) =>
            !element.hidden &&
            getComputedStyle(element).display !== 'none' &&
            getComputedStyle(element).visibility !== 'hidden'
        );
      touchControls.hidden = !!menu;
      if (menu) releaseTouchControls();
    }
    const settingsHost = document.querySelector('.pause-settings');
    if (settingsHost && settingsPanel.parentElement !== settingsHost)
      settingsHost.append(settingsPanel);
    const pad = navigator.getGamepads
      ? [...navigator.getGamepads()].find((p) => p?.connected && p.mapping === 'standard')
      : null;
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
      document.querySelector('.mission-arrival:not([hidden])') ||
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
