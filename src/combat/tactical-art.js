import { drawSpace, drawStarship } from '../modes/starfighter/space-art.js';
import { boardPath, canStrike } from './special-tactics.js';
const TAU = Math.PI * 2,
  visualPieces = new WeakMap(),
  boardCache = new WeakMap();
function legalCells(s) {
  const key = s.turn + ':' + s.selected;
  let cached = boardCache.get(s);
  if (cached?.key === key) return cached.cells;
  const p = s.pieces[s.selected],
    cells = new Map();
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 5; col++) {
      const enemy = s.opponents.find((e) => e.hp > 0 && e.col === col && e.row === row);
      cells.set(
        col + ',' + row,
        p?.hp > 0 && (enemy ? canStrike(s, p, enemy) : boardPath(s, p, { col, row }, p.move))
      );
    }
  boardCache.set(s, { key, cells });
  return cells;
}
function circle(c, x, y, r, color) {
  c.strokeStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}
export function drawFleet(c, s, effects = true) {
  drawSpace(c, s, effects);
  c.fillStyle = '#06162277';
  c.fillRect(0, 60, 900, 450);
  c.strokeStyle = '#69b8cb16';
  c.lineWidth = 1;
  for (let x = 0; x < 900; x += 45) {
    c.beginPath();
    c.moveTo(x, 60);
    c.lineTo(x, 510);
    c.stroke();
  }
  for (let y = 90; y < 510; y += 45) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(900, y);
    c.stroke();
  }
  c.strokeStyle = '#8ad4bf33';
  c.setLineDash([5, 9]);
  c.strokeRect(45, 325, 790, 70);
  c.setLineDash([]);
  const ship = (u, color, size, type) => {
    drawStarship(c, u.x, u.y, u.heading ?? 0, color, size, type, s.time);
    c.fillStyle = '#10212f';
    c.fillRect(u.x - 22, u.y + 32, 44, 3);
    c.fillStyle = color;
    c.fillRect(u.x - 22, u.y + 32, 44 * Math.max(0, u.hp / u.maxHp), 3);
  };
  ship(s.transport, '#dbc28c', 0.9, 'transport');
  for (const u of s.ships)
    if (u.hp > 0) {
      ship(u, '#84c6e7', 0.65, 'bomber');
      if (u.id === s.selected || s.groupSelected) circle(c, u.x, u.y, 34, '#e8cd93');
      if (u.goal) {
        c.strokeStyle = '#8dd2e277';
        c.setLineDash([4, 7]);
        c.beginPath();
        c.moveTo(u.x, u.y);
        c.lineTo(u.goal.x, u.goal.y);
        c.stroke();
        c.setLineDash([]);
        circle(c, u.goal.x, u.goal.y, 7, '#b7d7df');
      }
    }
  for (const u of s.hostiles)
    if (u.hp > 0) {
      if (u.relay) {
        c.fillStyle = '#2c3a51';
        c.strokeStyle = '#a2a5c077';
        c.beginPath();
        c.moveTo(u.x, u.y - 35);
        c.lineTo(u.x + 40, u.y);
        c.lineTo(u.x, u.y + 35);
        c.lineTo(u.x - 40, u.y);
        c.closePath();
        c.fill();
        c.stroke();
        circle(c, u.x, u.y, 18, '#c5a8ee');
        c.fillStyle = '#c5a8ee';
        c.fillRect(u.x - 28, u.y + 42, (56 * u.hp) / u.maxHp, 3);
      } else ship(u, '#d99c8b', 0.6, 'droid');
    }
  for (const t of s.tracers) {
    c.strokeStyle = t.friendly ? '#a2e6ff' : '#ffc197';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(t.x, t.y);
    c.lineTo(t.tx, t.ty);
    c.stroke();
    circle(c, t.tx, t.ty, 4, t.friendly ? '#d0f3ff' : '#ffc197');
  }
  circle(c, s.cursor.x, s.cursor.y, 12, '#e9d4a6');
  c.fillStyle = '#bed4d9';
  c.font = '10px monospace';
  c.fillText(
    s.groupSelected
      ? 'ALL ESCORTS SELECTED / F TO FORM UP'
      : 'Q SELECTS ALL ESCORTS / F COMMITS AN ORDER',
    25,
    482
  );
}
export function drawTacticalBoard(c, s) {
  const g = c.createRadialGradient(450, 270, 30, 450, 270, 500);
  g.addColorStop(0, '#1b3949');
  g.addColorStop(1, '#070f1e');
  c.fillStyle = g;
  c.fillRect(0, 60, 900, 450);
  c.fillStyle = '#061019';
  c.fillRect(207, 94, 488, 413);
  c.strokeStyle = '#5e9caa77';
  c.strokeRect(210, 83, 480, 414);
  c.fillStyle = '#224657';
  c.fillRect(210, 485, 480, 12);
  const selected = s.pieces[s.selected],
    cells = legalCells(s);
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 5; col++) {
      const x = 220 + col * 92,
        y = 90 + row * 80,
        enemy = s.opponents.find((p) => p.hp > 0 && p.col === col && p.row === row),
        legal = cells.get(col + ',' + row);
      c.fillStyle = (col + row) % 2 ? '#123245' : '#0c2333';
      c.fillRect(x + 2, y + 2, 88, 76);
      if (legal && (col !== selected.col || row !== selected.row)) {
        c.fillStyle = enemy ? '#d78d7533' : '#77d7c01a';
        c.fillRect(x + 5, y + 5, 82, 70);
      }
      c.strokeStyle = col === s.col && row === s.row ? '#f1d49b' : '#35647766';
      c.lineWidth = col === s.col && row === s.row ? 2 : 1;
      c.strokeRect(x + 2, y + 2, 88, 76);
      if (legal) {
        c.fillStyle = enemy ? '#f0ad8e' : '#a0d7ca';
        c.beginPath();
        c.arc(x + 13, y + 13, 2, 0, TAU);
        c.fill();
      }
    }
  for (const r of s.rocks) {
    const x = 239 + r.col * 92,
      y = 112 + r.row * 80;
    c.fillStyle = '#142d3f';
    c.fillRect(x + 5, y + 7, 51, 35);
    c.fillStyle = '#577a8a';
    c.fillRect(x, y, 51, 35);
    c.strokeStyle = '#aac5c755';
    c.strokeRect(x, y, 51, 35);
    c.fillStyle = '#d1dddd22';
    c.fillRect(x + 3, y + 3, 45, 3);
  }
  for (const [team, color] of [
    [s.pieces, '#91e1ec'],
    [s.opponents, '#f1a38e'],
  ])
    for (const p of team)
      if (p.hp > 0) {
        const target = { x: 266 + p.col * 92, y: 126 + p.row * 80 };
        let v = visualPieces.get(p);
        if (!v) {
          v = { ...target, time: s.time };
          visualPieces.set(p, v);
        }
        const dt = Math.max(0, Math.min(0.1, s.time - v.time)),
          follow = 1 - Math.exp(-dt * 18);
        v.x += (target.x - v.x) * follow;
        v.y += (target.y - v.y) * follow;
        v.time = s.time;
        const x = v.x,
          y = v.y;
        c.save();
        c.translate(x, y);
        c.strokeStyle = color;
        c.lineWidth = 1.5;
        c.fillStyle = color + '1c';
        c.beginPath();
        c.ellipse(0, 15, 24, 9, 0, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = color + '55';
        c.beginPath();
        if (p.name === 'Sentinel') {
          c.moveTo(-13, -18);
          c.lineTo(13, -18);
          c.lineTo(16, 2);
          c.lineTo(0, 14);
          c.lineTo(-16, 2);
        } else if (p.name === 'Striker') {
          c.moveTo(0, -28);
          c.lineTo(16, 9);
          c.lineTo(-16, 9);
        } else {
          c.moveTo(0, -22);
          c.lineTo(13, -6);
          c.lineTo(8, 12);
          c.lineTo(-8, 12);
          c.lineTo(-13, -6);
        }
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = color + '44';
        for (let line = -12; line < 11; line += 6) {
          c.beginPath();
          c.moveTo(-9, line);
          c.lineTo(9, line);
          c.stroke();
        }
        c.fillStyle = color;
        for (let i = 0; i < p.hp; i++) c.fillRect(-p.hp * 4 + i * 8, 29, 5, 3);
        if (team === s.pieces && p.id === s.selected) circle(c, 0, 0, 29, '#f3d7a3');
        c.restore();
      }
  const cell = { col: s.col, row: s.row },
    enemy = s.opponents.find((p) => p.hp > 0 && p.col === s.col && p.row === s.row);
  let hint = 'Select a friendly piece. Lit cells show legal actions.';
  if (selected?.hp > 0) {
    if (enemy && canStrike(s, selected, enemy))
      hint = `F: ${selected.damage} damage to ${enemy.name} (${enemy.hp} HP)`;
    else if (
      boardPath(s, selected, cell, selected.move) &&
      (cell.col !== selected.col || cell.row !== selected.row)
    ) {
      const danger = s.opponents
        .filter((p) => p.hp > 0 && canStrike(s, p, cell))
        .reduce((sum, p) => Math.max(sum, p.damage), 0);
      hint =
        'F: move here' +
        (danger
          ? ' / enemy can return ' + danger + ' damage'
          : ' / outside current enemy attack range');
    }
  }
  c.fillStyle = '#d5ddcb';
  c.font = '10px monospace';
  c.fillText(hint, 220, 505);
}
