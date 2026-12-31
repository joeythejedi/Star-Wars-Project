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
