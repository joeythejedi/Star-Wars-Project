export function drawChroniclePuzzle(ctx, s) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '19px system-ui';
  const node = (i, label, on = false) => {
    const x = 170 + (i % 4) * 155,
      y = 140 + Math.floor(i / 4) * 125;
    ctx.fillStyle = on ? '#327c70' : '#23465a';
    ctx.fillRect(x, y, 140, 95);
    ctx.strokeStyle = s.selected === i ? '#ffdf96' : '#75b7cc';
    ctx.lineWidth = s.selected === i ? 4 : 1;
    ctx.strokeRect(x, y, 140, 95);
    ctx.fillStyle = '#e5f3f5';
    ctx.fillText(label, x + 70, y + 54);
  };
  ctx.fillStyle = '#bbdce8';
  if (s.kind === 'patrol') {
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) {
        const px = 250 + x * 60,
          py = 55 + y * 60;
        ctx.fillStyle = (x === 1 || x === 3) && y === 2 ? '#546778' : '#203849';
        ctx.fillRect(px, py, 56, 56);
        ctx.fillStyle = '#b9e6e8';
        if ((x === 1 || x === 3) && y === 2) ctx.fillText('×', px + 28, py + 35);
        if (x === 4 && y === 0) ctx.fillText('EXIT', px + 28, py + 35);
        if (x === 2 && y === 2 && !s.key) {
          ctx.fillStyle = '#ffcf77';
          ctx.fillText('KEY', px + 28, py + 35);
        }
        if ((y === 1 && x === (s.turn + 1) % 5) || (y === 3 && x === 4 - ((s.turn + 1) % 5))) {
          ctx.fillStyle = '#b9c6d8';
          ctx.fillText('↓', px + 28, py + 34);
        }
        if ((y === 1 && x === s.turn % 5) || (y === 3 && x === 4 - (s.turn % 5))) {
          ctx.fillStyle = '#f07878';
          ctx.fillText('⚠', px + 28, py + 34);
        }
        if (x === s.x && y === s.y) {
          ctx.fillStyle = '#7de4c4';
          ctx.fillText('●', px + 28, py + 35);
        }
      }
    ctx.fillStyle = '#b9e6e8';
    ctx.fillText(s.key ? 'Key secured · reach EXIT' : 'Collect the key, then reach EXIT', 400, 385);
  } else if (s.kind === 'reactor') {
    ctx.fillText('COUPLED CAPACITORS · 1–3 / click · Space turns selected', 400, 80);
    for (let i = 0; i < 3; i++) {
      const x = 170 + i * 155;
      node(i, `${i + 1}: ${s.values[i]} / ${s.target[i]}`, s.values[i] === s.target[i]);
      ctx.fillStyle = '#79d3ed';
      ctx.font = '14px system-ui';
      ctx.fillText('+1 here → +2 next', x + 70, 270);
      ctx.font = '19px system-ui';
    }
    ctx.fillStyle = '#b9e6e8';
    ctx.fillText('Values cycle 0 → 1 → 2 → 3 → 0', 400, 345);
  } else if (s.kind === 'signal') {
    const pos = (i) => [240 + (i % 4) * 155, 187 + Math.floor(i / 4) * 125];
    ctx.strokeStyle = '#52758a';
    ctx.lineWidth = 3;
    s.edges.forEach((links, i) =>
      links.forEach((j) => {
        const a = pos(i),
          b = pos(j);
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.lineTo(...b);
        ctx.stroke();
      })
    );
    for (let i = 0; i < 8; i++)
      node(i, `${i + 1}${i === 0 ? ' IN' : i === 3 ? ' OUT' : ''}`, s.visited.includes(i));
    ctx.fillText(
      `Current node ${s.cursor + 1} · available: ${s.edges[s.cursor]
        .filter((i) => !s.visited.includes(i))
        .map((i) => i + 1)
        .join(', ')}`,
      400,
      90
    );
  } else if (s.kind === 'cipher') {
    ctx.fillText(
      `Calibration: 1 → ${s.offset + 1}    Transmission: ${s.code[s.round] + 1}    Decoded ${s.round}/3`,
      400,
      85
    );
    for (let i = 0; i < 8; i++) node(i, String(i + 1));
  } else if (s.kind === 'breaker') {
    ctx.fillText(
      `Required load ${s.target} · connected ${s.loads.reduce((a, v, i) => a + (s.on[i] ? v : 0), 0)} · Enter tests`,
      400,
      85
    );
    s.loads.forEach((v, i) => node(i, `${i + 1}: ${v} units`, s.on[i]));
  } else {
    const o = s.orders[s.round] || s.orders[0];
    ctx.fillText(`Order ${s.round + 1}/4: ${o.icon} / ${o.weight} tonnes`, 400, 85);
    s.items.forEach((v, i) => node(i, `${i + 1}: ${v.icon} / ${v.weight}t`));
  }
  ctx.font = '14px system-ui';
  ctx.fillStyle = '#ead5ad';
  const lines = [];
  let line = '';
  for (const word of s.feedback.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > 750) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  lines.forEach((text, i) => ctx.fillText(text, 400, 425 - (lines.length - 1 - i) * 18));
  ctx.restore();
}
