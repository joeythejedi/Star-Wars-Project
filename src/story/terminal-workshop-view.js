export function drawWorkshop(ctx, s) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '17px system-ui';
  if (s.kind === 'cargo') {
    const size = 65,
      left = 172,
      top = 45;
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 7; x++) {
        const wall = x === 0 || x === 6 || y === 0 || y === 4 || (x === 3 && y === 2);
        ctx.fillStyle = wall ? '#4c6576' : '#182e3f';
        ctx.fillRect(left + x * size, top + y * size, size - 3, size - 3);
      }
    for (const [x, y] of s.pads) {
      ctx.strokeStyle = '#8ad8f0';
      ctx.lineWidth = 3;
      ctx.strokeRect(left + x * size + 6, top + y * size + 6, 50, 50);
    }
    for (const [x, y] of s.crates) {
      const done = s.pads.some((p) => p[0] === x && p[1] === y);
      ctx.fillStyle = done ? '#78c99e' : '#d4a569';
      ctx.fillRect(left + x * size + 12, top + y * size + 12, 38, 38);
      ctx.strokeStyle = '#59432f';
      ctx.strokeRect(left + x * size + 18, top + y * size + 18, 26, 26);
    }
    ctx.fillStyle = '#d4efff';
    ctx.beginPath();
    ctx.arc(left + (s.x + 0.48) * size, top + (s.y + 0.48) * size, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bad9e6';
    ctx.fillText(`Cargo bay ${s.round + 1}/2 · push, do not pull · R resets`, 400, 395);
  } else {
    for (let i = 0; i < 3; i++) {
      const x = 160 + i * 200;
      ctx.fillStyle = '#233e51';
      ctx.fillRect(x, 65, 80, 255);
      ctx.fillStyle = '#80bad6';
      ctx.fillRect(x, 65 + (1 - s.targets[i] - s.tolerance) * 255, 80, s.tolerance * 510);
      ctx.fillStyle = '#dfbd76';
      ctx.fillRect(x + 14, 65 + (1 - s.values[i]) * 255, 52, s.values[i] * 255);
      ctx.strokeStyle = i === s.selected ? '#e6f8ff' : '#547080';
      ctx.lineWidth = i === s.selected ? 4 : 2;
      ctx.strokeRect(x - 4, 61, 88, 263);
      ctx.fillStyle = '#e2eaf0';
      ctx.fillText(String(i + 1), x + 40, 350);
    }
    ctx.fillStyle = '#82d4b1';
    ctx.fillRect(160, 375, 480 * Math.min(1, s.stable / 2), 8);
  }
  ctx.fillStyle = '#cbdce5';
  ctx.font = '14px system-ui';
  ctx.fillText(s.feedback, 400, 430);
  ctx.restore();
}
