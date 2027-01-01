import { THREE as T } from '../../world/geometry/frontlines-primitives.js';
import { disposeCharacterArt } from '../../characters/models/character-assets.js';
import { makeStudy, studies } from './study-models.js';

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas'),
  stage = $('stage');
const camera = new T.PerspectiveCamera(30, 1, 0.015, 130);
const scene = new T.Scene();
let renderer,
  pair = [],
  subject,
  view = 'both',
  angle = 0,
  elevation = 0,
  zoom = 1,
  detail = false,
  turning = false,
  lit = 0,
  frame;
const stacked = matchMedia('(max-width:720px)');
const sky = new T.HemisphereLight('#e7f1ff', '#99857b', 1.22);
const key = new T.DirectionalLight('#ffe3c1', 3.5);
const rim = new T.DirectionalLight('#9fd2ff', 5);
key.position.set(-4, 6, 4);
rim.position.set(4, 3, -4);
scene.add(sky, key, rim);
function studio() {
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.1, far: 18 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.006;
  key.shadow.bias = -0.00028;

  const room = new T.Scene();
  room.background = new T.Color('#465567');
  for (const x of [-1, 1]) {
    const card = new T.Mesh(
      new T.BoxGeometry(0.2, 5, 2.5),
      new T.MeshBasicMaterial({ color: new T.Color(3, 3.6, 4) })
    );
    card.position.set(x * 4, 2, -1);
    room.add(card);
  }
  const generator = new T.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(room, 0, 0.1, 50, { size: 64 }).texture;
  generator.dispose();
  disposeCharacterArt(room);
  const disk = new T.Mesh(
    new T.CircleGeometry(18, 72),
    new T.MeshStandardMaterial({ color: '#1b2b3a', metalness: 0.14, roughness: 0.78 })
  );
  disk.receiveShadow = true;
  disk.rotation.x = -Math.PI / 2;
  disk.position.y = -0.026;
  scene.add(disk);
  const ring = new T.Mesh(
    new T.RingGeometry(1.74, 1.746, 128),
    new T.MeshBasicMaterial({ color: '#687f90' })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.02;
  scene.add(ring);
  scene.fog = new T.FogExp2('#142535', 0.039);
}
function invalidate() {
  if (!frame) frame = requestAnimationFrame(draw);
}
let lastTime = 0;
function draw(now) {
  frame = 0;
  if (!pair.length) return;
  if (turning) {
    angle += Math.min(0.05, (now - lastTime) / 1000) * 0.51;
    invalidate();
  }
  lastTime = now;
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (
    canvas.clientWidth !== w ||
    canvas.clientHeight !== h ||
    canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
    canvas.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  const split = view === 'both',
    vertical = split && stacked.matches;
  const width = split && !vertical ? w / 2 : w,
    height = vertical ? h / 2 : h;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const [y, z, span, wide] = detail ? subject.detail : subject.full;
  const radius = Math.max(span, wide / camera.aspect) / (2 * Math.tan(Math.PI / 12) * zoom);
  camera.position.set(
    Math.sin(angle) * Math.cos(elevation) * radius,
    Math.max(0.12, y + Math.sin(elevation) * radius),
    z + Math.cos(angle) * Math.cos(elevation) * radius
  );
  camera.lookAt(0, y, z);
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.setScissorTest(true);
  for (let i = 0; i < 2; i++) {
    if (!split && i !== (view === 'old' ? 0 : 1)) continue;
    const x = split && !vertical ? width * i : 0,
      bottom = vertical ? height * (1 - i) : 0;
    renderer.setViewport(x, bottom, width, height);
    renderer.setScissor(x, bottom, width, height);
    pair[0].visible = i === 0;
    pair[1].visible = i === 1;
    renderer.render(scene, camera);
  }
  $('loading').hidden = true;
}
function mark(attr, value) {
  document
    .querySelectorAll('button[data-' + attr + ']')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset[attr] === value));
}
function pause() {
  turning = false;
  $('turn').setAttribute('aria-pressed', 'false');
}
function reset(close = false) {
  pause();
  detail = close;
  zoom = 1;
  angle = subject.angle;
  elevation = close ? 0.052 : subject.elevation;
  $('closeup').textContent = detail ? 'Full view' : 'Close-up';
  invalidate();
}
function choose(id, keepCamera = false) {
  if (!Object.hasOwn(studies, id)) return;
  subject = studies[id];
  mark('model', id);
  const build = $('build');
  build.hidden = !['droid', 'sniper', 'reek'].includes(id);
  const suffix = build.hidden ? '' : '&build=' + build.value;
  $('watch').href = '?combat=' + id + suffix;
  $('play').href = '?play=' + id + suffix;
  history.replaceState(
    null,
    '',
    (build.hidden ? 'model-lab.html' : '?build=' + build.value) + '#' + id
  );
  build.onchange = () => {
    build.blur();
    if (view === 'old') document.querySelector('button[data-view=both]').click();
    choose(id, true);
  };
  $('title').textContent = subject.title;
  $('summary').textContent = subject.summary;
  $('new').textContent = id === 'spider' ? 'Upgrade · In game' : 'Upgrade · Preview';
  $('loading').hidden = false;
  pair.forEach(disposeCharacterArt);
  pair = [false, true].map((after) => {
    const model = makeStudy(id, after, build.value);
    model.scale.setScalar(subject.scale);
    scene.add(model);
    return model;
  });
  if (keepCamera) invalidate();
  else reset(!build.hidden);
}
function changeLighting() {
  lit = (lit + 1) % 3;
  const [name, tint, ambient, intensity, rimPower, x, y] = [
    ['Studio', '#ffe3c1', 1.22, 3.5, 5, -4, 6],
    ['Daylight', '#ffefda', 1.84, 3.8, 1, 4, 9],
    ['Night', '#accbff', 0.41, 1.43, 5.4, -5, 2],
  ][lit];
  key.position.set(x, y, 4);
  key.color.set(tint);
  key.intensity = intensity;
  sky.intensity = ambient;
  rim.intensity = rimPower;
  scene.environmentIntensity = lit === 2 ? 0.35 : 1;
  $('light').textContent = name;
  invalidate();
}
const pointers = new Map();
function orbit(dx, dy) {
  pause();
  angle -= dx * 0.008;
  elevation = T.MathUtils.clamp(elevation + dy * 0.006, -0.145, 1.21);
  invalidate();
}
function dolly(k) {
  zoom = T.MathUtils.clamp(zoom * k, 0.6, detail ? 1.6 : 2.2);
  invalidate();
}
function separation() {
  const [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}
function wire() {
  document.querySelectorAll('[data-model]').forEach(
    (b) =>
      (b.onclick = () => {
        if (subject !== studies[b.dataset.model]) choose(b.dataset.model);
      })
  );
  document.querySelectorAll('button[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        view = stage.dataset.view = b.dataset.view;
        mark('view', view);
        invalidate();
      })
  );
  $('reset').onclick = () => {
    reset();
    lit = 2;
    changeLighting();
  };
  $('light').onclick = changeLighting;
  $('turn').onclick = () => {
    turning = !turning;
    $('turn').setAttribute('aria-pressed', String(turning));
    invalidate();
  };
  $('closeup').onclick = () => reset(!detail);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    pause();
  };
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const gap = pointers.size === 2 ? separation() : 0;
    pointers.set(e.pointerId, e);
    if (gap) dolly(separation() / gap);
    else orbit(e.clientX - prev.clientX, e.clientY - prev.clientY);
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    dolly(Math.exp(-e.deltaY * 0.0013));
  };
  addEventListener('keydown', (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      (e.target === $('build') && e.code.startsWith('Arrow'))
    )
      return;
    switch (e.code) {
      case 'Escape':
        location.href = 'index.html';
        return;
      case 'KeyC':
        if (!e.repeat) reset(!detail);
        break;
      case 'ArrowLeft':
        orbit(-13, 0);
        break;
      case 'ArrowRight':
        orbit(13, 0);
        break;
      case 'ArrowUp':
        orbit(0, 13);
        break;
      case 'ArrowDown':
        orbit(0, -13);
        break;
      case 'Equal':
        dolly(1.13);
        break;
      case 'Minus':
        dolly(1 / 1.13);
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  new ResizeObserver(invalidate).observe(stage);
}
try {
  studio();
  const query = new URLSearchParams(location.search);
  if ([...$('build').options].some((o) => o.value === query.get('build')))
    $('build').value = query.get('build');
  const trial = query.get('play') ?? query.get('combat');
  if (trial !== null) {
    const { openTrial } = await import('./combat-trial.js');
    openTrial(
      renderer,
      scene.environment,
      Object.hasOwn(studies, trial) ? trial : 'droid',
      query.has('play')
    );
  } else {
    wire();
    const id = location.hash.slice(1);
    choose(Object.hasOwn(studies, id) ? id : 'droid');
  }
} catch (err) {
  $('loading').textContent = 'Could not open the 3D viewer. Check WebGL and reload.';
  console.error(err);
}
