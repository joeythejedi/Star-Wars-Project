import { drawFleet, drawTacticalBoard } from '../combat/tactical-art.js';
import {
  drawLandingLandscape,
  drawShuttle,
  drawApproach,
  drawOverwatchScene,
  drawOverwatchFigure,
  drawScopeFinish,
} from '../story/operation-art.js';
import { specialObjective } from '../story/special-operations.js';
const text = (c, t, x, y, size = 13, color = '#c4dce8') => {
  c.fillStyle = color;
  c.font = `${size}px monospace`;
  c.fillText(t, x, y);
};
function ring(c, x, y, r, color) {
  c.strokeStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}
function hull(c, u, color, size = 18) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(u.x + size, u.y);
  c.lineTo(u.x - size, u.y - size * 0.6);
  c.lineTo(u.x - size * 0.55, u.y);
  c.lineTo(u.x - size, u.y + size * 0.6);
  c.closePath();
  c.fill();
  c.fillStyle = '#07101a';
  c.fillRect(u.x - 20, u.y + 22, 40, 4);
  c.fillStyle = color;
  c.fillRect(u.x - 20, u.y + 22, 40 * Math.max(0, u.hp / u.maxHp), 4);
}
export function drawSpecial(c, s, { effects = true } = {}) {
  c.fillStyle = '#08131f';
  c.fillRect(0, 0, 900, 560);
  for (let i = 0; i < 65; i++) {
    c.fillStyle = i % 3 ? '#97bad844' : '#c8e4f0';
    c.fillRect((i * 137) % 900, (i * 73) % 560, 1, 1);
  }
  c.strokeStyle = '#34536a44';
  c.lineWidth = 1;
  for (let x = 0; x < 900; x += 45) {
    c.beginPath();
    c.moveTo(x, 75);
    c.lineTo(x, 510);
    c.stroke();
  }
  for (let y = 90; y < 510; y += 45) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(900, y);
    c.stroke();
  }

  if (s.game === 'lander') {
    drawLandingLandscape(c, s, effects);
    drawApproach(c, s);
    s.pads.forEach((p, i) => {
      c.fillStyle = i === s.pad ? '#93dfbd' : '#647887';
      c.fillRect(p.x - 65, p.y, 130, 9);
      c.fillRect(p.x - 60, p.y - 14, 4, 14);
      c.fillRect(p.x + 56, p.y - 14, 4, 14);
      text(c, i < s.pad ? 'DELIVERED' : `PAD ${i + 1}`, p.x - 25, p.y + 28, 10);
    });
    drawShuttle(c, s);

    text(
      c,
      `ALT ${Math.max(0, Math.round(510 - s.y))}   Vx ${Math.round(s.vx)}   Vy ${Math.round(s.vy)}`,
      575,
      78
    );
    text(c, `GEAR ${s.gear ? 'DOWN' : 'UP'}   FUEL ${Math.round(s.fuel)}%`, 575, 100);
    text(c, 'SAFE: |Vx| < 45 / Vy < 65', 575, 123, 11, '#92d7b9');
  } else if (s.game === 'fleet') {
    drawFleet(c, s, effects);
  } else if (s.game === 'overwatch') {
    drawOverwatchScene(c, s);
    for (const t of s.targets)
      if (!t.dead) {
        drawOverwatchFigure(c, t, s.time);
        text(c, Math.ceil(t.fire) + 's', t.x - 8, t.y - 35, 9, '#f4bc92');
        if (t.fire < 2) ring(c, t.x, t.y, 27, '#ffb491');
      }
    for (const u of s.evacuees) {
      drawOverwatchFigure(c, u, s.time, true);
      text(c, 'CIV', u.x - 10, u.y + 30, 8, '#8bd7bb');
    }
    drawScopeFinish(c, s);
    const r = s.reticle;
    c.strokeStyle = s.shotFlash ? '#fff0b9' : '#c0e4e7';
    c.lineWidth = 1;
    ring(c, r.x, r.y, 42 + 10 * (1 - s.scope), c.strokeStyle);
    c.beginPath();
    c.moveTo(r.x - 70, r.y);
    c.lineTo(r.x - 15, r.y);
    c.moveTo(r.x + 15, r.y);
    c.lineTo(r.x + 70, r.y);
    c.moveTo(r.x, r.y - 65);
    c.lineTo(r.x, r.y - 12);
    c.moveTo(r.x, r.y + 12);
    c.lineTo(r.x, r.y + 65);
    c.stroke();
    c.fillRect(r.x - 1, r.y - 1, 2, 2);
    text(
      c,
      `MAG ${s.ammo}/5   ${s.reload > 0 ? 'RELOADING ' + s.reload.toFixed(1) + 's' : s.scope > 0.7 ? 'SCOPE STEADY' : 'HOLD SHIFT TO STEADY'}`,
      30,
      90
    );
  } else if (s.game === 'recon') {
    c.save();
    c.translate(450, 280);
    c.rotate(s.time * 0.46);
    c.fillStyle = '#f4a27e16';
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 520, -0.25, 0.25);
    c.closePath();
    c.fill();
    c.restore();
    for (const n of s.signals) {
      ring(c, n.x, n.y, 35, n.uploaded ? '#6b8e85' : '#8fbed1');
      ring(c, n.x, n.y, 10, '#e3cd9f');
      text(
        c,
        n.uploaded ? 'UPLOADED' : n.scan > 0.6 || s.reveal > 0 ? n.frequency + ' kHz' : 'UNKNOWN',
        n.x - 31,
        n.y + 53,
        11
      );
      if (n.scan) {
        c.fillStyle = '#a4dbcd';
        c.fillRect(n.x - 30, n.y - 49, (60 * n.scan) / 2, 4);
      }
    }
    ring(c, s.cursor.x, s.cursor.y, 40, '#e7d1a4');
    text(c, 'AUTHENTIC BAND: 40–60 kHz', 30, 78, 12, '#a4dbcd');
  } else if (s.game === 'holotactics') {
    drawTacticalBoard(c, s);
    text(c, 'SENTINEL  MOVE 1 / HIT 1', 25, 150, 10);
    text(c, 'STRIKER   MOVE 2 / HIT 2', 25, 177, 10);
    text(c, 'SCOUT     MOVE 2 / RANGE 2', 25, 204, 10);
    text(c, 'Blue: yours', 25, 265, 12, '#92d5ed');
    text(c, 'Red: opposition', 25, 289, 12, '#f1a994');
  }
  text(
    c,
    {
      lander: 'AUXILIARY SHUTTLE / MANUAL APPROACH',
      fleet: 'FLEET COMMAND / TACTICAL OVERVIEW',
      overwatch: 'OVERWATCH / EVACUATION CORRIDOR',
      recon: 'SIGNAL RECONNAISSANCE',
      holotactics: 'HOLOGRAPHIC SKIRMISH',
    }[s.game],
    28,
    35,
    15,
    '#edcc98'
  );
  c.fillStyle = '#07111de8';
  c.fillRect(0, 510, 900, 50);
  text(
    c,
    s.feedbackTime > 0 ? s.feedback : specialObjective(s),
    25,
    539,
    12,
    s.feedbackTime > 0 ? '#ecd6a9' : '#b9d8e6'
  );
}
