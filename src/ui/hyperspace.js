// Paint the streaks once. The compositor can keep flying while the game builds the world.
(() => {
  if (!document.documentElement.classList.contains('ship-deployment')) return;
  const loading = document.querySelector('.deployment-loading');
  try {
    if (JSON.parse(localStorage.getItem('outer-rim-qol-v1'))?.motion)
      loading.classList.add('still');
  } catch {
    // CSS still respects the system setting when storage is disabled.
  }
  // Input belongs only to the loading screen. Never wait for a key to deploy.
  const ship = loading.querySelector('.jump-ship');
  const held = new Set();
  const events = new AbortController();
  const options = { signal: events.signal };
  let x = 0,
    y = 0,
    previous = performance.now();
  const direction = (positive, negative) => Number(held.has(positive)) - Number(held.has(negative));
  const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value));
  function move(dt) {
    const dx = direction('KeyD', 'KeyA'),
      dy = direction('KeyS', 'KeyW');
    if (dx || dy) {
      const step = (Math.min(innerWidth, innerHeight) * 0.62 * dt) / Math.hypot(dx, dy);
      x = clamp(x + dx * step, Math.max(0, (innerWidth - ship.offsetWidth) / 2 - 8));
      y = clamp(y + dy * step, innerHeight * 0.27);
      ship.style.translate = `calc(-50% + ${x}px) calc(-50% + ${y}px)`;
      ship.style.rotate =
        loading.classList.contains('still') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
          ? '0deg'
          : `${dx * 9}deg`;
    } else ship.style.rotate = '0deg';
  }
  function steer(now) {
    if (!loading.isConnected) {
      events.abort();
      return;
    }
    move(Math.min(0.06, Math.max(0, (now - previous) / 1000)));
    previous = now;
    requestAnimationFrame(steer);
  }
  addEventListener(
    'keydown',
    (event) => {
      if (
        !loading.isConnected ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)
      )
        return;
      event.preventDefault();
      ship.style.animation = 'none';
      held.add(event.code);
      // Register a tap even when the renderer is busy and skips a frame.
      if (!event.repeat) move(0.035);
    },
    options
  );
  addEventListener('keyup', (event) => held.delete(event.code), options);
  addEventListener('blur', () => held.clear(), options);
  requestAnimationFrame(steer);

  const tunnel = loading.querySelector('.jump-tunnel');
  const stars = document.createElement('canvas');
  stars.width = stars.height = 1200;
  const ctx = stars.getContext('2d');
  if (!ctx) return;
  for (let i = 0; i < 1250; i++) {
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const distance = 38 + Math.random() ** 1.6 * 562;
    const length = distance * (0.05 + Math.random() * 0.48);
    const bright = i % 7 === 0;
    ctx.strokeStyle = bright ? '#e1fcff' : '#528eff';
    ctx.globalAlpha = Math.random() * (bright ? 0.95 : 0.48);
    ctx.lineWidth = 0.45 + (Math.random() ** 3 * distance) / 132;
    ctx.beginPath();
    ctx.moveTo(600 + x * (distance - length), 600 + y * (distance - length));
    ctx.lineTo(600 + x * distance, 600 + y * distance);
    ctx.stroke();
  }
  tunnel.append(stars);
  for (let i = 1; i < 3; i++) {
    const layer = stars.cloneNode();
    layer.getContext('2d').drawImage(stars, 0, 0);
    tunnel.append(layer);
  }
})();
