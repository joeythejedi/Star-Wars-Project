const TAU = Math.PI * 2;
export function drawEnemyTorso(c, e, m, time) {
  if (['spider', 'mortar', 'magnaguard'].includes(e.kind)) {
    drawSpecialistBody(c, e, time);
    return;
  }
  const clone = ['siege', 'venator', 'ahsoka-verdict', 'ahsoka-tribunal'].includes(m.id),
    organic = e.organic || e.boss,
    phase = time * 7 + (e.id || 0),
    stride = e.windup || e.stun ? 0 : Math.sin(phase) * 3;
  c.save();
  c.strokeStyle = organic ? '#253140' : '#5f6c70';
  c.lineWidth = organic ? 6 : 3;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(-10, side * 8);
    c.lineTo(-19 + stride * side, side * 12);
    c.lineTo(-26 + stride * side, side * 13);
    c.stroke();
  }
  const color =
    e.flash > 0
      ? '#fff1cf'
      : e.boss
        ? '#524c4d'
        : clone
          ? '#d4dce1'
          : e.kind === 'heavy'
            ? '#4d6476'
            : e.kind === 'commando'
              ? '#87979c'
              : organic
                ? '#87715d'
                : '#a99c79';
  const g = c.createLinearGradient(-16, -17, 15, 15);
  g.addColorStop(0, color);
  g.addColorStop(1, e.flash > 0 ? '#e8d8b4' : '#253748');
  c.fillStyle = g;
  if (e.kind === 'droideka') {
    c.beginPath();
    c.ellipse(-4, 0, 16, 20, 0, 0, TAU);
    c.fill();
    c.strokeStyle = '#8d9c9f';
    c.lineWidth = 4;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(-2, side * 11);
      c.lineTo(12, side * 22);
      c.lineTo(27, side * 22);
      c.stroke();
    }
    c.strokeStyle = '#6f7776';
    c.beginPath();
    c.moveTo(-9, 0);
    c.lineTo(-29, 0);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(9, -12);
    c.lineTo(-11, -16);
    c.lineTo(-16, -8);
    c.lineTo(-16, 8);
    c.lineTo(-11, 16);
    c.lineTo(9, 12);
    c.closePath();
    c.fill();
    c.strokeStyle = '#d3dee333';
    c.lineWidth = 1;
    c.stroke();
  }
  c.fillStyle = organic ? '#a6b4bc' : '#65767c';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.ellipse(3, side * 16, 11, 4, side * 0.2, 0, TAU);
    c.fill();
  }
  if (!organic && !clone) {
    c.fillStyle = e.flash > 0 ? '#fff4db' : e.kind === 'commando' ? '#aab7b7' : '#c4b58b';
    c.beginPath();
    c.ellipse(6, 0, e.kind === 'heavy' ? 8 : 13, e.kind === 'heavy' ? 10 : 6, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#253e4b';
    c.fillRect(12, -5, 6, 10);
    c.fillStyle = e.kind === 'repair' ? '#aff4bf' : e.kind === 'disruptor' ? '#8ce3ff' : '#f2a78c';
    c.fillRect(15, -3, 3, 6);
    c.strokeStyle = '#e2dec355';
    c.beginPath();
    c.moveTo(-9, -7);
    c.lineTo(-9, 7);
    c.stroke();
  } else {
    c.fillStyle = clone
      ? '#e0e7e6'
      : e.boss && m.id.includes('maul')
        ? '#bc6757'
        : e.boss
          ? '#c1ad96'
          : '#a7927c';
    c.beginPath();
    c.ellipse(3, 0, 10, 11, 0, 0, TAU);
    c.fill();
    if (clone) {
      c.fillStyle = '#25405c';
      c.fillRect(7, -8, 4, 16);
      c.fillStyle = '#4d83ac';
      c.fillRect(-8, -14, 5, 28);
    } else {
      c.fillStyle = '#453f3f';
      c.beginPath();
      c.arc(1, 0, 10, Math.PI * 0.45, Math.PI * 1.55);
      c.fill();
      c.fillStyle = '#273842';
      c.fillRect(9, -5, 3, 10);
    }
  }
  if (e.boss) {
    c.fillStyle = '#251e2c';
    c.beginPath();
    c.moveTo(-9, -17);
    c.quadraticCurveTo(-31 - Math.sin(time * 3) * 2, -26, -33, 0);
    c.lineTo(-27, 24);
    c.lineTo(-9, 17);
    c.fill();
    c.strokeStyle = '#e3d4b333';
    c.stroke();
  }
  c.restore();
}
export function drawHeroDetails(c, s) {
  if (s.heroId === 'plo') {
    c.strokeStyle = '#aebfc0';
    c.lineWidth = 2;
    for (const side of [-1, 1]) {
      c.fillStyle = '#1d3037';
      c.beginPath();
      c.ellipse(7, side * 4.5, 3.2, 2.7, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = '#be874f';
      c.beginPath();
      c.moveTo(-5, side * 8);
      c.lineTo(-2, side * 14);
      c.lineTo(3, side * 9);
      c.fill();
    }
    c.fillStyle = '#8ca5ab';
    c.fillRect(10, -3, 5, 6);
    c.strokeStyle = '#344c56';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(12, -2);
    c.lineTo(12, 2);
    c.stroke();
  } else if (s.heroId === 'maul') {
    c.fillStyle = '#1b1622';
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(3, side * 2);
      c.lineTo(9, side * 8);
      c.lineTo(-4, side * 10);
      c.lineTo(-1, side * 5);
      c.fill();
      c.fillStyle = '#d1c5a5';
      c.beginPath();
      c.moveTo(-5, side * 10);
      c.lineTo(-8, side * 16);
      c.lineTo(-2, side * 11);
      c.fill();
      c.fillStyle = '#1b1622';
    }
    c.fillStyle = '#f3c27b';
    c.fillRect(6, -5, 3, 2);
    c.fillRect(6, 3, 3, 2);
  } else if (s.heroId === 'ahsoka') {
    c.fillStyle = '#d9e1df';
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(-5, side * 8);
      c.lineTo(-21, side * 15);
      c.lineTo(-15, side * 4);
      c.closePath();
      c.fill();
      c.strokeStyle = '#567d9b';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-8, side * 8);
      c.lineTo(-17, side * 11);
      c.stroke();
    }
    c.strokeStyle = '#f4e6c9';
    c.beginPath();
    c.moveTo(5, -7);
    c.lineTo(9, -3);
    c.moveTo(5, 7);
    c.lineTo(9, 3);
    c.stroke();
  } else if (s.heroId === 'plagueis') {
    c.fillStyle = '#333745';
    c.beginPath();
    c.arc(-3, 0, 14, Math.PI * 0.35, Math.PI * 1.65);
    c.lineTo(-17, 0);
    c.fill();
    c.fillStyle = '#d8d4b8';
    c.fillRect(7, -3, 9, 6);
    c.fillStyle = '#cdb57f';
    c.fillRect(5, -6, 3, 2);
    c.fillRect(5, 4, 3, 2);
  } else if (['anakin', 'obiwan', 'dooku', 'padme'].includes(s.heroId)) {
    c.fillStyle = { anakin: '#5b4133', obiwan: '#9c7150', dooku: '#b1b4ad', padme: '#4c3c35' }[
      s.heroId
    ];
    c.beginPath();
    c.arc(-2, 0, 12, Math.PI * 0.35, Math.PI * 1.65);
    c.lineTo(-10, 0);
    c.fill();
    if (s.heroId === 'padme') {
      c.beginPath();
      c.arc(-15, 0, 5, 0, TAU);
      c.fill();
    }
    if (['obiwan', 'dooku'].includes(s.heroId)) {
      c.strokeStyle = s.heroId === 'dooku' ? '#d1d2c6' : '#9c7150';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(2, 0, 9, -0.8, 0.8);
      c.stroke();
    }
  }
  c.strokeStyle = '#c7d4cf33';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-17, -12);
  c.lineTo(-7, -8);
  c.moveTo(-17, 12);
  c.lineTo(-7, 8);
  c.stroke();
}

function drawSpecialistBody(c, e, time) {
  c.save();
  c.lineCap = 'round';
  if (e.kind === 'spider') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        reach = 27 + Math.sin(time * 5 + i) * 2;
      c.strokeStyle = '#283743';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      c.lineTo(Math.cos(a + 0.15) * 20, Math.sin(a + 0.15) * 20);
      c.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
      c.stroke();
      c.strokeStyle = '#a0a9a6';
      c.lineWidth = 2;
      c.stroke();
    }
    const metal = c.createRadialGradient(-4, -5, 1, 0, 0, 19);
    metal.addColorStop(0, e.flash ? '#fff0cf' : '#a4afa9');
    metal.addColorStop(1, '#283d49');
    c.fillStyle = metal;
    c.beginPath();
    c.arc(0, 0, 16, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = e.windup ? '#ffc38a' : '#b87565';
    c.fillRect(11, -4, 14, 8);
  } else if (e.kind === 'mortar') {
    c.fillStyle = '#273d49';
    c.fillRect(-21, -17, 38, 34);
    c.strokeStyle = '#8a9d9f';
    c.lineWidth = 2;
    c.strokeRect(-20, -16, 36, 32);
    c.fillStyle = '#4d6269';
    for (const y of [-11, 0, 11]) {
      c.fillRect(-10, y - 3, 40, 6);
      c.fillStyle = '#c7b999';
      c.fillRect(26, y - 2, 4, 4);
      c.fillStyle = '#4d6269';
    }
    c.fillStyle = e.windup ? '#f1bd81' : '#a8c3ba';
    c.fillRect(-17, -8, 5, 16);
  } else {
    c.fillStyle = e.flash ? '#ffe5bf' : '#5b6671';
    c.beginPath();
    c.moveTo(-16, -18);
    c.lineTo(10, -12);
    c.lineTo(10, 12);
    c.lineTo(-16, 18);
    c.closePath();
    c.fill();
    c.strokeStyle = '#b3bdc6';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-8, -14);
    c.lineTo(14, -24);
    c.moveTo(-8, 14);
    c.lineTo(14, 24);
    c.stroke();
    c.fillStyle = '#b4bcc1';
    c.fillRect(0, -8, 13, 16);
    c.fillStyle = '#ed8583';
    c.fillRect(11, -5, 3, 3);
    c.fillRect(11, 2, 3, 3);
    c.strokeStyle = '#c6b0ee';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(17, -30);
    c.lineTo(17, 30);
    c.stroke();
    for (const y of [-29, 29]) {
      c.strokeStyle = '#e1d3ff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(17, y, 7, time * 9, time * 9 + 4);
      c.stroke();
    }
  }
  c.restore();
}
