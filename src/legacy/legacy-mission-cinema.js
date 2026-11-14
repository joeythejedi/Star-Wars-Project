const colors = {
  ice: ['#243a50', '#a6c9dc'],
  forest: ['#19372f', '#5a8d64'],
  desert: ['#382b24', '#c59962'],
  foundry: ['#392923', '#ba7750'],
  city: ['#1d2e43', '#7992b2'],
};
export function drawLegacyCinema(ctx, chapter, phase, time, kind = 'ground') {
  const width = 900,
    height = 560,
    [sky, land] = colors[chapter.backdrop] || colors.city;
  ctx.save();
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? '#b4c8da' : '#f2e7d4';
    ctx.globalAlpha = 0.3 + (i % 5) * 0.12;
    ctx.fillRect((i * 137) % 900, (i * 83) % 560, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
  const globe = ctx.createRadialGradient(560, 180, 15, 610, 250, 230);
  globe.addColorStop(0, land);
  globe.addColorStop(1, sky);
  ctx.fillStyle = globe;
  ctx.beginPath();
  ctx.arc(620, 250, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(
    phase === 'outro' ? 290 + time * 160 : 580 - time * 100,
    phase === 'outro' ? 340 - time * 50 : 180 + time * 50
  );
  const scale = phase === 'outro' ? Math.max(0.25, 1 - time * 0.3) : 0.7 + time * 0.15;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#d1d8d3';
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(65, 30);
  ctx.lineTo(0, 15);
  ctx.lineTo(-65, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8c5350';
  ctx.fillRect(-12, -8, 24, 48);
  ctx.fillStyle = '#8ed7f4';
  ctx.fillRect(-9, 36, 18, 14 + Math.sin(time * 25) * 4);
  ctx.restore();
  ctx.fillStyle = '#04090e';
  ctx.fillRect(0, 0, 900, 42);
  ctx.fillRect(0, 518, 900, 42);
  ctx.fillStyle = '#e4c386';
  ctx.font = '13px monospace';
  ctx.fillText((chapter.location || 'OUTER RIM').toUpperCase(), 45, 390);
  ctx.fillStyle = '#f3eee1';
  ctx.font = 'bold 28px system-ui';
  const title = phase === 'outro' ? 'Extraction complete' : chapter.title;
  ctx.fillText(title.length > 52 ? title.slice(0, 49) + '…' : title, 45, 432);
  ctx.font = '14px system-ui';
  ctx.fillStyle = '#b5cfdb';
  ctx.fillText(
    phase === 'outro'
      ? 'Survivors aboard · leaving the operation zone'
      : kind === 'flight'
        ? 'Flight inbound · prepare to engage'
        : 'Insertion complete · prepare for your objective',
    45,
    464
  );
  ctx.font = '12px system-ui';
  ctx.fillText('Enter or click to continue', 660, 541);
  ctx.restore();
}
export function playLegacyDeparture(chapter, kind, done) {
  const panel = document.createElement('section');
  panel.className = 'legacy-mission-cinema';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Mission departure');
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const button = document.createElement('button');
  button.textContent = 'Continue · Enter';
  panel.append(canvas, button);
  document.body.append(panel);
  let finished = false,
    raf = 0,
    previous = performance.now(),
    clock = 0;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', key, true);
    panel.remove();
    done();
  }
  function key(event) {
    if (['Enter', 'Escape', 'Space'].includes(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      finish();
    }
  }
  window.addEventListener('keydown', key, true);
  button.onclick = finish;
  canvas.onclick = finish;
  function frame(now) {
    clock += Math.min(0.05, (now - previous) / 1000);
    previous = now;
    drawLegacyCinema(canvas.getContext('2d'), chapter, 'outro', clock, kind);
    if (clock >= 2.4) finish();
    else raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  button.focus();
}
