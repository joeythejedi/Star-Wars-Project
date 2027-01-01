import { hazardArenaProfiles, hazardFloorAt } from '../../modes/arena/hazard-arena-content.js';
import { registerScenery } from './frontlines-collision.js';
import { layout } from '../../ui/frontlines-layout.js';
import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { rod, ellipsoid, wornMaterial } from '../../characters/models/frontlines-models.js';

export function createTerrain(scene, planet, arrangement = layout) {
  const elevated = arrangement.decks.length > 0;
  const surfaces = arrangement.decks.map((s) => ({ ...s }));
  const kamino = planet.id === 'kamino';
  const surfaceAt = (x, z) => {
    const floor = surfaces.find(
      (s) => Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2
    );
    if (!floor) return null;
    if (floor.soundSurface) return floor.soundSurface;
    return /kashyyyk|endor|forest/.test(planet.id)
      ? 'soft'
      : /temple|naboo|jedha|mortis/.test(planet.id)
        ? 'stone'
        : 'metal';
  };
  const circular = (s) => kamino && s.w >= 16 && s.d >= 16;
  const inside = (x, z) =>
    surfaces.some((s) =>
      circular(s)
        ? ((x - s.x) / (s.w / 2)) ** 2 + ((z - s.z) / (s.d / 2)) ** 2 <= 1
        : Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2
    );
  const floorAt = (x, z, margin = 0) =>
    hazardArenaProfiles[planet.id]
      ? hazardFloorAt({ decks: surfaces }, x, z, margin)
      : !elevated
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
  const addSurface = (surface) => {
    if (!surfaces.includes(surface)) surfaces.push(surface);
    surface.parts?.forEach((p) => (p.visible = true));
  };
  const removeSurface = (surface) => {
    const index = surfaces.indexOf(surface);
    if (index >= 0) surfaces.splice(index, 1);
    surface.parts?.forEach((p) => (p.visible = false));
  };
  if (!elevated)
    return {
      floorAt,
      surfaceAt,
      elevated,
      surfaces,
      obstacles,
      addSurface,
      removeSurface,
      animate() {},
    };
  if (hazardArenaProfiles[planet.id])
    return {
      floorAt,
      surfaceAt,
      elevated,
      surfaces,
      obstacles,
      addSurface,
      removeSurface,
      killHeight: planet.id === 'arena-mustafar-river' ? -6 : -13,
      animate() {},
    };
  // The shared world-space finish keeps seams aligned across adjoining pads.
  const deck = material(
      ['coruscant', 'venator', 'ord-mantell-train'].includes(planet.id)
        ? '#687d8d'
        : planet.id === 'kashyyyk'
          ? '#735335'
          : planet.id === 'naboo'
            ? '#c6b797'
            : planet.id === 'rodia'
              ? '#60806c'
              : kamino
                ? '#a1b4c0'
                : ['mustafar', 'vader-fortress'].includes(planet.id)
                  ? '#514a43'
                  : planet.id === 'teth'
                    ? '#a78f7d'
                    : '#7f827a',
      { metalness: planet.id === 'teth' ? 0.05 : 0.55, roughness: 0.69 }
    ),
    dark = material(planet.id === 'kashyyyk' ? '#463626' : '#374b59', { metalness: 0.65 }),
    white = wornMaterial('#d4dcdf', 0.35),
    light = material(['mustafar', 'vader-fortress'].includes(planet.id) ? '#ff9a4a' : '#b3e5ef', {
      emissive: ['mustafar', 'vader-fortress'].includes(planet.id) ? '#ff6522' : '#72b9da',
      emissiveIntensity: 1.7,
    });
  if (kamino) {
    deck.roughness = 0.52;
    deck.metalness = 0.45;
  }
  for (const surface of surfaces) {
    const firstPart = group.children.length;
    if (circular(surface)) {
      const pad = mesh(
        new THREE.CylinderGeometry(surface.w / 2, surface.w / 2, 1, 48),
        deck,
        group,
        surface.x,
        -0.53,
        surface.z
      );
      pad.scale.z = surface.d / surface.w;
      const rim = mesh(
        new THREE.TorusGeometry(surface.w / 2 - 0.5, 0.08, 6, 64),
        light,
        group,
        surface.x,
        0.025,
        surface.z
      );
      rim.rotation.x = Math.PI / 2;
      rim.scale.y = surface.d / surface.w;
    } else box(group, deck, [surface.w, 1, surface.d], [surface.x, -0.53, surface.z]);
    if (!circular(surface))
      box(group, dark, [surface.w + 0.15, 0.16, surface.d + 0.15], [surface.x, -0.9, surface.z]);
    for (let z = -surface.d / 2 + 2; z < surface.d / 2; z += planet.id === 'kashyyyk' ? 0.65 : 3) {
      const width = circular(surface)
        ? surface.w * Math.sqrt(1 - (z / (surface.d / 2)) ** 2)
        : surface.w;
      box(group, dark, [width, 0.014, 0.018], [surface.x, 0.005, surface.z + z]);
    }
    if (!circular(surface))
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
    surface.parts = group.children.slice(firstPart);
  }
  // Rails protect selected edges; broken/unrailed spans intentionally remain hazardous.
  for (const surface of surfaces.filter((s) => !circular(s) && s.w >= 16 && s.d >= 16)) {
    const x = surface.x - surface.w / 2 + 0.2,
      z = surface.z,
      d = surface.d - 2;
    for (let t = -d / 2; t < d / 2; t += 2.5) {
      const segmentZ = z + t + 1.25;
      // Leave junctions open where another deck meets this edge.
      if (floorAt(x - 0.8, segmentZ, 0.1) !== null) continue;
      rod(group, white, [x, 0, segmentZ - 1.2], [x, 1, segmentZ - 1.2], 0.035);
      rod(group, white, [x, 1, segmentZ - 1.2], [x, 1, segmentZ + 1.2], 0.045);
      obstacles.push({ x, z: segmentZ, w: 0.16, d: 1.2, h: 1.1 });
    }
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
    } else if (planet.id !== 'vader-fortress') {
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
  registerScenery(group, obstacles, arrangement);
  return {
    floorAt,
    surfaceAt,
    surfaces,
    elevated,
    obstacles,
    addSurface,
    removeSurface,
    killHeight: ['mustafar', 'vader-fortress'].includes(planet.id)
      ? -6
      : planet.id === 'geonosis-foundry'
        ? -8
        : -13,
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
    !blocked(x, z, 0.46);
  function reachable(position, dx, dz) {
    const samples = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.45));
    for (let i = 1; i <= samples; i++)
      if (!safe(position.x + (dx * i) / samples, position.z + (dz * i) / samples)) return false;
    return true;
  }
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
    if (cache.has(id)) {
      const cached = cache.get(id);
      cache.delete(id);
      cache.set(id, cached);
      return cached;
    }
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
    // Squad formations and flanking units have different goals. Evict one old field,
    // rather than forcing every unit to rebuild its path on the next frame.
    if (cache.size >= 32) cache.delete(cache.keys().next().value);
    cache.set(id, distances);
    return distances;
  }
  return {
    clear() {
      cache.clear();
    },
    direction(position, target) {
      const direct = new THREE.Vector3(target.x - position.x, 0, target.z - position.z);
      const length = direct.length();
      if (length < 40 && reachable(position, direct.x, direct.z)) return direct.normalize();
      const distances = field(target),
        x = Math.round(position.x / step) * step,
        z = Math.round(position.z / step) * step;
      let goal = null,
        best = Infinity;
      // Only aim at cells reachable from the actual position. Rounding to the grid
      // can place a nearer cell on the wrong side of a crate or corner.
      for (let dx = -step; dx <= step; dx += step)
        for (let dz = -step; dz <= step; dz += step) {
          const nx = x + dx,
            nz = z + dz,
            d = distances.get(key(nx, nz));
          if (d === undefined) continue;
          const vx = nx - position.x,
            vz = nz - position.z,
            gap = Math.hypot(vx, vz);
          const score = d + gap / step;
          if (gap > 0.2 && score < best && reachable(position, vx, vz)) {
            best = score;
            goal = new THREE.Vector3(vx, 0, vz);
          }
        }
      return goal?.normalize() || new THREE.Vector3();
    },
  };
}
