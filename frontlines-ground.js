// Small local surface tiles give each environment its own material at walking distance.
export function paintGround(context, planet) {
  let seed = [...planet.id].reduce((n, c) => n + c.charCodeAt(0), 1);
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const city = [
    'christophsis',
    'mandalore',
    'serenno',
    'muunilinst',
    'anaxes',
    'skako-minor',
  ].includes(planet.id);
  const ice = ['ilum', 'mygeeto'].includes(planet.id);
  const jungle = ['felucia', 'kashyyyk', 'dathomir', 'umbara'].includes(planet.id);
  if (city) {
    context.fillStyle = '#b0b3b2';
    context.fillRect(0, 0, 256, 256);
    const industrial = ['anaxes', 'skako-minor'].includes(planet.id);
    for (let y = 0; y < 256; y += 64)
      for (let x = 0; x < 256; x += 64) {
        context.fillStyle = `rgba(230,235,233,${0.1 + random() * 0.16})`;
        context.fillRect(x + 2, y + 2, 60, 60);
        context.strokeStyle = '#555c5b77';
        context.strokeRect(x + 1, y + 1, 62, 62);
        if (industrial)
          for (let i = 0; i < 6; i++) {
            context.fillStyle = '#4c545455';
            context.fillRect(x + 12, y + 10 + i * 7, 40, 2);
          }
      }
  } else if (ice) {
    context.fillStyle = '#d0dde2';
    context.fillRect(0, 0, 256, 256);
    context.lineWidth = 1;
    for (let i = 0; i < 23; i++) {
      let x = random() * 256,
        y = random() * 256;
      context.strokeStyle = '#577e9455';
      context.beginPath();
      context.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += (random() - 0.5) * 60;
        y += random() * 28;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  } else if (jungle) {
    context.fillStyle = '#9c9c82';
    context.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1700; i++) {
      const x = random() * 256,
        y = random() * 256;
      context.fillStyle = ['#4c563e55', '#d4bd8b66', '#64755977', '#92946466'][i % 4];
      context.beginPath();
      context.ellipse(x, y, 1 + random() * 5, 0.5 + random() * 2, random() * 6, 0, Math.PI * 2);
      context.fill();
    }
    if (planet.id === 'umbara') {
      context.strokeStyle = '#a0c8bf55';
      for (let i = 0; i < 7; i++) {
        context.beginPath();
        context.moveTo(i * 40, 0);
        context.bezierCurveTo(i * 30, 80, i * 50, 160, i * 40, 256);
        context.stroke();
      }
    }
  } else {
    context.strokeStyle = '#685b4922';
    context.lineWidth = 2;
    for (let y = 0; y < 256; y += 9) {
      context.beginPath();
      for (let x = 0; x <= 256; x += 8) context.lineTo(x, y + Math.sin(x * 0.045 + y * 0.03) * 3);
      context.stroke();
    }
  }
  for (let i = 0; i < 6000; i++) {
    context.fillStyle = i % 2 ? '#ffffff16' : '#00000012';
    context.fillRect(random() * 256, random() * 256, 1, 1);
  }
}
