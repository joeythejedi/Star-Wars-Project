import * as THREE from './vendor/three/three.module.js';

export { THREE };
export const material = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
export function mesh(geometry, surface, parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function box(parent, surface, size, position) {
  return mesh(new THREE.BoxGeometry(...size), surface, parent, ...position);
}
export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ba7955');
  scene.fog = new THREE.FogExp2('#ba7955', 0.008);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 240);
  scene.add(new THREE.HemisphereLight('#fce1ba', '#614b47', 2.6));
  const sun = new THREE.DirectionalLight('#ffdcaa', 3.8);
  sun.position.set(-35, 65, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, far: 150 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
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
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(65, 65);
  const sand = material('#c59e77', { map: texture, bumpMap: texture, bumpScale: 0.1 });
  const ground = new THREE.PlaneGeometry(260, 260, 45, 45);
  ground.rotateX(-Math.PI / 2);
  const points = ground.attributes.position;
  const colors = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i);
    points.setY(i, -0.12 + Math.sin(x * 0.12) * Math.cos(z * 0.1) * 0.1);
    const c = new THREE.Color('#be8656').multiplyScalar(
      0.83 + Math.sin(x * 2 + z * 3) * 0.07 + Math.sin(z * 0.16) * 0.08
    );
    colors.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  sand.vertexColors = true;
  mesh(ground, sand, scene).castShadow = false;
  const rock = material('#91583c'),
    metal = material('#695e50'),
    dark = material('#393b38');
  const obstacles = [];
  let seed = 713;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 100; i++) {
    const angle = random() * Math.PI * 2,
      radius = 65 + random() * 55;
    const height = 8 + random() * 38;
    const spire = mesh(
      new THREE.CylinderGeometry(0.5 + random() * 1.5, 3 + random() * 9, height, 7, 5),
      rock,
      scene,
      Math.sin(angle) * radius,
      height / 2 - 1,
      Math.cos(angle) * radius
    );
    spire.rotation.z = (random() - 0.5) * 0.23;
  }
  const addCover = (x, z, w = 4, d = 2, h = 1.7) => {
    box(scene, metal, [w, h, d], [x, h / 2, z]);
    box(scene, dark, [w + 0.15, 0.15, d + 0.15], [x, h, z]);
    for (const edge of [-1, 1])
      box(scene, dark, [0.14, h, d + 0.08], [x + edge * w * 0.35, h / 2, z]);
    obstacles.push({ x, z, w: w / 2, d: d / 2, h });
  };
  for (const [x, z, w, d, h] of [
    [-7, 17, 5, 2, 1.6],
    [8, 13, 4, 2, 1.5],
    [-13, 1, 3, 3, 2.2],
    [7, -5, 5, 2, 1.7],
    [-4, -16, 4, 2, 1.6],
    [19, -22, 4, 3, 2],
    [-20, -26, 5, 2, 1.8],
    [2, -31, 5, 2, 1.6],
  ])
    addCover(x, z, w, d, h);
  for (let i = 0; i < 65; i++) {
    const x = (random() - 0.5) * 125,
      z = (random() - 0.5) * 125;
    const stone = mesh(
      new THREE.DodecahedronGeometry(0.12 + random() * 0.5, 0),
      rock,
      scene,
      x,
      0.1,
      z
    );
    stone.scale.y = 0.5;
  }
  // Distant foundry silhouettes frame the playable approach.
  for (const x of [-38, 38]) {
    mesh(new THREE.CylinderGeometry(6, 9, 25, 8), dark, scene, x, 11, -62);
    for (let i = 0; i < 4; i++) box(scene, metal, [3, 4, 3], [x + (i - 1.5) * 5, 26, -62]);
  }
  box(scene, dark, [45, 5, 7], [0, 3, -65]);
  const relayMaterial = material('#455256');
  const glow = material('#47d4e8', { emissive: '#24b9e2', emissiveIntensity: 2 });
  const relays = [
    [-19, -9],
    [18, -18],
    [0, -43],
  ].map(([x, z]) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    box(group, relayMaterial, [2, 3, 2], [0, 1.5, 0]);
    const core = mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 3.4, 12),
      glow.clone(),
      group,
      0,
      3.1,
      0
    );
    const ring = mesh(new THREE.TorusGeometry(1.7, 0.08, 6, 32), glow.clone(), group, 0, 4.2, 0);
    ring.rotation.x = Math.PI / 2;
    obstacles.push({ x, z, w: 1, d: 1, h: 4, relay: true });
    return { group, core, ring, active: true, progress: 0 };
  });
  const uplink = new THREE.Group();
  scene.add(uplink);
  uplink.position.set(0, 0, 18);
  box(uplink, relayMaterial, [3, 2, 2], [0, 1, 0]);
  const dish = mesh(new THREE.ConeGeometry(1.6, 0.5, 16, 1, true), glow, uplink, 0, 3, 0);
  dish.rotation.z = 0.5;
  box(uplink, metal, [0.15, 3, 0.15], [0, 2.5, 0]);
  obstacles.push({ x: 0, z: 18, w: 1.5, d: 1, h: 2, uplink: true });
  const ship = new THREE.Group();
  scene.add(ship);
  ship.position.set(0, 0, 35);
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
    0,
    0.1,
    35
  );
  extraction.rotation.x = Math.PI / 2;
  const dustPositions = [];
  for (let i = 0; i < 350; i++)
    dustPositions.push((random() - 0.5) * 130, random() * 12, (random() - 0.5) * 130);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({ color: '#f5c899', size: 0.09, transparent: true, opacity: 0.5 })
  );
  scene.add(dust);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);
  return { renderer, scene, camera, obstacles, relays, uplink, extraction, dust };
}
