import { drawChroniclePuzzle } from './chronicle-puzzle-view.js';
import { drawWorkshop } from './terminal-workshop-view.js';
export function drawLightGrid(ctx, lights, hintIndex) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '22px system-ui';
  for (let i = 0; i < 9; i++) {
    const x = 250 + (i % 3) * 100,
      y = 70 + Math.floor(i / 3) * 100;
    ctx.fillStyle = lights[i] ? '#e3bc6b' : '#253b48';
    ctx.fillRect(x + 5, y + 5, 90, 90);
    ctx.fillStyle = lights[i] ? '#17242e' : '#b2c9d6';
    ctx.fillText(String(i + 1), x + 50, y + 60);
    if (hintIndex === i) {
      ctx.strokeStyle = '#74d9ff';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 8, y + 8, 84, 84);
    }
  }
  ctx.restore();
}
export function drawTerminalPuzzle(ctx, s) {
  if (['signal', 'cipher', 'breaker', 'manifest', 'patrol', 'reactor'].includes(s.kind))
    return drawChroniclePuzzle(ctx, s);
  if (['cargo', 'valves'].includes(s.kind)) return drawWorkshop(ctx, s);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '20px system-ui';
  if (s.kind === 'memory') {
    const shown = s.length * 0.8 + 0.7 - s.showing;
    const index = Math.floor(shown / 0.8);
    const lit =
      s.showing > 0 && index < s.length && shown % 0.8 < 0.55
        ? s.sequence[index]
        : s.flashTime > 0
          ? s.flash
          : -1;
    for (let i = 0; i < 4; i++) {
      const x = 210 + (i % 2) * 200,
        y = 55 + Math.floor(i / 2) * 155;
      ctx.fillStyle = lit === i ? '#80ddf7' : '#284b61';
      ctx.fillRect(x, y, 180, 135);
      ctx.strokeStyle = '#87bed4';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 180, 135);
      ctx.fillStyle = lit === i ? '#102536' : '#c5e2ef';
      ctx.fillText(String(i + 1), x + 90, y + 78);
    }
    ctx.fillStyle = '#c6e7f5';
    ctx.fillText(
      s.showing > 0 ? 'WATCH THE SIGNALS' : `REPEAT · ${s.entered}/${s.length}`,
      400,
      400
    );
  } else {
    const frequency = s.kind === 'frequency';
    const target = frequency ? (s.targets[s.round] ?? 0.5) : s.center;
    const width = frequency ? s.tolerance * 2 : s.width;
    ctx.fillStyle = '#263f50';
    ctx.fillRect(80, 170, 640, 85);
    ctx.fillStyle = frequency ? '#448fae' : '#4fba86';
    ctx.fillRect(80 + (target - width / 2) * 640, 170, width * 640, 85);
    const needle = frequency ? s.needle : s.phase;
    ctx.fillStyle = '#ffe2a1';
    ctx.fillRect(80 + needle * 640 - 3, 155, 6, 115);
    ctx.fillStyle = '#c9e2ef';
    ctx.fillText(
      frequency ? 'HOLD SPACE IN THE BLUE BAND' : 'PRESS SPACE IN THE GREEN BAND',
      400,
      110
    );
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < s.round ? '#87dfb2' : '#314e61';
      ctx.fillRect(280 + i * 90, 320, 65, 15);
    }
    if (frequency) {
      ctx.fillStyle = '#99e9f8';
      ctx.fillRect(80, 280, 640 * Math.min(1, s.charge / 0.7), 6);
    }
  }
  ctx.font = '15px system-ui';
  ctx.fillStyle = '#e3cd9c';
  ctx.fillText(s.feedback, 400, 430);
  ctx.restore();
}
