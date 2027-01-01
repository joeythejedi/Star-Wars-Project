import { groundLight } from '../environment/ground-light.js';
import { addHorizon } from '../environment/landscape.js';
import { finishScenery } from '../environment/scenery-finish.js';
import { coverShadows } from '../environment/battle-surface.js';
import { surfaceFinish } from '../environment/surface-finish.js';
import { terrainScan } from '../environment/terrain-scans.js';
import { isArenaOnlyMap } from '../catalog/battle-map-catalog.js';
import { buildExpansionWorld, dressExpansionCover } from './expansion-world.js';
import { hazardArenaProfiles } from '../../modes/arena/hazard-arena-content.js';
import { buildHazardArenaWorld } from '../../modes/arena/hazard-arena-world.js';
import { buildLandmarkWorld } from './landmark-world.js';
import { partitionStaticRaycast } from '../geometry/static-raycast.js';
import { buildFrontlineWorld } from '../../modes/frontline/frontline-world.js';
import { buildHuntWorld } from '../../modes/trails/hunt-world.js';
import { applyEnvironmentLighting } from '../environment/environment-lighting.js';
import { buildSurvivalArenaWorld } from '../../modes/arena/survival-arena-world.js';
import { buildCloneWarsWorld } from './clone-wars-worlds.js';
import { buildVaderFortress } from './vader-world.js';
import { buildHuntersWitchesWorld } from './hunters-witches-worlds.js';
import { buildJediTemple } from './jedi-temple.js';
import { dressHangar } from '../../ui/hangar-presentation.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { buildBarrier } from '../environment/frontlines-architecture.js';
import { createDistinctLandmarks } from '../environment/frontlines-scenery.js';
import { createVolcano } from '../environment/frontlines-volcano.js';
import { mapFeatures } from '../layouts/map-features.js';
import { paintGround } from '../environment/frontlines-ground.js';
import { layout as defaultLayout } from '../../ui/frontlines-layout.js';
import { createPlanetIdentity } from '../environment/frontlines-planets.js';
import { createAtmosphere } from '../environment/frontlines-atmosphere.js';
import { wornMaterial, consolidateRig, rod } from '../../characters/models/frontlines-models.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
export { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { currentPlanet as defaultPlanet } from '../catalog/frontlines-content.js';
import { dressPlanet } from '../environment/frontlines-environment.js';
import { createTerrain } from '../geometry/frontlines-terrain.js';

export function createWorld(canvas, options = {}) {
  const currentPlanet = options.planet || defaultPlanet,
    layout = options.layout || defaultLayout;
  const arenaWorld =
    (options.arena ?? new URLSearchParams(location.search).get('arena') === '1') ||
    isArenaOnlyMap(currentPlanet.id);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(currentPlanet.sky);
  scene.fog = new THREE.FogExp2(
    currentPlanet.sky,
    ['ocean', 'marsh'].includes(currentPlanet.biome) ? 0.012 : 0.008
  );
  const terrain = createTerrain(scene, currentPlanet, layout);
  const obstacles = [...terrain.obstacles];
  const volcano = createVolcano(scene, currentPlanet, obstacles, layout);
  const atmosphere = createAtmosphere(scene, currentPlanet, obstacles, layout);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const probe = pmrem.fromScene(atmosphere.reflectionScene, 0.025, 0.1, 100, { size: 64 });
  scene.environment = probe.texture;

  scene.environmentIntensity = 0.4;
  pmrem.dispose();
  atmosphere.disposeReflection();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
  scene.add(
    new THREE.HemisphereLight(
      currentPlanet.id === 'mustafar'
        ? '#ffac6d'
        : currentPlanet.id === 'felucia'
          ? '#a1d7b4'
          : currentPlanet.biome === 'alien'
            ? '#717cbc'
            : '#bcd6fa',
      currentPlanet.id === 'mustafar' ? '#51220f' : '#414546',
      currentPlanet.id === 'mustafar'
        ? 1.4
        : currentPlanet.biome === 'alien'
          ? 1.5
          : currentPlanet.id === 'felucia'
            ? 1.8
            : 1.75
    )
  );
  const sun = new THREE.DirectionalLight(
    currentPlanet.id === 'mustafar'
      ? '#ff9450'
      : currentPlanet.biome === 'alien'
        ? '#8e98df'
        : ['ocean', 'ice', 'city', 'urban', 'marsh'].includes(currentPlanet.biome)
          ? '#d6e6f1'
          : '#ffdcaa',
    currentPlanet.id === 'mustafar' ? 1.8 : currentPlanet.biome === 'alien' ? 1.2 : 3.8
  );
  const { kind, climate } = atmosphere.profile;
  sun.position.copy(atmosphere.profile.sun).multiplyScalar(72);
  sun.position.y = Math.max(sun.position.y, 32);
  if (currentPlanet.id === 'frontier-kessel-depot' || currentPlanet.biome === 'desert') {
    sun.color.set('#ffc184');
    sun.intensity = 4;
    const rim = new THREE.DirectionalLight('#b2ddff', 1.6);
    rim.position.set(-44, 29, 36);
    scene.add(rim);
  }

  const hemisphere = scene.children.find((o) => o.isHemisphereLight);
  if (['skyline', 'hangar', 'mist', 'cavern', 'storm'].includes(kind)) {
    sun.color.set(kind === 'skyline' ? '#ffa177' : kind === 'mist' ? '#ffad9e' : '#b2e0ff');
    sun.intensity = kind === 'hangar' ? 2.6 : 3;
    hemisphere.color.set(kind === 'mist' ? '#b4accf' : '#b5d7ff');
    hemisphere.groundColor.set(kind === 'skyline' ? '#754b58' : '#43516b');
    hemisphere.intensity = 2.05;
  } else if (kind === 'caldera') {
    hemisphere.groundColor.set('#af4319');
    sun.color.set('#ff9147');
    sun.intensity = 2.8;
  }
  if (kind === 'submerged') {
    sun.color.set('#85edff');
    sun.intensity = 3.6;
    hemisphere.color.set('#7cd0ef');
    hemisphere.groundColor.set('#1a7f83');
    hemisphere.intensity = 2.4;
  } else if (['frostCity', 'tempest', 'night'].includes(climate)) {
    sun.color.set(climate === 'tempest' ? '#bf9fff' : '#9acfff');
  } else if (climate === 'palatial' || climate === 'sanctum') sun.color.set('#ffda9b');
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, far: 150 });
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.05;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);
  if (currentPlanet.id === 'geonosis-foundry') {
    sun.intensity = 2.4;
    sun.color.set('#efb17a');
    sun.shadow.mapSize.set(2048, 2048);
    scene.children
      .filter((o) => o.isHemisphereLight)
      .forEach((o) => {
        o.intensity = 1.35;
        o.color.set('#93abc1');
        o.groundColor.set('#6b3523');
      });
    scene.fog.density = 0.006;
  }
  if (currentPlanet.id === 'venator') {
    scene.fog.density = 0.003;
    scene.background.set('#111e32');
    scene.fog.color.set('#182a40');
    sun.intensity = 1.3;
    sun.color.set('#9ab3d1');
    scene.children
      .filter((o) => o.isHemisphereLight)
      .forEach((o) => {
        o.intensity = 1.8;
      });
    dressHangar(scene);
  }
  if (['dathomir-sanctuary', 'felucia-farmstead'].includes(currentPlanet.id)) {
    const witch = currentPlanet.id === 'dathomir-sanctuary';
    sun.intensity = witch ? 0.9 : 2.2;
    sun.color.set(witch ? '#b999af' : '#d5ebe4');
    scene.environmentIntensity = witch ? 0.25 : 0.38;
    scene.children
      .filter((o) => o.isHemisphereLight)
      .forEach((o) => {
        o.intensity = witch ? 1.3 : 1.9;
        o.color.set(witch ? '#9cb8a8' : '#9dd7c4');
        o.groundColor.set(witch ? '#352532' : '#334a3b');
      });
  }
  // Resize only across a full quality band. Keep the same light projection
  // and release the old depth target before Three allocates its replacement.
  const fullSize = sun.shadow.mapSize.x;
  scene.userData.setShadowScale = (scale) => {
    const shadow = sun.shadow;
    const next = scale <= 0.8 ? fullSize / 2 : scale >= 0.95 ? fullSize : shadow.mapSize.x;
    if (shadow.mapSize.x === next) return;
    shadow.map?.dispose();
    shadow.map = null;
    shadow.mapSize.setScalar(next);
  };
  applyEnvironmentLighting(scene, renderer, currentPlanet);
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = textureCanvas.height = 256;
  const context = textureCanvas.getContext('2d');
  context.fillStyle = '#ddc7a5';
  context.fillRect(0, 0, 256, 256);
  let grain = 341;
  for (let i = 0; i < 13000; i++) {
    grain = (grain * 16807) % 2147483647;
    const x = grain % 256;
    grain = (grain * 16807) % 2147483647;
    context.fillStyle = i % 2 ? '#b6a48c55' : '#f9ead044';
    context.fillRect(x, grain % 256, 1, 1);
  }

  if (['felucia', 'kashyyyk', 'dathomir'].includes(currentPlanet.id)) {
    for (let i = 0; i < 1400; i++) {
      grain = (grain * 16807) % 2147483647;
      const x = grain % 256;
      grain = (grain * 16807) % 2147483647;
      const z = grain % 256;
      context.fillStyle = ['#494d3855', '#8b795c77', '#d1bb8a66', '#70805b66'][i % 4];
      context.beginPath();
      context.ellipse(x, z, 2 + (i % 5), 0.7 + (i % 3), i * 0.7, 0, Math.PI * 2);
      context.fill();
    }
  }
  paintGround(context, currentPlanet);
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(65, 65);
  texture.anisotropy = 4;
  const sand = material('#ffffff', {
    map: texture,
    bumpMap: texture,
    bumpScale: 0.1,
    roughness:
      currentPlanet.id === 'ilum'
        ? 0.42
        : ['christophsis', 'mandalore', 'muunilinst'].includes(currentPlanet.id)
          ? 0.68
          : 0.92,
  });
  const soilType =
    ['desert', 'mesa'].includes(currentPlanet.biome) ||
    ['geonosis', 'ryloth', 'arena-hutt-coliseum', 'tatooine', 'jakku'].includes(currentPlanet.id)
      ? 'gravel'
      : [
            'felucia',
            'kashyyyk',
            'dantooine-outpost',
            'arena-naboo-court',
            'felucia-farmstead',
            'dathomir-sanctuary',
          ].includes(currentPlanet.id)
        ? 'moss'
        : ['dathomir', 'utapau', 'saleucami', 'mustafar', 'geonosis-spire-court'].includes(
              currentPlanet.id
            )
          ? 'stone'
          : ['canopy', 'mist'].includes(kind)
            ? 'moss'
            : kind === 'basin'
              ? 'gravel'
              : ['caldera', 'glacier', 'cavern'].includes(kind)
                ? 'stone'
                : null;
  if (soilType && !terrain.elevated)
    terrainScan(sand, climate === 'glacier' ? 'snow' : soilType, 45, 45);
  const ground = new THREE.PlaneGeometry(260, 260, 45, 45);
  ground.rotateX(-Math.PI / 2);
  const points = ground.attributes.position;
  const colors = [];
  const surfaceHeight = (x, z) => {
    const edge = Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - 53) / 18);
    return -0.12 + Math.sin(x * 0.12) * Math.cos(z * 0.1) * (0.1 + Math.min(edge, 2) * 3);
  };
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i);
    points.setY(i, surfaceHeight(x, z));
    const c = new THREE.Color(currentPlanet.ground).multiplyScalar(
      0.83 + Math.sin(x * 2 + z * 3) * 0.07 + Math.sin(z * 0.16) * 0.08
    );
    colors.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  sand.vertexColors = true;

  if (!terrain.elevated) {
    const floor = mesh(ground, groundLight(sand, kind), scene);
    // Let opaque walkable decks fill depth before shading the land below.
    floor.renderOrder = 1;
    floor.castShadow = false;
    partitionStaticRaycast(floor);
  } else {
    ground.dispose();
    sand.dispose();
    texture.dispose();
  }
  const rock = wornMaterial(currentPlanet.biome === 'desert' ? '#91583c' : currentPlanet.ground),
    metal = wornMaterial(
      currentPlanet.biome === 'ocean'
        ? '#aebbc0'
        : currentPlanet.biome === 'urban'
          ? '#939c9c'
          : '#696b61',
      0.45
    ),
    dark = material('#393b38');
  if (['desert', 'mesa'].includes(currentPlanet.biome)) terrainScan(rock, 'stone', 3, 2);
  const customIdentity =
    buildExpansionWorld(scene, currentPlanet, { arena: arenaWorld }) ||
    buildHazardArenaWorld(scene, currentPlanet) ||
    (arenaWorld || currentPlanet.id.startsWith('arena-')
      ? buildSurvivalArenaWorld(scene, currentPlanet)
      : buildLandmarkWorld(scene, currentPlanet, obstacles, layout) ||
        buildFrontlineWorld(scene, currentPlanet, obstacles, layout) ||
        buildHuntWorld(scene, currentPlanet, obstacles, layout) ||
        buildCloneWarsWorld(scene, currentPlanet, obstacles, layout) ||
        buildVaderFortress(scene, currentPlanet, obstacles, layout) ||
        buildHuntersWitchesWorld(scene, currentPlanet, obstacles, layout));
  const identity =
    customIdentity ||
    (currentPlanet.id === 'jedi-temple'
      ? buildJediTemple(scene, obstacles, layout)
      : createPlanetIdentity(scene, currentPlanet, obstacles, layout));
  const expandedIdentity =
    customIdentity || createDistinctLandmarks(scene, currentPlanet, obstacles, layout);
  let seed = 713;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (
    let i = 0;
    i <
    (identity ||
    expandedIdentity ||
    terrain.elevated ||
    ['urban', 'marsh'].includes(currentPlanet.biome)
      ? 0
      : currentPlanet.biome === 'desert'
        ? 70
        : 12);
    i++
  ) {
    const angle = random() * Math.PI * 2,
      radius = 65 + random() * 55;
    const height = 8 + random() * 38;
    const spire = mesh(
      new THREE.CylinderGeometry(0.5 + random() * 1.5, 3 + random() * 9, height, 10, 12),
      rock,
      scene,
      Math.sin(angle) * radius,
      height / 2 - 1,
      Math.cos(angle) * radius
    );
    const vertices = spire.geometry.attributes.position;
    for (let j = 0; j < vertices.count; j++) {
      const y = vertices.getY(j),
        x = vertices.getX(j),
        z = vertices.getZ(j);
      const strata = 1 + Math.sin(y * 1.8) * 0.06 + Math.sin(y * 0.37) * 0.1;
      vertices.setXYZ(j, x * strata + Math.sin(y * 0.09) * height * 0.04, y, z * strata);
    }
    spire.geometry.computeVertexNormals();
    spire.rotation.z = (random() - 0.5) * 0.23;
  }
  let panel;
  const addCover = (x, z, w = 4, d = 2, h = 1.7) => {
    const cover = new THREE.Group();
    scene.add(cover);
    cover.userData.hazardCover = true;
    if (dressExpansionCover(cover, currentPlanet, x, z, w, d, h)) {
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (hazardArenaProfiles[currentPlanet.id]) {
      const ice = currentPlanet.id === 'arena-ilum-caves';
      box(
        cover,
        material(ice ? '#90bfd2' : '#555c61', { roughness: ice ? 0.35 : 0.7 }),
        [w, h, d],
        [x, h / 2, z]
      );
      box(cover, material(ice ? '#cbecf2' : '#b1a46c'), [w, 0.1, d], [x, h, z]);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (currentPlanet.id === 'coruscant-chancellor-office') {
      const upholstery = material('#7f3f46'),
        trim = material('#b89c65');
      box(cover, upholstery, [w, h * 0.72, d], [x, h * 0.36, z]);
      box(cover, upholstery, [w, h * 0.4, d * 0.22], [x, h * 0.8, z + d * 0.39]);
      box(cover, trim, [w + 0.02, 0.09, d + 0.02], [x, 0.15, z]);
      consolidateRig(cover);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (
      [
        'ilum-jedi-sanctuary',
        'ilum-sanctuary-front',
        'naboo-theed-palace',
        'theed-liberation-front',
        'naboo-otoh-gunga',
        'gunga-bubble-front',
      ].includes(currentPlanet.id)
    ) {
      const tone =
        currentPlanet.biome === 'ice'
          ? '#a8c8d6'
          : currentPlanet.biome === 'marsh'
            ? '#7f9d8f'
            : '#c5bda3';
      box(cover, wornMaterial(tone), [w, h, d], [x, h / 2, z]);
      box(cover, material('#c1b895'), [w + 0.1, 0.12, d + 0.1], [x, h, z]);
      consolidateRig(cover);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (arenaWorld) {
      panel ??= surfaceFinish(material('#69777d', { metalness: 0.45 }), 'deck', 2, 1);
      box(cover, panel, [w, h, d], [x, h / 2, z]);
      box(cover, material('#b7a582'), [w + 0.15, 0.12, d + 0.15], [x, h, z]);
      consolidateRig(cover);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (
      currentPlanet.id === 'felucia' ||
      currentPlanet.id === 'felucia-farmstead' ||
      currentPlanet.id === 'kashyyyk'
    ) {
      const bark = wornMaterial('#5b6350');
      const log = mesh(
        new THREE.CylinderGeometry(h * 0.42, h * 0.48, w, 12),
        bark,
        cover,
        x,
        h * 0.45,
        z
      );
      log.rotation.z = Math.PI / 2;
      for (let i = 0; i < 4; i++)
        rod(
          cover,
          dark,
          [x - w * 0.4 + i * w * 0.25, h * 0.8, z],
          [x - w * 0.3 + i * w * 0.25, h * 0.95, z + d * 0.35],
          0.08
        );
      consolidateRig(cover);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (currentPlanet.id === 'dathomir-sanctuary') {
      const crypt = wornMaterial('#61474e');
      box(cover, crypt, [w, h, d], [x, h / 2, z]);
      box(cover, rock, [w + 0.12, 0.15, d + 0.12], [x, h, z]);
      consolidateRig(cover);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    if (currentPlanet.id === 'jedi-temple') {
      const stone = material('#bfae8d', { roughness: 0.68 });
      box(cover, stone, [w, h, d], [x, h / 2, z]);
      box(
        cover,
        material('#87704a', { metalness: 0.5 }),
        [w + 0.06, 0.14, d + 0.06],
        [x, h - 0.1, z]
      );
      for (const side of [-1, 1])
        box(
          cover,
          material('#9ccddd', { emissive: '#537d8e', emissiveIntensity: 0.6 }),
          [w * 0.45, 0.12, 0.02],
          [x, h * 0.6, z + side * (d / 2 + 0.015)]
        );
      consolidateRig(cover);
      obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      return;
    }
    box(cover, metal, [w, h, d], [x, h / 2, z]);
    box(cover, dark, [w + 0.15, 0.15, d + 0.15], [x, h, z]);
    for (const edge of [-1, 1])
      box(cover, dark, [0.14, h, d + 0.08], [x + edge * w * 0.35, h / 2, z]);
    for (const side of [-1, 1]) {
      box(cover, dark, [w * 0.62, h * 0.45, 0.035], [x, h * 0.52, z + side * (d / 2 + 0.02)]);
      for (const corner of [-1, 1])
        box(
          cover,
          metal,
          [0.1, 0.1, 0.06],
          [x + corner * w * 0.4, h * 0.8, z + side * (d / 2 + 0.05)]
        );
      const stripe = box(
        cover,
        material('#bda364'),
        [w * 0.3, 0.07, 0.04],
        [x, h * 0.25, z + side * (d / 2 + 0.04)]
      );
      stripe.rotation.z = 0.05;
    }
    consolidateRig(cover);
    obstacles.push({ x, z, w: w / 2, d: d / 2, h });
  };
  for (const cover of layout.covers) addCover(...cover);
  const natural = [
    'geonosis',
    'dathomir-sanctuary',
    'felucia-farmstead',
    'felucia',
    'kashyyyk',
    'ilum',
    'umbara',
    'ryloth',
    'dathomir',
    'utapau',
    'teth',
    'saleucami',
  ].includes(currentPlanet.id);
  const gates = [];
  const gateWall =
    !arenaWorld && mapFeatures[currentPlanet.id]?.features.some(([type]) => type === 'gate')
      ? layout.walls[0]
      : null;
  const walls = layout.walls.flatMap((wall) => {
    if (wall !== gateWall) return [wall];
    const alongX = wall.w > wall.d,
      length = alongX ? wall.w : wall.d,
      gap = Math.min(6, length * 0.4),
      part = (length - gap) / 2;
    const root = new THREE.Group();
    scene.add(root);
    const gateMaterial = wornMaterial('#60717a', 0.7);
    const gate = box(
      root,
      gateMaterial,
      [alongX ? gap : wall.w, wall.h, alongX ? wall.d : gap],
      [wall.x, wall.h / 2, wall.z]
    );
    for (let i = 0; i < 5; i++)
      box(
        root,
        material('#e5ad5b'),
        [alongX ? gap * 0.8 : 0.06, 0.15, alongX ? 0.06 : gap * 0.8],
        [wall.x, 1 + i * 0.8, wall.z]
      );
    const obstacle = {
      x: wall.x,
      z: wall.z,
      w: (alongX ? gap : wall.w) / 2,
      d: (alongX ? wall.d : gap) / 2,
      h: wall.h,
      disabled: false,
    };
    obstacles.push(obstacle);
    const side = alongX
      ? Math.sign(layout.spawn[1] - wall.z) || 1
      : Math.sign(layout.spawn[0] - wall.x) || 1;
    const control = alongX
      ? [wall.x, wall.z + side * (wall.d / 2 + 2.5)]
      : [wall.x + side * (wall.w / 2 + 2.5), wall.z];
    gates.push({ root, obstacle, control });
    return [-1, 1].map((sign) => ({
      ...wall,
      x: wall.x + (alongX ? (sign * (gap + part)) / 2 : 0),
      z: wall.z + (alongX ? 0 : (sign * (gap + part)) / 2),
      w: alongX ? part : wall.w,
      d: alongX ? wall.d : part,
    }));
  });
  // Ribbed transport containers fit the existing collision footprints.
  const shipping = ['arena-dawnwatch', 'arena-obsidian'].includes(currentPlanet.id);
  const casing = material('#34445a', { roughness: 0.39, metalness: 0.46 });
  const band = material('#a27137', { roughness: 0.45, metalness: 0.35 });
  const beacon = new THREE.MeshBasicMaterial({ color: 0xff8c45 });
  beacon.color.multiplyScalar(4);
  for (const wall of walls) {
    const group = new THREE.Group();
    scene.add(group);
    const surface = natural ? rock : metal;
    if (dressExpansionCover(group, currentPlanet, wall.x, wall.z, wall.w, wall.d, wall.h)) {
      group.userData.expansionCover = true;
      obstacles.push({ x: wall.x, z: wall.z, w: wall.w / 2, d: wall.d / 2, h: wall.h });
      continue;
    }
    if (arenaWorld) {
      if (wall.arenaPillar) {
        const proxy = mesh(
          new THREE.CylinderGeometry(wall.w * 0.5, wall.w * 0.625, wall.h, 12),
          new THREE.MeshBasicMaterial({ visible: false }),
          group,
          wall.x,
          wall.h / 2,
          wall.z
        );
        proxy.castShadow = proxy.receiveShadow = false;
      } else if (shipping) {
        const { x, z, w, d, h } = wall;
        const length = Math.max(w, d),
          width = Math.min(w, d);
        group.position.set(x, 0, z);
        if (d > w) group.rotation.y = Math.PI / 2;
        box(group, casing, [length, h, width], [0, h / 2, 0]);
        for (const level of [0.17, h - 0.17])
          box(group, dark, [length + 0.08, 0.34, width + 0.08], [0, level, 0]);
        for (const side of [-1, 1]) {
          for (let j = 0; j < 12; j++)
            box(
              group,
              dark,
              [0.23, h - 0.5, 0.14],
              [(j / 11 - 0.5) * (length - 0.44), h / 2, (side * width) / 2]
            );
          box(group, band, [length, 0.24, 0.09], [0, h * 0.76, side * (width / 2 + 0.01)]);
          box(group, dark, [0.1, h - 0.6, width * 0.84], [(side * length) / 2, h / 2, 0]);
          for (const k of [-1, 1]) {
            box(group, band, [0.14, h - 0.6, 0.16], [(side * length) / 2, h / 2, k * width * 0.35]);
            box(
              group,
              beacon,
              [0.16, 0.1, 0.56],
              [(side * length) / 2, h * 0.68, k * width * 0.23]
            );
          }
        }
      } else {
        box(group, metal, [wall.w, wall.h, wall.d], [wall.x, wall.h / 2, wall.z]);
        box(group, rock, [wall.w + 0.15, 0.2, wall.d + 0.15], [wall.x, wall.h, wall.z]);
      }
      consolidateRig(group);
      obstacles.push({ x: wall.x, z: wall.z, w: wall.w / 2, d: wall.d / 2, h: wall.h });
      continue;
    }
    if (['felucia', 'felucia-farmstead', 'kashyyyk'].includes(currentPlanet.id)) {
      const alongX = wall.w > wall.d;
      const length = alongX ? wall.w : wall.d;
      const radius = (alongX ? wall.d : wall.w) * 0.5;
      const bark = wornMaterial('#4c5740');
      const log = mesh(
        new THREE.CylinderGeometry(radius * 0.85, radius, length, 14),
        bark,
        group,
        wall.x,
        radius,
        wall.z
      );
      if (alongX) log.rotation.z = Math.PI / 2;
      else log.rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) {
        const x = wall.x + (random() - 0.5) * wall.w * 0.8,
          z = wall.z + (random() - 0.5) * wall.d * 0.8;
        mesh(new THREE.ConeGeometry(1.2, 4, 8), bark, group, x, radius + 2, z);
      }
    } else if (natural) {
      const geometry = new THREE.BoxGeometry(wall.w, wall.h, wall.d, 5, 4, 5);
      const vertices = geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i),
          y = vertices.getY(i),
          z = vertices.getZ(i);
        // Matching vertex coordinates receive the same displacement, keeping seams closed.
        vertices.setY(
          i,
          y +
            Math.max(0, y / wall.h + 0.5) *
              (Math.sin(x * 1.7 + z * 0.8) * 0.7 + Math.cos(z * 1.3) * 0.6)
        );
      }
      geometry.computeVertexNormals();
      mesh(geometry, surface, group, wall.x, wall.h / 2, wall.z);
      for (let i = 0; i < 7; i++) {
        const x = wall.x + (random() - 0.5) * wall.w * 0.7,
          z = wall.z + (random() - 0.5) * wall.d * 0.7;
        const crown = mesh(
          new THREE.DodecahedronGeometry(1.5 + random() * 2.5, 0),
          surface,
          group,
          x,
          wall.h,
          z
        );
        crown.scale.y = currentPlanet.id === 'ilum' ? 2 : 0.65;
      }
    } else if (currentPlanet.id === 'jedi-temple') {
      const stone = material('#c4b394', { roughness: 0.7 });
      box(group, stone, [wall.w, wall.h, wall.d], [wall.x, wall.h / 2, wall.z]);
      for (const y of [0.4, wall.h - 0.5])
        box(
          group,
          material('#8c744d', { metalness: 0.45 }),
          [wall.w + 0.08, 0.18, wall.d + 0.08],
          [wall.x, y, wall.z]
        );
    } else if (!buildBarrier(group, currentPlanet, wall)) {
      box(group, surface, [wall.w, wall.h, wall.d], [wall.x, wall.h / 2, wall.z]);
      const window = material('#7eafc1', { emissive: '#426676', emissiveIntensity: 0.4 });
      for (let y = 2; y < wall.h; y += 3) {
        box(group, dark, [wall.w + 0.04, 0.5, wall.d + 0.04], [wall.x, y, wall.z]);
        for (let x = -wall.w / 2 + 1.5; x < wall.w / 2; x += 3) {
          for (const side of [-1, 1])
            box(
              group,
              window,
              [1.2, 0.8, 0.04],
              [wall.x + x, y + 0.8, wall.z + side * (wall.d / 2 + 0.04)]
            );
        }
      }
    }
    registerScenery(group, obstacles, layout);
    consolidateRig(group);
    obstacles.push({ x: wall.x, z: wall.z, w: wall.w / 2, d: wall.d / 2, h: wall.h });
  }
  if (
    !terrain.elevated &&
    !arenaWorld &&
    ![
      'coruscant-chancellor-office',
      'naboo-palace-hangar',
      'naboo-theed-palace',
      'naboo-otoh-gunga',
    ].includes(currentPlanet.id)
  ) {
    const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rock, 65);
    const pose = new THREE.Matrix4();
    for (let i = 0; i < rubble.count; i++) {
      const x = (random() - 0.5) * 125,
        z = (random() - 0.5) * 125,
        r = 0.12 + random() * 0.5;
      rubble.setMatrixAt(i, pose.makeScale(r, r * 0.5, r).setPosition(x, 0.1, z));
    }
    rubble.receiveShadow = true;
    scene.add(rubble);
  }
  if (
    ['desert', 'industrial'].includes(currentPlanet.biome) &&
    currentPlanet.id !== 'ord-mantell-train' &&
    currentPlanet.id !== 'frontier-kessel-depot'
  ) {
    const backdrop = new THREE.Group();
    scene.add(backdrop);
    for (const x of [-38, 38]) {
      mesh(new THREE.CylinderGeometry(6, 9, 25, 12), dark, backdrop, x, 11, -62);
      box(backdrop, metal, [18, 1.2, 5], [x, 23, -62]);
      for (let i = 0; i < 4; i++) box(backdrop, metal, [3, 4, 3], [x + (i - 1.5) * 5, 25, -62]);
    }
    box(backdrop, dark, [45, 5, 7], [0, 3, -65]);
    consolidateRig(backdrop);
    backdrop.traverse((part) => {
      part.castShadow = false;
    });
  }
  const relayMaterial = material('#455256');
  const glow = material('#47d4e8', { emissive: '#24b9e2', emissiveIntensity: 2 });
  const relays = layout.nodes.map(([x, z], index) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    box(group, relayMaterial, [1.6, 2.4, 1.6], [0, 1.2, 0]);
    box(group, dark, [2.0, 0.18, 2.0], [0, 0.12, 0]);
    for (const side of [-1, 1]) {
      box(group, metal, [0.12, 3.6, 0.12], [side * 0.67, 1.95, 0.66]);
      for (let i = 0; i < 5; i++)
        box(group, dark, [0.85, 0.055, 0.035], [0, 0.6 + i * 0.16, side * 0.81]);
      box(group, metal, [0.2, 2.1, 0.12], [side * 0.62, 1.3, -0.84]);
    }
    box(group, metal, [1.8, 0.17, 1.8], [0, 2.45, 0]);
    box(group, glow, [0.42, 0.23, 0.025], [0, 1.95, -0.82]);
    const core = mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 1.15, 16),
      glow.clone(),
      group,
      0,
      3.05,
      0
    );
    const ring = mesh(new THREE.TorusGeometry(0.45, 0.025, 8, 32), glow.clone(), group, 0, 3.55, 0);
    ring.rotation.x = Math.PI / 2;
    if (currentPlanet.id === 'dathomir-sanctuary') {
      for (const part of [...group.children])
        if (part !== core && part !== ring) {
          group.remove(part);
          part.geometry?.dispose();
        }
      const shrine = material('#70535a');
      mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.5, 8), shrine, group, 0, 0.25, 0);
      box(group, shrine, [1.1, 1.9, 0.85], [0, 1.4, 0]);
      for (const side of [-1, 1])
        mesh(new THREE.ConeGeometry(0.22, 1.7, 6), shrine, group, side * 0.7, 1.9, 0);
      core.position.y = 2.7;
      ring.position.y = 3.3;
    }
    obstacles.push({ x, z, w: 1, d: 1, h: 4, relay: true });
    return { group, core, ring, name: layout.sites[index], active: true, progress: 0 };
  });
  const uplink = new THREE.Group();
  scene.add(uplink);
  uplink.position.set(layout.uplink[0], 0, layout.uplink[1]);
  box(uplink, relayMaterial, [3, 2, 2], [0, 1, 0]);
  if (currentPlanet.id === 'venator') {
    const holo = material('#64d5ff', {
      emissive: '#379aca',
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const projection = mesh(
      new THREE.ConeGeometry(0.85, 1.3, 6, 1, true),
      holo,
      uplink,
      0,
      2.65,
      0
    );
    projection.rotation.z = Math.PI;
    projection.userData.noCombatCollision = true;
    for (const y of [2.3, 2.9]) {
      const ring = mesh(new THREE.TorusGeometry(0.7, 0.025, 6, 32), glow, uplink, 0, y, 0);
      ring.rotation.x = Math.PI / 2;
      ring.userData.noCombatCollision = true;
    }
    box(uplink, metal, [3.1, 0.15, 2.1], [0, 2, 0]);
  } else {
    const dishRig = new THREE.Group();
    dishRig.position.set(0, 3, 0);
    dishRig.rotation.z = 0.35;
    uplink.add(dishRig);
    const dishPoints = Array.from(
      { length: 15 },
      (_, i) => new THREE.Vector2((i / 14) * 1.3, Math.pow(i / 14, 2) * 0.45)
    );
    mesh(
      new THREE.LatheGeometry(dishPoints, 32),
      material('#b9c7ce', { metalness: 0.65, roughness: 0.3, side: THREE.DoubleSide }),
      dishRig
    );
    rod(dishRig, metal, [0, 0, 0], [0, 0.95, 0], 0.04);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      rod(dishRig, metal, [Math.sin(a) * 1.2, 0.38, Math.cos(a) * 1.2], [0, 0.9, 0], 0.025);
    }
    mesh(new THREE.SphereGeometry(0.1, 10, 8), glow, dishRig, 0, 0.95, 0);
    rod(uplink, metal, [0, 1.5, 0], [0, 3, 0], 0.08);
  }
  box(uplink, dark, [2.2, 1.25, 0.05], [0, 1.1, 1.02]);
  for (const side of [-1, 1]) {
    box(uplink, glow, [0.55, 0.35, 0.02], [side * 0.57, 1.35, 1.06]);
    for (let i = 0; i < 3; i++)
      box(uplink, metal, [0.12, 0.06, 0.03], [side * (0.3 + i * 0.18), 0.85, 1.07]);
  }
  obstacles.push({ x: layout.uplink[0], z: layout.uplink[1], w: 1.5, d: 1, h: 2, uplink: true });
  const ship = new THREE.Group();
  scene.add(ship);
  ship.position.set(layout.exit[0], 0, layout.exit[1]);
  if (['geonosis-foundry', 'coruscant-sacked-temple'].includes(currentPlanet.id) || arenaWorld)
    ship.visible = false;
  const white = material('#d2d1bc'),
    red = material('#8a3d32');
  box(ship, white, [4, 2.2, 10], [0, 3.5, 0]);
  box(ship, red, [4.1, 0.5, 9], [0, 3, 0]);
  const cockpit = mesh(
    new THREE.SphereGeometry(1.6, 12, 8),
    material('#284652', { metalness: 0.5 }),
    ship,
    0,
    4,
    4.4
  );
  cockpit.scale.set(1, 0.7, 1.5);
  for (const side of [-1, 1]) {
    const wing = box(ship, white, [8, 0.25, 3], [side * 5, 5, -1]);
    wing.rotation.z = side * -0.15;
    mesh(new THREE.CylinderGeometry(0.7, 0.7, 7, 12), white, ship, side * 2.3, 5.8, -1).rotation.x =
      Math.PI / 2;
    box(ship, dark, [0.25, 2, 1], [side * 2, 1.8, 2]);
  }
  const extraction = mesh(
    new THREE.TorusGeometry(5, 0.08, 6, 60),
    material('#8bddbe', { emissive: '#65bd9b', emissiveIntensity: 1 }),
    scene,
    layout.exit[0],
    0.1,
    layout.exit[1]
  );
  extraction.rotation.x = Math.PI / 2;
  const dustPositions = [];
  for (let i = 0; i < 350; i++)
    dustPositions.push((random() - 0.5) * 130, random() * 12, (random() - 0.5) * 130);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color:
        currentPlanet.biome === 'ice'
          ? '#ffffff'
          : currentPlanet.biome === 'alien'
            ? '#97cfff'
            : '#f5c899',
      size: 0.09,
      transparent: true,
      opacity: 0.5,
    })
  );
  const ash = kind === 'caldera',
    snow = kind === 'glacier' || climate === 'cavern';
  if (ash || snow || kind === 'mist') {
    dust.material.color
      .set(ash ? '#ff6e22' : snow ? '#dcf4ff' : '#83fbe9')
      .multiplyScalar(ash ? 3 : 1.4);
    dust.material.opacity = 0.84;
    dust.material.size = 0.14;
  }
  const drift = { value: 0 };
  if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    dust.onBeforeRender = () => {
      drift.value = performance.now() * 0.001;
    };
  dust.material.depthWrite = false;
  dust.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      diffuseColor.a*=1.-smoothstep(.03,.49,length(gl_PointCoord-.5));
      #include <opaque_fragment>`
    );
    shader.uniforms.drift = drift;
    shader.uniforms.fall = { value: ash ? 1.9 : snow ? -1.2 : 0.18 };
    shader.vertexShader =
      'uniform float drift,fall;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      transformed.y=mod(position.y+drift*fall,12.);
      transformed.x+=sin(position.z+drift*.61)*1.1;`
        )
        .replace(
          '#include <logdepthbuf_vertex>',
          `
      gl_PointSize=min(gl_PointSize,4.);
      #include <logdepthbuf_vertex>`
        );
  };
  dust.visible =
    currentPlanet.biome !== 'ocean' &&
    ![
      'naboo-otoh-gunga',
      'gunga-bubble-front',
      'coruscant-chancellor-office',
      'naboo-palace-hangar',
    ].includes(currentPlanet.id);
  scene.add(dust);
  if (!identity && !expandedIdentity)
    dressPlanet(scene, currentPlanet, obstacles, terrain.floorAt, layout);
  if (arenaWorld && !terrain.elevated && !hazardArenaProfiles[currentPlanet.id])
    coverShadows(scene, layout.covers);
  if (arenaWorld) {
    for (let i = obstacles.length - 1; i >= 0; i--)
      if (obstacles[i].relay || obstacles[i].uplink) obstacles.splice(i, 1);
    relays.forEach((r) => (r.group.visible = false));
    uplink.visible = false;
    extraction.visible = false;
  }
  if (hazardArenaProfiles[currentPlanet.id]) {
    const keep = new Set([
      scene.userData.arenaScenery,
      atmosphere.sky,
      dust,
      uplink,
      extraction,
      ship,
      ...relays.map((r) => r.group),
    ]);
    const retainedMaterials = new Set(),
      retainedGeometry = new Set();
    for (const o of scene.children)
      if (keep.has(o) || o.isLight || o.userData.hazardCover)
        o.traverse((p) => {
          if (p.geometry) retainedGeometry.add(p.geometry);
          if (p.material)
            for (const m of Array.isArray(p.material) ? p.material : [p.material])
              retainedMaterials.add(m);
        });
    for (const o of [...scene.children])
      if (!keep.has(o) && !o.isLight && !o.userData.hazardCover) {
        scene.remove(o);
        o.traverse((p) => {
          if (p.geometry && !retainedGeometry.has(p.geometry)) p.geometry.dispose();
          if (p.material)
            for (const m of Array.isArray(p.material) ? p.material : [p.material])
              if (!retainedMaterials.has(m)) m.dispose();
        });
      }
    obstacles.splice(
      0,
      obstacles.length,
      ...layout.covers.map(([x, z, w, d, h]) => ({ x, z, w: w / 2, d: d / 2, h })),
      ...layout.walls.map(({ x, z, w, d, h }) => ({ x, z, w: w / 2, d: d / 2, h }))
    );
    if (arenaWorld || options.duel || new URLSearchParams(location.search).has('bossBattle'))
      ship.visible = false;
  }
  finishScenery(scene, climate === 'hive' ? 'hive' : kind);
  const surface = terrain.elevated
    ? null
    : {
        radius: arenaWorld ? 37 : 47,
        heightAt: arenaWorld || scene.userData.expansionScenery ? () => 0.012 : surfaceHeight,
      };
  addHorizon(scene, currentPlanet, 88, surface);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);
  return {
    renderer,
    stopResize: () => removeEventListener('resize', resize),
    disposeProbe: () => probe.dispose(),
    scene,
    camera,
    obstacles,
    relays,
    uplink,
    extraction,
    dust,
    terrain,
    gates,
    volcano,
  };
}
