import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';

export const worlds = ['Cantina', 'Spaceport', 'Lava fields', 'Swamp', 'Ocean platform'];

// Keep a clear strip behind the leads for passing traffic and onlookers.
export function dressWorld({
  scene,
  place,
  space,
  key,
  rim,
  block,
  rock,
  line,
  edge,
  metal,
  gold,
  amber,
  random,
  moving,
}) {
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const cylinder = (m, x, y, z, top, base, h) =>
    mesh(new THREE.CylinderGeometry(top, base, h, 24), m, scene, x, y, z);
  const bulb = (m, x, y, z, w, h, d) => {
    const o = mesh(new THREE.SphereGeometry(1, 20, 12), m, scene, x, y, z);
    o.scale.set(w, h, d);
    return o;
  };
  const lamp = (x, y, z, color, power) => {
    const light = new THREE.PointLight(color, power, 12);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  };
  if (place === 'Cantina') {
    const club = space === 'Music lounge';
    const wall = material(club ? '#332a51' : '#784439'),
      copper = material('#b46538', { metalness: 0.52 });
    const strip = glow(club ? '#fb52cf' : '#ffae5e'),
      aqua = glow('#48e4ea');
    scene.fog.color.set('#352138');
    key.color.set('#ffcea2');
    key.intensity = 1.25;
    rim.color.set(club ? '#fc51d3' : '#ff783c');
    block(wall, 0, 3, -10.3, 24, 7, 0.6);
    block(metal, 0, 5.75, -2, 25, 0.4, 26);
    for (const side of [-1, 1]) block(wall, side * 10, 2.7, -1, 0.3, 6, 24);
    for (let i = -3; i <= 3; i++) {
      const x = i * 2.65;
      block(metal, x, 2.3, -9.93, 2.36, 3.5, 0.23);
      for (let j = 0; j < 3; j++) {
        const y = 1.13 + j * 0.64;
        block(copper, x, y, -9.62, 2.44, 0.12, 0.5);
        block(j === 1 ? aqua : strip, x, y + 0.072, -9.42, 2.33, 0.031, 0.05);
        for (let b = 0; b < 8; b++) {
          const h = 0.18 + random() * 0.22,
            dx = x - 1 + b * 0.28;
          const glass = [gold, edge, copper, metal][Math.floor(random() * 4)];
          block(glass, dx, y + 0.08 + h / 2, -9.59, 0.135, h, 0.16);
          block(glass, dx, y + 0.12 + h, -9.59, 0.068, 0.105, 0.076);
          block(b % 3 ? strip : aqua, dx, y + 0.06 + h * 0.54, -9.503, 0.11, 0.037, 0.01);
        }
      }
      mesh(new THREE.TorusGeometry(1.19, 0.125, 8, 36, Math.PI), copper, scene, x, 3.16, -9.37);
      for (const s of [-1, 1]) block(copper, x + s * 1.19, 1.57, -9.37, 0.23, 3.16, 0.28);
      cylinder(metal, x, 4.46, -7.75, 0.044, 0.044, 2.4);
      cylinder(copper, x, 3.45, -7.75, 0.14, 0.43, 0.47);
      bulb(i % 2 ? strip : aqua, x, 3.22, -7.75, 0.34, 0.112, 0.34);
    }
    block(wall, 0, 0.59, -8.51, 18, 1.18, 0.88);
    block(copper, 0, 1.19, -8.45, 18, 0.14, 1.12);
    for (const y of [0.23, 1.04]) block(strip, 0, y, -8.04, 18, 0.054, 0.06);
    for (const s of [-1, 1]) {
      lamp(s * 3.7, 2.85, -5.2, s < 0 ? '#12ceef' : '#ff7d38', 30);
      if (club)
        for (let i = 0; i < 13; i++) {
          const bar = box(
            scene,
            i % 2 ? aqua : strip,
            [0.158, 1, 0.08],
            [s * (2 + i * 0.204), 3, -9.16]
          );
          moving.push((t) => {
            bar.scale.y = 0.25 + Math.abs(Math.sin(t * 3 + i * 0.57));
            bar.position.y = 2.82 + bar.scale.y * 0.5;
          });
        }
    }
  } else if (place === 'Spaceport') {
    const sand = material('#c9986f'),
      pale = material('#ddd1be');
    for (let i = 0; i < 29; i++) {
      const x = random() * 46 - 23,
        z = -14 - random() * 19,
        h = 1 + random() * 4;
      cylinder(sand, x, 0.5 * h - 1, z, 1.7, 2, h + 2);
      bulb(pale, x, h, z, 1.4, 0.91, 1.4);
      if (i % 4 === 0) cylinder(edge, x, h + 1, z, 0.047, 0.12, 4);
    }
    for (const s of [-1, 1]) {
      cylinder(sand, s * 6.1, 2, -12, 1.16, 1.9, 5);
      cylinder(metal, s * 6.1, 4.64, -12, 1.64, 1.37, 0.63);
      cylinder(line, s * 6.1, 5.03, -12, 1.31, 1.31, 0.12);
      for (let i = 0; i < 9; i++) block(amber, s * 3.8, 0.02, 3 - i * 1.43, 0.09, 0.021, 0.67);
      if (space === 'Freight terminal')
        for (let i = 0; i < 14; i++) {
          const x = s * (3 + (i % 5) * 1.12),
            y = 0.48 + Math.floor(i / 5);
          block(i % 2 ? gold : edge, x, y, -8.4, 1.06, 0.94, 1);
          for (const a of [-1, 1]) block(metal, x + a * 0.38, y, -7.89, 0.086, 0.93, 0.03);
        }
    }
    const shuttle = new THREE.Group();
    scene.add(shuttle);
    for (const s of [-1, 1]) {
      box(shuttle, pale, [2, 0.17, 1.3], [0, 0, s * 0.74]).rotation.x = s * 0.28;
    }
    box(shuttle, metal, [3, 0.48, 1], [0, 0, 0]);
    box(shuttle, line, [0.08, 0.27, 0.83], [-1.51, 0, 0]);
    moving.push((t) => shuttle.position.set(((t * 4) % 54) - 27, 5.4 + Math.sin(t * 0.46), -15));
  } else if (place === 'Swamp') {
    const bark = material('#45372f'),
      leaf = material('#275146'),
      moss = material('#668250');
    scene.fog = new THREE.FogExp2('#658881', 0.068);
    rim.color.set('#aae7a4');
    block(material('#244941', { roughness: 0.19 }), 0, -0.19, -26, 95, 0.3, 44);
    for (let i = 0; i < 36; i++) {
      const x = random() * 38 - 19,
        z = -9 - random() * 22,
        r = 0.4 + random() * 0.7;
      cylinder(bark, x, 3, z, r * 0.46, r, 9).rotation.z = random() * 0.32 - 0.16;
      bulb(leaf, x, 5.8, z, 4, 2.1, 3.8);
      for (const a of [-1, 1]) {
        cylinder(bark, x + a * r, 0.59, z, 0.28, r * 0.69, 2.5).rotation.z = a * 0.61;
        for (let j = 0; j < 3; j++)
          block(moss, x + a * (1 + j * 0.27), 4, z, 0.072, random() * 5, 0.07);
      }
    }
    if (space === 'Hut') {
      bulb(gold, -1.8, 0.18, -8.8, 3.12, 2.72, 1.92);
      bulb(metal, -1.8, 0.25, -7.11, 0.75, 1.47, 0.19);
      bulb(amber, -1.8, 0.27, -6.98, 0.59, 1.24, 0.13);
      lamp(-1.8, 1, -6.3, '#ffa942', 9);
    }
    const bugs = glow('#d9ff82');
    for (let i = 0; i < 24; i++) {
      const x = random() * 16 - 8,
        z = -4 - random() * 6;
      const fly = bulb(bugs, x, 1, z, 0.019, 0.019, 0.019);
      moving.push((t) => {
        fly.position.x = x + Math.sin(t * 0.58 + i);
        fly.position.y = 1.46 + Math.cos(t * 0.82 + i * 7.1);
      });
    }
  } else if (place === 'Lava fields') {
    const lava = glow('#ff5814'),
      crust = material('#3d2933');
    scene.fog = new THREE.FogExp2('#b04029', 0.039);
    rim.color.set('#ff5322');
    const fire = lamp(0, 1, -5, '#ff4d16', 43);
    moving.push((t) => (fire.intensity = 44 + 5 * Math.sin(t * 4) + 3 * Math.sin(t * 13)));
    block(lava, 0, -0.57, -27, 98, 0.7, 46);
    for (let i = 0; i < 63; i++) {
      const x = random() * 54 - 27,
        h = 1 + random() * 9,
        z = -14 - random() * 22;
      rock(crust, x, 0, z, 3, h, 3);
      block(amber, x, 0.01, -9 - random() * 4, random() * 3, 0.01, 0.11);
    }
    for (const s of [-1, 1]) {
      const foundry = space === 'Foundry';
      for (let i = 0; i < 4; i++) {
        const x = s * ((foundry ? 2.4 : 5) + i * 1.38),
          h = 2 + random() * 5;
        cylinder(metal, x, h / 2 - 1, -12, 0.55, 0.88, h + 2);
        for (let j = 0; j < 4; j++)
          cylinder(j % 2 ? edge : lava, x, h - 0.3 * j, -12, 0.59, 0.59, 0.12);
      }
      block(amber, s * 3, 0.01, -1, 0.056, 0.022, 13);
      if (!foundry)
        for (let i = 0; i < 6; i++) block(metal, s * 3.2, 0.38, -7 + i * 2, 0.16, 0.76, 0.16);
    }
  } else {
    const white = material('#d3ddea', { roughness: 0.32 }),
      sea = material('#1d4764', { roughness: 0.2 });
    block(sea, 0, -1.52, -26, 100, 0.45, 67);
    for (let i = -4; i <= 4; i++) {
      const x = i * 6.77,
        z = -14 - random() * 12,
        h = random() * 3 + 1;
      cylinder(edge, x, 0, z, 0.71, 1.16, h * 2 + 5);
      bulb(white, x, h, z, 3.8, 1.16, 3.8);
      cylinder(line, x, h, z, 3.78, 3.78, 0.14);
      bulb(white, x, h + 0.89, z, 1.75, 0.83, 1.75);
      cylinder(metal, x, h + 2.1, z, 0.024, 0.081, 2.78);
      if (i < 4) block(white, x + 3.39, 1, -14, 0.31 + 6.77, 0.19, 0.54);
    }
    for (const s of [-1, 1]) {
      block(line, s * 3.6, 0.012, -1, 0.065, 0.016, 12);
      if (space === 'Research station')
        for (let j = 0; j < 4; j++) {
          const x = s * (1.64 + j * 1.66);
          cylinder(white, x, 1.72, -8.7, 0.7, 0.7, 3.44);
          cylinder(line, x, 1.68, -8.7, 0.723, 0.723, 2.45);
          cylinder(metal, x, 3.28, -8.7, 0.81, 0.81, 0.28);
        }
    }
  }
}
