const eventName = 'outer-rim-sound-caption';
export function captionBearing(position, listener, forward) {
  if (!position || !listener || !forward) return '';
  const x = position.x - listener.x,
    z = position.z - listener.z;
  if (Math.hypot(x, z) < 2) return 'nearby';
  const front = x * forward.x + z * forward.z,
    side = x * forward.z - z * forward.x;
  return front < -Math.abs(side) * 0.7
    ? 'behind'
    : Math.abs(side) > Math.abs(front) * 0.45
      ? side > 0
        ? 'left'
        : 'right'
      : 'ahead';
}
export function publishSoundCaption(text, position) {
  globalThis.document?.dispatchEvent?.(new CustomEvent(eventName, { detail: { text, position } }));
}
export function createSoundCaptions(parent = document.body) {
  const panel = document.createElement('aside');
  panel.className = 'sound-captions';
  panel.setAttribute('aria-label', 'Sound captions');
  panel.style.cssText =
    'position:fixed;right:20px;bottom:210px;max-width:260px;background:#132837e8;color:#e6f5ff;padding:8px 12px;font:12px/1.5 system-ui;z-index:5;pointer-events:none';
  panel.hidden = true;
  parent.append(panel);
  let queue = [],
    clock = 0,
    last = '',
    lastTime = -99,
    position = null,
    forward = null,
    enabled = true,
    rendered = '';
  const settings = () => {
    try {
      enabled =
        JSON.parse(localStorage.getItem('outer-rim-voice-settings-v1') || '{}').soundCaptions !==
        false;
    } catch {
      enabled = true;
    }
    if (!enabled) {
      queue = [];
      panel.hidden = true;
    }
  };
  settings();
  const hear = (e) => {
    if (!enabled || typeof e.detail?.text !== 'string') return;
    const text = e.detail.text.slice(0, 120);
    if (text === last && clock - lastTime < 0.8) return;
    last = text;
    lastTime = clock;
    queue.push({ text, position: e.detail.position, remaining: 2.2 });
    queue = queue.slice(-2);
  };
  document.addEventListener(eventName, hear);
  document.addEventListener('outer-rim-caption-settings', settings);
  return {
    update(dt, active, listener, heading) {
      position = listener;
      forward = heading;
      if (active) {
        clock += dt;
        for (const q of queue) q.remaining -= dt;
        queue = queue.filter((q) => q.remaining > 0);
      }
      panel.hidden = !active || !enabled || !queue.length;
      const lines = queue.map((q) => {
        const bearing = captionBearing(q.position, position, forward);
        return `♪ ${q.text}${bearing ? ' · ' + bearing : ''}`;
      });
      const signature = lines.join('\n');
      if (signature === rendered) return;
      rendered = signature;
      panel.replaceChildren();
      for (const text of lines) {
        const line = document.createElement('div');
        line.textContent = text;
        panel.append(line);
      }
    },
    dispose() {
      document.removeEventListener(eventName, hear);
      document.removeEventListener('outer-rim-caption-settings', settings);
      panel.remove();
    },
  };
}
