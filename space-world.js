import { buildSpaceSite, createSpacePowerArt } from './space-mission-art.js';
import { buildExpandedFighter, buildExpandedCapital } from './space-expanded-art.js';
import { spaceCraft, spaceOperation, capitalNames } from './space-content.js';
import { THREE } from './frontlines-primitives.js';
import { spaceRocksFor, spaceTargets, flightForward, spaceStage } from './space-combat.js';
import { consolidateRig } from './frontlines-models.js';
const v = (p) => new THREE.Vector3(p.x, p.y, p.z);
export function buildSpaceFighter(side = 'light', craft = 'interceptor') {
  if (!['interceptor', 'strike'].includes(craft)) return buildExpandedFighter(side, craft);
  const root = new THREE.Group(),
    hull = new THREE.MeshStandardMaterial({
      color: side === 'light' ? '#c4c8bf' : '#6d8087',
      roughness: 0.55,
      metalness: 0.5,
    }),
    trim = new THREE.MeshStandardMaterial({
      color: side === 'light' ? '#8f3430' : '#353d60',
      roughness: 0.6,
      metalness: 0.35,
    }),
    glass = new THREE.MeshStandardMaterial({
      color: '#163c50',
      emissive: '#0b2539',
      emissiveIntensity: 0.65,
      metalness: 0.6,
      roughness: 0.2,
    }),
    engine = new THREE.MeshBasicMaterial({ color: '#80ddff', toneMapped: false });
  const part = (geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    root.add(m);
    return m;
  };
  part(new THREE.CapsuleGeometry(0.65, 3.2, 5, 12), hull).rotation.x = Math.PI / 2;
  const nose = part(new THREE.ConeGeometry(0.6, 2.5, 8), trim, 0, 0, -2.6);
  nose.rotation.x = -Math.PI / 2;
  const canopy = part(new THREE.SphereGeometry(0.7, 12, 8), glass, 0, 0.5, -0.6);
  canopy.scale.set(0.7, 0.7, 1.5);
  for (const sideSign of [-1, 1]) {
    part(
      new THREE.BoxGeometry(craft === 'strike' ? 4 : 2.3, 0.18, 1.6),
      hull,
      sideSign * (craft === 'strike' ? 2.3 : 1.5),
      0,
      0.5
    );
    part(new THREE.BoxGeometry(1.4, 0.23, 1.1), trim, sideSign * 1.8, 0.04, 0.5);
    const x = sideSign * (craft === 'strike' ? 3.7 : 2.6);
    part(new THREE.CylinderGeometry(0.47, 0.55, 2.4, 12), hull, x, 0, 0.7).rotation.x = Math.PI / 2;
    part(new THREE.TorusGeometry(0.39, 0.1, 6, 12), trim, x, 0, -0.55);
    part(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), trim, x, -0.12, -1.7).rotation.x =
      Math.PI / 2;
    const exhaust = part(new THREE.ConeGeometry(0.38, 2, 12), engine, x, 0, 2.8);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.name = 'EngineGlow';
    exhaust.userData.dynamic = true;
    if (craft === 'strike')
      for (const lift of [-1, 1]) {
        const wing = part(
          new THREE.BoxGeometry(2.5, 0.12, 1.5),
          hull,
          sideSign * 2,
          lift * 0.55,
          0.4
        );
        wing.rotation.z = sideSign * lift * 0.26;
      }
    else {
      const wing = part(
        new THREE.BoxGeometry(0.22, 2.4, 1.8),
        hull,
        x,
        side === 'dark' ? 0 : 0.9,
        0.6
      );
      wing.rotation.z = sideSign * 0.3;
      if (side === 'dark') {
        wing.rotation.x = 0.6;
        part(new THREE.BoxGeometry(0.18, 1.7, 2.4), trim, x, -0.6, 0).rotation.x = -0.5;
      }
    }
  }
  part(new THREE.BoxGeometry(0.15, 1.1, 1.4), trim, 0, 0.8, 1.6);
  // Static batches keep squadrons inexpensive; engine glow retains independent scale.
  consolidateRig(root);
  return root;
}
function buildCapital(side, kind = 'munificent') {
  if (kind !== 'munificent') return buildExpandedCapital(side, kind);
  const root = new THREE.Group(),
    hull = new THREE.MeshStandardMaterial({
      color: side === 'dark' ? '#9da5a8' : '#778b96',
      roughness: 0.75,
      metalness: 0.55,
    }),
    dark = new THREE.MeshStandardMaterial({ color: '#263b4b', metalness: 0.6, roughness: 0.6 }),
    stripe = new THREE.MeshStandardMaterial({
      color: side === 'dark' ? '#823b34' : '#424d6e',
      metalness: 0.4,
      roughness: 0.65,
    }),
    window = new THREE.MeshBasicMaterial({ color: '#88d7f0' });
  const box = (w, h, d, x, y, z, m = hull) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  box(28, 12, 104, 0, 0, 0);
  box(18, 7, 76, 0, 8, -2);
  box(11, 8, 34, 0, 14, 0);
  box(34, 3, 12, 0, 18, 2, stripe);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(18, 40, 4), hull);
  prow.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  prow.scale.z = 0.4;
  prow.position.z = -51;
  root.add(prow);
  for (const sign of [-1, 1]) {
    box(15, 3, 45, sign * 20, 0, 10);
    box(6, 5, 21, sign * 24, 2, 24, stripe);
    box(8, 3, 20, sign * 21, 7, -22);
    for (let i = 0; i < 12; i++) {
      box(1.2, 0.45, 3, sign * 14.1, 3, i * 7 - 40, window);
      box(2, 0.4, 3, sign * 7.5, 12, i * 6 - 32, window);
    }
    for (let i = 0; i < 5; i++) box(29, 0.4, 0.4, 0, 6.2, i * 15 - 30, dark);
    for (let i = 0; i < 3; i++) {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 7, 16), dark);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(sign * (5 + i * 3), -1, 53);
      root.add(exhaust);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(2.7, 20), window);
      glow.position.set(sign * (5 + i * 3), -1, 56.6);
      glow.name = `CapitalEngine_${sign}`;
      glow.userData.dynamic = true;
      root.add(glow);
    }
  }
  const guns = [];
  for (const [i, position] of [
    [-18, 10, 45],
    [18, 10, 45],
    [-18, 10, -30],
    [18, 10, -30],
    [0, 23, 2],
  ].entries()) {
    const mount = new THREE.Group();
    mount.position.set(...position);
    root.add(mount);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.5, 1.5, 10), hull);
    mount.add(base);
    const pivot = new THREE.Group();
    pivot.position.y = 0.8;
    mount.add(pivot);
    for (const sign of [-1, 1]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 5.5, 8), dark);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(sign * 0.8, 0, -2);
      pivot.add(barrel);
    }
    const charge = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 8, 6),
      new THREE.MeshBasicMaterial({ color: '#ffd783' })
    );
    charge.position.z = -4.7;
    charge.userData.dynamic = true;
    pivot.add(charge);
    mount.name = 'Turret_' + i;
    guns.push({ mount, pivot, charge });
  }
  root.userData.guns = guns;
  consolidateRig(root);
  root.position.z = -180;
  return root;
}
function shuttle(side) {
  const root = buildSpaceFighter(side, 'strike');
  root.scale.setScalar(1.8);
  return root;
}
export function createSpaceWorld(canvas, config) {
  const operation = spaceOperation(config.operation || 'rishi'),
    spaceAsteroids = spaceRocksFor(operation.id);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#030913');
  scene.fog = new THREE.FogExp2('#071322', 0.00048);
  const camera = new THREE.PerspectiveCamera(65, 1, 0.15, 2400);
  scene.add(new THREE.HemisphereLight('#b7d4ed', '#152034', 1.7));
  const sun = new THREE.DirectionalLight('#ffe1b9', 3.2);
  sun.position.set(-250, 160, -80);
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#7ba6ff', 2);
  rim.position.set(180, 50, 120);
  scene.add(rim);
  const stars = new THREE.BufferGeometry(),
    positions = [];
  let seed = operation.seed;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 1800; i++) {
    const a = random() * Math.PI * 2,
      y = random() * 2 - 1,
      r = 1000 + random() * 500;
    positions.push(
      Math.cos(a) * Math.sqrt(1 - y * y) * r,
      y * r,
      Math.sin(a) * Math.sqrt(1 - y * y) * r
    );
  }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  scene.add(
    new THREE.Points(
      stars,
      new THREE.PointsMaterial({ color: '#c9d5e3', size: 1.7, sizeAttenuation: true, fog: false })
    )
  );
  const planetCanvas = document.createElement('canvas');
  planetCanvas.width = 512;
  planetCanvas.height = 256;
  const planetContext = planetCanvas.getContext('2d'),
    image = planetContext.createImageData(512, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const latitude = (y / 255 - 0.5) * Math.PI,
        longitude = (x / 512) * Math.PI * 2,
        px = Math.cos(latitude) * Math.cos(longitude),
        py = Math.sin(latitude),
        pz = Math.cos(latitude) * Math.sin(longitude),
        terrain =
          Math.sin(px * 9 + Math.sin(pz * 5)) * Math.cos(py * 7 + pz * 3) +
          Math.sin(px * 18 + py * 12 + pz * 10) * 0.23,
        land = terrain > 0.3,
        coast = terrain > 0.15,
        cloud =
          Math.max(
            0,
            Math.sin(px * 25 + Math.sin(py * 15) * 2 + pz * 10) *
              Math.cos(py * 19 + px * 8 + pz * 6) -
              0.35
          ) * 0.8,
        ice = Math.max(0, (Math.abs(py) - 0.87) * 6),
        mix = Math.min(0.8, cloud + ice),
        base =
          operation.id === 'kamino'
            ? [32, 75, 111]
            : operation.id === 'geonosis'
              ? [145 + terrain * 20, 87 + terrain * 15, 53]
              : operation.id === 'ryloth'
                ? [125 + terrain * 18, 113 + terrain * 8, 89]
                : operation.id === 'coruscant'
                  ? [100 + terrain * 12, 94 + terrain * 9, 83]
                  : land
                    ? [91 + terrain * 15, 113 + terrain * 10, 84]
                    : coast
                      ? [52, 104, 126]
                      : [25, 65, 99],
        i = (y * 512 + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = base[c] * (1 - mix) + 220 * mix;
      if (operation.id === 'coruscant') {
        const road =
          Math.abs(Math.sin(longitude * 190)) < 0.13 || Math.abs(Math.sin(latitude * 190)) < 0.12;
        const c = road ? [185, 144, 72] : [43 + terrain * 8, 47 + terrain * 8, 57 + terrain * 8];
        for (let channel = 0; channel < 3; channel++) image.data[i + channel] = c[channel];
      }
      image.data[i + 3] = 255;
    }
  planetContext.putImageData(image, 0, 0);
  const planetTexture = new THREE.CanvasTexture(planetCanvas);
  planetTexture.colorSpace = THREE.SRGBColorSpace;
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(290, 48, 32),
    new THREE.MeshStandardMaterial({
      map: planetTexture,
      roughness: 1,
      emissiveMap: operation.id === 'coruscant' ? planetTexture : null,
      emissive: operation.id === 'coruscant' ? '#b99d7b' : '#000000',
      emissiveIntensity: 0.22,
    })
  );
  planet.position.set(610, -330, -770);
  scene.add(planet);
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(297, 48, 32),
    new THREE.MeshBasicMaterial({
      color: '#75bfe5',
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  atmosphere.position.copy(planet.position);
  scene.add(atmosphere);
  const rockGeometry = new THREE.IcosahedronGeometry(1, 1),
    rockPositions = rockGeometry.attributes.position;
  for (let i = 0; i < rockPositions.count; i++) {
    const x = rockPositions.getX(i),
      y = rockPositions.getY(i),
      z = rockPositions.getZ(i),
      r = 1 + Math.sin(x * 21 + y * 13 + z * 7) * 0.14;
    rockPositions.setXYZ(i, x * r, y * r, z * r);
  }
  rockGeometry.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(
      rockGeometry,
      new THREE.MeshStandardMaterial({ color: operation.rock, roughness: 0.95 }),
      spaceAsteroids.length
    ),
    dummy = new THREE.Object3D();
  spaceAsteroids.forEach((o, i) => {
    dummy.position.copy(v(o));
    dummy.rotation.set(i * 0.4, i * 0.7, i * 0.23);
    dummy.scale.set(o.radius * 0.88, o.radius * 0.85, o.radius * 0.9);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  });
  scene.add(rocks);
  const player = buildSpaceFighter(config.hub, config.craft),
    capital = buildCapital(config.hub, operation.capital),
    escort = shuttle(config.hub),
    enemies = new Map(),
    targets = new Map();
  scene.add(player, capital, escort);
  const station = buildSpaceSite('station'),
    pods = new Map(),
    powers = createSpacePowerArt(scene);
  scene.add(station);
  const opposite = config.hub === 'light' ? 'dark' : 'light';
  const boltGeometry = new THREE.CylinderGeometry(0.16, 0.16, 5, 6);
  boltGeometry.rotateX(Math.PI / 2);
  const bolts = new THREE.InstancedMesh(
    boltGeometry,
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    180
  );
  bolts.name = 'SpaceBoltPool';
  // Positions span a new battle volume every frame; a cached bound can hide live shots.
  bolts.frustumCulled = false;
  bolts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(bolts);
  const mines = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.9, 0.24, 6, 12),
    new THREE.MeshBasicMaterial({ color: '#ffd47c', toneMapped: false }),
    180
  );
  mines.name = 'SpaceMinePool';
  mines.frustumCulled = false;
  scene.add(mines);
  const targetMaterial = new THREE.MeshStandardMaterial({
    color: '#b6985e',
    emissive: '#77501d',
    emissiveIntensity: 0.5,
    metalness: 0.6,
    roughness: 0.45,
  });
  const markerMaterial = new THREE.MeshBasicMaterial({
    color: '#55cfff',
    wireframe: true,
    depthTest: false,
    transparent: true,
    opacity: 0.9,
  });
  const bursts = Array.from({ length: 20 }, () => {
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: '#ffba63',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      })
    );
    m.visible = false;
    scene.add(m);
    return { mesh: m, age: 0, life: 0 };
  });
  let burstIndex = 0;
  const warningGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0, -1),
    ]),
    warnings = Array.from({ length: 7 }, () => {
      const line = new THREE.Line(
        warningGeometry,
        new THREE.LineBasicMaterial({ color: '#ffb55c', transparent: true, opacity: 0.85 })
      );
      line.visible = false;
      scene.add(line);
      return line;
    });
  let bank = 0,
    initialized = false;
  const forward = new THREE.Vector3(),
    offset = new THREE.Vector3(),
    look = new THREE.Vector3();
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  const facingMatrix = new THREE.Matrix4(),
    origin = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  function orient(root, dir, roll = 0) {
    facingMatrix.lookAt(origin, v(dir).normalize(), up);
    root.quaternion.setFromRotationMatrix(facingMatrix);
    root.rotateZ(roll);
  }
  function effect(event) {
    if (!['explosion', 'impact', 'flare', 'collision', 'armour'].includes(event.type)) return;
    const b = bursts[burstIndex++ % bursts.length];
    b.age = 0;
    b.life = event.type === 'impact' ? 0.25 : 0.85;
    b.mesh.position.set(
      event.x ?? player.position.x,
      event.y ?? player.position.y,
      event.z ?? player.position.z
    );
    b.mesh.material.color.set(event.type === 'flare' ? '#9bdeff' : '#ffc282');
    b.mesh.visible = true;
  }
  function update(s, dt) {
    player.traverse((o) => {
      if (o.name === 'EngineGlow') o.scale.y = 0.75 + (s.player.speed / s.craft.speed) * 0.35;
    });
    powers.update(s);
    player.position.copy(v(s.player));
    orient(player, flightForward(s.player.yaw, s.player.pitch), s.player.bank);
    bank = s.player.bank;
    for (const e of s.enemies) {
      let root = enemies.get(e.id);
      if (!root) {
        const enemyCraft =
          opposite === 'light'
            ? e.role === 'bomber'
              ? 'ywing'
              : e.role === 'interceptor'
                ? 'eta2'
                : e.role === 'ace'
                  ? 'delta7'
                  : 'interceptor'
            : e.spec?.craft || 'interceptor';
        root = buildSpaceFighter(opposite, enemyCraft);
        enemies.set(e.id, root);
        scene.add(root);
      }
      root.visible = !e.dead;
      if (root.visible) {
        root.position.copy(v(e));
        orient(root, e.dir, e.bank);
      }
    }
    const live = new Set(s.enemies.map((e) => e.id));
    for (const [id, root] of enemies)
      if (!live.has(id)) {
        dispose(root);
        enemies.delete(id);
      }
    capital.visible = spaceStage(s) === 'capital';
    if (capital.visible)
      capital.traverse((o) => {
        if (o.name.startsWith('CapitalEngine_'))
          o.visible = !s.targets[o.name.endsWith('-1') ? 2 : 3]?.dead;
      });
    if (spaceStage(s) === 'capital')
      capital.userData.guns.forEach((gun, i) => {
        const t = s.turrets[i];
        gun.mount.visible = !s.targets[i].dead;
        if (gun.mount.visible) {
          orient(
            gun.pivot,
            t.aim || { x: s.player.x - t.x, y: s.player.y - t.y, z: s.player.z - t.z }
          );
          gun.charge.visible = t.warning > 0;
          gun.charge.scale.setScalar(0.5 + (1 - t.warning / (t.heavy ? 1.2 : 0.7)) * 0.8);
        }
      });
    escort.visible = spaceStage(s) === 'escort';
    station.visible = spaceStage(s) === 'defend';
    station.position.copy(v(s.escort));
    for (const pod of s.pods) {
      let root = pods.get(pod.id);
      if (!root) {
        root = buildSpaceSite('pod');
        pods.set(pod.id, root);
        scene.add(root);
      }
      root.visible = !pod.rescued;
      root.position.copy(v(pod));
      const beacon = root.getObjectByName('PodBeacon');
      beacon.position.y = 4 + Math.sin(s.time * 3) * 0.3;
      beacon.rotation.y = s.time;
    }
    for (const [id, root] of pods)
      if (!s.pods.some((p) => p.id === id)) {
        dispose(root);
        pods.delete(id);
      }
    escort.position.copy(v(s.escort));
    if (spaceStage(s) === 'escort') {
      const route = s.operation.route.slice(1).map(([x, y, z]) => ({ x, y, z }));
      const next = route[Math.min(2, s.escort.leg)];
      orient(escort, { x: next.x - s.escort.x, y: next.y - s.escort.y, z: next.z - s.escort.z });
    }
    const active = new Set(spaceTargets(s).map((t) => t.id));
    for (const t of s.targets) {
      let root = targets.get(t.id);
      if (!root) {
        root = t.kind ? buildSpaceSite(t.kind) : new THREE.Group();
        if (!t.kind) {
          const part = new THREE.Mesh(
            new THREE.CylinderGeometry(4, 4, 5, 12),
            targetMaterial.clone()
          );
          part.rotation.x = Math.PI / 2;
          root.add(part);
        }
        const marker = new THREE.Mesh(new THREE.OctahedronGeometry(7, 0), markerMaterial.clone());
        marker.name = 'TargetMarker';
        marker.renderOrder = 5;
        root.add(marker);
        targets.set(t.id, root);
        scene.add(root);
      }
      root.position.copy(v(t));
      root.visible = !t.dead;
      root.getObjectByName('TargetMarker').visible = active.has(t.id);
    }
    for (const [id, root] of targets)
      if (!s.targets.some((t) => t.id === id)) {
        dispose(root);
        targets.delete(id);
      }
    const streams = s.bolts.filter((b) => b.kind !== 'mine'),
      charges = s.bolts.filter((b) => b.kind === 'mine');
    streams.forEach((b, i) => {
      dummy.position.copy(v(b));
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), v(b.dir));
      dummy.scale.setScalar(b.kind === 'ion' ? 3 : b.guided ? 2 : 1);
      dummy.updateMatrix();
      bolts.setMatrixAt(i, dummy.matrix);
      bolts.setColorAt(
        i,
        new THREE.Color(
          b.kind === 'overdrive'
            ? '#ffe49b'
            : b.kind === 'ion'
              ? '#dba4ff'
              : b.owner === 'player'
                ? b.guided
                  ? '#beeaff'
                  : '#72ffad'
                : b.guided
                  ? '#ffaf65'
                  : '#ff5950'
        )
      );
    });
    bolts.count = streams.length;
    bolts.instanceMatrix.needsUpdate = true;
    if (bolts.instanceColor) bolts.instanceColor.needsUpdate = true;
    charges.forEach((b, i) => {
      dummy.position.copy(v(b));
      dummy.rotation.set(s.time, 0, s.time * 0.7);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mines.setMatrixAt(i, dummy.matrix);
    });
    mines.count = charges.length;
    mines.instanceMatrix.needsUpdate = true;
    warnings.forEach((line, i) => {
      const t = spaceStage(s) === 'capital' ? s.turrets?.[i] : null;
      line.visible = !!t?.aim && t.warning > 0;
      if (line.visible) {
        line.material.color.set(t.heavy ? '#dba4ff' : '#ffb55c');
        line.position.copy(v(t));
        line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), v(t.aim));
        line.scale.z = 200;
      }
    });
    for (const b of bursts)
      if (b.mesh.visible) {
        b.age += dt;
        const p = Math.min(1, b.age / b.life);
        b.mesh.scale.setScalar(0.6 + p * 7);
        b.mesh.material.opacity = (1 - p) * 0.8;
        b.mesh.visible = p < 1;
      }
    forward.copy(v(flightForward(s.player.yaw, s.player.pitch)));
    offset.copy(forward).multiplyScalar(-17);
    offset.y += 5;
    const target = player.position.clone().add(offset);
    look.copy(player.position).addScaledVector(forward, 75);
    look.y += 1.5;
    if (!initialized) {
      camera.position.copy(target);
      initialized = true;
    }
    camera.position.lerp(target, 1 - Math.exp(-Math.max(dt, 0.001) * 8));
    camera.up.set(Math.sin(bank * 0.14), 1, 0);
    camera.lookAt(look);
    camera.updateMatrixWorld(true);
  }
  function project(p) {
    const world = v(p),
      projected = world.clone().project(camera),
      front = world.sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) > 0;
    return {
      x: (projected.x * 0.5 + 0.5) * innerWidth,
      y: (-0.5 * projected.y + 0.5) * innerHeight,
      visible: front && Math.abs(projected.x) < 0.92 && Math.abs(projected.y) < 0.84,
    };
  }
  function draw() {
    renderer.render(scene, camera);
  }
  function dispose(root) {
    const gs = new Set(),
      ms = new Set();
    root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) gs.add(o.geometry);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) ms.add(m);
    });
    gs.forEach((g) => g.dispose());
    ms.forEach((m) => m.dispose());
    root.removeFromParent();
  }
  return {
    scene,
    camera,
    renderer,
    player,
    update,
    effect,
    project,
    draw,
    resetCamera() {
      initialized = false;
    },
    dispose() {
      removeEventListener('resize', resize);
      dispose(scene);
      targetMaterial.dispose();
      markerMaterial.dispose();
      planetTexture.dispose();
      renderer.dispose();
    },
  };
}
