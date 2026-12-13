import { THREE } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { bakeCharacterClips } from '../characters/models/character-art-bake.js';
import {
  characterClips,
  inspectCharacterArt,
  inspectGLBContainer,
} from '../characters/models/character-art-contract.js';
import { disposeCharacterArt } from '../characters/models/character-assets.js';
import { GLTFExporter } from '../../vendor/three/addons/GLTFExporter.js';
import { GLTFLoader } from '../../vendor/three/addons/GLTFLoader.js';
const $ = (id) => document.getElementById(id),
  canvas = $('preview');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#101c27');
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
scene.add(new THREE.HemisphereLight('#cedfea', '#3d3940', 2));
const key = new THREE.DirectionalLight('#ffe0b2', 3);
key.position.set(-3, 6, -4);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);
const rim = new THREE.DirectionalLight('#85b9e1', 2);
rim.position.set(3, 3, 4);
scene.add(rim);
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(4, 64),
  new THREE.MeshStandardMaterial({ color: '#25343d', roughness: 0.85 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
ground.position.y = -0.03;
scene.add(ground);
scene.add(new THREE.GridHelper(8, 16, '#456374', '#2a3d49'));
let actor,
  model,
  mixer,
  action,
  helper,
  clips = [],
  orbit = Math.PI + 0.35,
  elevation = 0.2,
  distance = 5.8,
  last = performance.now(),
  busy = false;
for (const [id, hero] of Object.entries(heroes)) $('character').add(new Option(hero.name, id));
for (const name of characterClips) $('clip').add(new Option(name, name));
$('character').value = 'anakin';
function report(data) {
  $('report').dataset.valid = String(data.valid);
  $('report').textContent =
    `${data.valid ? 'Contract ready' : 'Needs attention'}\n${data.triangles.toLocaleString()} triangles · ${data.materials} materials\n${data.joints} joints · ${data.clips.length} clips · ${data.height} m\n${data.errors.join('\n')}`;
}
function clearPreview() {
  if (mixer) {
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
  }
  if (helper) {
    scene.remove(helper);
    helper.geometry.dispose();
    helper.material.dispose();
  }
  if (model) disposeCharacterArt(model);
  helper = null;
  mixer = null;
  action = null;
  model = null;
  actor = null;
}
function selectClip() {
  if (!mixer) return;
  const clip = clips.find((c) => c.name === $('clip').value);
  if (!clip) return;
  const next = mixer.clipAction(clip).reset().play();
  if (action) next.crossFadeFrom(action, 0.15, false);
  action = next;
}
function setModel(root, animations) {
  model = root;
  clips = animations;
  scene.add(model);
  mixer = new THREE.AnimationMixer(model);
  helper = new THREE.SkeletonHelper(model);
  helper.visible = $('skeleton').checked;
  scene.add(helper);
  selectClip();
  report(inspectCharacterArt({ scene: model, animations: clips }));
}
function selectOriginal() {
  clearPreview();
  actor = createActor($('character').value, scene, { authored: false });
  const current = actor;
  model = actor.root;
  if (actor.skin) {
    clips = bakeCharacterClips(actor);
    // Preview and export use the same bone-attached weapons as authored game assets.
    for (const [weapon, side] of [
      [actor.weapon, 'R'],
      [actor.offhand, 'L'],
    ])
      if (weapon) actor.skin.skeleton.bones.find((b) => b.name === `Hand_${side}`).attach(weapon);
    setModel(actor.root, clips);
  } else {
    $('report').dataset.valid = 'false';
    $('report').textContent =
      'Specialised four-arm rig. Preview available; author a skinned rig in Blender before using the standard export contract.';
  }
  actor = current;
  $('export').disabled = !actor.skin;
  $('original').hidden = true;
}
$('character').onchange = () => {
  if (!busy) selectOriginal();
};
$('clip').onchange = selectClip;
$('skeleton').onchange = () => {
  if (helper) helper.visible = $('skeleton').checked;
};
$('original').onclick = selectOriginal;
$('lighting').onchange = () => {
  const style = $('lighting').value;
  key.color.set(style === 'warm' ? '#ffb06b' : style === 'cool' ? '#b7c9ed' : '#ffe0b2');
  rim.color.set(style === 'warm' ? '#7aa5bd' : style === 'cool' ? '#4772be' : '#85b9e1');
};
$('export').onclick = async () => {
  if (busy || !actor?.skin) return;
  busy = true;
  $('character').disabled = $('import').disabled = true;
  $('export').disabled = true;
  const shadow = model.getObjectByName('ContactShadow');
  if (shadow) shadow.visible = false;
  try {
    const bytes = await new GLTFExporter().parseAsync(model, {
      binary: true,
      animations: clips,
      onlyVisible: true,
    });
    inspectGLBContainer(bytes);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${actor.kind}.glb`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    $('report').textContent = error.message;
  } finally {
    if (shadow) shadow.visible = true;
    busy = false;
    $('character').disabled = $('import').disabled = false;
    $('export').disabled = false;
  }
};
$('import').onchange = async () => {
  const file = $('import').files[0];
  if (!file || busy) return;
  busy = true;
  $('character').disabled = $('import').disabled = true;
  $('export').disabled = true;
  try {
    if (file.size > 12 * 1024 * 1024) throw new Error('Keep character GLBs below 12 MB.');
    const bytes = await file.arrayBuffer();
    inspectGLBContainer(bytes);
    const gltf = await new GLTFLoader().parseAsync(bytes, '');
    clearPreview();
    setModel(gltf.scene, gltf.animations);
    $('original').hidden = false;
  } catch (error) {
    $('report').dataset.valid = 'false';
    $('report').textContent = error.message;
  } finally {
    busy = false;
    $('character').disabled = $('import').disabled = false;
    $('export').disabled = !actor?.skin;
  }
};
let dragging = false,
  x = 0,
  y = 0;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  x = e.clientX;
  y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', () => {
  dragging = false;
});
canvas.addEventListener('pointercancel', () => {
  dragging = false;
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  orbit -= (e.clientX - x) * 0.008;
  elevation = THREE.MathUtils.clamp(elevation + (e.clientY - y) * 0.005, -0.2, 1);
  x = e.clientX;
  y = e.clientY;
});
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.004, 2.5, 10);
  },
  { passive: false }
);
function frame(now) {
  const dt = Math.min(0.04, (now - last) / 1000);
  last = now;
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (
    canvas.width !== Math.round(width * renderer.getPixelRatio()) ||
    canvas.height !== Math.round(height * renderer.getPixelRatio())
  ) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  mixer?.update(dt * Number($('speed').value));
  if (actor && !mixer) {
    const clip = $('clip').value;
    animateActor(
      actor,
      now / 1000,
      clip === 'Run' ? 1.4 : clip === 'Walk' ? 0.7 : 0,
      /Light|Heavy|Fire/.test(clip) ? 1 - ((now / 1000) % 0.7) / 0.7 : 0,
      clip === 'Guard'
    );
  }
  camera.position.set(
    Math.sin(orbit) * distance,
    1.25 + Math.sin(elevation) * distance,
    Math.cos(orbit) * distance
  );
  camera.lookAt(0, 1.2, 0);
  helper?.updateMatrixWorld(true);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
selectOriginal();
requestAnimationFrame(frame);
