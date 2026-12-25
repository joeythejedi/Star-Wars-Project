import { airlock } from './airlock.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { layoutOf } from './spaces.js';

// Dress the space beyond the acting floor with the parent set's materials.
// Repeated architecture is batched with the rest of the set.
export function dressSpace({
  scene,
  setting,
  block,
  moving,
  metal,
  edge,
  stone,
  gold,
  line,
  amber,
  random,
}) {
  const style = layoutOf(setting);
  const luminous = (color) => new THREE.MeshBasicMaterial({ color });
  const blue = luminous('#70eaff'),
    red = luminous('#ff5d41'),
    pale = material('#b8c9d1'),
    dark = material('#101827');
  const cloth = material('#713640'),
    teal = material('#2a797f');
  const panel = (x, y, z, w, h) => block(dark, x, y, z, w, h, 0.13);
  const ring = (x, y, z, r, tone, size = 0.035) =>
    mesh(new THREE.TorusGeometry(r, size, 8, 64), tone, scene, x, y, z);
  function lamp(x, y, z, color, power) {
    const point = new THREE.PointLight(color, power, 7);
    point.position.set(x, y, z);
    scene.add(point);
    return point;
  }
  function screen(x, y, z, w, h, color) {
    panel(x, y, z, w, h);
    for (let i = 0; i < 7; i++) {
      const width = (0.16 + random() * 0.57) * w;
      block(
        i % 3 === 1 ? edge : color,
        x - w * 0.4 + width / 2,
        y + h * (0.37 - i * 0.12),
        z + 0.07,
        width,
        0.032 * h,
        0.012
      );
    }
  }
  function crate(x, y, z, base) {
    block(base, x, y, z, 0.96, 0.88, 0.82);
    for (const sign of [-1, 1]) {
      block(dark, x + sign * 0.34, y, z, 0.061, 0.94, 0.86);
      block(edge, x, y + sign * 0.41, z, 0.99, 0.074, 0.88);
    }
    panel(x, y, z + 0.41, 0.42, 0.24);
    block(amber, x - 0.08, y + 0.03, z + 0.49, 0.13, 0.04, 0.01);
  }
  if (style === 'Passage' || style === 'Tunnel') {
    const tunnel = style === 'Tunnel';
    if (!tunnel) {
      block(metal, 0, -0.12, -7, 7, 0.22, 8);
      if (setting.roomLayout?.door !== 'None')
        airlock({ scene, block, metal, edge, amber, line, moving });
    }
    for (let j = 0; j < 6; j++) {
      const z = -2.97 - j * 1.53;
      for (const s of [-1, 1]) {
        const x = s * (tunnel ? 2.23 : 2.97);
        block(metal, x, 1.67, z, 0.38, 3.34, 0.45);
        block(j % 2 ? edge : metal, x + s * 0.24, 2, z, 0.19, 4.2, 1.6);
        block(tunnel ? amber : blue, x - s * 0.21, 1.9, z, 0.08, 1.84, 0.15);
        block(dark, x - s * 0.19, 0.42, z, 0.32, 0.82, 0.57);
        block(amber, x - s * 0.41, 0.18, z, 0.115, 0.09, 1.4);
        for (const y of [2.89, 3.18]) block(edge, x, y, z, 0.51, 0.14, 0.64);
      }
      block(metal, 0, 3.45, z, 6.2, 0.4, 0.46);
      block(line, 0, 3.23, z, 2, 0.04, 0.25);
    }
    panel(0, 1.88, -11.2, 7, 4);
    block(edge, 0, 1.35, -11, 2.34, 2.7, 0.2);
    block(blue, 0, 1.35, -10.88, 0.045, 2.7, 0.04);
    for (const s of [-1, 1]) block(blue, s * 1.78, 0.019, -4, 0.033, 0.022, 12);
    lamp(0, 2.8, -3, '#63ccff', 6);
  }
  if (style === 'Bridge') {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = s * (1.22 + j * 0.74);
        screen(x, 1.04, -2.56, 0.71, 0.42, j === 1 ? amber : blue);
        block(metal, x, 0.44, -2.57, 0.74, 0.88, 0.5);
      }
      const brace = box(scene, edge, [0.23, 5, 0.23], [s * 2.06, 2.6, -3.63]);
      brace.rotation.z = s * 0.29;
    }
    // A spinning wireframe planet and orbital tracks sit above a projector.
    const display = new THREE.Group();
    scene.add(display);
    display.position.set(0, 1.51, -2.84);
    const sphere = mesh(
      new THREE.SphereGeometry(0.48, 18, 12),
      new THREE.MeshBasicMaterial({
        color: '#54e6ff',
        transparent: true,
        opacity: 0.48,
        wireframe: true,
      }),
      display,
      0,
      0,
      0
    );
    sphere.rotation.z = 0.33;
    const orbit = ring(0, 1.51, -2.84, 0.74, blue, 0.009);
    orbit.rotation.x = 1.24;
    const beacon = mesh(new THREE.SphereGeometry(0.051, 10, 8), amber, scene, 0, 0, 0);
    for (let i = 0; i < 4; i++)
      mesh(
        new THREE.CylinderGeometry(0.46, 0.49, 0.21, 24),
        i === 2 ? blue : metal,
        scene,
        0,
        i * 0.2 + 0.11,
        -2.84
      );
    lamp(0, 1.3, -2.35, '#1edaff', 4);
    moving.push((t) => {
      sphere.rotation.y = 0.36 * t;
      beacon.position.set(0.74 * Math.cos(t), 1.51 + 0.24 * Math.sin(t), -2.84 + 0.7 * Math.sin(t));
      display.position.y = 1.51 + 0.025 * Math.sin(t * 2);
    });
  }
  if (style === 'Quarters') {
    block(metal, 0, 2, -3.41, 9, 4.3, 0.14);
    const warm = material('#9b5e41'),
      linen = material('#abbac1');
    for (const s of [-1, 1]) {
      for (let n = 0; n < 2; n++) {
        const x = s * 1.94,
          y = 0.38 + n * 1.39;
        block(dark, x, y, -2.85, 2.58, 0.24, 1.14);
        block(linen, x, y + 0.17, -2.84, 2.37, 0.14, 1.03);
        block(s === 1 ? teal : cloth, x + s * 0.36, y + 0.26, -2.82, 1.62, 0.13, 1.09);
        block(pale, x - s * 0.82, y + 0.32, -2.86, 0.51, 0.19, 0.83);
        block(warm, x, y + 1.25, -2.74, 2.65, 0.13, 1.25);
        block(amber, x, y + 1.16, -2.53, 1.94, 0.041, 0.13);
        for (const d of [-1, 1]) block(edge, x + d * 1.27, y + 0.61, -2.37, 0.074, 1.37, 0.095);
      }
      lamp(1.7 * s, 1.43, -2.04, '#ff9850', 6);
    }
    for (let i = -2; i <= 2; i++) block(edge, i * 0.21, 1.65, -3.27, 0.13, 3.3, 0.09);
    screen(0, 1.58, -3.09, 0.75, 0.67, amber);
    for (const s of [-1, 1]) block(amber, 0.52 * s, 1.71, -3.12, 0.035, 2.85, 0.024);
  }
  if (style === 'Reactor') {
    block(dark, 0, 2, -3.81, 9, 5, 0.44);
    const glow = lamp(0, 1.6, -1.6, '#47eaff', 9);
    const core = mesh(new THREE.CylinderGeometry(0.41, 0.41, 4.45, 32), blue, scene, 0, 2.2, -2.8);
    for (const x of [-2.15, 0, 2.15]) {
      for (let i = 0; i < 12; i++) {
        const y = 0.19 + i * 0.35;
        mesh(
          new THREE.CylinderGeometry(0.69, 0.69, 0.13, 24),
          i % 4 === 0 ? edge : metal,
          scene,
          x,
          y,
          -2.8
        );
        if (x)
          mesh(
            new THREE.CylinderGeometry(0.5, 0.5, 0.36, 20),
            i % 3 === 0 ? amber : dark,
            scene,
            x,
            y,
            -2.8
          );
      }
      for (const s of [-1, 1]) {
        block(edge, x + s * 0.75, 2, -2.8, 0.095, 4, 0.17);
        block(x ? red : blue, x + s * 0.78, 2, -2.69, 0.04, 3.73, 0.03);
      }
    }
    const pulse = ring(0, 1, -2.8, 0.74, line, 0.05);
    pulse.rotation.x = Math.PI / 2;
    moving.push((t) => {
      glow.intensity = 8 + 2.1 * Math.sin(t * 3.1);
      pulse.position.y = (t * 1.15) % 4.3;
      core.scale.x = 1 + 0.12 * Math.sin(t * 5);
    });
  }
  if (style === 'Infirmary') {
    block(pale, 0, 2, -3.71, 8, 4, 0.26);
    for (const s of [-1, 1]) {
      const x = s * 1.67;
      block(teal, x, 2, -3.51, 2.88, 4, 0.07);
      for (let j = 0; j < 6; j++) block(pale, x, 0.26 + j * 0.59, -3.44, 2.81, 0.56, 0.12);
      screen(x, 1.92, -3.25, 1.25, 0.68, blue);
      block(edge, x, 0.42, -2.65, 1.51, 0.84, 0.64);
      block(pale, x, 0.87, -2.61, 2.21, 0.12, 0.95);
      block(teal, x, 1, -2.58, 2.06, 0.14, 0.82);
      block(blue, x, 0.72, -2.31, 1.35, 0.053, 0.04);
    }
    ring(0, 1.95, -3.44, 0.46, teal, 0.045);
    for (const angle of [0, 1.04, -1.04])
      box(scene, teal, [0.09, 0.63, 0.06], [0, 1.95, -3.42]).rotation.z = angle;
    lamp(0, 2.6, -1.4, '#afeaff', 7);
  }
  if (style === 'Cargo bay' || style === 'Market') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j <= i % 2; j++)
          crate(s * (0.99 + i * 1.05), 0.45 + j * 0.92, -2.64, [metal, gold, teal][i]);
      if (style === 'Market') {
        for (const n of [-1, 1]) block(gold, s * 2 + n * 1.48, 1.59, -2.79, 0.075, 3.18, 0.075);
        for (let i = -5; i <= 5; i++)
          box(
            scene,
            i % 2 ? cloth : gold,
            [0.306, 0.07, 2.36],
            [s * 2 + i * 0.306, 3.05, -2.75]
          ).rotation.x = 0.22;
      }
    }
  }
  if (style === 'Archive' || style === 'Gallery') {
    const books = [teal, cloth, gold, edge, metal, pale];
    block(dark, 0, 2, -3.79, 8, 4.3, 0.16);
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.49;
      for (let n = 0; n < 6; n++) {
        const y = 0.22 + n * 0.61;
        block(stone, x, y, -3.34, 1.46, 0.073, 0.57);
        block(amber, x, y - 0.04, -3.05, 1.31, 0.028, 0.02);
        if (style === 'Archive')
          for (let k = 0; k < 10; k++) {
            const h = 0.26 + 0.23 * random();
            block(
              books[Math.floor(random() * books.length)],
              x + (k - 4.5) * 0.13,
              y + 0.03 + h / 2,
              -3.36,
              0.107,
              h,
              0.31
            );
          }
      }
      if (style === 'Gallery') {
        block(cloth, x, 2.37, -2.99, 1.13, 2.43, 0.04);
        ring(x, 2.26, -2.93, 0.38, amber, 0.024);
      }
      block(gold, x - 0.72, 2, -3.02, 0.086, 4, 0.16);
    }
    lamp(0, 1.82, -2.14, '#ffb767', 5);
  }
  if (style === 'Sanctum' || style === 'Courtyard') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        block(stone, s * (1.79 + 0.36 * i), 0.55 + i * 0.49, -2.87, 0.35, 1.1 + i * 0.98, 0.47);
      for (let i = 0; i < 10; i++) {
        const x = s * (0.72 + random() * 2.41),
          h = 0.06 + random() * 0.36,
          z = -2.3 - random() * 0.66;
        block(gold, x, h / 2, z, 0.095, h, 0.092);
        block(amber, x, h + 0.05, z, 0.043, 0.111, 0.043);
      }
      lamp(s * 1.77, 0.64, -2.14, '#ff9a40', 5);
    }
    if (style === 'Sanctum') {
      block(stone, 0, 0.33, -2.8, 1.08, 0.66, 0.92);
      const relic = mesh(
        new THREE.OctahedronGeometry(0.32),
        material('#91ecff', { emissive: '#2aabd9' }),
        scene,
        0,
        1.36,
        -2.8
      );
      relic.scale.y = 1.74;
      ring(0, 1.4, -3, 0.88, amber);
      moving.push((t) => {
        relic.position.y = 1.36 + 0.09 * Math.sin(t * 2);
        relic.rotation.y = t * 0.64;
      });
    }
  }
  if (style === 'Camp') {
    for (const s of [-1, 1]) {
      mesh(
        new THREE.ConeGeometry(1.45, 2.61, 7),
        s === 1 ? teal : cloth,
        scene,
        s * 2.21,
        1.29,
        -3.61
      );
      crate(s * 1.54, 0.43, -2.57, edge);
    }
    const flame = lamp(0, 0.71, -2.15, '#ff7c24', 9);
    const fire = mesh(new THREE.ConeGeometry(0.32, 0.94, 7), amber, scene, 0, 0.45, -2.58);
    moving.push((t) => {
      fire.scale.y = 0.83 + 0.17 * Math.sin(t * 12) + 0.12 * Math.cos(t * 21);
      flame.intensity = 8 * fire.scale.y;
    });
  }
  if (style === 'Pool') {
    const water = mesh(
      new THREE.CircleGeometry(1, 64),
      material('#248fa1', { roughness: 0.12, metalness: 0.54 }),
      scene,
      0,
      0.022,
      -4.25
    );
    water.rotation.x = -Math.PI / 2;
    water.scale.set(4.77, 2.22, 1);
    for (let i = 0; i < 4; i++) {
      const ripple = ring(0, 0.034, -3.61, 1, blue, 0.008);
      ripple.rotation.x = Math.PI / 2;
      moving.push((t) => ripple.scale.setScalar(0.06 + ((t * 0.27 + i * 0.36) % 1.42)));
    }
  }
}
