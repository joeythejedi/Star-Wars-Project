const TAU = Math.PI * 2;
let backdrop = null;
function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
export function drawSpace(c, s, effects = true) {
  if (!backdrop) {
    backdrop = document.createElement('canvas');
    backdrop.width = 1800;
    backdrop.height = 1120;
    const b = backdrop.getContext('2d');
    b.scale(2, 2);
    b.fillStyle = '#050c19';
    b.fillRect(0, 0, 900, 560);
    for (const [x, y, r, color] of [
      [230, 320, 500, '#264a7155'],
      [650, 100, 420, '#553a6b44'],
      [70, 550, 360, '#22626933'],
    ]) {
      const g = b.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(0.45, color.slice(0, 7) + '22');
      g.addColorStop(1, '#00000000');
      b.fillStyle = g;
      b.fillRect(0, 0, 900, 560);
    }
    for (let i = 0; i < 16; i++) {
      b.strokeStyle = '#8aafd404';
      b.lineWidth = 18 + i * 4;
      b.beginPath();
      b.moveTo(-80, 450 + i * 6);
      b.bezierCurveTo(270, 80, 520, 490, 1000, -80 + i * 10);
      b.stroke();
    }
    const x = 790,
      y = 40,
      r = 185;
    b.save();
    b.beginPath();
    b.arc(x, y, r, 0, TAU);
    b.clip();
    const planet = b.createRadialGradient(715, -25, 5, x, y, r * 1.2);
    planet.addColorStop(0, '#c0d6c9');
    planet.addColorStop(0.3, '#577e91');
    planet.addColorStop(0.7, '#203b59');
    planet.addColorStop(1, '#050b1d');
    b.fillStyle = planet;
    b.fillRect(600, -150, 400, 400);
    for (let i = 0; i < 30; i++) {
      b.strokeStyle = i % 3 ? '#a8c8c51a' : '#d9e0d425';
      b.lineWidth = 4 + (i % 4) * 2;
      b.beginPath();
      b.ellipse(785 + (i % 3) * 14, 12 + i * 8, 150 - (i % 5) * 11, 23, -0.18, 0, TAU);
      b.stroke();
    }
    const night = b.createLinearGradient(680, 0, 880, 110);
    night.addColorStop(0, '#00000000');
    night.addColorStop(0.6, '#02081760');
    night.addColorStop(1, '#020510f5');
    b.fillStyle = night;
    b.fillRect(600, -150, 400, 400);
    b.restore();
    b.strokeStyle = '#9fd9ed55';
    b.lineWidth = 3;
    b.beginPath();
    b.arc(x, y, r + 1, 0, TAU);
    b.stroke();
    circle(b, 111, 113, 30, '#475b70');
    circle(b, 118, 109, 29, '#101d30');
    for (let i = 0; i < 210; i++) {
      const sx = (i * 193) % 900,
        sy = (i * 107) % 560;
      b.fillStyle = i % 7 ? '#a8c5dc55' : '#e2f3efcc';
      b.fillRect(sx, sy, i % 7 ? 1 : 1.8, i % 7 ? 1 : 1.8);
    }
  }
  c.drawImage(backdrop, 0, 0, 900, 560);
  if (effects)
    for (let i = 0; i < 45; i++) {
      const layer = 1 + (i % 3),
        x = (((i * 167 - (s.x || 450) * layer * 0.025) % 900) + 900) % 900,
        y = (i * 79 + s.time * (7 + layer * 9)) % 560;
      c.fillStyle = layer === 3 ? '#cfebf0aa' : '#92b9d644';
      c.fillRect(x, y, layer === 3 ? 1.4 : 1, s.boosting ? 7 : layer);
    }
}
export function drawStarship(
  c,
  x,
  y,
  angle,
  color,
  scale = 1,
  type = 'fighter',
  time = 0,
  boost = false
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle + Math.PI / 2);
  c.scale(scale, scale);
  c.fillStyle = '#00000050';
  c.beginPath();
  c.ellipse(5, 11, 29, 22, 0, 0, TAU);
  c.fill();
  for (const ex of type === 'bomber' ? [-17, 17] : [-10, 10]) {
    const g = c.createLinearGradient(ex, 18, ex, boost ? 70 : 45);
    g.addColorStop(0, '#d2f7ff');
    g.addColorStop(0.28, '#70cfffbb');
    g.addColorStop(1, '#348cff00');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ex - 5, 16);
    c.quadraticCurveTo(ex - 4, 34, ex, boost ? 64 : 38 + Math.sin(time * 25) * 3);
    c.quadraticCurveTo(ex + 4, 34, ex + 5, 16);
    c.fill();
  }
  const hull = c.createLinearGradient(-25, -10, 22, 20);
  hull.addColorStop(0, '#d8e0db');
  hull.addColorStop(0.45, '#8098aa');
  hull.addColorStop(1, '#293a50');
  c.fillStyle = hull;
  c.strokeStyle = '#d8e8ed77';
  c.lineWidth = 1;
  c.beginPath();
  if (type === 'bomber') {
    c.moveTo(-24, 27);
    c.lineTo(-24, -19);
    c.lineTo(-12, -24);
    c.lineTo(-12, 5);
    c.lineTo(-6, 5);
    c.lineTo(-5, -29);
    c.lineTo(5, -29);
    c.lineTo(6, 5);
    c.lineTo(12, 5);
    c.lineTo(12, -24);
    c.lineTo(24, -19);
    c.lineTo(24, 27);
  } else if (type === 'transport') {
    c.moveTo(-26, 24);
    c.lineTo(-29, -7);
    c.lineTo(-17, -25);
    c.lineTo(0, -37);
    c.lineTo(17, -25);
    c.lineTo(29, -7);
    c.lineTo(26, 24);
  } else if (type === 'droid') {
    c.moveTo(-32, -19);
    c.lineTo(-18, -25);
    c.lineTo(-11, -3);
    c.lineTo(11, -3);
    c.lineTo(18, -25);
    c.lineTo(32, -19);
    c.lineTo(23, 15);
    c.lineTo(9, 22);
    c.lineTo(-9, 22);
    c.lineTo(-23, 15);
  } else {
    c.moveTo(0, -33);
    c.lineTo(8, -7);
    c.lineTo(29, 24);
    c.lineTo(9, 16);
    c.lineTo(0, 24);
    c.lineTo(-9, 16);
    c.lineTo(-29, 24);
    c.lineTo(-8, -7);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = color;
  c.globalAlpha = 0.75;
  c.fillRect(-3, -21, 6, 37);
  c.globalAlpha = 1;
  c.strokeStyle = '#11233588';
  c.beginPath();
  for (const side of [-1, 1]) {
    c.moveTo(side * 5, 4);
    c.lineTo(side * 20, 17);
    c.lineTo(side * 23, 21);
  }
  c.stroke();
  const glass = c.createLinearGradient(-5, -13, 5, 5);
  glass.addColorStop(0, '#b8e0eb');
  glass.addColorStop(0.35, '#396c8b');
  glass.addColorStop(1, '#0e2034');
  c.fillStyle = glass;
  c.beginPath();
  c.ellipse(0, -8, 5, 10, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#d2eff344';
  c.stroke();
  for (const side of [-1, 1]) {
    c.fillStyle = '#3b4d5c';
    c.fillRect(side * 17 - 3, 11, 6, 12);
    c.fillStyle = '#b8ced1';
    c.fillRect(side * 17 - 2, 12, 1, 7);
  }
  c.restore();
}
export function drawCapital(c, s) {
  c.save();
  c.fillStyle = '#0009';
  c.beginPath();
  c.moveTo(125, 8);
  c.lineTo(800, 8);
  c.lineTo(735, 148);
  c.lineTo(185, 148);
  c.closePath();
  c.fill();
  const g = c.createLinearGradient(0, 0, 0, 145);
  g.addColorStop(0, '#34485c');
  g.addColorStop(0.4, '#667c8e');
  g.addColorStop(1, '#182c40');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(100, 0);
  c.lineTo(800, 0);
  c.lineTo(730, 130);
  c.lineTo(170, 130);
  c.closePath();
  c.fill();
  c.strokeStyle = '#bbd6dc44';
  c.stroke();
  for (let col = 0; col < 14; col++) {
    const x = 170 + col * 40;
    c.fillStyle = col % 2 ? '#10233566' : '#9cb8c522';
    c.fillRect(x, 8, 33, 85);
    c.strokeStyle = '#152b3b';
    c.strokeRect(x, 9, 33, 85);
    for (let row = 0; row < 4; row++) {
      c.fillStyle = '#d7e5c377';
      c.fillRect(x + 7, 17 + row * 17, 10, 2);
    }
  }
  c.fillStyle = '#2b3e50';
  c.fillRect(380, 0, 140, 92);
  c.fillStyle = '#91a7b8';
  c.fillRect(396, 0, 108, 66);
  c.fillStyle = '#2b657d';
  c.fillRect(408, 19, 84, 8);
  c.fillStyle = '#d7e6e766';
  c.fillRect(408, 19, 84, 2);
  c.fillStyle = '#f3bc7277';
  c.fillRect(210, 121, 440, 2);
  c.restore();
}
