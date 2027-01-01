import { dressLandscape } from './landscape-details.js';
import { THREE } from '../geometry/frontlines-primitives.js';
import { noiseSeed } from './seeded-noise.js';
import { createNoise2D } from '../../../vendor/simplex-noise/simplex-noise.js';

// Group locations by what is visible beyond the playable boundary. A few
// industrial maps sit over oceans or lava rather than a city.
const climates = {
  glacier: ['ice', 'cave', 'crystal', 'tundra'],
  caldera: ['volcanic', 'lava', 'fortress', 'foundry', 'geothermal'],
  storm: ['ocean', 'maelstrom', 'aqueduct'],
  coast: ['coast', 'tropical'],
  canopy: ['jungle', 'forest', 'garden', 'canopycamp', 'forest-yard', 'grassland'],
  mist: ['marsh', 'swamp', 'alien', 'darkwood', 'sanctuary', 'fungal', 'farmstead'],
  basin: ['canyon', 'sinkhole', 'mesa', 'scrub', 'desert', 'monastery', 'dunes', 'excavation'],
  skyline: ['urban', 'city', 'palace', 'bank', 'temple'],
  works: ['industrial', 'fuel', 'factory', 'prison', 'cargo', 'scrapyard', 'reactorgrave'],
  hangar: ['ship', 'interior', 'station'],
  orbit: ['asteroid'],
  hive: ['broodchasm', 'royalhive'],
  sanctum: ['tomb'],
  highlands: ['rookery', 'silk', 'arena'],
  marsh: ['caravan'],
  submerged: ['observatory'],
};
const byBiome = new Map(
  Object.entries(climates).flatMap(([key, list]) => list.map((b) => [b, key]))
);
const exceptions = {
  'exp-mon-cala-coral': 'submerged',
  'kamino-records-wing': 'storm',
  'arena-kamino-dome': 'storm',
  'geonosis-catacombs': 'hive',
  'p2-ossus-library': 'sanctum',
  'exp-temple-cloister': 'sanctum',
  'coruscant-sacked-temple': 'sanctum',
  'jedi-temple': 'sanctum',
  'p2-kaas-citadel': 'tempest',
  'exp-malachor-academy': 'tempest',
  'chronicle-trayus-court': 'tempest',
  'dathomir-sanctuary': 'witchwood',
  dathomir: 'witchwood',
  'exp-dagobah-bog': 'marsh',
  'nalhutta-canals': 'marsh',
  'skako-minor': 'marsh',
  rodia: 'marsh',
  mythosaur: 'marsh',
  oggdo: 'marsh',
  'umbara-command-court': 'night',
  umbara: 'night',
  'arena-bespin-ring': 'cloud',
  'cato-neimoidia': 'cloud',
  'naboo-theed-palace': 'palatial',
  'theed-liberation-front': 'palatial',
  'arena-naboo-court': 'palatial',
  serenno: 'palatial',
  'chronicle-lothal-court': 'palatial',
  'tatooine-lars-homestead': 'dunes',
  'tatooine-basin-trail': 'dunes',
  'arena-jabba-flotilla': 'dunes',
  sarlacc: 'dunes',
  krayt: 'dunes',
  'utapau-basin': 'highlands',
  utapau: 'highlands',
  teth: 'highlands',
  'iktotch-observatory': 'highlands',
  'aleen-relief': 'highlands',
  'vanqor-ravine-trail': 'highlands',
  'mygeeto-interchange': 'frostCity',
  mygeeto: 'frostCity',
  christophsis: 'frostCity',
  ilum: 'cavern',
  'dantooine-outpost': 'prairie',
  'dantooine-enclave-courts': 'prairie',
  'chronicle-dantooine-waterworks': 'prairie',
  'maridun-refuge': 'prairie',
  'exp-ruusan-camp': 'prairie',
  'coruscant-chancellor-office': 'skyline',
  'moncala-galleries': 'submerged',
  'bracca-scrap-perch': 'salvage',
  'bracca-breaker-yard': 'salvage',
  'florrum-salvage': 'salvage',
  roggwart: 'salvage',
  'narshaddaa-contract-docks': 'skyline',
  'exp-corellia-tram': 'skyline',
  'arena-mustafar-crucible': 'caldera',
  'p2-felucia-terraces': 'mist',
  'naboo-otoh-gunga': 'submerged',
  'gunga-bubble-front': 'submerged',
  'arena-obsidian': 'orbit',
  'arena-dawnwatch': 'orbit',
  'naboo-palace-hangar': 'hangar',
  'frontier-kessel-depot': 'depot',
  'arena-ilum-caves': 'cavern',
};
// Zenith, horizon, atmospheric extinction colour, cloud cover, sunlight.
const palettes = {
  marsh: ['#172d36', '#bdd1a1', '#749387', 0.84, 0.32],
  witchwood: ['#210d27', '#bc493f', '#7f3943', 0.92, 0.14],
  night: ['#070828', '#545ca3', '#30396c', 0.4, 0],
  sanctum: ['#11192c', '#e3b992', '#8c7464', 0.3, 0.4],
  tempest: ['#090b24', '#915da7', '#524773', 0.96, 0.08],
  hive: ['#1d1011', '#aa4926', '#6f392b', 0.84, 0],
  cloud: ['#693962', '#ffbe86', '#dd927f', 0.7, 0.91],
  palatial: ['#225084', '#ffe0ae', '#ada5a2', 0.34, 0.93],
  dunes: ['#26547a', '#ffd38b', '#d29663', 0.12, 1],
  highlands: ['#1b384c', '#e2b587', '#8f7971', 0.75, 0.65],
  frostCity: ['#162e53', '#8ce0fe', '#6eabc3', 0.6, 0.44],
  prairie: ['#1e5585', '#fee6b6', '#93b7b5', 0.6, 0.9],
  salvage: ['#172238', '#d39665', '#98756b', 0.91, 0.25],
  glacier: ['#224876', '#ffdcbb', '#9cbad5', 0.42, 0.88],
  cavern: ['#050e23', '#377ca2', '#4880a3', 0.25, 0],
  caldera: ['#200f22', '#ec531d', '#9b3928', 0.94, 0.42],
  storm: ['#101d34', '#92c4da', '#6588a2', 0.98, 0.08],
  coast: ['#155692', '#ffe4bb', '#87bdcc', 0.38, 1],
  canopy: ['#264b69', '#ffe1a4', '#8dada1', 0.47, 1],
  mist: ['#191440', '#ae77a6', '#67638e', 0.78, 0.16],
  basin: ['#513144', '#ffab60', '#ce8457', 0.38, 0.95],
  skyline: ['#141b46', '#f08d7d', '#6d6892', 0.33, 0.38],
  works: ['#1f3653', '#edac73', '#887c7a', 0.65, 0.76],
  hangar: ['#020411', '#1f3155', '#253858', 0.06, 0],
  submerged: ['#082c41', '#207c8c', '#207881', 0.76, 0],
  depot: ['#274364', '#f09861', '#b4886f', 0.52, 0.86],
  orbit: ['#020511', '#020511', '#182a40', 0, 0],
};
// Local palettes share a family of distant shapes and material treatments.
const family = {
  marsh: 'canopy',
  night: 'mist',
  witchwood: 'mist',
  prairie: 'canopy',
  highlands: 'basin',
  dunes: 'basin',
  hive: 'cavern',
  tempest: 'skyline',
  cloud: 'skyline',
  palatial: 'skyline',
  frostCity: 'skyline',
  sanctum: 'hangar',
  salvage: 'works',
};

export function landscape({ id, biome, sky }) {
  const climate = exceptions[id] || byBiome.get(biome) || 'basin';
  const kind = family[climate] || climate;
  const [top, rim, haze, cover, solar] = palettes[climate];
  const local = new THREE.Color(sky);
  const seed = Array.from(id || biome).reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 729);
  const random = noiseSeed(seed);
  const phase = random();
  const blend = kind === 'orbit' || kind === 'depot' ? 0 : 0.08 + 0.14 * random();
  const tint = (hex) => new THREE.Color(hex).lerp(local, blend);
  const altitude = climate === 'dunes' ? 0.19 : climate === 'cloud' ? 0.15 : 0.24 + 0.19 * random();
  const bearing = (random() - 0.5) * 1.42;
  return {
    kind,
    climate,
    seed,
    phase,
    upper: tint(top),
    horizon: tint(rim),
    haze: tint(haze),
    cover: Math.min(1, cover * (0.84 + 0.32 * random())),
    solar,
    sun: new THREE.Vector3(Math.sin(bearing), altitude, -Math.cos(bearing)).normalize(),
    moon:
      ['glacier', 'works', 'depot', 'skyline', 'mist'].includes(kind) &&
      !['cloud', 'palatial', 'tempest', 'witchwood'].includes(climate),
  };
}

function relief({ kind, climate }, random, radius) {
  const noise = createNoise2D(random);
  const positions = [],
    colors = [],
    indices = [];
  const snow = kind === 'glacier' || climate === 'cavern',
    volcanic = kind === 'caldera' || climate === 'hive';
  const rock = new THREE.Color(
    snow
      ? '#334d68'
      : volcanic
        ? '#311a21'
        : climate === 'dunes'
          ? '#be7f43'
          : climate === 'highlands'
            ? '#564c52'
            : '#76463b'
  );
  const cap = new THREE.Color(
    snow
      ? '#cce8ff'
      : volcanic
        ? '#854737'
        : climate === 'dunes'
          ? '#ffda88'
          : climate === 'highlands'
            ? '#b28971'
            : '#da8e60'
  );
  const steps = 240,
    rows = 8;
  // Two continuous folded ridges. Duplicate neither the seam nor a collision mesh.
  for (let band = 0; band < 2; band++) {
    const start = positions.length / 3;
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps,
        x = Math.sin(a),
        z = Math.cos(a);
      const field = (f, v = 0) => noise(x * f + band * 24, z * f + v);
      const summit =
        climate === 'dunes'
          ? 7 + band * 7 + field(3) * 5 + field(7) * 2
          : climate === 'highlands'
            ? 15 + band * 15 + Math.round(field(4) * 1.8) * 7 + field(22) * 2
            : 13 + band * 14 + field(4) * 9 + field(13) * 6 + field(35) * 3;
      for (let j = 0; j < rows; j++) {
        const t = j / (rows - 1),
          r = radius + band * 39 + t * 20 + field(16, t) * 6;
        const y = -12 + (summit + 12) * t + field(26, t * 3) * (climate === 'dunes' ? 0.42 : 3);
        positions.push(r * x, y, r * z);
        const frost = THREE.MathUtils.smoothstep(
          y + field(22, t * 5) * 6,
          6 + band * 10,
          17 + band * 10
        );
        const color = rock
          .clone()
          .lerp(cap, frost)
          .multiplyScalar(0.72 + field(35, t * 3) * 0.27);
        colors.push(color.r, color.g, color.b);
        if (!j) continue;
        const k = start + i * rows + j,
          n = start + ((i + 1) % steps) * rows + j;
        indices.push(k - 1, k, n, k - 1, n, n - 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  );
}

export function addHorizon(scene, setting, radius = 88, surface = null) {
  const profile = landscape(setting);
  const { kind, climate, seed } = profile;
  const rand = noiseSeed(seed);
  const layers = new THREE.Group();
  layers.name = 'distant-landscape';
  const pose = new THREE.Object3D();
  function batch(geometry, material, items) {
    const group = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach(([x, y, z, w, h, d, angle, tint], i) => {
      pose.position.set(x, y, z);
      pose.rotation.y = angle;
      pose.scale.set(w, h, d);
      pose.updateMatrix();
      group.setMatrixAt(i, pose.matrix);
      group.setColorAt(i, new THREE.Color(tint));
    });
    layers.add(group);
    return group;
  }
  const solid = new THREE.MeshLambertMaterial();
  if (['glacier', 'basin', 'caldera', 'cavern'].includes(kind)) {
    layers.add(relief(profile, rand, radius));
  } else if (['mist', 'canopy'].includes(kind)) {
    const stems = [],
      crowns = [];
    const alien = kind === 'mist';
    for (let i = 0; i < 155; i++) {
      const a = i * 2.4,
        r = radius + rand() * 39,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      const h = climate === 'prairie' ? 4 + rand() ** 2 * 10 : 8 + rand() ** 2 * 33;
      stems.push([x, h / 2 - 4, z, 1.4, h + 9, 1.4, a, '#252425']);
      for (let j = 0; j < 4; j++) {
        const w = 3 + rand() * 7;
        crowns.push([
          x + Math.sin(j * 2) * 4,
          h - j * 2,
          z + Math.cos(j * 2) * 4,
          w,
          w * 0.67,
          w,
          a,
          climate === 'witchwood'
            ? '#401932'
            : climate === 'night'
              ? '#14204c'
              : alien
                ? j
                  ? '#392953'
                  : '#935585'
                : j
                  ? '#163836'
                  : '#466742',
        ]);
      }
    }
    batch(new THREE.CylinderGeometry(0.4, 1, 1, 5), solid, stems);
    batch(new THREE.IcosahedronGeometry(1), solid, crowns);
  } else if (['works', 'skyline', 'storm'].includes(kind)) {
    const sea = kind === 'storm';
    const palace = climate === 'palatial';
    const domes = [];
    const towers = [],
      lights = [];
    const count = sea ? 16 : 104;
    for (let i = 0; i < count; i++) {
      const a = ((i + rand() * 0.85) * 2 * Math.PI) / count,
        s = Math.sin(a),
        c = Math.cos(a);
      const r = radius + rand() * 48,
        x = r * s,
        z = r * c,
        w = 4 + rand() * 9;
      const h = palace
        ? 6 + rand() ** 2 * 25
        : sea
          ? 3 + rand() * 13
          : 8 + rand() ** 2 * (kind === 'skyline' ? 57 : 35);
      const wall = palace
        ? '#bb986d'
        : climate === 'frostCity'
          ? '#5088a5'
          : sea
            ? '#879aa8'
            : rand() < 0.5
              ? '#20273e'
              : '#364359';
      if (palace) domes.push([x, h + 1, z, w * 0.53, w * 0.58, w * 0.53, a, '#43706b']);
      towers.push(
        [x, (h - 32) / 2, z, sea ? 2 : w, h + 32, sea ? 2 : w, a, wall],
        [x, h, z, w * 1.13, sea ? 2 : 1, w * 1.13, a, wall],
        [x, h + 1.9, z, w * 0.64, 3, w * 0.64, a, wall],
        [x, h + 5, z, 0.23, 8, 0.23, a, wall]
      );
      lights.push([x, h + 9, z, 0.44, 0.62, 0.44, a, '#ff3826']);
      const color = rand() < 0.5 ? '#ffb96b' : '#8ee9ff';
      for (let y = h - 0.3; y > (sea ? h - 1 : 0); y -= 3.2 + rand() * 4) {
        const offset = (rand() - 0.5) * w * 0.55;
        lights.push([
          x - s * w * 0.57 + c * offset,
          y,
          z - c * w * 0.57 - s * offset,
          w * (0.08 + rand() * 0.36),
          0.27,
          0.11,
          a,
          color,
        ]);
      }
    }
    if (palace) batch(new THREE.SphereGeometry(1, 10, 6), solid, domes);
    batch(new THREE.BoxGeometry(), solid, towers);
    batch(
      new THREE.BoxGeometry(),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) }),
      lights
    );
  }
  dressLandscape(layers, profile, setting, radius, surface, batch);
  layers.traverse((o) => {
    Object.assign(o.userData, {
      noCameraCollision: true,
      noCombatCollision: true,
      noMovementCollision: true,
    });
    o.raycast = () => {};
  });
  scene.add(layers);
}
