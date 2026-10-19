const TAU = Math.PI * 2;
const backgrounds = new Map();
export function drawLandingLandscape(c, s, effects = true) {
  const warm = s.heroId === 'anakin',
    key = warm ? 'desert' : 'plateau';
  if (!backgrounds.has(key)) {
    const image = document.createElement('canvas');
    image.width = 1800;
    image.height = 1120;
    const b = image.getContext('2d');
    b.scale(2, 2);
    const sky = b.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, warm ? '#172638' : '#102c43');
    sky.addColorStop(0.55, warm ? '#a16d58' : '#688a96');
    sky.addColorStop(1, warm ? '#e2ad70' : '#c5cbb3');
    b.fillStyle = sky;
    b.fillRect(0, 0, 900, 560);
    const haze = b.createRadialGradient(690, 190, 8, 690, 190, 245);
    haze.addColorStop(0, warm ? '#ffe4aa' : '#e8f3e1');
    haze.addColorStop(0.14, warm ? '#e5b97d99' : '#dbe9d733');
    haze.addColorStop(1, '#ffffff00');
    b.fillStyle = haze;
    b.fillRect(0, 0, 900, 500);
    b.fillStyle = warm ? '#f2d1a5' : '#dbe7d8';
    b.beginPath();
    b.arc(690, 190, 30, 0, TAU);
    b.fill();
    for (let layer = 0; layer < 4; layer++) {
      const base = 285 + layer * 57;
      b.fillStyle = (
        warm
          ? ['#756469', '#62525b', '#413e4d', '#222e3b']
          : ['#54747d', '#3b626d', '#294952', '#18363e']
      )[layer];
      b.beginPath();
      b.moveTo(0, 560);
      for (let x = -30; x <= 930; x += 30) {
        const y =
          base - Math.sin(x * 0.009 + layer * 3) * 34 - Math.abs(Math.sin(x * 0.017 + layer)) * 48;
        if (layer < 2 && x % 120 === 0) {
          b.lineTo(x, y - 65);
          b.lineTo(x + 17, y - 58);
        }
        b.lineTo(x, y);
      }
      b.lineTo(900, 560);
      b.closePath();
      b.fill();
    }
    for (let i = 0; i < 16; i++) {
      b.fillStyle = '#d5d1bd0b';
      b.fillRect((i * 73) % 900, 110 + (i % 5) * 29, 100 + (i % 3) * 40, 2);
    }
    backgrounds.set(key, image);
  }
  c.drawImage(backgrounds.get(key), 0, 0, 900, 560);
  if (effects)
    for (let i = 0; i < 12; i++) {
      const x = ((i * 197 + s.time * 15) % 1000) - 50,
        y = 270 + (i % 4) * 31;
      c.fillStyle = '#e5d5b508';
      c.fillRect(x, y, 120 + (i % 3) * 30, 6);
    }
  for (const [i, p] of s.pads.entries()) {
    c.fillStyle = '#102531';
    c.fillRect(p.x - 48, p.y + 9, 12, 560 - p.y);
    c.fillRect(p.x + 36, p.y + 9, 12, 560 - p.y);
    c.strokeStyle = '#77909b66';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(p.x - 42, p.y + 17);
    c.lineTo(p.x + 42, p.y + 68);
    c.moveTo(p.x + 42, p.y + 17);
    c.lineTo(p.x - 42, p.y + 68);
    c.stroke();
    c.fillStyle = '#344f60';
    c.fillRect(p.x - 72, p.y, 144, 10);
    c.fillStyle = '#9bb5bd';
    c.fillRect(p.x - 68, p.y, 136, 2);
    c.fillStyle = i === s.pad ? '#aaf3ca' : '#739699';
    for (let n = -1; n <= 1; n++) c.fillRect(p.x + n * 52 - 4, p.y - 4, 8, 4);
  }
}
export function drawShuttle(c, s) {
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.vx * 0.0025);
  const g = c.createLinearGradient(-25, -18, 18, 14);
  g.addColorStop(0, '#d4dedb');
  g.addColorStop(0.45, '#8ca5b2');
  g.addColorStop(1, '#354c60');
  c.fillStyle = g;
  c.strokeStyle = '#d2e6e855';
  c.beginPath();
  c.moveTo(-29, 7);
  c.lineTo(-24, -13);
  c.lineTo(12, -17);
  c.lineTo(30, -3);
  c.lineTo(32, 8);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#203b51';
  c.beginPath();
  c.moveTo(7, -13);
  c.lineTo(21, -7);
  c.lineTo(25, 0);
  c.lineTo(6, -1);
  c.fill();
  c.fillStyle = '#98d0dc77';
  c.fillRect(9, -11, 2, 8);
  c.fillStyle = '#516b80';
  c.fillRect(-38, -3, 16, 10);
  c.fillRect(22, 4, 19, 7);
  c.fillStyle = '#bd6552';
  c.fillRect(-15, -10, 7, 16);
  if (s.gear) {
    c.strokeStyle = '#d4d2b0';
    c.lineWidth = 2;
    for (const x of [-20, 20]) {
      c.beginPath();
      c.moveTo(x, 9);
      c.lineTo(x - 4, 18);
      c.lineTo(x + 4, 18);
      c.stroke();
    }
  }
  if ((s.throttle || 0) > 0.05 || s.braking) {
    for (const x of [-19, 20]) {
      const length = (s.throttle || 0.3) * 24 + Math.sin(s.time * 31) * 2,
        plume = c.createLinearGradient(x, 12, x, 12 + length);
      plume.addColorStop(0, '#fff2d7');
      plume.addColorStop(0.3, '#e9b77fbb');
      plume.addColorStop(1, '#e49d6500');
      c.fillStyle = plume;
      c.beginPath();
      c.moveTo(x - 4, 10);
      c.lineTo(x, 12 + length);
      c.lineTo(x + 4, 10);
      c.fill();
    }
  }
  c.restore();
}
export function drawApproach(c, s) {
  const p = s.pads[Math.min(2, s.pad)],
    safe = Math.abs(s.vx) < 45 && s.vy < 65 && s.gear;
  c.save();
  c.strokeStyle = safe ? '#a5efcb99' : '#f4cd9b88';
  c.setLineDash([5, 7]);
  c.beginPath();
  c.moveTo(p.x, p.y - 130);
  c.lineTo(p.x, p.y - 15);
  c.stroke();
  c.setLineDash([]);
  c.strokeRect(p.x - 65, p.y - 13, 130, 13);
  if (s.coastImpact) {
    c.globalAlpha = 0.65;
    c.beginPath();
    c.moveTo(s.coastImpact - 7, p.y - 22);
    c.lineTo(s.coastImpact + 7, p.y - 22);
    c.lineTo(s.coastImpact, p.y - 13);
    c.closePath();
    c.stroke();
  }
  c.font = '9px monospace';
  c.fillStyle = safe ? '#c6f5d7' : '#f3d7ae';
  c.fillText(safe ? 'SOFT APPROACH' : 'CHECK GEAR / DRIFT / DESCENT', p.x - 65, p.y - 145);
  c.restore();
}
export function drawOverwatchScene(c, s) {
  const px = (s.cursor.x - 450) * 0.012;
  const sky = c.createLinearGradient(0, 0, 0, 440);
  sky.addColorStop(0, '#122237');
  sky.addColorStop(0.65, '#546778');
  sky.addColorStop(1, '#172a3b');
  c.fillStyle = sky;
  c.fillRect(0, 0, 900, 510);
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 15; i++) {
      const x = i * 75 - 40 - px * (layer + 1),
        h = 55 + ((i * 37 + layer * 43) % 110),
        y = 250 - layer * 12 - h;
      c.fillStyle = ['#526471', '#344b5d', '#223b50'][layer];
      c.fillRect(x, y, 48 + layer * 10, 300 - y);
      if (i % 3 === 0) {
        c.fillRect(x + 18, y - 27, 8, 30);
        c.fillStyle = '#c7d4c844';
        c.fillRect(x + 19, y - 27, 3, 4);
      }
      for (let row = 0; row < 4; row++) {
        c.fillStyle = '#c1d4c628';
        c.fillRect(x + 8, y + 15 + row * 18, 5, 2);
      }
    }
  }
  for (let row = 0; row < 3; row++) {
    const y = 145 + row * 95;
    c.fillStyle = ['#4b5c67', '#334b5c', '#253c50'][row];
    c.fillRect(0, y, 900, 61);
    const depth = c.createLinearGradient(0, y, 0, y + 63);
    depth.addColorStop(0, '#a9becb11');
    depth.addColorStop(1, '#07162888');
    c.fillStyle = depth;
    c.fillRect(0, y, 900, 63);
    c.fillStyle = '#a2b9c233';
    c.fillRect(0, y, 900, 2);
    for (let x = 30; x < 900; x += 90) {
      c.fillStyle = '#081827';
      c.fillRect(x, y + 10, 35, 42);
      c.fillStyle = '#7699a233';
      c.fillRect(x + 1, y + 11, 33, 2);
      c.fillStyle = '#101f30';
      c.fillRect(x + 13, y + 12, 3, 40);
    }
    c.strokeStyle = '#9bb3bf11';
    c.beginPath();
    c.moveTo(0, y + 64);
    c.lineTo(900, y + 64);
    c.stroke();
  }
  c.fillStyle = '#111e2e';
  c.beginPath();
  c.moveTo(0, 510);
  c.lineTo(900, 510);
  c.lineTo(900, 450);
  c.lineTo(600, 422);
  c.lineTo(250, 455);
  c.lineTo(0, 470);
  c.fill();
  c.strokeStyle = '#95afbd33';
  c.beginPath();
  c.moveTo(0, 472);
  c.lineTo(250, 457);
  c.lineTo(600, 424);
  c.lineTo(900, 452);
  c.stroke();
}
export function drawOverwatchFigure(c, t, time, civilian = false) {
  c.save();
  c.translate(t.x, t.y);
  const stride = Math.sin(time * 5 + t.x) * 3;
  c.strokeStyle = civilian ? '#86dfbd' : '#d7b7a4';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-4, 5);
  c.lineTo(-7 + stride, 17);
  c.moveTo(4, 5);
  c.lineTo(7 - stride, 17);
  c.stroke();
  c.fillStyle = civilian ? '#476f69' : '#b6a798';
  c.beginPath();
  c.moveTo(-8, -10);
  c.lineTo(8, -10);
  c.lineTo(10, 8);
  c.lineTo(-10, 8);
  c.closePath();
  c.fill();
  c.fillStyle = civilian ? '#c3ac95' : '#d3c5a9';
  c.beginPath();
  c.ellipse(0, -19, civilian ? 6 : 8, 7, 0, 0, TAU);
  c.fill();
  c.strokeStyle = civilian ? '#9fe7c4' : '#ef9e85';
  c.lineWidth = 2;
  c.strokeRect(-10, -12, 20, 22);
  if (!civilian) {
    c.fillStyle = '#3c3837';
    c.fillRect(1, -4, 17, 4);
    c.fillStyle = '#faac8e';
    c.fillRect(-4, -20, 9, 2);
  } else {
    c.fillStyle = '#8fe2be';
    c.fillRect(-4, -9, 8, 3);
  }
  c.restore();
}
export function drawScopeFinish(c, s) {
  const r = s.reticle,
    g = c.createRadialGradient(r.x, r.y, 100, r.x, r.y, 520);
  g.addColorStop(0, '#03091400');
  g.addColorStop(0.7, '#03091422');
  g.addColorStop(1, '#030914aa');
  c.fillStyle = g;
  c.fillRect(0, 70, 900, 440);
  if (s.shotFlash > 0) {
    c.fillStyle = '#f3dfac16';
    c.fillRect(0, 70, 900, 440);
  }
  for (const hit of s.impacts || []) {
    c.strokeStyle = hit.hit ? '#c7f1d0' : '#f0c39b';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(hit.x, hit.y, (1 - hit.life / 0.35) * 16 + 4, 0, TAU);
    c.stroke();
  }
}
