// Original procedural scenery; decorative only, with no downloaded assets.
const cache = new Map();
const natural = new Set(['desert', 'canyon', 'jungle', 'village', 'witch', 'crystal']);
function randomFor(key) {
  let n = 2166136261;
  for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
function surface(backdrop) {
  if (cache.has(backdrop)) return cache.get(backdrop);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const c = canvas.getContext('2d'),
    rnd = randomFor(backdrop),
    outdoor = natural.has(backdrop);
  if (outdoor) {
    const sand = ['desert', 'canyon'].includes(backdrop);
    for (let i = 0; i < 380; i++) {
      const x = rnd() * 900,
        y = rnd() * 560,
        r = 1 + rnd() * 3;
      c.fillStyle = sand ? '#e5b88616' : '#a3c7b015';
      c.fillRect(x, y, r * 2, 0.7);
      if (i % 7 === 0) {
        c.fillStyle = '#020b1645';
        c.beginPath();
        c.ellipse(x + 3, y + 4, r * 2, r, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = sand ? '#b49a7738' : '#647c7340';
        c.beginPath();
        c.moveTo(x - r, y);
        c.lineTo(x, y - r);
        c.lineTo(x + r * 2, y);
        c.lineTo(x + r, y + r);
        c.closePath();
        c.fill();
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = rnd() * 900,
        y = rnd() * 560;
      c.strokeStyle = sand ? '#d8b18613' : '#75998419';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 20, y - 12, x + 50, y + 13, x + 80, y - 3);
      c.stroke();
    }
  } else {
    for (let y = 25; y < 560; y += 78)
      for (let x = -40 + (Math.floor(y / 78) % 2) * 65; x < 900; x += 130) {
        c.strokeStyle = '#02091355';
        c.strokeRect(x, y, 128, 76);
        c.strokeStyle = '#b0d5dd0e';
        c.beginPath();
        c.moveTo(x + 2, y + 75);
        c.lineTo(x + 127, y + 75);
        c.stroke();
        c.fillStyle = '#bed4dc20';
        for (const dx of [6, 121]) for (const dy of [6, 69]) c.fillRect(x + dx, y + dy, 1.5, 1.5);
      }
    for (let i = 0; i < 95; i++) {
      const x = rnd() * 900,
        y = rnd() * 560;
      c.strokeStyle = '#b5ccd014';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 3 + rnd() * 16, y - 1 - rnd() * 3);
      c.stroke();
    }
    for (const x of [18, 876]) {
      c.fillStyle = '#030b1640';
      c.fillRect(x, 0, 6, 560);
      for (let y = 20; y < 550; y += 56) {
        c.fillStyle = '#96d7e53a';
        c.fillRect(x + 2, y, 2, 20);
      }
    }
  }
  const warm = ['desert', 'canyon', 'foundry', 'witch'].includes(backdrop);
  const spill = c.createRadialGradient(90, 25, 0, 90, 25, 420);
  spill.addColorStop(0, warm ? '#e8b47716' : '#8acfe918');
  spill.addColorStop(1, '#00000000');
  c.fillStyle = spill;
  c.fillRect(0, 0, 900, 560);
  // Shallow atmosphere at the edges leaves the playable centre legible.
  const edge = c.createLinearGradient(0, 0, 0, 560);
  edge.addColorStop(0, '#a1c9df0d');
  edge.addColorStop(0.3, '#a1c9df00');
  edge.addColorStop(0.8, '#02081300');
  edge.addColorStop(1, '#02081335');
  c.fillStyle = edge;
  c.fillRect(0, 0, 900, 560);
  if (cache.size >= 20) cache.delete(cache.keys().next().value);
  cache.set(backdrop, canvas);
  return canvas;
}
export function drawScenery(c, s, m) {
  // Set-piece floors already carry important gap and fire-lane information.
  if (m.setpiece) return;
  c.save();
  c.drawImage(surface(m.backdrop || 'city'), 0, 0);
  for (const w of s.obstacles || []) {
    c.fillStyle = '#01081435';
    c.beginPath();
    c.moveTo(w.x + w.w, w.y);
    c.lineTo(w.x + w.w + 25, w.y + 22);
    c.lineTo(w.x + w.w + 25, w.y + w.h + 22);
    c.lineTo(w.x + 18, w.y + w.h + 22);
    c.lineTo(w.x, w.y + w.h);
    c.lineTo(w.x + w.w, w.y + w.h);
    c.closePath();
    c.fill();
  }
  c.restore();
}
