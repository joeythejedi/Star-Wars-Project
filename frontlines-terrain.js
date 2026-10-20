import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { rod, ellipsoid, wornMaterial } from './frontlines-models.js';

export function createTerrain(scene, planet) {
  const elevated = ['kamino', 'cato-neimoidia', 'teth', 'mygeeto'].includes(planet.id);
  const surfaces = elevated
    ? [
        { x: 0, z: 27, w: 24, d: 32 },
        { x: 0, z: -12, w: 8, d: 46 },
        { x: -19, z: -9, w: 16, d: 18 },
        { x: -10, z: -9, w: 14, d: 6 },
        { x: 18, z: -18, w: 16, d: 18 },
        { x: 9, z: -18, w: 14, d: 6 },
        { x: 0, z: -43, w: 24, d: 20 },
      ]
    : [];
  const inside = (x, z) =>
    surfaces.some((s) => Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2);
  const floorAt = (x, z, margin = 0) =>
    !elevated
      ? 0
      : inside(x, z) &&
          (!margin ||
            [
              [margin, 0],
              [-margin, 0],
              [0, margin],
              [0, -margin],
            ].every(([dx, dz]) => inside(x + dx, z + dz)))
        ? 0
        : null;
  const group = new THREE.Group();
  scene.add(group);
  const obstacles = [],
    animated = [];
  if (!elevated) return { floorAt, elevated, obstacles, animate() {} };
  const kamino = planet.id === 'kamino';
  const deck = wornMaterial(
      kamino ? '#a1b4c0' : planet.id === 'teth' ? '#a78f7d' : '#7f827a',
      planet.id === 'teth' ? 0.05 : 0.55
    ),
    dark = material('#374b59', { metalness: 0.65 }),
    white = wornMaterial('#d4dcdf', 0.35),
    light = material('#b3e5ef', { emissive: '#72b9da', emissiveIntensity: 1.7 });
  for (const surface of surfaces) {
    box(group, deck, [surface.w, 1, surface.d], [surface.x, -0.53, surface.z]);
    box(group, dark, [surface.w + 0.15, 0.16, surface.d + 0.15], [surface.x, -0.9, surface.z]);
    for (let z = -surface.d / 2 + 2; z < surface.d / 2; z += 3) {
      box(group, dark, [surface.w, 0.014, 0.018], [surface.x, 0.005, surface.z + z]);
    }
    for (const side of [-1, 1]) {
      const x = surface.x + side * (surface.w / 2 - 0.25);
      box(group, material('#d0ad66'), [0.13, 0.015, surface.d - 0.5], [x, 0.01, surface.z]);
      for (let z = -surface.d / 2 + 2; z < surface.d / 2; z += 5)
        box(group, light, [0.14, 0.025, 0.75], [x, 0.025, surface.z + z]);
    }
    if (surface.w >= 16) {
      mesh(new THREE.CylinderGeometry(1.3, 2.5, 18, 12), dark, group, surface.x, -10, surface.z);
      for (const side of [-1, 1])
        rod(
          group,
          dark,
          [surface.x, -3, surface.z],
          [surface.x + side * surface.w * 0.35, -0.8, surface.z],
          0.18
        );
    }
  }
  // Rails protect selected edges; broken/unrailed spans intentionally remain hazardous.
  for (const [x, z, w, d] of [
    [-11.6, 30, 0.14, 21],
    [11.6, 30, 0.14, 21],
    [-26.6, -9, 0.14, 17],
    [25.6, -18, 0.14, 17],
    [-11.6, -44, 0.14, 17],
    [11.6, -44, 0.14, 17],
  ]) {
    for (let t = -d / 2; t <= d / 2; t += 2.5)
      rod(group, white, [x, 0, z + t], [x, 1, z + t], 0.035);
    rod(group, white, [x, 1, z - d / 2], [x, 1, z + d / 2], 0.045);
    obstacles.push({ x, z, w: 0.16, d: d / 2, h: 1.1 });
  }
  for (const side of [-1, 1]) {
    const x = side * 50,
      z = -18;
    if (kamino) {
      mesh(new THREE.CylinderGeometry(15, 16, 2, 32), deck, group, x, -3, z);
      mesh(new THREE.CylinderGeometry(1.5, 3, 36, 16), white, group, x, -22, z);
      ellipsoid(group, white, [11, 5.5, 11], [x, 4, z], 28);
      const windows = mesh(
        new THREE.CylinderGeometry(11.05, 11.05, 1.2, 40, 1, true),
        dark,
        group,
        x,
        4.2,
        z
      );
      windows.castShadow = false;
      rod(group, white, [x, 11, z], [x, 21, z], 0.12);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        rod(
          group,
          light,
          [x + Math.sin(angle) * 11, 4, z + Math.cos(angle) * 11],
          [x + Math.sin(angle) * 11, 4.5, z + Math.cos(angle) * 11],
          0.045
        );
      }
    } else {
      box(group, dark, [16, 50, 14], [x, -10, z]);
      const arch = mesh(new THREE.TorusGeometry(27, 2, 12, 48, Math.PI), deck, group, x, -28, z);
      arch.rotation.z = side * 0.1;
    }
  }
  if (kamino) {
    const waterGeometry = new THREE.PlaneGeometry(450, 450, 65, 65);
    waterGeometry.rotateX(-Math.PI / 2);
    const water = mesh(
      waterGeometry,
      material('#294856', { metalness: 0.6, roughness: 0.26 }),
      group,
      0,
      -18,
      0
    );
    water.castShadow = false;
    water.userData.noCombatCollision = true;
    const rainPositions = [];
    let seed = 17;
    for (let i = 0; i < 650; i++) {
      seed = (seed * 16807) % 2147483647;
      const x = (seed % 150) - 75;
      seed = (seed * 16807) % 2147483647;
      const y = seed % 35,
        z = -70 + (seed % 140);
      rainPositions.push(x, y, z, x + 0.22, y - 0.95, z + 0.1);
    }
    const rainGeometry = new THREE.BufferGeometry();
    rainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(rainPositions, 3));
    const rain = new THREE.LineSegments(
      rainGeometry,
      new THREE.LineBasicMaterial({ color: '#abcbd9', transparent: true, opacity: 0.6 })
    );
    group.add(rain);
    animated.push((time) => {
      const p = waterGeometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i);
        p.setY(i, Math.sin(x * 0.13 + time * 1.2) * 0.5 + Math.cos(z * 0.1 + time * 0.9) * 0.35);
      }
      p.needsUpdate = true;
      waterGeometry.computeVertexNormals();
      rain.position.y = -((time * 13) % 18);
    });
  }
  return {
    floorAt,
    elevated,
    obstacles,
    animate(time) {
      animated.forEach((update) => update(time));
    },
  };
}

// Reverse breadth-first fields let all enemies share safe routes over narrow bridges.
export function createNavigator(floorAt, blocked) {
  const step = 2,
    cache = new Map();
  const key = (x, z) => `${x},${z}`;
  const safe = (x, z) =>
    x >= -48 &&
    x <= 48 &&
    z >= -52 &&
    z <= 42 &&
    floorAt(x, z, 0.38) !== null &&
    !blocked(x, z, 0.4);
  function field(target) {
    let tx = Math.round(target.x / step) * step,
      tz = Math.round(target.z / step) * step;
    if (!safe(tx, tz)) {
      let best = Infinity;
      const originX = tx,
        originZ = tz;
      for (let x = originX - 8; x <= originX + 8; x += step)
        for (let z = originZ - 8; z <= originZ + 8; z += step)
          if (safe(x, z)) {
            const distance = (x - target.x) ** 2 + (z - target.z) ** 2;
            if (distance < best) {
              best = distance;
              tx = x;
              tz = z;
            }
          }
    }
    const id = key(tx, tz);
    if (cache.has(id)) return cache.get(id);
    const distances = new Map([[id, 0]]),
      queue = [[tx, tz]];
    for (let i = 0; i < queue.length; i++) {
      const [x, z] = queue[i],
        distance = distances.get(key(x, z)) + 1;
      for (const [dx, dz] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ]) {
        const nx = x + dx,
          nz = z + dz,
          k = key(nx, nz);
        if (!distances.has(k) && safe(nx, nz) && safe(x + dx / 2, z + dz / 2)) {
          distances.set(k, distance);
          queue.push([nx, nz]);
        }
      }
    }
    if (cache.size > 12) cache.clear();
    cache.set(id, distances);
    return distances;
  }
  return {
    clear() {
      cache.clear();
    },
    direction(position, target) {
      const direct = new THREE.Vector3(target.x - position.x, 0, target.z - position.z);
      if (direct.length() < 3) {
        let clear = true;
        for (let t = 0; t <= 1; t += 0.1)
          if (!safe(position.x + direct.x * t, position.z + direct.z * t)) {
            clear = false;
            break;
          }
        if (clear) return direct.normalize();
      }
      const distances = field(target),
        x = Math.round(position.x / step) * step,
        z = Math.round(position.z / step) * step;
      let goal = null,
        best = Infinity;
      for (const [dx, dz] of [
        [0, 0],
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ]) {
        const nx = x + dx,
          nz = z + dz;
        if (!safe(nx, nz)) continue;
        const d = distances.get(key(nx, nz));
        const score =
          d === undefined ? Infinity : d + Math.hypot(nx - position.x, nz - position.z) * 0.05;
        if (score < best && Math.hypot(nx - position.x, nz - position.z) > 0.3) {
          best = score;
          goal = new THREE.Vector3(nx - position.x, 0, nz - position.z);
        }
      }
      return goal?.normalize() || new THREE.Vector3();
    },
  };
}
