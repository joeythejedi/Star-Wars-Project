// Small local surface tiles give each environment its own material at walking distance.
export function paintGround(context, planet) {
  let seed = [...planet.id].reduce((n, c) => n + c.charCodeAt(0), 1);
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const city =
    ['christophsis', 'mandalore', 'serenno', 'muunilinst', 'anaxes', 'skako-minor'].includes(
      planet.id
    ) ||
    [
      'moncala-galleries',
      'kamino-annex',
      'utapau-basin',
      'concordia-foundry',
      'anaxes-command',
      'skako-signal-vault',
      'metalorn-assembly',
    ].includes(planet.id);
  const ice = ['ilum', 'mygeeto'].includes(planet.id) || planet.biome === 'ice';
  const jungle = [
    'felucia',
    'felucia-farmstead',
    'dathomir-sanctuary',
    'kashyyyk',
    'dathomir',
    'umbara',
    'dantooine-outpost',
    'maridun-refuge',
    'nalhutta-canals',
    'wasskah-hunting-camp',
    'umbara-command-court',
  ].includes(planet.id);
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
  // Planet-specific street and soil patterns remain visible at combat distance.
  if (planet.id === 'mandalore') {
    context.strokeStyle = '#354d5b88';
    context.lineWidth = 3;
    for (let y = -64; y < 320; y += 48)
      for (let x = -64; x < 320; x += 48) {
        context.beginPath();
        context.moveTo(x, y - 24);
        context.lineTo(x + 24, y);
        context.lineTo(x, y + 24);
        context.lineTo(x - 24, y);
        context.closePath();
        context.stroke();
      }
  } else if (planet.id === 'muunilinst') {
    context.strokeStyle = '#e1d6ad99';
    context.lineWidth = 3;
    for (let x = 12; x < 256; x += 48) {
      context.strokeRect(x, 8, 30, 240);
    }
  } else if (planet.id === 'serenno') {
    context.strokeStyle = '#617c5c88';
    context.lineWidth = 5;
    for (let y = 32; y < 256; y += 64)
      for (let x = 32; x < 256; x += 64) {
        context.beginPath();
        context.arc(x, y, 22, 0, Math.PI * 2);
        context.stroke();
      }
  } else if (planet.id === 'anaxes') {
    context.strokeStyle = '#d4b36999';
    context.lineWidth = 7;
    for (let y = 24; y < 256; y += 100) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(256, y);
      context.stroke();
    }
  } else if (planet.id === 'skako-minor') {
    context.fillStyle = '#304c3b77';
    for (let x = 0; x < 256; x += 12) context.fillRect(x, 0, 5, 256);
  } else if (planet.id === 'christophsis') {
    context.strokeStyle = '#90c5ccaa';
    context.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const x = random() * 256,
        y = random() * 256;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + 25, y + 35);
      context.lineTo(x + 8, y + 65);
      context.stroke();
    }
  } else if (planet.id === 'dathomir') {
    context.strokeStyle = '#a1746b66';
    context.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      context.beginPath();
      context.arc(random() * 256, random() * 256, 10 + random() * 23, 0, Math.PI * 1.5);
      context.stroke();
    }
  } else if (planet.id === 'felucia') {
    context.strokeStyle = '#b5c47977';
    context.lineWidth = 3;
    for (let i = 0; i < 25; i++) {
      context.beginPath();
      context.arc(random() * 256, random() * 256, 5 + random() * 13, 0, Math.PI * 2);
      context.stroke();
    }
  } else if (planet.id === 'saleucami') {
    context.strokeStyle = '#716d4e88';
    context.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const x = random() * 256,
        y = random() * 256;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 3, y - 8);
      context.moveTo(x, y);
      context.lineTo(x + 4, y - 6);
      context.stroke();
    }
  } else if (planet.id === 'malastare') {
    for (let i = 0; i < 25; i++) {
      context.fillStyle = i % 2 ? '#2f392c88' : '#9d9d4166';
      context.beginPath();
      context.ellipse(
        random() * 256,
        random() * 256,
        5 + random() * 15,
        3 + random() * 7,
        random() * 6,
        0,
        Math.PI * 2
      );
      context.fill();
    }
  }
  for (let i = 0; i < 6000; i++) {
    context.fillStyle = i % 2 ? '#ffffff16' : '#00000012';
    context.fillRect(random() * 256, random() * 256, 1, 1);
  }
}
