// Simulation stays at 60 Hz. Rendering may run at any display refresh rate.
export const STEP = 1 / 60;
export function movingObjects(s) {
  return [
    s,
    ...[
      'enemies',
      'bullets',
      'allies',
      'squad',
      'particles',
      'missiles',
      'enemyMissiles',
      'asteroids',
      'ships',
      'hostiles',
      'targets',
      'evacuees',
    ].flatMap((k) => s[k] || []),
    s.saber,
    s.courier,
    s.transport,
    s.convoy,
  ].filter((o) => o && Number.isFinite(o.x) && Number.isFinite(o.y));
}
export function capturePoses(s) {
  return new Map(movingObjects(s).map((o) => [o, { x: o.x, y: o.y, angle: o.angle }]));
}
export function interpolateScene(s, previous, alpha, draw) {
  const restored = [];
  for (const o of movingObjects(s)) {
    const p = previous?.get(o);
    if (!p || Math.hypot(p.x - o.x, p.y - o.y) > 120) continue;
    restored.push([o, o.x, o.y, o.angle]);
    o.x = p.x + (o.x - p.x) * alpha;
    o.y = p.y + (o.y - p.y) * alpha;
    if (Number.isFinite(p.angle) && Number.isFinite(o.angle))
      o.angle =
        p.angle + Math.atan2(Math.sin(o.angle - p.angle), Math.cos(o.angle - p.angle)) * alpha;
  }
  try {
    draw();
  } finally {
    for (const [o, x, y, a] of restored) {
      o.x = x;
      o.y = y;
      if (a !== undefined) o.angle = a;
    }
  }
}
export function bufferGroundActions(s, input, dt) {
  s.dashQueue = Math.max(0, (s.dashQueue || 0) - dt);
  s.heavyQueue = Math.max(0, (s.heavyQueue || 0) - dt);
  if (input.interact) {
    s.dashQueue = 0;
    s.heavyQueue = 0;
  } else {
    if (input.dash && !s.rawDash) s.dashQueue = 0.16;
    if (input.heavy && !s.rawHeavy) s.heavyQueue = 0.16;
  }
  s.rawDash = !!input.dash;
  s.rawHeavy = !!input.heavy;
  return { ...input, dash: s.dashQueue > 0, heavy: s.heavyQueue > 0 };
}
export function segmentDistance(p, a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
export function attachAnalogPad(view, signal) {
  const pad = document.querySelector('.direction-pad');
  if (!pad) return;
  pad.classList.add('analog-ready');
  let pointer = null;
  const release = () => {
    pointer = null;
    view.touchMove = null;
    pad.style.setProperty('--stick-x', '0px');
    pad.style.setProperty('--stick-y', '0px');
    pad.classList.remove('analog-active');
  };
  const move = (e) => {
    if (e.pointerId !== pointer) return;
    const r = pad.getBoundingClientRect(),
      radius = Math.min(r.width, r.height) * 0.42;
    let x = (e.clientX - r.left - r.width / 2) / radius,
      y = (e.clientY - r.top - r.height / 2) / radius,
      length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    view.touchMove = length < 0.15 ? { x: 0, y: 0 } : { x, y };
    pad.style.setProperty('--stick-x', x * 22 + 'px');
    pad.style.setProperty('--stick-y', y * 22 + 'px');
  };
  pad.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' || view.paused || view.stopped) return;
      pointer = e.pointerId;
      pad.setPointerCapture(pointer);
      pad.classList.add('analog-active');
      move(e);
      e.preventDefault();
    },
    { signal, capture: true }
  );
  pad.addEventListener('pointermove', move, { signal });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(name, release, { signal });
  window.addEventListener('blur', release, { signal });
  view.releaseAnalog = release;
}
