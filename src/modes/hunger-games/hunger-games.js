import { terrainScan } from '../../world/environment/terrain-scans.js';
import { cinematicRenderer } from '../../world/environment/cinematic-renderer.js';
import { searchRoster } from '../../ui/roster-search.js';
import { evergreen } from '../../world/geometry/vegetation.js';
import { arenaFloor, dressArena } from './arena-scenery.js';
import { mapPreview } from '../../ui/map-previews.js';
import { heroAliases } from '../../ui/hero-aliases.js';
import { hostDirector } from './director-client.js';
import { adaptiveResolution } from '../../ui/adaptive-resolution.js';
import { readQol, writeQol } from '../../ui/qol-preferences.js';
let adjustResolution, cinema;
import { archive, recentMatches, seasonRecord } from './arena-archive.js';
import { currentPlayerRegistry } from '../../story/player-saves.js';
import { createSightlines } from './arena-camera.js';
import {
  assist,
  intervene,
  assignGoals,
  ambientAction,
  objective,
  personality,
  relationshipNotes,
  remember,
} from './arena-stories.js';
import { arenaRadius, applyTerrain, forecast, phase, survivalStep } from './arena-survival.js';
import {
  autoplayBeacon,
  beaconOrder,
  deployBeacon,
  beaconMove,
  beaconRewards,
  beaconStatus,
  updateBeacons,
} from './arena-beacons.js';
import {
  eras,
  sectionOf,
  supplyNames,
  collectSupplies,
  danger,
  localStep,
  safeRoute,
  distanceBetween,
} from './arena-tactics.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { createActor, animateActor } from '../../characters/models/shared-character-actors.js';
import { portraitAlt, portraitFor, setPortraitThumbnail } from '../../ui/portraits.js';
import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
import {
  applyHungerGamesEvent,
  applyHungerGamesHazard,
  applyHungerGamesEnvironmentTick,
  createHungerGames,
  expandHungerGamesAllianceSides,
  hungerGamesCategoryMatches,
  finishHungerGamesDuel,
  finishHungerGamesSkirmish,
  recoverHungerGamesBetweenEvents,
  resolveArenaReferences,
  normalizeHungerGamesInstruction,
  applyHungerGamesAbility,
  resolveHungerGamesDuel,
  resolveHungerGamesSkirmish,
  summarizeHungerGamesAction,
  unresolvedHungerGamesClauses,
  restoreHungerGamesHealth,
  resolveHungerGamesEvent,
  settleHungerGames,
  spinHungerGamesCharacter,
  hungerGamesSectionForPosition,
  triggerHungerGamesEnvironment,
} from './hunger-games-rules.js';

const $ = (id) => document.getElementById(id);
const cameraSelect = $('camera-mode');
const heroRoster = Object.entries(heroes).map(([id, hero]) => ({ id, ...hero }));
const participants = [];
const selectedIds = [];
const selectedEras = [];
function updateEraMenu() {
  const id = $('character-choice').value;
  const select = $('character-era');
  $('era-label').hidden = !eras[id];
  select.replaceChildren(new Option('Standard', ''));
  for (const [name, power] of eras[id] || [])
    select.add(new Option(name + ' · Power ' + power, name));
  if (selectedIds[activeSlot.value] === id) select.value = selectedEras[activeSlot.value] || '';
}
const slotCategories = [];
const draftActors = new Map();
const keys = new Set();
const random = Math.random;
let draftDirty = true,
  draftInteracted = false;
let renderer = null,
  scene = null,
  camera = null,
  state = null,
  geminiStatusPromise = Promise.resolve(),
  geminiConfigured = false,
  actorsReady = false,
  previous = 0,
  elapsed = 0,
  cinematicFocus = new THREE.Vector3(),
  drag = null,
  cameraYaw = 0,
  cameraPitch = 0.72,
  cameraDistance = 56,
  mapRenderTime = 0,
  uiRevealed = true,
  activeAction = false,
  actionGeneration = 0,
  selectedStatusSlot = null,
  victoryDance = null,
  recentSubjectSlots = [];
let pendingCommand = null;
let lastCommandText = '';
let dispatchesVisible = true;
let autoPlayActive = false;
let mapReturnToPause = false;
const undoStack = [];
const arena = { radius: 56, trees: [], gridStep: 2, gridLimit: 27, environmentObjects: [] };
const activeSlot = { value: 0 };
const selectedMapSections = new Set();

const landscapes = {
  ruins: ['#58766e', '#25414a', '#9ce6ca', '#ffd97b'],
  port: ['#333657', '#202038', '#665087', '#55edff'],
  forest: ['#66744b', '#465844', '#a7bfca', '#d1ad6a'],
  canyon: ['#b07850', '#763c30', '#f7bc81', '#ffe7a1'],
  ice: ['#81afbf', '#436587', '#c9e9ff', '#92ffff'],
  forge: ['#343642', '#391f26', '#703636', '#ff6622'],
};
const terrain = new THREE.Group();
const sightlines = createSightlines();
const focusPoint = new THREE.Vector3(),
  leftFocus = new THREE.Vector3(),
  rightFocus = new THREE.Vector3();
let duelTargets = null;
let safetyRing = null;
function playbackSpeed() {
  return autoPlayActive ? Number($('tempo').value) : 1;
}
function updateArenaPhase() {
  const live = state?.survival;
  const light = live ? { Day: 1, Dusk: 0.78, Night: 0.57, Dawn: 0.85 }[phase(state.round)] : 1;
  scene.background.set(landscapes[$('arena-location').value][2]).multiplyScalar(light);
  scene.fog.color.copy(scene.background);
  $('arena').style.filter =
    light === 1 ? '' : 'brightness(' + (light * 0.65 + 0.35) + ') saturate(.87)';
  if (safetyRing) {
    safetyRing.visible = !!live && arenaRadius(state.round) < 54;
    safetyRing.scale.setScalar(live ? arenaRadius(state.round) : 54);
  }
}
function detailBlock(title, lines) {
  const group = document.createElement('details');
  group.className = 'arena-extra';
  const summary = document.createElement('summary');
  summary.textContent = title;
  group.append(summary);
  for (const line of lines) {
    const p = document.createElement('p');
    p.textContent = line;
    group.append(p);
  }
  return group;
}
function allianceTag(element, t) {
  if (!t.alive || !t.alliance) return;
  const index = participants.findIndex((other) => other.alliance === t.alliance);
  const mark = document.createElement('b');
  mark.style.color = 'hsl(' + ((index * 137) % 360) + ' 80% 74%)';
  mark.textContent = '◆ ' + String.fromCharCode(65 + index) + ' ';
  element.prepend(mark);
  element.title = 'Allies · ' + allyNames(t);
}

function buildTerrain(location) {
  draftDirty = true;
  const preview = $('battleground-preview');
  preview.replaceChildren(
    mapPreview('hunger', location, $('arena-location').selectedOptions[0].textContent)
  );
  const [floor, outskirts, sky, accent] = landscapes[location];
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 48, 115);
  terrain.traverse((object) => {
    if (object.isMesh) {
      object.geometry.dispose();
      if (object.isInstancedMesh) object.dispose();
      object.material.map?.dispose();
      object.material.dispose();
    }
  });
  terrain.clear();
  sightlines.reset();
  safetyRing = mesh(
    new THREE.RingGeometry(0.989, 1, 100),
    new THREE.MeshBasicMaterial({ color: '#ff7447', side: THREE.DoubleSide }),
    terrain,
    0,
    0.06,
    0
  );
  safetyRing.rotation.x = -Math.PI / 2;
  safetyRing.visible = false;
  const ground = mesh(
    new THREE.CircleGeometry(arena.radius, 112),
    arenaFloor(location, floor),
    terrain,
    0,
    -0.18,
    0
  );
  ground.material.addEventListener('surfaceReady', () => {
    draftDirty = true;
  });
  ground.rotation.x = -Math.PI / 2;
  const surroundingGround = mesh(
    new THREE.CircleGeometry(125, 112),
    material(outskirts),
    terrain,
    0,
    -0.3,
    0
  );
  surroundingGround.rotation.x = -Math.PI / 2;
  const boundary = mesh(
    new THREE.TorusGeometry(arena.radius - 0.4, 0.22, 8, 144),
    material(accent, { emissive: '#4d3717', emissiveIntensity: 0.5 }),
    terrain,
    0,
    0.05,
    0
  );
  boundary.rotation.x = Math.PI / 2;
  dressArena(terrain, location, sky);
  arena.trees = [];
  for (const radius of [6, 25, 54]) {
    const stripe = mesh(
      new THREE.RingGeometry(radius, radius + 0.15, 96),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 }),
      terrain,
      0,
      -0.15,
      0
    );
    stripe.rotation.x = -Math.PI / 2;
  }
  if (location !== 'forest') {
    const count = { ice: 36, canyon: 18, forge: 24, ruins: 14, port: 22 }[location];
    for (let i = 0; i < count; i++) {
      const firstObject = terrain.children.length;
      const angle = (i * Math.PI * 2) / count;
      const radius =
        location === 'canyon'
          ? 40 + 10 * Math.cos(angle * 3)
          : location === 'ice'
            ? 32 + (i % 4) * 6
            : i % 3 === 0
              ? 34
              : 51;
      const x = Math.cos(angle) * radius,
        z = Math.sin(angle) * radius;
      const height = 6 + ((i * 7) % 11);
      if (location === 'ruins') {
        const arch = new THREE.Group();
        arch.position.set(x, 0, z);
        arch.rotation.y = -angle;
        terrain.add(arch);
        for (const offset of [-2, 2]) {
          const rise = i % 3 === 0 && offset === 2 ? 3 : height;
          mesh(
            new THREE.CylinderGeometry(0.85, 1.1, rise, 6),
            material('#937f65'),
            arch,
            0,
            rise / 2,
            offset
          );
          mesh(new THREE.BoxGeometry(2.2, 0.55, 2.2), material('#455947'), arch, 0, rise, offset);
        }
        if (i % 3 !== 0)
          mesh(new THREE.BoxGeometry(2, 1.2, 6), material('#c7b387'), arch, 0, height + 0.6, 0);
      } else if (location === 'port') {
        const stack = new THREE.Group();
        stack.position.set(x, 0, z);
        stack.rotation.y = -angle;
        terrain.add(stack);
        for (let j = 0; j <= i % 4; j++) {
          mesh(
            new THREE.BoxGeometry(3.8, 2.85, 5),
            material(['#236681', '#ab553e', '#57496e'][(i + j) % 3]),
            stack,
            0,
            1.5 + j * 3,
            0
          );
          mesh(
            new THREE.BoxGeometry(3.9, 0.15, 5.1),
            new THREE.MeshBasicMaterial({ color: j % 2 ? '#ff7ac2' : accent }),
            stack,
            0,
            2.92 + j * 3,
            0
          );
        }
      } else if (location === 'canyon') {
        for (let layer = 0; layer < 3; layer++) {
          mesh(
            new THREE.CylinderGeometry(3.2 - layer * 0.6, 4 - layer * 0.6, height / 3, 7),
            material(['#81402d', '#ad5e36', '#de9855'][layer]),
            terrain,
            x,
            (height * (layer + 0.5)) / 3,
            z
          );
        }
      } else if (location === 'ice') {
        const shard = mesh(
          new THREE.OctahedronGeometry(1),
          material(i % 2 ? '#9feaff' : '#558ac6', { flatShading: true }),
          terrain,
          x,
          2,
          z
        );
        shard.scale.set(2.4, height, 2.4);
        shard.rotation.z = Math.sin(i) * 0.24;
      } else {
        mesh(
          new THREE.CylinderGeometry(1.3, 2, height, 8),
          material('#202632'),
          terrain,
          x,
          height / 2,
          z
        );
        for (const y of [1, height - 1])
          mesh(
            new THREE.CylinderGeometry(2.05, 2.05, 0.35, 8),
            new THREE.MeshBasicMaterial({ color: accent }),
            terrain,
            x,
            y,
            z
          );
      }
      sightlines.register(terrain.children.slice(firstObject));
      arena.trees.push({ x, z, radius: location === 'canyon' ? 4.6 : 2.8 });
    }
    return;
  }
  for (let i = 0; i < 54; i++) {
    const angle = (i / 54) * Math.PI * 2 + Math.sin(i * 17) * 0.04;
    const radius = 37 + ((i * 13) % 15);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const trunkHeight = 3.1 + (i % 4) * 0.95;
    const trunkRadius = 0.4 + (i % 5) / 10;
    const trunk = mesh(
      new THREE.CylinderGeometry(trunkRadius * 0.72, trunkRadius, trunkHeight, 7),
      terrainScan(material('#775940'), 'bark', 1, 2),
      terrain,
      x,
      trunkHeight / 2,
      z
    );
    trunk.castShadow = true;
    const crown = mesh(
      evergreen(i),
      material(i % 3 === 0 ? '#254b38' : '#426039', { vertexColors: true }),
      terrain,
      x,
      trunkHeight + 1.8,
      z
    );
    const width = 2.3 + (i % 5) / 3;
    crown.scale.set(width, 6.6 + (i % 4) * 1.4, width);
    crown.castShadow = true;
    sightlines.register([trunk, crown]);
    arena.trees.push({ x, z, radius: trunkRadius + 1.05 });
  }
}

function draftRoster(category = slotCategories[activeSlot.value] || 'all') {
  return heroRoster.filter((hero) => hungerGamesCategoryMatches(hero, category));
}

function availableRosterForSlot(slot) {
  const roster = draftRoster(slotCategories[slot] || 'all');
  if ($('duplicates').checked) return roster;
  return roster.filter((hero) =>
    selectedIds.every((id, index) => index === slot || id !== hero.id)
  );
}

function createTributeActor(id) {
  const actor = createActor(id, scene);
  if (id !== 'commandos') return actor;
  const formation = [
    [-1.15, -0.5],
    [1.15, -0.5],
    [0, 1.25],
  ];
  actor.squadMembers = formation.map(([x, z]) => {
    const member = createActor(id, scene);
    actor.root.add(member.root);
    member.root.position.set(x, 0, z);
    member.root.scale.setScalar(0.58);
    member.root.rotation.y = Math.atan2(-x, -z);
    return member;
  });
  return actor;
}

function makePortrait(id, className = '') {
  const hero = heroes[id];
  const portrait = hero ? portraitFor(id) : null;
  function fallbackPortrait() {
    const placeholder = document.createElement('span');
    placeholder.className = `tribute-portrait-placeholder ${className}`.trim();
    placeholder.textContent = hero?.short?.slice(0, 2) || hero?.name?.slice(0, 2) || '?';
    placeholder.setAttribute('role', 'img');
    placeholder.setAttribute('aria-label', `${hero?.name || 'Character'} portrait unavailable`);
    if (hero?.color) placeholder.style.setProperty('--portrait-color', hero.color);
    return placeholder;
  }
  if (!portrait) return fallbackPortrait();
  const image = document.createElement('img');
  image.className = className;
  setPortraitThumbnail(image, portrait);
  image.alt = portraitAlt(id, hero?.name || id);
  image.loading = 'lazy';
  image.addEventListener(
    'error',
    () => {
      const placeholder = fallbackPortrait();
      placeholder.id = image.id;
      image.replaceWith(placeholder);
    },
    { once: true }
  );
  return image;
}

function syncDraftActors(count) {
  draftDirty = true;
  for (const [slot, preview] of draftActors) {
    if (slot < count && selectedIds[slot] === preview.heroId) continue;
    scene.remove(preview.actor.root);
    draftActors.delete(slot);
  }
  for (let slot = 0; slot < count; slot++) {
    const heroId = selectedIds[slot];
    if (!heroId) continue;
    let preview = draftActors.get(slot);
    if (!preview) {
      preview = { heroId, actor: createTributeActor(heroId) };
      draftActors.set(slot, preview);
    }
    const angle = (slot / count) * Math.PI * 2;
    const x = Math.cos(angle) * 25;
    const z = Math.sin(angle) * 25;
    preview.actor.root.position.set(x, 0, z);
    preview.actor.root.rotation.y = Math.atan2(-x, -z);
    preview.actor.root.scale.setScalar(0.92);
    preview.actor.root.visible = true;
  }
}

function createArena() {
  const canvas = $('arena');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  cinema = cinematicRenderer(renderer, 0.6);
  adjustResolution = adaptiveResolution(renderer);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#a7bfca');
  scene.fog = new THREE.Fog('#a7bfca', 100, 185);
  camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 320);
  camera.position.set(0, 4.2, 31.5);
  camera.lookAt(0, 1, -4);
  scene.add(new THREE.HemisphereLight('#c2e3ff', '#544a42', 1.46));
  const sun = new THREE.DirectionalLight('#ffe4ba', 3.6);
  sun.position.set(-26, 34, 21);
  const rim = new THREE.DirectionalLight(0x9bcaff, 1.05);
  rim.position.set(16, 12, -30);
  scene.add(rim);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, far: 120 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.035;
  scene.add(sun);

  scene.add(terrain);
  buildTerrain($('arena-location').value);
  $('arena-location').addEventListener('change', (event) => buildTerrain(event.target.value));
}

function draftSize() {
  const input = $('tribute-count');
  const count = Math.max(2, Math.min(24, Math.trunc(Number(input.value)) || 12));
  input.value = String(count);
  return count;
}
function updateDraftSlots() {
  const count = draftSize();
  selectedIds.length = Math.min(selectedIds.length, count);
  selectedEras.length = Math.min(selectedEras.length, count);
  slotCategories.length = Math.min(slotCategories.length, count);
  activeSlot.value = Math.min(activeSlot.value, Math.max(0, count - 1));
  starts.length = Math.min(starts.length, count);
  powers.length = Math.min(powers.length, count);
  $('start-position').value = starts[activeSlot.value] || '';
  $('slot-power').value = powers[activeSlot.value] || '';
  syncDraftActors(count);
  const container = $('draft-slots');
  const cards = [];
  for (let index = 0; index < count; index++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `draft-slot${selectedIds[index] ? ' filled' : ''}${index === activeSlot.value ? ' current' : ''}`;
    button.setAttribute('aria-pressed', String(index === activeSlot.value));
    button.setAttribute(
      'aria-label',
      selectedIds[index]
        ? `Slot ${index + 1}: ${heroes[selectedIds[index]].name}`
        : `Empty slot ${index + 1}`
    );
    button.addEventListener('click', () => {
      $('edit-slot').open = true;
      activeSlot.value = index;
      updateDraftSlots();
    });
    const number = document.createElement('small');
    number.textContent = String(index + 1).padStart(2, '0');
    button.append(number);
    if (selectedIds[index]) {
      const image = makePortrait(selectedIds[index]);
      const name = document.createElement('span');
      name.textContent = heroes[selectedIds[index]].short || heroes[selectedIds[index]].name;
      button.append(image, name);
    } else {
      const empty = document.createElement('span');
      empty.textContent = '＋';
      button.append(empty);
    }
    cards.push(button);
  }
  container.replaceChildren(...cards);
  $('draft-progress-label').textContent =
    `${selectedIds.filter(Boolean).length} / ${count} selected`;
  $('draft-progress').max = count;
  $('draft-progress').value = selectedIds.filter(Boolean).length;
  $('draft-category-label').textContent = `CATEGORY FOR SLOT ${activeSlot.value + 1} & AUTO-FILL`;
  const category = $('draft-category');
  category.value = slotCategories[activeSlot.value] || 'all';
  $('autofill-draft').textContent =
    category.value === 'all'
      ? 'Auto-fill remaining'
      : 'Auto-fill · ' + category.selectedOptions[0].textContent;
  const available = availableRosterForSlot(activeSlot.value);
  $('character-search').value = '';
  const characterSelect = $('character-choice');
  const selectedChoice = selectedIds[activeSlot.value] || characterSelect.value;
  characterSelect.replaceChildren(new Option('Choose a character…', ''));
  for (const hero of [...available].sort((a, b) => a.name.localeCompare(b.name))) {
    characterSelect.add(new Option(hero.name, hero.id));
  }
  characterSelect.value = available.some((hero) => hero.id === selectedChoice)
    ? selectedChoice
    : '';
  updateEraMenu();
  $('choose-character').disabled = !characterSelect.value;
  $('spin-slot-label').textContent = selectedIds[activeSlot.value]
    ? `REROLL SLOT ${activeSlot.value + 1}`
    : `SLOT ${activeSlot.value + 1}`;
  const selectedId = selectedIds[activeSlot.value];
  const selected = heroes[selectedId];
  $('spin-name').textContent = selected?.name || 'Ready to spin';
  $('spin-portrait').replaceWith(
    Object.assign(makePortrait(selectedId || 'yoda', 'spin-portrait'), { id: 'spin-portrait' })
  );
  $('spin').textContent = selected ? 'Reroll character ↻' : 'Spin character ↻';
  $('next-character').disabled = activeSlot.value >= count - 1 || !selectedIds[activeSlot.value];
  $('spin').disabled = !available.length;
  $('autofill-draft').hidden = selectedIds.filter(Boolean).length === count;

  $('start-game').disabled = selectedIds.slice(0, count).filter(Boolean).length < count;
}

async function spinCurrentSlot() {
  const spinButton = $('spin');
  if (spinButton.disabled) return;
  const pickedSlot = activeSlot.value;
  const selectedCategory = slotCategories[pickedSlot] || 'all';
  const duplicates = $('duplicates').checked;
  const categoryRoster = draftRoster(selectedCategory);
  const available = duplicates
    ? categoryRoster
    : categoryRoster.filter((hero) =>
        selectedIds.every((id, index) => index === pickedSlot || id !== hero.id)
      );
  if (available.length === 0) {
    $('setup-status').textContent =
      'Every unique character has a slot. Allow duplicates or reroll a current slot.';
    return;
  }
  $('setup').inert = true;
  spinButton.disabled = true;
  $('draft-category').disabled = true;
  $('autofill-draft').disabled = true;
  $('next-character').disabled = true;
  const flashes = Math.min(12, Math.max(6, Math.floor(available.length / 5)));
  for (let frame = 0; frame < flashes; frame++) {
    const preview = available[Math.floor(random() * available.length)];
    $('spin-portrait').replaceWith(
      Object.assign(makePortrait(preview.id, 'spin-portrait'), { id: 'spin-portrait' })
    );
    $('spin-name').textContent = preview.name;
    await sleep(55 + frame * 9);
  }
  const selected = available[Math.floor(random() * available.length)];
  selectedEras[pickedSlot] = '';
  selectedIds[pickedSlot] = selected.id;
  $('setup-status').textContent = `${selected.name} enters slot ${pickedSlot + 1}.`;
  if (selectedIds.filter(Boolean).length === Number($('tribute-count').value))
    $('setup-status').textContent += ' Your roster is ready.';
  updateDraftSlots();
  $('setup').inert = false;
  spinButton.disabled = false;
  $('draft-category').disabled = false;
  $('autofill-draft').disabled = false;
}

function autofillDraft() {
  const count = draftSize();
  const category = $('draft-category').value;
  const roster = draftRoster(category);
  const duplicates = $('duplicates').checked;
  for (let index = 0; index < count; index++) {
    if (selectedIds[index]) continue;
    slotCategories[index] = category;
    const hero = spinHungerGamesCharacter(roster, selectedIds, duplicates, random);
    selectedEras[index] = '';
    selectedIds[index] = hero?.id || '';
  }
  const filled = selectedIds.filter(Boolean).length;
  activeSlot.value = filled === count ? count - 1 : selectedIds.findIndex((id) => !id);
  $('setup-status').textContent =
    filled === count
      ? `${count} tributes ready.`
      : `${filled} of ${count} slots filled. No more unique characters in this category. Allow duplicates or choose another category.`;
  updateDraftSlots();
}

function tributeBySlot(slot) {
  return participants.find((participant) => participant.slot === Number(slot));
}

function beginDraftedGame() {
  try {
    const picks = selectedIds.filter(Boolean);
    if (picks.length < 2) throw new Error('Spin at least two characters into the roster.');
    state = createHungerGames(heroRoster, {
      count: picks.length,
      duplicates: true,
      picks,
      eraChoices: selectedEras,
    });
    prepareMatch(state);
    participants.splice(0, participants.length);
    undoStack.length = 0;
    lastCommandText = '';
    recentSubjectSlots = [];
    for (const tribute of state.tributes) {
      const actor = draftActors.get(tribute.slot - 1)?.actor || createTributeActor(tribute.heroId);
      draftActors.delete(tribute.slot - 1);
      participants.push(attachRuntimeTribute(tribute, actor));
    }
    syncEnvironmentVisuals();
    $('setup').hidden = true;
    $('event-panel').hidden = false;
    $('event-log-panel').hidden = !dispatchesVisible;
    $('victory-panel').hidden = true;
    $('status-panel').hidden = true;
    enterArenaMode();
    $('undo-event').disabled = true;
    $('alive-count').textContent = String(participants.length);
    $('round-count').textContent = '0';
    $('battle-heading').textContent = 'The tributes wait for the first phase.';
    $('contestants').replaceChildren();
    $('event-log').replaceChildren();
    $('setup-status').textContent = '';
    updateStatus();
    checkpoint();
    renderArenaMap();
  } catch (error) {
    $('setup-status').textContent = error.message;
  }
}

function enterArenaMode() {
  document.body.classList.add('in-arena');
  $('pause-toggle').hidden = false;
  $('pause-menu').hidden = true;
  $('pause-toggle').setAttribute('aria-expanded', 'false');
}

const publishBoard = hostDirector(
  () => ({
    stage: state.round,
    news: state.events.at(-1)?.text || 'Starting positions',
    players: participants.map((t) => ({
      name: t.displayName,
      hp: t.alive ? t.hp : 0,
      section: sectionOf(t),
    })),
  }),
  ({ kind, section }) => {
    if (activeAction || state.finished || autoPlayActive) return false;
    const text =
      { acid: 'Acid rain', bacta: 'Bacta spray', shield: 'Spawn a shield beacon' }[kind] +
      ' in section ' +
      section;
    const action =
      kind === 'shield'
        ? beaconOrder('shield', section, text)
        : {
            kind: kind === 'acid' ? 'environment' : 'supply',
            supply: kind === 'bacta' ? kind : undefined,
            environmentKind: kind === 'acid' ? kind : undefined,
            sections: [section],
            participants: participants
              .filter((t) => t.alive && sectionOf(t) === section)
              .map((t) => t.slot),
            source: text,
          };
    $('event-input').value = text;
    showCommandPreview({ text, actions: [action] }, text);
    return true;
  }
);
function updateStatus() {
  if (!state) return;
  publishBoard();
  updateArenaPhase();
  updateBeaconPanel();
  updateTools();
  $('alive-count').textContent = String(participants.filter((tribute) => tribute.alive).length);
  $('round-count').textContent = String(state.round);
  const cards = participants.map((tribute) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `contestant${tribute.alive ? '' : ' out'}`;
    const image = makePortrait(tribute.heroId);
    const info = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = tribute.displayName;
    allianceTag(name, tribute);
    const description = document.createElement('small');
    description.textContent = tribute.alive
      ? `${tribute.status}${allyNames(tribute) ? ' · Allies: ' + allyNames(tribute) : ''}`
      : 'Eliminated';
    info.append(name, description);
    const health = document.createElement('span');
    health.className = 'health-stat';
    const bar = document.createElement('progress');
    bar.max = tribute.maxHp;
    bar.value = tribute.hp;
    bar.setAttribute('aria-label', `${tribute.displayName} health`);
    health.append(bar, document.createTextNode(`${tribute.hp}/${tribute.maxHp}`));
    button.append(image, info, health);
    button.addEventListener('click', () => showTributeDetails(tribute));
    return button;
  });
  $('contestants').replaceChildren(...cards);
  if (selectedStatusSlot !== null) {
    const selected = tributeBySlot(selectedStatusSlot);
    if (selected) showTributeDetails(selected);
  }
}

function allyNames(tribute) {
  return participants
    .filter(
      (t) =>
        t !== tribute && t.alive && tribute.alive && t.alliance && t.alliance === tribute.alliance
    )
    .map((t) => t.displayName)
    .join(', ');
}
function showTributeDetails(tribute) {
  selectedStatusSlot = tribute.slot;
  const detail = $('status-detail');
  detail.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = tribute.displayName;
  const portrait = makePortrait(tribute.heroId);
  const biography = document.createElement('p');
  biography.textContent = `${heroes[tribute.heroId].style || 'Arena combatant'} · ${tribute.era || 'Standard'} · Power ${Math.round(tribute.power)}${tribute.droids ? ' +15 droids' : ''} · Section ${sectionOf(tribute)} · ${tribute.alive ? 'Alive' : 'Eliminated'}.`;
  const equipment = [
    tribute.shield && 'Relay shield',
    tribute.overcharge && '+12 next fight',
    tribute.medkit && 'Emergency medkit',
  ].filter(Boolean);
  if (equipment.length) biography.textContent += ' ' + equipment.join(' · ') + '.';
  if (tribute.captures) biography.textContent += ' Beacons secured: ' + tribute.captures + '.';
  if (tribute.betrayedBy?.length)
    biography.textContent +=
      ' Betrayed by ' +
      tribute.betrayedBy.map((slot) => tributeBySlot(slot).displayName).join(', ') +
      '.';
  const statistics = document.createElement('dl');
  for (const [label, value] of [
    ['Health', `${tribute.hp} / ${tribute.maxHp}`],
    ['Win rate', `${tribute.fights ? Math.round((tribute.wins / tribute.fights) * 100) : 0}%`],
    ['Wins / fights', `${tribute.wins} / ${tribute.fights}`],
    ['Eliminations', tribute.eliminations],
    ['Damage dealt', tribute.damageDealt],
    ['Damage taken', tribute.damageTaken],
  ]) {
    const term = document.createElement('dt');
    term.textContent = label;
    const valueElement = document.createElement('dd');
    valueElement.textContent = String(value);
    const pair = document.createElement('div');
    pair.append(term, valueElement);
    statistics.append(pair);
  }
  const history = document.createElement('div');
  history.className = 'alliance-history';
  const current = document.createElement('strong');
  current.textContent = 'Current allies · ' + (allyNames(tribute) || 'None');
  history.append(current);
  if (tribute.allianceHistory?.some((entry) => entry.end != null)) {
    const label = document.createElement('div');
    label.textContent = 'Previous alliances';
    history.append(label);
  }
  for (const entry of [...(tribute.allianceHistory || [])].reverse()) {
    if (entry.end == null) continue;
    const line = document.createElement('div');
    line.textContent = 'Stages ' + entry.start + '–' + entry.end + ' · ' + entry.members.join(', ');
    history.append(line);
  }
  detail.append(heading, portrait, biography, statistics, history);
  const notes = relationshipNotes(tribute, participants);
  detail.append(
    detailBlock(
      'Relationships · ' + personality(tribute),
      notes.length ? notes : ['No shared encounters yet.']
    )
  );
  const battles = state.events
    .filter((e) => e.report && e.participants.includes(tribute.slot))
    .reverse();
  if (battles.length)
    detail.append(
      detailBlock(
        'Fight analysis · odds and outcomes',
        battles.flatMap((e) => ['Stage ' + e.stage + ' · ' + e.text, ...e.report])
      )
    );
  const follow = document.createElement('button');
  follow.type = 'button';
  follow.textContent = state.follow === tribute.slot ? 'Release camera' : 'Follow between events';
  follow.onclick = () => {
    state.follow = state.follow === tribute.slot ? null : tribute.slot;
    cameraSelect.value = 'cinematic';
    showTributeDetails(tribute);
  };
  if (tribute.alive) detail.append(follow);
}

function addDispatch(event, narration = event.text || event.source) {
  if (!event.id) {
    event.id = state.events.length + 1;
    state.events.push(event);
  }
  event.stage ??= state.round;
  if (autoPlayActive) {
    $('live-count').textContent =
      'Stage ' + state.round + ' · ' + participants.filter((t) => t.alive).length + ' alive';
    $('live-news').textContent = narration;
  }
  const dispatch = document.createElement('article');
  dispatch.className = 'dispatch';
  const title = document.createElement('small');
  title.textContent = `STAGE ${event.stage} · ${event.kind.toUpperCase()}`;
  const text = document.createElement('p');
  text.textContent = event.details ? `${narration} ${event.details}` : narration;
  dispatch.append(title, text);
  $('event-log').prepend(dispatch);
  while ($('event-log').children.length > 10) $('event-log').lastElementChild.remove();
}

function sectionCenter(section) {
  const column = (section - 1) % 3;
  const row = Math.floor((section - 1) / 3);
  const width = (arena.radius * 2) / 3;
  return new THREE.Vector3((column - 1) * width, 0, (row - 1) * width);
}

function initializeArenaMap() {
  const grid = $('arena-map-grid');
  grid.replaceChildren();
  for (let section = 1; section <= 9; section++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'arena-map-section';
    cell.dataset.section = String(section);
    const number = document.createElement('small');
    number.className = 'map-section-number';
    number.textContent = `SECTION ${section}`;
    const eventLabel = document.createElement('span');
    eventLabel.className = 'map-section-hazard';
    const tributes = document.createElement('span');
    tributes.className = 'map-section-tributes';
    cell.append(number, eventLabel, tributes);
    cell.addEventListener('click', () => {
      $('environment-status').textContent = '';
      if (selectedMapSections.has(section)) selectedMapSections.delete(section);
      else selectedMapSections.add(section);
      renderArenaMap();
      updateForecast();
    });
    grid.append(cell);
  }
  renderArenaMap();
}

function renderArenaMap() {
  const grid = $('arena-map-grid');
  if (!grid) return;
  const events = (state?.environmentEvents || []).filter(
    (event) => event.expiresAtRound >= (state?.round || 0)
  );
  for (const cell of grid.children) {
    const section = Number(cell.dataset.section);
    const activeEvents = events.filter((event) => event.sections.includes(section));
    const tributes = (state?.tributes || []).filter(
      (tribute) => hungerGamesSectionForPosition(tribute.x, tribute.z) === section
    );
    cell.classList.toggle('selected', selectedMapSections.has(section));
    cell.setAttribute('aria-pressed', String(selectedMapSections.has(section)));
    cell.dataset.environment = activeEvents.at(-1)?.kind || '';
    const beacon = state?.beacon;
    const marked = beacon && !beacon.claimedBy && sectionOf(beacon) === section;
    cell.classList.toggle('signal-site', !!marked);
    if (marked) cell.style.setProperty('--signal', beaconRewards[beacon.kind].color);
    cell.querySelector('.map-section-hazard').textContent = activeEvents
      .map(
        (event) => `${event.label} · ${Math.max(1, event.expiresAtRound - state.round + 1)} stages`
      )
      .concat(
        (state?.supplies || [])
          .filter((item) => item.section === section)
          .map((item) => supplyNames[item.kind])
      )
      .concat(marked ? [beaconRewards[beacon.kind].title] : [])
      .join(' / ');
    const signature =
      (state?.round || 0) +
      ':' +
      tributes
        .map((tribute) => `${tribute.slot}:${tribute.heroId}:${tribute.alive}:${tribute.alliance}`)
        .join('|');
    if (cell.dataset.tributeSignature !== signature) {
      const badges = tributes.map((tribute) => {
        const badge = document.createElement('span');
        badge.className = `map-tribute-badge${tribute.alive ? '' : ' eliminated'}`;
        const portrait = makePortrait(tribute.heroId, 'map-tribute-face');
        const name = document.createElement('span');
        name.textContent = tribute.displayName;
        allianceTag(name, tribute);
        if (
          tribute.alive &&
          !tribute.alliance &&
          tribute.allianceHistory?.at(-1)?.end === state.round
        )
          name.append(' · Split');
        if (tribute.alive && tribute.coverBonus) name.append(' · Cover');
        if (tribute.alliance && tribute.alive) {
          badge.dataset.team = tribute.alliance;
          const highlight = (active) => {
            for (const peer of grid.querySelectorAll('[data-team]')) {
              if (peer.dataset.team === badge.dataset.team)
                peer.classList.toggle('team-hover', active);
            }
          };
          badge.onmouseenter = () => highlight(true);
          badge.onmouseleave = () => highlight(false);
        }
        badge.append(portrait, name);
        return badge;
      });
      cell.querySelector('.map-section-tributes').replaceChildren(...badges);
      cell.dataset.tributeSignature = signature;
    }
    cell.setAttribute(
      'aria-label',
      `Section ${section}${marked ? ', ' + beaconRewards[beacon.kind].title : ''}${activeEvents.length ? `, ${activeEvents.map((event) => event.label).join(', ')}` : ''}: ${tributes.map((tribute) => tribute.displayName).join(', ') || 'empty'}`
    );
  }
  $('trigger-environment').disabled =
    selectedMapSections.size === 0 || activeAction || state?.finished === true;
}

function updateBeaconPanel() {
  const b = state.beacon;
  $('signal').hidden = $('beacon-orders').hidden = !b;
  if (!b) return;
  const reward = beaconRewards[b.kind];
  const left = b.expires - state.round;
  const label =
    reward.title +
    ' · Section ' +
    sectionOf(b) +
    ' · ' +
    left +
    (left === 1 ? ' stage' : ' stages');
  $('signal').style.setProperty('--signal', reward.color);
  $('beacon-label').textContent = $('signal-title').textContent = label;
  $('signal-effect').textContent = beaconStatus(state);
  const select = $('beacon-runner');
  const previousRunner = select.value;
  const runners = participants
    .filter((t) => t.alive && beaconMove(state, t))
    .sort((a, c) => distanceBetween(a, b) - distanceBetween(c, b));
  select.replaceChildren(
    ...runners.map(
      (t) => new Option(t.displayName + ' · ' + Math.ceil(distanceBetween(t, b)) + ' m', t.slot)
    )
  );
  if (runners.some((t) => String(t.slot) === previousRunner)) select.value = previousRunner;
  $('send-runner').disabled = select.disabled = !runners.length;
  $('beacon-hint').textContent =
    beaconStatus(state) +
    (b.claimedBy
      ? ''
      : ' · Advance one stage at a time. Reach the ring without enemies to claim the reward.');
  $('beacon-orders').querySelector('.beacon-row').hidden = !runners.length;
}
function openArenaMap() {
  if (!state || activeAction) return;
  updateForecast();
  mapReturnToPause = !$('pause-menu').hidden;
  $('pause-menu').hidden = true;
  $('status-panel').hidden = true;
  $('event-panel').hidden = true;
  $('event-log-panel').hidden = true;
  $('arena-map-panel').hidden = false;
  $('pause-toggle').setAttribute('aria-expanded', 'false');
  renderArenaMap();
}

function closeArenaMap(restore = true) {
  $('arena-map-panel').hidden = true;
  const returnToPause = mapReturnToPause;
  mapReturnToPause = false;
  if (!restore) return;
  if (returnToPause) {
    $('pause-menu').hidden = false;
    $('pause-toggle').setAttribute('aria-expanded', 'true');
  } else {
    $('event-panel').hidden = false;
    $('event-log-panel').hidden = !dispatchesVisible;
  }
}

function togglePauseMenu(forceOpen) {
  if (!state || activeAction || autoPlayActive) return;
  const shouldOpen = forceOpen ?? $('pause-menu').hidden;
  $('pause-menu').hidden = !shouldOpen;
  if (shouldOpen) openHistory();
  $('pause-toggle').setAttribute('aria-expanded', String(shouldOpen));
  if (shouldOpen) {
    $('arena-map-panel').hidden = true;
    $('status-panel').hidden = true;
    $('event-panel').hidden = true;
    $('event-log-panel').hidden = true;
  } else {
    $('event-panel').hidden = false;
    $('event-log-panel').hidden = !dispatchesVisible;
  }
}

function clearEnvironmentVisuals() {
  for (const root of arena.environmentObjects) {
    scene.remove(root);
    root.traverse?.((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const entry of materials) entry.dispose();
    });
  }
  arena.environmentObjects = [];
}

function addEnvironmentVisual(event) {
  const colors = {
    acid: '#cbff33',
    beasts: '#ee8743',
    gas: '#5bd485',
    fire: '#fb652d',
    raiders: '#c19b5d',
  };
  for (const section of event.sections) {
    const center = sectionCenter(section);
    const marker = new THREE.Mesh(
      new THREE.CircleGeometry(17, 36),
      new THREE.MeshBasicMaterial({
        color: colors[event.kind] || '#f4bb54',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(center.x, 0.04, center.z);
    scene.add(marker);
    arena.environmentObjects.push(marker);

    if (event.kind === 'acid') {
      const drops = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.1, 3),
        new THREE.MeshBasicMaterial({ color: '#ccff44' }),
        320
      );
      const transform = new THREE.Matrix4();
      drops.userData.animate = (time) => {
        for (let i = 0; i < drops.count; i++) {
          transform.makeTranslation(
            16 * Math.sin(i * 71),
            16 - ((time * 15 + i * 1.73) % 16),
            16 * Math.sin(i * 31)
          );
          drops.setMatrixAt(i, transform);
        }
        drops.instanceMatrix.needsUpdate = true;
      };
      drops.position.copy(center);
      scene.add(drops);
      arena.environmentObjects.push(drops);
    } else if (event.kind === 'beasts') {
      for (let i = 0; i < 4; i++) {
        const beast = new THREE.Group();
        const fur = material('#503128');
        mesh(new THREE.BoxGeometry(1, 0.86, 2.3), fur, beast, 0, 1, 0);
        mesh(new THREE.BoxGeometry(0.86, 0.85, 1), fur, beast, 0, 1.45, 1.1);
        const legs = [];
        for (const side of [-1, 1]) {
          mesh(new THREE.ConeGeometry(0.2, 0.6, 5), fur, beast, side * 0.32, 2, 1);
          mesh(
            new THREE.BoxGeometry(0.18, 0.09, 0.11),
            new THREE.MeshBasicMaterial({ color: 0xffba22 }),
            beast,
            side * 0.24,
            1.55,
            1.6
          );
          for (const z of [-0.8, 0.8])
            legs.push(
              mesh(new THREE.BoxGeometry(0.26, 0.94, 0.28), fur, beast, side * 0.37, 0.48, z)
            );
        }
        beast.userData.animate = (time) => {
          const angle = time * 0.9 + i * 1.57;
          beast.position.set(center.x + 9 * Math.sin(angle), 0, center.z + 9 * Math.cos(angle));
          beast.rotation.y = angle + Math.PI / 2;
          legs.forEach((leg, index) => (leg.rotation.x = Math.sin(time * 12 + index * 2) * 0.65));
        };
        scene.add(beast);
        arena.environmentObjects.push(beast);
      }
    } else if (event.kind === 'gas') {
      for (let puff = 0; puff < 4; puff++) {
        const cloud = new THREE.Mesh(
          new THREE.SphereGeometry(3 + (puff % 2), 10, 8),
          new THREE.MeshBasicMaterial({
            color: '#79e39a',
            transparent: true,
            opacity: 0.25,
            depthWrite: false,
          })
        );
        cloud.position.set(center.x + (puff - 1.5) * 4, 2.8 + (puff % 2) * 1.5, center.z);
        scene.add(cloud);
        arena.environmentObjects.push(cloud);
      }
    } else if (event.kind === 'fire') {
      for (let flame = 0; flame < 7; flame++) {
        const angle = (flame / 7) * Math.PI * 2;
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.25, 4 + (flame % 3), 7),
          new THREE.MeshBasicMaterial({
            color: flame % 2 ? '#ffb536' : '#f04b20',
            transparent: true,
            opacity: 0.88,
          })
        );
        cone.position.set(center.x + Math.cos(angle) * 10, 2.1, center.z + Math.sin(angle) * 10);
        scene.add(cone);
        arena.environmentObjects.push(cone);
      }
    } else if (event.kind === 'raiders') {
      for (let index = 0; index < 3; index++) {
        const raider = new THREE.Group();
        const robe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.72, 1.8, 7),
          new THREE.MeshStandardMaterial({ color: '#786247', roughness: 1 })
        );
        robe.position.y = 0.95;
        const hood = new THREE.Mesh(
          new THREE.SphereGeometry(0.48, 8, 7),
          new THREE.MeshStandardMaterial({ color: '#a18a69', roughness: 1 })
        );
        hood.position.y = 2.05;
        const mask = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.3, 0.25),
          new THREE.MeshStandardMaterial({ color: '#302923' })
        );
        mask.position.set(0, 1.98, 0.42);
        const staff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.1, 2.2, 6),
          new THREE.MeshStandardMaterial({ color: '#332a20', roughness: 1 })
        );
        staff.position.set(0.62, 1.35, 0.05);
        staff.rotation.z = -0.32;
        raider.add(robe, hood, mask, staff);
        const angle = (index / 3) * Math.PI * 2;
        raider.position.set(center.x + Math.cos(angle) * 15, 0, center.z + Math.sin(angle) * 15);
        raider.rotation.y = Math.atan2(center.x - raider.position.x, center.z - raider.position.z);
        scene.add(raider);
        arena.environmentObjects.push(raider);
      }
    }
  }
}

function syncEnvironmentVisuals() {
  clearEnvironmentVisuals();
  if (!state) return;
  const beacon = state.beacon;
  if (beacon && !beacon.claimedBy) {
    const root = new THREE.Group();
    root.position.set(beacon.x, 0.08, beacon.z);
    const color = beaconRewards[beacon.kind].color;
    const bright = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const ring = mesh(new THREE.RingGeometry(5.8, 6, 64), bright, root, 0, 0, 0);
    ring.rotation.x = -Math.PI / 2;
    const column = mesh(
      new THREE.CylinderGeometry(0.26, 0.65, 8, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.23, depthWrite: false }),
      root,
      0,
      4,
      0
    );
    const gem = mesh(new THREE.OctahedronGeometry(0.85), bright, root, 0, 4, 0);
    root.userData.animate = (time) => {
      gem.rotation.y = time * 1.7;
      gem.position.y = 4 + 0.5 * Math.sin(time * 2);
      column.material.opacity = 0.23 + 0.09 * Math.sin(time * 3);
    };
    scene.add(root);
    arena.environmentObjects.push(root);
  }
  for (const item of state.supplies || []) {
    const marker = new THREE.Group();
    const med = item.kind === 'bacta';
    marker.position.copy(sectionCenter(item.section));
    marker.position.x += med ? -2 : 2;
    const glow = new THREE.MeshBasicMaterial({ color: med ? '#6effcd' : '#ffbf54' });
    mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.14, 16), glow, marker, 0, 0.1, 0);
    if (med) {
      mesh(new THREE.BoxGeometry(1.8, 1.4, 1), material('#1e4951'), marker, 0, 0.9, 0);
      for (const side of [-0.52, 0.52]) {
        mesh(new THREE.BoxGeometry(1, 0.28, 0.08), glow, marker, 0, 0.9, side);
        mesh(new THREE.BoxGeometry(0.28, 1, 0.08), glow, marker, 0, 0.9, side);
      }
    } else
      for (const x of [-1, 0, 1]) {
        mesh(
          new THREE.CylinderGeometry(0.26, 0.21, 1.45, 6),
          material('#a78252'),
          marker,
          x,
          0.9,
          0
        );
        mesh(new THREE.BoxGeometry(0.52, 0.42, 0.68), glow, marker, x, 1.8, 0);
      }
    scene.add(marker);
    arena.environmentObjects.push(marker);
  }
  for (const event of state.environmentEvents || []) {
    if (event.expiresAtRound >= state.round) addEnvironmentVisual(event);
  }
  renderArenaMap();
}

function safeSectionPoint(tribute) {
  const dangerousSections = new Set(
    (state.environmentEvents || [])
      .filter((event) => event.expiresAtRound >= state.round)
      .flatMap((event) => event.sections)
  );
  const candidates = Array.from({ length: 9 }, (_, index) => index + 1)
    .filter((section) => !dangerousSections.has(section))
    .map((section) => ({ section, point: sectionCenter(section) }))
    .sort(
      (first, second) =>
        first.point.distanceTo(new THREE.Vector3(tribute.x, 0, tribute.z)) -
        second.point.distanceTo(new THREE.Vector3(tribute.x, 0, tribute.z))
    );
  return candidates[0]?.point || new THREE.Vector3(0, 0, 0);
}

async function evacuateTributes(slots, reason, damageDetails = '') {
  const evacuees = [...new Set(slots)].map(tributeBySlot).filter((tribute) => tribute?.alive);
  if (!evacuees.length) {
    if (damageDetails)
      addDispatch({ kind: 'environment', text: damageDetails, participants: slots });
    return;
  }
  const focus = new THREE.Vector3();
  for (const tribute of evacuees) {
    const escape = localStep(state, tribute, safeSectionPoint(tribute));
    const destination = new THREE.Vector3(escape.x, 0, escape.z);
    const bearing = tribute.slot * 2.4;
    destination.x += Math.cos(bearing) * 3;
    destination.z += Math.sin(bearing) * 3;
    destination.clampLength(0, arena.radius - 3);
    setPath(tribute, destination);
    focus.add(tribute.actor.root.position);
  }
  cinematicFocus.copy(focus.divideScalar(evacuees.length));
  showCaption(`${reason} · evacuating affected sections`);
  await waitForMovement();
  for (const tribute of evacuees) {
    tribute.x = tribute.actor.root.position.x;
    tribute.z = tribute.actor.root.position.z;
    tribute.status = danger(state, tribute) ? 'Still exposed · seeking shelter' : 'Reached safety';
  }
  const event = {
    id: state.events.length + 1,
    kind: 'evacuation',
    participants: evacuees.map((tribute) => tribute.slot),
    text: `${evacuees.map((tribute) => tribute.displayName).join(', ')} ${evacuees.length === 1 ? 'flees' : 'flee'} ${reason}.`,
    details: damageDetails,
  };
  state.events.push(event);
  addDispatch(event);
  updateStatus();
}

const eventNames = {
  acid: 'Acid rain',
  beasts: 'Wild animals',
  gas: 'Poison gas',
  meteor: 'Meteor strike',
  raiders: 'Tusken raiders',
  fire: 'Arena fire',
};

async function triggerEnvironment(kind, sections) {
  if (!state || activeAction || state.finished) return;
  const resolvedKind =
    kind === 'random'
      ? Object.keys(eventNames)[Math.floor(random() * Object.keys(eventNames).length)]
      : kind;
  const beacon = beaconRewards[resolvedKind];
  if (beacon && sections.length !== 1) {
    $('environment-status').textContent = 'Select exactly one section for a beacon.';
    return;
  }
  const label = beacon?.title || eventNames[resolvedKind] || supplyNames[resolvedKind];
  if (!label || !sections.length) return;
  selectedMapSections.clear();
  closeArenaMap(false);
  $('event-panel').hidden = false;
  $('event-log-panel').hidden = !dispatchesVisible;
  const sectionList = `section${sections.length > 1 ? 's' : ''} ${sections.join(', ')}`;
  if (beacon) {
    const text = 'Deploy ' + label + ' in ' + sectionList;
    await runCommand({ text, actions: [beaconOrder(resolvedKind, sections[0], text)] });
    return;
  }
  const source = supplyNames[resolvedKind]
    ? label + ' dropped in ' + sectionList + '.'
    : kind === 'random'
      ? `A random arena event brings ${label.toLowerCase()} to ${sectionList}.`
      : resolvedKind === 'raiders'
        ? `Tusken raiders invade ${sectionList}.`
        : `${label} hits ${sectionList}.`;
  const affected = participants
    .filter(
      (tribute) =>
        tribute.alive && sections.includes(hungerGamesSectionForPosition(tribute.x, tribute.z))
    )
    .map((tribute) => tribute.slot);
  await runCommand({
    kind: 'command',
    text: source,
    actions: [
      {
        kind: supplyNames[resolvedKind] ? 'supply' : 'environment',
        supply: resolvedKind,
        environmentKind: resolvedKind,
        sections: [...sections],
        participants: affected,
        source,
      },
    ],
  });
}

function animateMeteor(section) {
  const center = sectionCenter(section);
  const projectile = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 12, 10),
    new THREE.MeshStandardMaterial({
      color: '#ff7a2c',
      emissive: '#ff4a14',
      emissiveIntensity: 2,
      roughness: 0.6,
    })
  );
  projectile.position.set(center.x + 12, 34, center.z - 10);
  scene.add(projectile);
  const started = performance.now();
  return new Promise((resolve) => {
    const fall = (now) => {
      const progress = Math.min(1, (now - started) / 750);
      projectile.position.set(
        center.x + 12 * (1 - progress),
        34 * (1 - progress) + 0.8,
        center.z - 10 * (1 - progress)
      );
      if (progress < 1) {
        requestAnimationFrame(fall);
        return;
      }
      scene.remove(projectile);
      projectile.geometry.dispose();
      projectile.material.dispose();
      resolve();
    };
    requestAnimationFrame(fall);
  });
}

function setUiVisible(visible) {
  uiRevealed = visible;
  document.body.classList.toggle('action-playing', !visible);
  $('ui-toggle').hidden = visible || autoPlayActive;
}

function showCaption(text) {
  $('action-caption').textContent = text;
}

function nearestPath(start, goal) {
  const step = arena.gridStep;
  const limit = arena.gridLimit;
  const toGrid = (value) => Math.max(-limit, Math.min(limit, Math.round(value / step)));
  const source = [toGrid(start.x), toGrid(start.z)];
  const destination = [toGrid(goal.x), toGrid(goal.z)];
  const key = (x, z) => `${x},${z}`;
  const avoidThreats =
    state?.environmentEvents?.length && !danger(state, start) && !danger(state, goal);
  const blocked = (x, z) => {
    const px = x * step;
    const pz = z * step;
    return (
      (avoidThreats && danger(state, { x: px, z: pz })) ||
      px * px + pz * pz > (arena.radius - 2) ** 2 ||
      arena.trees.some((tree) => Math.hypot(tree.x - px, tree.z - pz) < tree.radius + 1)
    );
  };
  const sourceKey = key(...source);
  const destinationKey = key(...destination);
  const frontier = [source];
  const previousCell = new Map([[sourceKey, null]]);
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  let cursor = 0;
  while (cursor < frontier.length && !previousCell.has(destinationKey)) {
    const [x, z] = frontier[cursor++];
    for (const [dx, dz] of directions) {
      const next = [x + dx, z + dz];
      const nextKey = key(...next);
      if (
        Math.abs(next[0]) > limit ||
        Math.abs(next[1]) > limit ||
        previousCell.has(nextKey) ||
        (blocked(...next) && nextKey !== destinationKey)
      )
        continue;
      previousCell.set(nextKey, key(x, z));
      frontier.push(next);
    }
  }
  if (!previousCell.has(destinationKey)) return [new THREE.Vector3(goal.x, 0, goal.z)];
  const path = [];
  let current = destinationKey;
  while (current && current !== sourceKey) {
    const [x, z] = current.split(',').map(Number);
    path.push(new THREE.Vector3(x * step, 0, z * step));
    current = previousCell.get(current);
  }
  path.reverse();
  path.push(new THREE.Vector3(goal.x, 0, goal.z));
  if (
    !avoidThreats &&
    path.length > 5 &&
    !arena.trees.some((tree) => Math.hypot(tree.x, tree.z) < 36)
  )
    return [
      path[Math.floor(path.length / 3)],
      path[Math.floor((path.length * 2) / 3)],
      path.at(-1),
    ];
  return path.length ? path : [new THREE.Vector3(goal.x, 0, goal.z)];
}

function setPath(tribute, point) {
  tribute.path = nearestPath(tribute.actor.root.position, point);
  tribute.pathIndex = 0;
  tribute.target.copy(point);
  tribute.status = 'Moving through the arena';
}

function distanceBetweenActors(first, second) {
  return first.actor.root.position.distanceTo(second.actor.root.position);
}

function moveTribute(dt) {
  let anyMoving = false;
  for (const tribute of participants) {
    if (!tribute.alive || tribute.pathIndex >= tribute.path.length) continue;
    anyMoving = true;
    const waypoint = tribute.path[tribute.pathIndex];
    const delta = waypoint.clone().sub(tribute.actor.root.position);
    delta.y = 0;
    const distance = delta.length();
    if (distance < 0.4) {
      tribute.pathIndex++;
      continue;
    }
    delta.normalize();
    tribute.actor.root.position.addScaledVector(
      delta,
      Math.min(distance, playbackSpeed() * 5.2 * (tribute.movementMultiplier || 1) * dt)
    );
    tribute.x = tribute.actor.root.position.x;
    tribute.z = tribute.actor.root.position.z;
    tribute.actor.root.rotation.y = Math.atan2(-delta.x, -delta.z);
  }
  return anyMoving;
}

function waitForMovement() {
  return new Promise((resolve) => {
    let finished = false;
    const finish = (snapToEnd = false) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      if (snapToEnd) {
        for (const tribute of participants) {
          if (!tribute.alive || tribute.pathIndex >= tribute.path.length) continue;
          tribute.actor.root.position.copy(tribute.path.at(-1));
          tribute.x = tribute.actor.root.position.x;
          tribute.z = tribute.actor.root.position.z;
          tribute.pathIndex = tribute.path.length;
        }
      }
      resolve();
    };
    const timeout = setTimeout(() => finish(true), 9000 / playbackSpeed());
    const check = () => {
      if (finished) return;
      if (
        !participants.some((tribute) => tribute.alive && tribute.pathIndex < tribute.path.length)
      ) {
        finish();
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}

function stageDuel(first, second) {
  const midpoint = first.actor.root.position
    .clone()
    .add(second.actor.root.position)
    .multiplyScalar(0.5);
  const direction = second.actor.root.position.clone().sub(first.actor.root.position).normalize();
  if (!direction.lengthSq()) direction.set(1, 0, 0);
  const separation = isRanged(first) && isRanged(second) ? 4 : 1.45;
  const leftPosition = midpoint.clone().addScaledVector(direction, -separation);
  const rightPosition = midpoint.clone().addScaledVector(direction, separation);
  setPath(first, leftPosition);
  setPath(second, rightPosition);
  return midpoint;
}

function chooseFighterWinner(action) {
  const result = resolveHungerGamesDuel(state, action, { random });
  return result;
}

function updateCombatPose(duelists, attacker, defending) {
  for (const tribute of duelists) {
    const target = tribute === attacker ? defending : attacker;
    const direction = target.actor.root.position.clone().sub(tribute.actor.root.position);
    direction.y = 0;
    if (direction.lengthSq())
      tribute.actor.root.rotation.y = Math.atan2(-direction.x, -direction.z);
    tribute.attackPose = tribute === attacker ? 0.9 : 0;
    tribute.guardPose = tribute === defending;
  }
}

function isRanged(tribute) {
  return hungerGamesCategoryMatches(heroes[tribute.heroId], 'blasters');
}

function showDuelHealth(duelists) {
  const display = $('duel-health');
  const cards = duelists.map((tribute) => {
    const card = document.createElement('label');
    const bar = document.createElement('progress');
    bar.id = 'duel-hp-' + tribute.slot;
    bar.max = tribute.maxHp;
    bar.value = tribute.hp;
    card.append(tribute.displayName, bar);
    return card;
  });
  display.replaceChildren(...cards);
  display.hidden = false;
}

function hitPulse(attacker, target, amount) {
  const health = $('duel-hp-' + target.slot);
  if (health && !$('duel-health').hidden) health.value = Math.max(0, health.value - amount);
  const contact = target.actor.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
  const flash = mesh(
    new THREE.OctahedronGeometry(0.22),
    new THREE.MeshBasicMaterial({ color: '#fff2b3' }),
    scene,
    contact.x,
    contact.y,
    contact.z
  );
  const label = document.createElement('span');
  label.className = 'damage-pop';
  label.textContent = amount ? '−' + amount : 'Block';
  const screen = contact.project(camera);
  label.style.left = (screen.x + 1) * 50 + '%';
  label.style.top = (1 - screen.y) * 50 + '%';
  $('damage-layer').append(label);
  setTimeout(() => {
    scene.remove(flash);
    flash.geometry.dispose();
    flash.material.dispose();
  }, 110);
  setTimeout(() => label.remove(), 430);
}

async function exchangeBlows(attacker, target, amount) {
  const source = attacker.actor.root.position;
  const victim = target.actor.root.position;
  const start = source.clone(),
    end = victim.clone();
  const direction = end.clone().sub(start);
  const distance = direction.length();
  direction.normalize();
  const ranged = isRanged(attacker);
  const travel = ranged ? 0 : Math.max(0, distance - 1.6);
  duelTargets = [source, victim];
  const style = personality(attacker);
  const duration =
    ((ranged ? 480 : style === 'hunter' ? 790 : style === 'guardian' ? 570 : 640) + travel * 75) /
    playbackSpeed();
  const lateral = new THREE.Vector3(-direction.z, 0, direction.x);
  const sidestep = ranged ? 0.45 : style === 'guardian' ? 0.8 : style === 'hunter' ? 0.18 : 0.52;
  if (cameraSelect.value === 'cinematic') {
    cinematicFocus.lerpVectors(start, end, 0.5);
    // Keep the camera on the same side when a defender counters.
    const sideView = Math.atan2(-direction.z, direction.x);
    cameraYaw = Math.cos(sideView - cameraYaw) < 0 ? sideView + Math.PI : sideView;
    cameraPitch = 0.26;
    cameraDistance = Math.max(6.8, distance * 1.45);
  }
  const bolt = ranged
    ? mesh(
        new THREE.SphereGeometry(0.09, 6, 4),
        new THREE.MeshBasicMaterial({ color: '#ff643b' }),
        scene
      )
    : null;
  if (bolt) bolt.visible = false;
  updateCombatPose([attacker, target], attacker, target);
  const startingYaw = attacker.actor.root.rotation.y;
  const begin = performance.now();
  let hit = false;
  await new Promise((resolve) => {
    function step(now) {
      const progress = Math.min(1, Math.max(0, (now - begin) / duration));
      const stride = Math.sin(Math.PI * progress);
      attacker.attackPose = progress;
      attacker.actor.root.rotation.y =
        startingYaw + (ranged ? 0 : 0.43 * Math.sin(progress * 2 * Math.PI));
      target.actor.root.rotation.x =
        amount && progress > 0.5 ? -0.17 * Math.sin((progress - 0.5) * 2 * Math.PI) : 0;
      source
        .copy(start)
        .addScaledVector(direction, travel * stride)
        .addScaledVector(lateral, sidestep * Math.sin(progress * Math.PI * 2));
      if (bolt) {
        bolt.visible = progress < 0.5;
        bolt.position.lerpVectors(start, end, progress * 2);
        bolt.position.y += 1.2;
      }
      if (progress >= 0.5) {
        if (!hit) hitPulse(attacker, target, amount);
        hit = true;
        victim
          .copy(end)
          .addScaledVector(direction, 0.35 * Math.sin((progress - 0.5) * Math.PI * 2));
      }
      if (progress < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
  source.copy(start);
  victim.copy(end);
  attacker.actor.root.rotation.y = startingYaw;
  target.actor.root.rotation.x = 0;
  attacker.attackPose = 0;
  target.guardPose = false;
  if (bolt) {
    scene.remove(bolt);
    bolt.geometry.dispose();
    bolt.material.dispose();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms / playbackSpeed()));
}

async function playDuel(action) {
  const first = tributeBySlot(action.participants[0]);
  const second = tributeBySlot(action.participants[1]);
  if (!first?.alive || !second?.alive) return;
  const midpoint = stageDuel(first, second);
  cinematicFocus.copy(midpoint);
  cameraDistance = 21;
  showCaption(`${first.displayName} vs ${second.displayName} · closing in`);
  await waitForMovement();
  const result = chooseFighterWinner(action);
  const { winner, inflictedDamage } = result;
  const target = inflictedDamage.tribute;
  const attacker = target === first ? second : first;
  const damage = Math.min(target.hp, inflictedDamage.amount);
  const counter = target === winner ? 0 : Math.min(winner.hp - 1, result.winnerDamage);
  showDuelHealth([first, second]);
  showCaption('');
  await exchangeBlows(attacker, target, Math.floor(damage / 2));
  await exchangeBlows(target, attacker, counter);
  await exchangeBlows(attacker, target, Math.ceil(damage / 2));
  first.attackPose = second.attackPose = 0;
  first.guardPose = second.guardPose = false;
  finishHungerGamesDuel(state, action, result);
  const event = state.events.at(-1);
  event.details += ` Condition after battle: ${first.displayName} ${first.alive ? `${first.hp}/${first.maxHp} HP` : 'eliminated'}; ${second.displayName} ${second.alive ? `${second.hp}/${second.maxHp} HP` : 'eliminated'}.`;
  addDispatch(event);
  $('battle-heading').textContent = state.finished
    ? `${state.winner?.displayName || result.winner.displayName} wins the arena.`
    : `${result.winner.displayName} wins the duel.`;
  updateStatus();
  await sleep(900);
  $('duel-health').hidden = true;
}

async function playSkirmish(action) {
  const duelists = action.participants.map(tributeBySlot).filter((tribute) => tribute?.alive);
  if (duelists.length < 3) return playDuel(action);
  const midpoint = duelists
    .reduce((point, tribute) => point.add(tribute.actor.root.position), new THREE.Vector3())
    .multiplyScalar(1 / duelists.length);
  const result = resolveHungerGamesSkirmish(state, action, { random });
  const sideIndices = new Map(
    (action.sides || []).flatMap((side, index) => side.map((slot) => [slot, index]))
  );
  duelists.forEach((tribute, index) => {
    const sideIndex = sideIndices.get(tribute.slot) ?? index % 2;
    const sideAngle = (sideIndex / Math.max(2, action.sides?.length || 2)) * Math.PI * 2;
    const memberOffset = index * 2.4;
    const position = midpoint
      .clone()
      .add(new THREE.Vector3(Math.cos(sideAngle) * 5, 0, Math.sin(sideAngle) * 5))
      .add(new THREE.Vector3(Math.cos(memberOffset) * 1.3, 0, Math.sin(memberOffset) * 1.3));
    setPath(tribute, position);
  });
  cinematicFocus.copy(midpoint);
  cameraDistance = 24;
  showCaption(`${duelists.length}-tribute fight · closing in`);
  await waitForMovement();
  for (const exchange of result.exchanges) {
    const attacker = tributeBySlot(exchange.attacker);
    const target = tributeBySlot(exchange.target);
    if (!attacker?.alive || !target?.alive || attacker === target) continue;
    showCaption(attacker.displayName + '  •  ' + target.displayName);
    await exchangeBlows(attacker, target, exchange.amount);
  }
  for (const tribute of duelists) {
    tribute.attackPose = 0;
    tribute.guardPose = false;
  }
  const event = finishHungerGamesSkirmish(state, action, result);
  addDispatch(event);
  $('battle-heading').textContent = state.finished
    ? `${state.winner?.displayName || result.winner.displayName} wins the arena.`
    : `${result.winner.displayName}'s side wins the fight.`;
  updateStatus();
  await sleep(900);
}

function planAllyMove(action) {
  const requested = action.participants.map(tributeBySlot).filter((tribute) => tribute?.alive);
  const existingIds = new Set(
    action.groupAlliance ? [] : requested.map((tribute) => tribute.alliance).filter(Boolean)
  );
  if (action.kind === 'allianceJoin' && !existingIds.size && requested.length) {
    const groups = new Map();
    for (const tribute of participants) {
      if (!tribute.alive || !tribute.alliance) continue;
      if (!groups.has(tribute.alliance)) groups.set(tribute.alliance, []);
      groups.get(tribute.alliance).push(tribute);
    }
    const nearest = [...groups.entries()]
      .map(([id, members]) => ({
        id,
        distance: Math.min(...members.map((member) => distanceBetweenActors(requested[0], member))),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
    if (nearest) existingIds.add(nearest.id);
  }
  let members = participants.filter(
    (tribute) => tribute.alive && tribute.alliance && existingIds.has(tribute.alliance)
  );
  members = [
    ...new Map([...members, ...requested].map((tribute) => [tribute.slot, tribute])).values(),
  ];
  if (action.kind === 'allianceJoin' && !existingIds.size)
    throw new Error(
      'There is no existing alliance to join. Name at least two characters to form one.'
    );
  if (members.length < 2)
    throw new Error('Name at least two living characters to form an alliance.');
  const allianceId =
    existingIds.size === 1 ? [...existingIds][0] : `alliance-${state.round + 1}-${members[0].slot}`;
  for (const a of members)
    for (const b of members) {
      if (a !== b && (!a.alliance || a.alliance !== b.alliance))
        remember(a, b, state.round + 1, 12, 'Joined my alliance');
    }
  for (const tribute of members) tribute.alliance = allianceId;
  const gathering = action.local ? requested : members;
  const midpoint = gathering
    .reduce((point, tribute) => point.add(tribute.actor.root.position), new THREE.Vector3())
    .multiplyScalar(1 / gathering.length);
  const radius = Math.max(1.7, Math.min(3.2, members.length * 0.45));
  gathering.forEach((tribute, index) => {
    const angle = (index / gathering.length) * Math.PI * 2;
    const point = midpoint
      .clone()
      .add(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    if (!action.local || safeRoute(state, tribute, point)) setPath(tribute, point);
    tribute.status = 'Teamed up';
  });
  cinematicFocus.copy(midpoint);
  showCaption(`${members.map((tribute) => tribute.displayName).join(', ')} form an alliance`);
  return members;
}

function showMatchReport() {
  const ordered = [...participants].sort(
    (a, b) =>
      Number(b.alive) - Number(a.alive) ||
      (b.fallenAt || 0) - (a.fallenAt || 0) ||
      b.eliminations - a.eliminations
  );
  $('match-report').open = false;
  $('victory-panel').scrollTop = 0;
  $('standings').replaceChildren(
    ...ordered.map((t) => {
      const row = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = t.displayName;
      const outcome = document.createElement('small');
      const killer = tributeBySlot(t.eliminatedBy);
      const cause = killer ? 'Defeated by ' + killer.displayName : t.status;
      outcome.textContent = t.alive
        ? 'Victor · ' + t.hp + ' HP'
        : (t.fallenAt ? 'Stage ' + t.fallenAt + ' · ' : '') + cause;
      const record = document.createElement('span');
      record.textContent =
        t.eliminations +
        ' KO' +
        (participants.some((tribute) => tribute.captures)
          ? ' · ' + (t.captures || 0) + (t.captures === 1 ? ' beacon' : ' beacons')
          : '');
      outcome.textContent += ' · ' + objective(t);
      row.append(makePortrait(t.heroId), title, outcome, record);
      return row;
    })
  );
  $('match-timeline').scrollTop = 0;
  $('match-timeline').replaceChildren(
    ...state.events.map((event) => {
      const line = document.createElement('p');
      line.textContent =
        (event.stage != null ? 'Stage ' + event.stage + ' · ' : '') +
        [event.text, event.details].filter(Boolean).join(' ');
      if (event.report) return detailBlock(line.textContent, event.report);
      return line;
    })
  );
}

function clearPodium() {
  if (!victoryDance) return;
  for (const object of victoryDance.meshes) {
    scene.remove(object);
    object.geometry.dispose();
    object.material.dispose();
  }
  victoryDance = null;
}

function rematch() {
  if (activeAction) return;
  const fresh = createHungerGames(heroRoster, {
    count: participants.length,
    picks: participants.map((t) => t.heroId),
    eraChoices: participants.map((t) => t.era),
  });
  prepareMatch(fresh, state.rules);
  actionGeneration++;
  clearPodium();
  undoStack.length = 0;
  selectedMapSections.clear();
  selectedStatusSlot = null;
  $('status-detail').textContent = 'Select a tribute to see their fight record.';
  $('event-input').value = '';
  $('ai-status').textContent = '';
  $('undo-event').disabled = true;
  dismissCommandPreview();
  restoreGameState({
    ...fresh,
    location: $('arena-location').value,
    improvise: $('improvise-mode').checked,
  });
  enterArenaMode();
  $('event-log-panel').hidden = !dispatchesVisible;
  checkpoint();
  $('battle-heading').textContent = 'Rematch · The tributes return to the arena.';
  cameraDistance = 56;
  cinematicFocus.set(0, 0, 0);
}
function showVictoryScreen() {
  showMatchReport();
  const season = $('season-record');
  season.hidden = true;
  try {
    const scores = seasonRecord(captureGameState());
    if (scores) {
      season.replaceChildren(...detailBlock('Season · ' + state.rules.season, scores).childNodes);
      season.hidden = false;
    }
  } catch {
    $('victory-copy').title = 'Season could not be saved.';
  }
  $('event-panel').hidden = true;
  $('event-log-panel').hidden = true;
  $('status-panel').hidden = true;
  $('pause-menu').hidden = true;
  $('arena-map-panel').hidden = true;
  $('pause-toggle').hidden = true;
  document.body.classList.remove('showing-status');
  $('victory-title').textContent = state.winner
    ? `${state.winner.displayName} wins the Hunger Games`
    : 'The arena ends without a victor';
  $('victory-copy').textContent = state.winner
    ? `${state.winner.displayName} survives ${state.round} stages with ${state.winner.hp} health remaining.`
    : 'No tributes remain alive.';
  $('victory-panel').hidden = false;
  $('continue-after-victory').hidden =
    !participants.some((tribute) => tribute.alive && tribute.heroId === 'talzin') ||
    !participants.some((tribute) => !tribute.alive);
  if (!state.winner) return;
  const victor = state.winner;
  const color = heroes[victor.heroId].color || '#e4bd77';
  const base = mesh(
    new THREE.BoxGeometry(7.5, 0.45, 4.6),
    material('#323a3e', { emissive: '#111820', emissiveIntensity: 0.25 }),
    scene,
    0,
    0.225,
    0
  );
  const step = mesh(
    new THREE.BoxGeometry(3.2, 0.75, 2.8),
    material('#75613f', { emissive: color, emissiveIntensity: 0.12 }),
    scene,
    0,
    0.825,
    0
  );
  const badge = mesh(
    new THREE.BoxGeometry(1.7, 0.14, 0.08),
    material(color, { emissive: color, emissiveIntensity: 0.9 }),
    scene,
    0,
    0.86,
    1.45
  );
  base.castShadow = step.castShadow = true;
  victor.actor.root.position.set(0, 1.2, 0);
  victor.actor.root.rotation.y = Math.PI;
  cinematicFocus.set(0, 0.8, 0);
  cameraDistance = 18;
  cameraPitch = 0.7;
  victoryDance = { tribute: victor, baseY: 1.2, baseYaw: Math.PI, meshes: [base, step, badge] };
}

function revealForAttack(action) {
  const sides =
    action.sides ||
    (action.caster && action.targets
      ? [[action.caster], action.targets]
      : action.participants.map((slot) => [slot]));
  const initiator = tributeBySlot(action.participants[0]);
  for (const [sideIndex, side] of sides.entries()) {
    for (const slot of side) {
      const target = tributeBySlot(slot);
      if (!target?.alive || !target.hidden) continue;
      const attackers = sides
        .filter((_, index) => index !== sideIndex)
        .flat()
        .map(tributeBySlot)
        .filter((tribute) => tribute?.alive);
      if (target.slot !== initiator?.slot && !attackers.some((attacker) => attacker.force)) {
        throw new Error(
          `${target.displayName} is hidden. A Force user must reveal them before attacking.`
        );
      }
      target.hidden = false;
      target.status = 'Revealed by the Force';
    }
  }
}

async function playAbility(action) {
  const caster = tributeBySlot(action.caster);
  if (!caster?.alive) return;
  const targets = (action.targets || []).map(tributeBySlot).filter(Boolean);
  if (caster.hidden) caster.hidden = false;

  if (action.kind === 'forceSpeed') {
    const direction = caster.actor.root.position.clone().setY(0);
    if (direction.lengthSq() < 0.01) direction.set(Math.cos(caster.slot), 0, Math.sin(caster.slot));
    direction.normalize();
    const step = localStep(state, caster, { x: 0, z: 0 }, true);
    setPath(
      caster,
      action.local
        ? new THREE.Vector3(step.x, 0, step.z)
        : direction.multiplyScalar(arena.radius - 6)
    );
    const previousMultiplier = caster.movementMultiplier || 1;
    caster.movementMultiplier = 2.6;
    cinematicFocus.copy(caster.actor.root.position);
    showCaption(`${caster.displayName} bursts away with Force speed`);
    await waitForMovement();
    caster.movementMultiplier = previousMultiplier;
    caster.x = caster.actor.root.position.x;
    caster.z = caster.actor.root.position.z;
    const event = applyHungerGamesAbility(state, action);
    addDispatch(event);
    updateStatus();
    return;
  }

  if (action.kind === 'forcePush') {
    for (const target of targets) {
      if (!target.alive) continue;
      const direction = target.actor.root.position.clone().sub(caster.actor.root.position);
      direction.y = 0;
      if (direction.lengthSq() < 0.01) direction.set(1, 0, 0);
      direction.normalize();
      const destination = target.actor.root.position.clone().add(direction.multiplyScalar(9));
      destination.clampLength(0, arena.radius - 5);
      setPath(target, destination);
    }
    cinematicFocus.copy(caster.actor.root.position);
    showCaption(`${caster.displayName} unleashes a Force push`);
    await waitForMovement();
    for (const target of targets) {
      target.x = target.actor.root.position.x;
      target.z = target.actor.root.position.z;
    }
  } else if (['forceLightning', 'forceChoke'].includes(action.kind)) {
    cinematicFocus.copy(caster.actor.root.position);
    cameraDistance = 20;
    for (const [index, target] of targets.entries()) {
      if (!target.alive) continue;
      updateCombatPose([caster, target], caster, target);
      showCaption(
        action.kind === 'forceLightning'
          ? `${caster.displayName} hurls Force lightning at ${target.displayName}`
          : `${caster.displayName} lifts ${target.displayName} in a Force choke`
      );
      hitPulse(
        caster,
        target,
        Math.round(target.maxHp * (action.kind === 'forceLightning' ? 0.22 : 0.26)),
        index
      );
      await sleep(600);
    }
    caster.attackPose = 0;
  } else if (action.kind === 'revive') {
    showCaption(`${caster.displayName} calls a fallen tribute back to life`);
    await sleep(700);
  } else if (action.kind === 'stealth') {
    showCaption(`${caster.displayName} vanishes from sight`);
    await sleep(500);
  } else if (action.kind === 'heal') {
    showCaption(`${caster.displayName} uses the Force to heal`);
    await sleep(500);
  }

  const event = applyHungerGamesAbility(state, action);
  addDispatch(event);
  if (action.kind === 'revive') {
    $('victory-panel').hidden = true;
    $('event-panel').hidden = false;
    $('event-log-panel').hidden = false;
    clearPodium();
    $('battle-heading').textContent = 'A fallen tribute has returned. The arena resumes.';
  }
  updateStatus();
}

function showStatusPanel(visible) {
  if (visible) {
    $('arena-map-panel').hidden = true;
    $('pause-menu').hidden = true;
    $('pause-toggle').setAttribute('aria-expanded', 'false');
  }
  $('status-panel').hidden = !visible;
  $('event-panel').hidden = visible;
  $('event-log-panel').hidden = visible || !dispatchesVisible;
  document.body.classList.toggle('showing-status', visible);
}

const savedGameKey = 'outer-rim-hunger-games-save-v1';

function captureGameState() {
  const tributes = participants.map(({ actor, target, path, pathIndex, ...tribute }) =>
    structuredClone(tribute)
  );
  return {
    version: 1,
    location: $('arena-location').value,
    rules: structuredClone(state.rules),
    survival: state.survival,
    follow: state.follow,
    credits: state.credits,
    matchId: state.matchId,
    orders: structuredClone(orders),
    tempo: $('tempo').value,
    recentSubjectSlots: [...recentSubjectSlots],
    tributes,
    events: structuredClone(state.events),
    beacon: structuredClone(state.beacon || null),
    supplies: structuredClone(state.supplies || []),
    improvise: $('improvise-mode').checked,
    environmentEvents: structuredClone(state.environmentEvents || []),
    round: state.round,
    finished: state.finished,
    winnerSlot: state.winner?.slot || null,
    lastBattle: structuredClone(state.lastBattle || null),
    lastCommandText,
  };
}

function attachRuntimeTribute(tribute, actor) {
  tribute.actor = actor;
  tribute.target = new THREE.Vector3(tribute.x, 0, tribute.z);
  tribute.path = [];
  tribute.pathIndex = 0;
  tribute.hidden = tribute.hidden || false;
  tribute.hiddenUntilRound = tribute.hiddenUntilRound || 0;
  tribute.movementMultiplier = tribute.movementMultiplier || 1;
  tribute.attackPose = 0;
  tribute.guardPose = false;
  actor.root.position.set(tribute.x, 0, tribute.z);
  actor.root.rotation.y = Math.atan2(-tribute.x, -tribute.z);
  actor.root.scale.setScalar(0.92);
  actor.root.visible = !tribute.hidden;
  return tribute;
}

function restoreGameState(snapshot) {
  recentSubjectSlots = snapshot.recentSubjectSlots || [];
  orders.splice(0, orders.length, ...structuredClone(snapshot.orders || []));
  renderQueue();
  $('tempo').value = snapshot.tempo || '1';
  const location = Object.hasOwn(landscapes, snapshot.location) ? snapshot.location : 'forest';
  if ($('arena-location').value !== location) {
    $('arena-location').value = location;
    buildTerrain(location);
  }
  for (const { actor } of draftActors.values()) scene.remove(actor.root);
  draftActors.clear();
  const oldActors = new Map(participants.map((tribute) => [tribute.slot, tribute.actor]));
  const tributes = structuredClone(snapshot.tributes);
  state = {
    tributes,
    rules: structuredClone(snapshot.rules),
    survival: snapshot.survival,
    follow: snapshot.follow,
    credits: snapshot.credits,
    matchId: snapshot.matchId,
    events: structuredClone(snapshot.events || []),
    beacon: structuredClone(snapshot.beacon || null),
    supplies: structuredClone(snapshot.supplies || []),
    environmentEvents: structuredClone(snapshot.environmentEvents || []),
    round: Number(snapshot.round) || 0,
    finished: snapshot.finished === true,
    winner: null,
    lastBattle: structuredClone(snapshot.lastBattle || null),
  };
  participants.splice(
    0,
    participants.length,
    ...tributes.map((tribute) =>
      attachRuntimeTribute(
        tribute,
        oldActors.get(tribute.slot) || createTributeActor(tribute.heroId)
      )
    )
  );
  state.winner = participants.find((tribute) => tribute.slot === snapshot.winnerSlot) || null;
  $('improvise-mode').checked = !!snapshot.improvise;
  lastCommandText = snapshot.lastCommandText || '';
  syncEnvironmentVisuals();
  $('event-panel').hidden = state.finished;
  $('event-log-panel').hidden = false;
  $('victory-panel').hidden = !state.finished;
  $('event-log').replaceChildren();
  for (const event of state.events.slice(-10)) addDispatch(event);
  updateStatus();
  $('battle-heading').textContent = state.finished
    ? state.winner?.displayName
      ? `${state.winner.displayName} claims victory.`
      : 'The arena ends without a victor.'
    : 'Saved arena restored. The tributes await your next command.';
  if (state.finished) showVictoryScreen();
}

function saveCurrentGame() {
  if (activeAction) {
    $('ai-status').textContent = 'Wait until the current action finishes before saving.';
    $('pause-menu-status').textContent = 'Wait until the current action finishes before saving.';
    return;
  }
  try {
    currentPlayerRegistry();
    localStorage.setItem(savedGameKey, JSON.stringify(captureGameState()));
    $('ai-status').textContent = 'Arena saved in this browser. You can resume it later.';
    $('pause-menu-status').textContent = 'Arena saved in this browser.';
    $('resume-game').hidden = false;
  } catch (error) {
    $('ai-status').textContent = `Could not save this arena: ${error.message}`;
    $('pause-menu-status').textContent = `Could not save this arena: ${error.message}`;
  }
}

function resumeSavedGame(recovery) {
  try {
    const saved = recovery?.tributes
      ? JSON.stringify(recovery)
      : localStorage.getItem(savedGameKey);
    if (!saved) throw new Error('There is no saved arena in this browser.');
    const snapshot = JSON.parse(saved);
    if (
      snapshot.version !== 1 ||
      !Array.isArray(snapshot.tributes) ||
      snapshot.tributes.length < 2 ||
      snapshot.tributes.some((tribute) => !heroes[tribute.heroId])
    ) {
      throw new Error('The saved arena is invalid or uses characters not in this version.');
    }
    restoreGameState(snapshot);
    timeline.length = 0;
    timeline.push(snapshot);
    $('setup').hidden = true;
    enterArenaMode();
    $('event-panel').hidden = false;
    $('event-log-panel').hidden = !dispatchesVisible;
    undoStack.length = 0;
    $('undo-event').disabled = true;
    $('event-input').focus();
  } catch (error) {
    $('setup-status').textContent = `Could not resume the saved arena: ${error.message}`;
  }
}

function undoLastEvent() {
  if (activeAction) return;
  if (!undoStack.length) {
    $('ai-status').textContent = 'There is no arena event to undo yet.';
    $('pause-menu-status').textContent = 'There is no arena event to undo yet.';
    return;
  }
  dismissCommandPreview();
  const commandToRepeat = lastCommandText;
  restoreGameState(undoStack.pop());
  while (timeline.length && timeline.at(-1).round > state.round) timeline.pop();
  if (!state.finished) togglePauseMenu(false);
  if (commandToRepeat) lastCommandText = commandToRepeat;
  $('undo-event').disabled = !undoStack.length;
  $('ai-status').textContent = 'The previous event was undone.';
  $('pause-menu-status').textContent = 'The previous event was undone.';
}

async function runCommand(command, { narrate = true } = {}) {
  const reviveOnly = command.actions?.length && command.actions.every((a) => a.kind === 'revive');
  if (activeAction || (state?.finished && !reviveOnly) || !command.actions?.length) return;
  const cost =
    autoPlayActive || state.credits == null
      ? 0
      : command.actions.reduce(
          (sum, a) =>
            sum +
            (['environment', 'supply', 'spawnBeacon'].includes(a.kind)
              ? (a.kind === 'environment' ? 10 : 20) * (a.sections?.length || 1)
              : 0),
          0
        );
  if (cost > state.credits) {
    $('ai-status').textContent = 'Insufficient sponsor credits.';
    return;
  }
  dismissCommandPreview();
  undoStack.push(captureGameState());
  if (cost) state.credits -= cost;
  if (undoStack.length > 10) undoStack.shift();
  lastCommandText = command.text;
  $('undo-event').disabled = false;
  activeAction = true;
  const latest = command.actions.findLast((a) => a.participants?.length);
  recentSubjectSlots = [...new Set(latest?.participants || [])];
  const generation = ++actionGeneration;
  cameraDistance = 25;
  $('status-toggle').disabled = true;
  setUiVisible(false);
  $('battle-heading').textContent = 'Resolving the next stage…';
  const allPairs = command.actions.length > 1;
  try {
    for (let index = 0; index < command.actions.length; index++) {
      const action = command.actions[index];
      if (state.finished && action.kind !== 'revive') break;
      applyTerrain(state, arena.trees);
      if (action.showdown)
        for (const slot of action.participants) tributeBySlot(slot).hidden = false;
      if (['fight', 'allianceFight'].includes(action.kind)) revealForAttack(action);
      if (['forcePush', 'forceLightning', 'forceChoke'].includes(action.kind)) {
        revealForAttack(action);
      }
      if (action.kind !== 'stealth') {
        for (const slot of action.participants || []) {
          const tribute = tributeBySlot(slot);
          if (tribute?.hidden && tribute.slot === action.caster) tribute.hidden = false;
        }
      }
      if (['fight', 'allianceFight'].includes(action.kind))
        expandHungerGamesAllianceSides(state, action);
      const rescue = intervene(state, action, random);
      if (rescue) {
        addDispatch(rescue);
        showCaption(rescue.text);
        await sleep(1100);
      }
      if (allPairs)
        showCaption(`STAGE ${index + 1} OF ${command.actions.length} · ${action.source}`);
      if (action.kind === 'assist') {
        const [actor, other] = action.participants.map(tributeBySlot);
        const result = assist(state, actor, other);
        cinematicFocus.copy(other.actor.root.position);
        const point = actor.actor.root.position
          .clone()
          .sub(other.actor.root.position)
          .normalize()
          .multiplyScalar(1.7)
          .add(other.actor.root.position);
        setPath(actor, point);
        showCaption(result.text);
        await waitForMovement();
        addDispatch(result);
        await sleep(600);
      } else if (action.kind === 'betrayal') {
        const [traitor, ally] = action.participants.map(tributeBySlot);
        if (
          !traitor?.alive ||
          !ally?.alive ||
          !traitor.alliance ||
          traitor.alliance !== ally.alliance
        )
          throw new Error('These tributes are no longer allies.');
        const formerTeam = traitor.alliance;
        for (const member of participants.filter(
          (t) => t.alive && t !== traitor && t.alliance === formerTeam
        ))
          remember(member, traitor, state.round + 1, -95, 'Betrayed our alliance');
        remember(traitor, ally, state.round + 1, -45, 'I broke our alliance');
        traitor.alliance = null;
        ally.betrayedBy ||= [];
        if (!ally.betrayedBy.includes(traitor.slot)) ally.betrayedBy.push(traitor.slot);
        if (participants.filter((t) => t.alive && t.alliance === formerTeam).length === 1)
          ally.alliance = null;
        addDispatch({
          stage: state.round + 1,
          kind: 'betrayal',
          text: action.source,
          participants: action.participants,
        });
        showCaption(action.source);
        await sleep(850);
        await playDuel(action);
      } else if (action.kind === 'fight') {
        if (action.participants.length > 2 || action.sides?.some((side) => side.length > 1))
          await playSkirmish(action);
        else await playDuel(action);
      } else if (action.kind === 'chase') {
        const [pursuer, runner] = action.participants.map(tributeBySlot);
        if (!pursuer?.alive || !runner?.alive) continue;
        const distance = distanceBetweenActors(pursuer, runner);
        const pursuitPower = pursuer.power * (0.6 + (pursuer.hp / pursuer.maxHp) * 0.4);
        const escapePower = runner.power * (0.6 + (runner.hp / runner.maxHp) * 0.4);
        if (pursuitPower >= escapePower * (1.05 + distance / 200)) {
          const chaseFight = {
            kind: 'fight',
            local: action.local,
            participants: [pursuer.slot, runner.slot],
            sides: [[pursuer.slot], [runner.slot]],
            forcedWinner: null,
            forcedElimination: false,
            source: action.source,
          };
          expandHungerGamesAllianceSides(state, chaseFight);
          await playSkirmish(chaseFight);
        } else {
          const direction = runner.actor.root.position.clone().setY(0).normalize();
          const away = localStep(state, runner, pursuer, true);
          setPath(
            runner,
            action.local
              ? new THREE.Vector3(away.x, 0, away.z)
              : direction.multiplyScalar(arena.radius - 6)
          );
          cinematicFocus.copy(runner.actor.root.position);
          showCaption(`${runner.displayName} gets away from ${pursuer.displayName}`);
          await waitForMovement();
          state.round++;
          remember(runner, pursuer, state.round, -25, 'Hunted me down');
          remember(pursuer, runner, state.round, -9, 'Escaped my pursuit');
          addDispatch({
            kind: 'escape',
            participants: [pursuer.slot, runner.slot],
            text: `${runner.displayName} breaks away from the pursuit.`,
          });
        }
      } else if (action.kind === 'allianceFight') {
        const members = planAllyMove({
          kind: 'alliance',
          participants: action.sides[0],
        });
        await waitForMovement();
        if (members?.length) {
          for (const tribute of members) tribute.status = 'Defending their alliance';
          addDispatch({
            kind: 'alliance',
            participants: members.map((tribute) => tribute.slot),
            text: `${members.map((tribute) => tribute.displayName).join(', ')} unite to fight.`,
          });
        }
        action.kind = 'fight';
        expandHungerGamesAllianceSides(state, action);
        await playSkirmish(action);
      } else if (['proposal', 'alliance', 'allianceJoin'].includes(action.kind)) {
        const members = planAllyMove(action);
        await waitForMovement();
        if (members?.length) {
          for (const tribute of members) tribute.status = 'Temporary alliance';
          const event = {
            kind: 'alliance',
            participants: members.map((tribute) => tribute.slot),
            text: action.source,
            details: `${members.map((tribute) => tribute.displayName).join(', ')} are now allied.`,
          };
          state.round++;
          addDispatch(event);
        }
        await sleep(600);
      } else if (action.kind === 'healthOverride') {
        const restore = restoreHungerGamesHealth(state, action.participants);
        const names = restore.map((slot) => tributeBySlot(slot)?.displayName).filter(Boolean);
        state.round++;
        addDispatch({
          kind: 'health override',
          participants: restore,
          text: action.source,
          details: `${names.join(', ')} return to their health before the last fight.`,
        });
      } else if (action.kind === 'hazard') {
        const event = applyHungerGamesHazard(state, action);
        showCaption('ARENA HAZARD · the tributes scramble for cover');
        addDispatch(event);
        await sleep(650);
      } else if (action.kind === 'spawnBeacon') {
        const event = deployBeacon(state, action, random);
        syncEnvironmentVisuals();
        cinematicFocus.set(state.beacon.x, 0, state.beacon.z);
        showCaption(event.text);
        addDispatch(event);
        await sleep(1000);
      } else if (action.kind === 'advance') {
        const actor = tributeBySlot(action.participants[0]);
        if (!actor?.alive) continue;
        cinematicFocus.copy(actor.actor.root.position);
        if (action.beacon) actor.hidden = false;
        setPath(actor, new THREE.Vector3(action.destination.x, 0, action.destination.z));
        showCaption(action.source);
        await waitForMovement();
        state.round++;
        actor.status = 'Scouting section ' + sectionOf(actor);
        addDispatch({ kind: 'movement', text: action.source, participants: action.participants });
      } else if (action.kind === 'supply') {
        state.round++;
        for (const section of action.sections) {
          if (
            !state.supplies.some((item) => item.section === section && item.kind === action.supply)
          )
            state.supplies.push({ kind: action.supply, section });
        }
        syncEnvironmentVisuals();
        cinematicFocus.copy(sectionCenter(action.sections[0]));
        showCaption(action.source);
        addDispatch({ kind: 'supply', text: action.source, participants: [] });
        await sleep(600);
      } else if (action.kind === 'environment') {
        const result = triggerHungerGamesEnvironment(state, {
          kind: action.environmentKind,
          sections: action.sections,
          source: action.source,
        });
        syncEnvironmentVisuals();
        cinematicFocus.copy(sectionCenter(action.sections[0]));
        if (action.environmentKind === 'meteor') {
          for (const section of action.sections) {
            cinematicFocus.copy(sectionCenter(section));
            showCaption(`METEOR INBOUND · section ${section}`);
            await animateMeteor(section);
          }
        } else {
          showCaption(
            `${eventNames[action.environmentKind].toUpperCase()} · sections ${action.sections.join(', ')}`
          );
          await sleep(1250);
        }
        addDispatch(result.event);
        await evacuateTributes(result.flee, eventNames[action.environmentKind].toLowerCase());
      } else if (action.kind === 'move') {
        const requested = action.participants
          .map(tributeBySlot)
          .filter((tribute) => tribute?.alive);
        const allianceIds = new Set(
          action.group ? requested.map((tribute) => tribute.alliance).filter(Boolean) : []
        );
        const movers = action.group
          ? participants.filter(
              (tribute) =>
                tribute.alive &&
                (requested.some((entry) => entry.slot === tribute.slot) ||
                  (tribute.alliance && allianceIds.has(tribute.alliance)))
            )
          : requested;
        const destination = {
          center: [0, 0],
          north: [0, -30],
          south: [0, 30],
          east: [30, 0],
          west: [-30, 0],
        }[action.location];
        if (destination && movers.length) {
          movers.forEach((tribute, index) => {
            const offset = (index - (movers.length - 1) / 2) * 1.8;
            setPath(
              tribute,
              new THREE.Vector3(destination[0] + offset, 0, destination[1] + offset)
            );
          });
          cinematicFocus.set(destination[0], 0, destination[1]);
          showCaption(action.source);
          await waitForMovement();
          for (const tribute of movers) {
            tribute.x = tribute.actor.root.position.x;
            tribute.z = tribute.actor.root.position.z;
            tribute.status = `Moved to the ${action.location}`;
          }
          state.round++;
          addDispatch({
            kind: 'movement',
            participants: movers.map((tribute) => tribute.slot),
            text: action.source,
            details: `${movers.map((tribute) => tribute.displayName).join(', ')} reach the ${action.location}.`,
          });
        }
      } else if (action.kind === 'refusal') {
        state.round++;
        const event = {
          kind: 'refusal',
          participants: action.participants,
          text: action.source,
        };
        for (const tribute of action.participants.map(tributeBySlot).filter(Boolean))
          tribute.status = 'Alliance declined';
        addDispatch(event);
        showCaption(action.source);
        await sleep(650);
      } else if (action.kind === 'injure') {
        const tribute = tributeBySlot(action.participants[0]);
        if (tribute?.alive) {
          const damage = Math.max(1, Math.round(tribute.maxHp * 0.3));
          tribute.hp = Math.max(1, tribute.hp - damage);
          tribute.damageTaken += damage;
          tribute.injured = true;
          tribute.status = 'Wounded · recovering';
          state.round++;
          const event = {
            kind: 'injury',
            participants: [tribute.slot],
            text: `${tribute.displayName} is wounded.`,
          };
          addDispatch(event);
          updateStatus();
        }
      } else if (action.kind === 'eliminate') {
        const tribute = tributeBySlot(action.participants[0]);
        if (tribute?.alive) {
          tribute.alive = false;
          tribute.hp = 0;
          tribute.status = 'Eliminated';
          state.round++;
          addDispatch({
            kind: 'elimination',
            participants: [tribute.slot],
            text: `${tribute.displayName} is eliminated.`,
          });
          updateStatus();
        }
      } else if (action.kind === 'victory') {
        const victor = tributeBySlot(action.participants[0]);
        if (victor?.alive) {
          for (const tribute of participants) {
            if (tribute.slot === victor.slot || !tribute.alive) continue;
            tribute.alive = false;
            tribute.hp = 0;
            tribute.status = 'Eliminated';
          }
          state.finished = true;
          state.winner = victor;
          victor.status = 'Arena victor';
          state.round++;
          addDispatch({
            kind: 'victory',
            participants: [victor.slot],
            text: `${victor.displayName} wins the arena.`,
          });
          updateStatus();
        }
      } else if (action.kind === 'hide') {
        const requested = action.participants
          .map(tributeBySlot)
          .filter((tribute) => tribute?.alive);
        const allianceIds = new Set(
          action.group ? requested.map((tribute) => tribute.alliance).filter(Boolean) : []
        );
        const tributes = action.group
          ? participants.filter(
              (tribute) =>
                tribute.alive &&
                (requested.some((entry) => entry.slot === tribute.slot) ||
                  (tribute.alliance && allianceIds.has(tribute.alliance)))
            )
          : requested;
        for (const tribute of tributes) {
          const direction = tribute.actor.root.position.clone().setY(0).normalize();
          const point = direction.multiplyScalar(arena.radius - 6);
          setPath(tribute, point);
        }
        if (tributes.length) {
          cinematicFocus.copy(tributes[0].actor.root.position);
          showCaption(action.source);
          await waitForMovement();
          for (const tribute of tributes) {
            tribute.x = tribute.actor.root.position.x;
            tribute.z = tribute.actor.root.position.z;
          }
          for (const tribute of tributes) {
            const recovery = Math.min(20, tribute.maxHp - tribute.hp);
            tribute.hp += recovery;
            tribute.status = 'Hiding · recovering';
          }
          state.round++;
          addDispatch({
            kind: 'hide',
            participants: tributes.map((tribute) => tribute.slot),
            text: `${action.source} They reach the tree line and recover.`,
          });
        }
      } else if (
        [
          'forcePush',
          'forceSpeed',
          'forceLightning',
          'forceChoke',
          'stealth',
          'heal',
          'revive',
        ].includes(action.kind)
      ) {
        await playAbility(action);
      } else {
        const mentioned = action.participants.map(tributeBySlot).filter(Boolean);
        if (mentioned.length) {
          const focus = mentioned.reduce(
            (point, tribute) => point.add(tribute.actor.root.position),
            new THREE.Vector3()
          );
          cinematicFocus.copy(focus.divideScalar(mentioned.length));
        }
        state.round++;
        addDispatch({
          kind: 'narration',
          participants: action.participants,
          text: action.source,
        });
        showCaption(action.source);
        await sleep(800);
      }
      for (const tribute of participants) {
        if (tribute.hidden && tribute.hiddenUntilRound <= state.round) {
          tribute.hidden = false;
          tribute.status = 'Visible';
        }
      }
      duelTargets = null;
      const activeEnvironmentIds = (state.environmentEvents || [])
        .map((event) => event.id + event.sections.join())
        .join('|');
      const ongoingEffects = applyHungerGamesEnvironmentTick(state);
      if (ongoingEffects.length) {
        const affected = [...new Set(ongoingEffects.flatMap((effect) => effect.affectedSlots))];
        await evacuateTributes(
          affected,
          ongoingEffects.map((effect) => effect.event.label).join(' and '),
          ongoingEffects.map((effect) => effect.details).join('; ')
        );
      }
      if (
        activeEnvironmentIds !==
        (state.environmentEvents || []).map((event) => event.id + event.sections.join()).join('|')
      ) {
        syncEnvironmentVisuals();
      } else {
        renderArenaMap();
      }
      settleHungerGames(state);
      if (!state.finished) {
        applyTerrain(state, arena.trees);
        const finds = [...updateBeacons(state, random), ...collectSupplies(state)];
        for (const find of finds) addDispatch(find);
        if (finds.length) syncEnvironmentVisuals();
      }
      if (!state.finished && autoPlayActive) {
        const parallel = ambientAction(state, action.participants || [], random);
        if (parallel) addDispatch(parallel);
      }
      for (const event of survivalStep(state)) addDispatch(event);
      settleHungerGames(state);
      if (!state.finished) recoverHungerGamesBetweenEvents(state, action.participants);
      updateStatus();
      checkpoint();
    }
  } catch (error) {
    $('ai-status').textContent = error instanceof Error ? error.message : String(error);
  } finally {
    $('duel-health').hidden = true;
    activeAction = false;
    duelTargets = null;
    if (generation !== actionGeneration) return;
    if (cameraSelect.value === 'cinematic') {
      cameraDistance = 56;
      cameraPitch = 0.72;
      cinematicFocus.set(0, 0, 0);
    }
    setUiVisible(true);
    $('status-toggle').disabled = false;
    showCaption('');
    $('battle-heading').textContent = state.finished
      ? state.winner?.displayName
        ? `${state.winner.displayName} claims victory.`
        : 'The arena ends without a victor.'
      : command.text || 'The tributes await your next command.';
    if (state.finished) showVictoryScreen();
  }
  if (narrate) {
    const narration = await askGemini(command);
    if (narration && generation === actionGeneration)
      addDispatch({ kind: 'narration', text: narration });
  }
}

function chooseReferences({ prompt, token, index, count, excluded }) {
  const panel = $('clarify-tributes');
  const options = participants.filter((t) => t.alive && !excluded.includes(t.slot));
  if (options.length < count) return;
  const fields = Array.from({ length: count }, (_, i) => {
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Tribute ' + (i + 1) + ' for ' + token);
    select.add(new Option('Choose tribute ' + (i + 1), ''));
    for (const t of options) select.add(new Option(t.displayName, String(t.slot)));
    return select;
  });
  const apply = document.createElement('button');
  apply.type = 'button';
  apply.textContent = 'Review with names';
  apply.disabled = true;
  for (const field of fields)
    field.onchange = () => {
      const chosen = fields.map((f) => f.value);
      apply.disabled = chosen.includes('') || new Set(chosen).size !== count;
    };
  apply.onclick = () => {
    const names = fields.map((f) => tributeBySlot(Number(f.value)).displayName).join(' and ');
    $('event-input').value = prompt.slice(0, index) + names + prompt.slice(index + token.length);
    handleTypedEvent();
  };
  panel.replaceChildren(...fields, apply);
  panel.hidden = false;
  panel.scrollIntoView({ block: 'nearest' });
}

function showPromptError(error, text) {
  const message = error instanceof Error ? error.message : String(error);
  $('ai-status').textContent = message;
  if (error.reference) chooseReferences(error.reference);
  const suggestedName = message.match(/Did you mean (.+?)\?/i)?.[1];
  const uncertainToken = message.match(/[“"]([^”"]+)[”"]/i)?.[1];
  $('apply-correction').hidden = !(suggestedName && uncertainToken);
  $('apply-correction').dataset.prompt =
    suggestedName && uncertainToken
      ? text.replace(
          new RegExp(uncertainToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
          suggestedName
        )
      : '';
}

async function handleTypedEvent() {
  if (activeAction || $('play-event').disabled) return;
  $('apply-correction').hidden = true;
  dismissCommandPreview();
  let rawText = $('event-input').value.trim();
  if (/^(?:undo|undo that|undo the last event|revert|take that back)[.! ]*$/i.test(rawText)) {
    $('event-input').value = '';
    dismissCommandPreview();
    undoLastEvent();
    return;
  }
  if (/^(?:again|repeat|repeat that|do that again)[.! ]*$/i.test(rawText)) {
    if (!lastCommandText) {
      $('ai-status').textContent = 'There is no previous prompt to repeat.';
      return;
    }
    rawText = lastCommandText;
    $('event-input').value = rawText;
  }
  let text;
  try {
    text = normalizeHungerGamesInstruction(
      state,
      resolveArenaReferences(state, rawText, recentSubjectSlots, selectedStatusSlot)
    );
  } catch (error) {
    showPromptError(error, rawText);
    return;
  }
  if (!text) {
    $('ai-status').textContent = 'Describe what happens first.';
    return;
  }
  const question = text.toLowerCase();
  if (
    /^(?:who|what|which|how|status|health|statistics|stats|show|check)\b|\b(?:health|stats|status|statistics)\s*\?$/i.test(
      question
    )
  ) {
    const living = participants.filter((tribute) => tribute.alive);
    if (/\balliance|team|together\b/.test(question)) {
      const groups = new Map();
      for (const tribute of living) {
        if (!tribute.alliance) continue;
        if (!groups.has(tribute.alliance)) groups.set(tribute.alliance, []);
        groups.get(tribute.alliance).push(tribute.displayName);
      }
      $('ai-status').textContent = groups.size
        ? [...groups.values()].map((members) => members.join(', ')).join(' · ')
        : 'No living tributes are currently allied.';
      return;
    }
    if (/\balive|left|remaining\b/.test(question)) {
      $('ai-status').textContent = living.length
        ? `${living.length} alive: ${living.map((tribute) => tribute.displayName).join(', ')}.`
        : 'No living tributes remain.';
      return;
    }
    if (/\bhealth|status|statistics|stats\b/.test(question)) {
      showStatusPanel(true);
      $('ai-status').textContent = 'Tribute status and statistics are open.';
      return;
    }
  }
  let command = null;
  let localError = null;
  let interpretedPrompt = '';
  try {
    command = applyHungerGamesEvent(state, text);
  } catch (error) {
    if (error.reference) {
      showPromptError(error, rawText);
      return;
    }
    localError = error;
  }
  const needsInterpretation =
    !command || command.actions.every((action) => action.kind === 'narration');
  let interpreted = false;
  if (needsInterpretation && geminiConfigured) {
    $('play-event').disabled = true;
    $('ai-status').textContent = 'Interpreting your instruction…';
    const interpretation = await askGemini({ text }, 'interpret');
    $('play-event').disabled = false;
    if ($('event-input').value.trim() !== rawText || activeAction) return;
    if (interpretation?.startsWith('CLARIFY:')) {
      $('ai-status').textContent = interpretation.slice('CLARIFY:'.length).trim();
      return;
    }
    if (interpretation) {
      try {
        text = normalizeHungerGamesInstruction(
          state,
          resolveArenaReferences(state, interpretation, recentSubjectSlots, selectedStatusSlot)
        );
        command = applyHungerGamesEvent(state, text);
        interpreted = true;
        interpretedPrompt = text;
      } catch (error) {
        showPromptError(
          new Error(`I couldn't safely turn that into an arena action: ${error.message}`),
          rawText
        );
        return;
      }
    } else if (!command) {
      $('ai-status').textContent = localError?.message || 'The AI could not interpret that action.';
      return;
    }
  }
  if (!command) {
    showPromptError(
      localError || new Error('Describe an action involving a living tribute.'),
      rawText
    );
    return;
  }
  $('event-input').value = interpretedPrompt || text;
  showCommandPreview(command, $('event-input').value, interpreted, rawText);
}

function showCommandPreview(command, text, interpreted = false, original = text) {
  $('apply-correction').hidden = true;
  $('clarify-tributes').hidden = true;
  pendingCommand = { command, text };
  const actions = $('preview-actions');
  actions.replaceChildren(
    ...command.actions.map((action) => {
      const item = document.createElement('li');
      item.textContent = summarizeHungerGamesAction(state, action);
      return item;
    })
  );
  const unresolved = unresolvedHungerGamesClauses(state, text, command.actions);
  $('preview-unresolved').hidden = unresolved.length === 0;
  $('preview-unresolved').textContent = unresolved.length
    ? `Not understood: ${unresolved.join(' · ')}. Edit the prompt, or play only the understood actions.`
    : '';
  $('event-preview').hidden = false;
  $('confirm-event').textContent = unresolved.length
    ? 'Play understood actions'
    : 'Confirm and play';
  $('ai-status').textContent = interpreted
    ? `Normalized from: ${original}`
    : text !== original
      ? `Names or references resolved: ${text}`
      : 'Review the planned actions before they affect the arena.';
  $('play-event').textContent = 'Update preview';
  $('confirm-event').scrollIntoView({ block: 'nearest' });
}

function dismissCommandPreview() {
  $('clarify-tributes').hidden = true;
  pendingCommand = null;
  $('event-preview').hidden = true;
  $('play-event').textContent = 'Review action';
}

function recentBattleContext() {
  const event = [...(state?.events || [])]
    .reverse()
    .find(
      (entry) =>
        ['fight', 'elimination'].includes(entry.kind) &&
        Array.isArray(entry.participants) &&
        entry.participants.length > 1
    );
  const slots =
    event?.participants || state?.lastBattle?.participants?.map((item) => item.slot) || [];
  const livingSlots = slots.filter((slot) => tributeBySlot(slot)?.alive);
  const statedWinners =
    Array.isArray(event?.winners) && event.winners.length
      ? event.winners
      : event?.winner
        ? [event.winner]
        : [];
  const winners = statedWinners.filter((slot) => livingSlots.includes(slot));
  const sides =
    winners.length && livingSlots.some((slot) => !winners.includes(slot))
      ? [winners, livingSlots.filter((slot) => !winners.includes(slot))]
      : livingSlots.map((slot) => [slot]);
  return {
    sides: sides.map((side) =>
      side.map((slot) => tributeBySlot(slot)?.displayName).filter(Boolean)
    ),
  };
}

async function askGemini(event, task = 'narrate') {
  try {
    await geminiStatusPromise;
    if (!geminiConfigured) return null;
    const response = await fetch('./api/hunger-games/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task,
        event: event.text,
        improvise: $('improvise-mode').checked,
        recentBattle: recentBattleContext(),
        tributes: participants.map(
          ({ heroId, displayName, alive, hp, status, alliance, team, faction, capabilities }) => ({
            id: heroId,
            name: displayName,
            alive,
            hp,
            status,
            alliance: alliance || '',
            team,
            faction,
            capabilities: capabilities || [],
          })
        ),
      }),
    });
    if (!response.ok) throw new Error(`AI service unavailable (${response.status}).`);
    const result = await response.json();
    if (typeof result.text !== 'string' || !result.text.trim())
      throw new Error('Empty AI response.');
    return result.text.trim();
  } catch {
    return null;
  }
}

async function suggestOneAction() {
  if (!state || activeAction || state.finished) return;
  const generation = actionGeneration;
  let command = null;
  let localFallback = false;
  if (geminiConfigured) {
    $('play-suggestion').disabled = true;
    $('ai-status').textContent = $('improvise-mode').checked
      ? 'Dreaming up a surprise event…'
      : 'Suggesting a plausible arena event…';
    const suggestion = await askGemini(
      {
        text: $('improvise-mode').checked
          ? 'Create one surprising but executable complication for this arena.'
          : 'Suggest one plausible next event for the arena.',
      },
      'suggest'
    );
    $('play-suggestion').disabled = false;
    if (generation !== actionGeneration) return;
    if (suggestion) {
      try {
        command = applyHungerGamesEvent(state, suggestion);
        for (const action of command.actions) {
          const group = action.participants.map(tributeBySlot);
          if (
            !['fight', 'chase', 'betrayal'].includes(action.kind) ||
            group.length !== 2 ||
            distanceBetween(...group) > 18 ||
            !safeRoute(state, ...group)
          )
            throw new Error('No safe local encounter');
          action.local = true;
        }
      } catch (error) {
        localFallback = true;
        console.warn(`Ignoring an unexecutable AI arena suggestion: ${error.message}`);
        command = null;
      }
    }
  }
  command ||= resolveHungerGamesEvent(state, {
    random,
    improvise: $('improvise-mode').checked,
  });
  if (!command) return;
  $('event-panel').hidden = false;
  $('event-log-panel').hidden = false;
  $('event-input').value = command.text;
  showCommandPreview(command, command.text);
  if (localFallback)
    $('ai-status').textContent =
      'The AI suggestion could not be played, so this is a local fallback event. Review it before accepting.';
}

function toggleStatus() {
  showStatusPanel($('status-panel').hidden);
}

async function autoplayToWinner() {
  if (!state || activeAction || autoPlayActive || state.finished) return;
  autoPlayActive = true;
  $('event-panel').hidden = true;
  $('status-panel').hidden = true;
  $('pause-menu').hidden = true;
  $('arena-map-panel').hidden = true;
  $('pause-toggle').hidden = true;
  $('stop-autoplay').hidden = false;
  $('live-score').hidden = false;
  $('live-count').textContent =
    'Stage ' + state.round + ' · ' + participants.filter((t) => t.alive).length + ' alive';
  $('live-news').textContent = state.beacon
    ? $('signal-title').textContent
    : 'Waiting for the first encounter';
  $('event-log-panel').hidden = true;
  $('stop-autoplay').textContent = 'Stop autoplay';
  $('battle-heading').textContent = 'Autoplay is resolving the arena…';
  $('ai-status').textContent = 'The arena is playing out. Stop autoplay at any time.';
  let stages = 0;
  try {
    while (autoPlayActive && !state.finished && stages < 400) {
      const living = participants.filter((t) => t.alive);
      const improvise = $('improvise-mode').checked;
      const showdown =
        living.length === 2 ||
        (!state.survival && random() < 0.2) ||
        (state.survival && state.round >= 64);
      const before = state.events.length;
      let command = showdown ? null : autoplayBeacon(state, random);
      if (!command && !showdown && random() < (improvise ? 0.32 : 0.15)) {
        const section = sectionOf(living[Math.floor(random() * living.length)]);
        const signature = {
          forest: 'beasts',
          ice: 'meteor',
          canyon: 'raiders',
          forge: 'fire',
          port: 'gas',
          ruins: 'acid',
        }[$('arena-location').value];
        const pool = ['acid', 'beasts', signature, signature, 'droids', 'bacta'];
        const kind = pool[Math.floor(random() * pool.length)];
        const text = (supplyNames[kind] || eventNames[kind]) + ' in section ' + section;
        command = {
          text,
          actions: [
            {
              kind: supplyNames[kind] ? 'supply' : 'environment',
              supply: kind,
              environmentKind: kind,
              sections: [section],
              participants: living.filter((t) => sectionOf(t) === section).map((t) => t.slot),
              source: text,
            },
          ],
        };
      }
      command ||= resolveHungerGamesEvent(state, { random, improvise, showdown });
      if (!command) break;
      stages++;
      await runCommand(command, { narrate: false });
      if (autoPlayActive && !state.finished) {
        const big = state.events
          .slice(before)
          .find((e) =>
            ['betrayal', 'elimination', 'rescue', 'capture', 'boundary'].includes(e.kind)
          );
        if (big) $('live-news').textContent = big.text;
        await sleep(big ? 1650 : 350);
      }
    }
    if (!state.finished && stages >= 400) {
      $('ai-status').textContent =
        'Autoplay reached its 400-stage safety limit. You can continue with manual commands.';
    } else if (!state.finished && autoPlayActive) {
      $('ai-status').textContent =
        'Autoplay could not find another valid event. Continue with a manual command.';
    }
  } finally {
    autoPlayActive = false;
    $('live-score').hidden = true;
    $('stop-autoplay').hidden = true;
    if (!state.finished) {
      $('event-panel').hidden = false;
      $('event-log-panel').hidden = !dispatchesVisible;
      $('pause-toggle').hidden = false;
      $('battle-heading').textContent = 'Autoplay stopped. The tributes await your next command.';
    }
  }
}

function updateCamera(dt) {
  if (!state && !draftInteracted && !draftActors.size) {
    camera.position.set(0, 4.2, 31.5);
    camera.lookAt(0, 1, -4);
    return;
  }
  const pinned = state?.follow && tributeBySlot(state.follow);
  if (pinned?.alive && !activeAction && !state.finished && cameraSelect.value === 'cinematic') {
    cinematicFocus.lerp(pinned.actor.root.position, Math.min(1, dt * 5));
    cameraDistance = 13;
  }
  if (cameraSelect.value === 'bird') {
    cameraPitch = 1.35;
    cameraDistance = 76;
    cinematicFocus.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 1.3));
  } else if (cameraSelect.value === 'cinematic' && activeAction) {
    cameraYaw += dt * 0.09;
  } else if (cameraSelect.value === 'free' && !activeAction) {
    const move = new THREE.Vector3(
      Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
      0,
      Number(keys.has('KeyS')) - Number(keys.has('KeyW'))
    );
    if (move.lengthSq()) {
      move.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
      cinematicFocus.addScaledVector(move.normalize(), dt * 14);
    }
  }
  const horizontal = Math.cos(cameraPitch) * cameraDistance;
  const desired = new THREE.Vector3(
    cinematicFocus.x + Math.sin(cameraYaw) * horizontal,
    cinematicFocus.y + Math.sin(cameraPitch) * cameraDistance,
    cinematicFocus.z + Math.cos(cameraYaw) * horizontal
  );
  camera.position.lerp(desired, Math.min(1, dt * (activeAction ? 7 : 1.8)));
  focusPoint.copy(cinematicFocus);
  focusPoint.y += 1.1;
  camera.lookAt(focusPoint);
  const targets = [focusPoint];
  if (duelTargets) {
    leftFocus.copy(duelTargets[0]);
    rightFocus.copy(duelTargets[1]);
    leftFocus.y += 1;
    rightFocus.y += 1;
    targets.push(leftFocus, rightFocus);
  }
  sightlines.update(camera.position, state ? targets : []);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!renderer || document.hidden) return;
  if (!activeAction && !victoryDance && !drag && !keys.size && previous && now - previous < 50)
    return;
  if (!state && (drag || keys.size)) draftInteracted = true;
  if (!state && !draftActors.size && !draftInteracted) {
    if (!draftDirty) return;
    draftDirty = false;
  }
  const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
  previous = now;
  elapsed += dt;
  for (const object of arena.environmentObjects) object.userData.animate?.(elapsed);
  if (!$('arena-map-panel').hidden && now - mapRenderTime >= 250) {
    mapRenderTime = now;
    renderArenaMap();
  }
  const moving = activeAction ? moveTribute(dt) : false;
  for (const tribute of participants) {
    if (!tribute.actor?.root) continue;
    const root = tribute.actor.root;
    root.visible = tribute.alive && !tribute.hidden;
    if (!tribute.alive) continue;
    const hasPath = tribute.pathIndex < tribute.path.length;
    const dancing = victoryDance?.tribute === tribute;
    if (dancing) {
      root.position.y = victoryDance.baseY + Math.abs(Math.sin(elapsed * 5.4)) * 0.22;
      root.rotation.y = victoryDance.baseYaw + Math.sin(elapsed * 2.8) * 0.48;
    }
    animateActor(
      tribute.actor,
      elapsed,
      hasPath && moving ? 1 : 0,
      dancing ? 0.45 + Math.abs(Math.sin(elapsed * 6.2)) * 0.45 : tribute.attackPose || 0,
      tribute.guardPose || false
    );
  }
  if (camera) updateCamera(dt);
  if (activeAction || !$('adaptive').checked) adjustResolution(now, $('adaptive').checked);
  cinema.render(scene, camera, renderer.shadowMap.enabled);
}

function onResize() {
  draftDirty = true;
  if (!renderer || !camera) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

function isGithubPages() {
  return location.hostname.endsWith('.github.io');
}

function setupGeminiStatus() {
  if (
    location.protocol === 'file:' ||
    isGithubPages() ||
    (!location.hostname.endsWith('.onrender.com') &&
      location.hostname !== 'localhost' &&
      location.hostname !== '127.0.0.1')
  ) {
    $('setup-status').textContent = 'Pick a slot to customize it, or auto-fill the roster.';
    return;
  }
  geminiStatusPromise = fetch('./api/hunger-games/status')
    .then((response) => {
      if (!response.ok) throw new Error('AI service status unavailable.');
      return response.json();
    })
    .then((result) => {
      geminiConfigured = result.enabled === true;
      $('setup-status').textContent = geminiConfigured
        ? 'Optional AI interpretation and narration are configured; arena outcomes resolve locally.'
        : 'Pick a slot to customize it, or auto-fill the roster.';
    })
    .catch(() => {
      $('setup-status').textContent = 'Pick a slot to customize it, or auto-fill the roster.';
    });
}

const draftKey = 'outer-rim-hunger-drafts';
const starts = [],
  powers = [],
  timeline = [],
  orders = [];
const matchSettings = () => ({
  preset: $('rule-set').value,
  power: $('power-mode').value,
  starts: [...starts],
  powers: [...powers],
  season: $('season-name').value.trim(),
  sponsor: $('sponsor').checked,
});
function prepareMatch(game, rules = matchSettings()) {
  game.rules = rules;
  game.survival = rules.preset !== 'classic';
  game.credits = rules.sponsor ? 100 : null;
  game.matchId = crypto.randomUUID();
  assignGoals(game, random);
  game.tributes.forEach((t, i) => {
    const section = rules.starts[i];
    const angle = i * 2.4;
    if (section) {
      t.x = (((section - 1) % 3) - 1) * 24 + Math.cos(angle) * 3;
      t.z = (Math.floor((section - 1) / 3) - 1) * 24 + Math.sin(angle) * 3;
    } else if (rules.preset === 'rush') {
      t.x *= 0.33;
      t.z *= 0.33;
    }
    if (rules.preset === 'grounded') t.capabilities = [];
    if (rules.power === 'balance') t.power = 100;
    if (rules.power === 'custom' && rules.powers[i]) t.power = rules.powers[i];
  });
  timeline.length = orders.length = 0;
  renderQueue();
}
function savedDrafts() {
  currentPlayerRegistry();
  return JSON.parse(localStorage.getItem(draftKey) || '[]');
}
function updateDraftList() {
  try {
    $('draft-list').replaceChildren(...savedDrafts().map((d, i) => new Option(d.name, i)));
  } catch {
    $('setup-status').textContent = 'Saved drafts are unavailable.';
  }
  $('load-draft').disabled = !$('draft-list').options.length;
}
$('save-draft').onclick = () => {
  const name = $('draft-name').value.trim();
  if (!name || $('start-game').disabled) {
    $('setup-status').textContent = 'Complete the lineup and enter a draft name.';
    return;
  }
  try {
    const drafts = savedDrafts();
    if (drafts.some((d) => d.name === name) && !confirm('Replace this saved draft?')) return;
    const entry = {
      name,
      ids: selectedIds.slice(),
      eras: selectedEras.slice(),
      rules: matchSettings(),
      map: $('arena-location').value,
      duplicates: $('duplicates').checked,
    };
    localStorage.setItem(
      draftKey,
      JSON.stringify([entry, ...drafts.filter((d) => d.name !== name)])
    );
    updateDraftList();
    $('setup-status').textContent = 'Saved ' + name + '.';
  } catch {
    $('setup-status').textContent = 'Could not store the draft. Check available browser storage.';
  }
};
$('load-draft').onclick = () => {
  try {
    const d = savedDrafts()[Number($('draft-list').value)];
    if (!d?.ids.every((id) => heroes[id])) throw Error('A character in this draft is unavailable.');
    $('draft-name').value = d.name;
    $('duplicates').checked = d.duplicates;
    $('tribute-count').value = d.ids.length;
    selectedIds.splice(0, selectedIds.length, ...d.ids);
    selectedEras.splice(0, selectedEras.length, ...d.eras);
    starts.splice(0, starts.length, ...d.rules.starts);
    powers.splice(0, powers.length, ...d.rules.powers);
    $('season-name').value = d.rules.season;
    $('sponsor').checked = d.rules.sponsor;
    $('rule-set').value = d.rules.preset;
    $('power-mode').value = d.rules.power;
    slotCategories.length = 0;
    activeSlot.value = 0;
    $('arena-location').value = d.map;
    buildTerrain(d.map);
    updateDraftSlots();
    $('setup-status').textContent = 'Loaded ' + d.name + '.';
  } catch (e) {
    $('setup-status').textContent = e.message;
  }
};
for (let i = 1; i <= 9; i++) $('start-position').add(new Option('Section ' + i, i));
$('start-position').onchange = () => {
  starts[activeSlot.value] = Number($('start-position').value);
};
$('slot-power').onchange = () => {
  const input = $('slot-power');
  const value = input.value ? Math.min(160, Math.max(40, Math.round(input.value))) : null;
  powers[activeSlot.value] = value;
  input.value = value ?? '';
  if (value) $('power-mode').value = 'custom';
};
function checkpoint() {
  const snapshot = captureGameState();
  timeline.push({ ...snapshot, events: state.events.slice() });
  if (timeline.length > 401) timeline.shift();
  if (!state.finished)
    archive(snapshot).catch(() => {
      $('pause-menu-status').textContent = 'Automatic recovery unavailable. Use Save game.';
    });
}
function openHistory() {
  $('rewind-stage').replaceChildren(
    ...timeline.map(
      (s, i) =>
        new Option(
          'Stage ' + s.round + ' · ' + (s.events.at(-1)?.text || 'Starting positions').slice(0, 65),
          i
        )
    )
  );
  $('rewind-stage').selectedIndex = Math.max(0, timeline.length - 2);
}
$('branch').onclick = () => {
  const index = Number($('rewind-stage').value),
    snapshot = timeline[index];
  if (!snapshot || snapshot.finished || activeAction) return;
  undoStack.length = 0;
  $('undo-event').disabled = true;
  timeline.length = index + 1;
  orders.length = 0;
  renderQueue();
  restoreGameState({ ...snapshot, matchId: crypto.randomUUID() });
  dismissCommandPreview();
  togglePauseMenu(false);
};
async function loadRecovery() {
  try {
    const entries = await recentMatches();
    $('recover-list').replaceChildren(
      ...entries.map(
        ({ snapshot: s, time }, i) =>
          new Option(
            new Date(time).toLocaleString() + ' · ' + s.location + ' · Stage ' + s.round,
            i
          )
      )
    );
    $('recover-match').disabled = !entries.length;
    $('recover-match').onclick = () => {
      currentPlayerRegistry();
      resumeSavedGame(entries[Number($('recover-list').value)].snapshot);
    };
  } catch {
    $('recover-match').disabled = true;
    $('recover-list').replaceChildren(new Option('Storage unavailable', ''));
  }
}
function inOrderRange(a, b, kind) {
  return distanceBetween(a, b) <= (kind === 'assist' ? 14 : 18) && safeRoute(state, a, b);
}
function builderTargets() {
  const actor = tributeBySlot($('builder-actor').value);
  const verb = $('builder-verb').value;
  const valid = participants.filter((t) => {
    if (!actor || !t.alive || actor === t) return false;
    if (!inOrderRange(actor, t, verb)) return false;
    const allied = actor.alliance && actor.alliance === t.alliance;
    if (verb === 'betrayal') return allied;
    if (verb === 'assist')
      return actor.helpAfter <= state.round || !actor.helpAfter
        ? t.hp < t.maxHp && distanceBetween(t, actor) <= 14 && safeRoute(state, t, actor)
        : false;
    return !allied;
  });
  const select = $('builder-target'),
    old = select.value;
  select.replaceChildren(...valid.map((t) => new Option(t.displayName, t.slot)));
  if (valid.some((t) => String(t.slot) === old)) select.value = old;
  if (!valid.length) select.add(new Option('No reachable targets nearby', ''));
  $('queue-order').disabled = $('build-order').disabled = !valid.length;
}
function updateTools() {
  const actor = $('builder-actor'),
    old = actor.value;
  actor.replaceChildren(
    ...participants.filter((t) => t.alive).map((t) => new Option(t.displayName, t.slot))
  );
  if (tributeBySlot(old)?.alive) actor.value = old;
  builderTargets();
  $('conditions').textContent =
    (state.survival
      ? phase(state.round) +
        ' · ' +
        phase(state.round + 5) +
        ' in ' +
        (5 - (state.round % 5)) +
        ' · Safe radius ' +
        arenaRadius(state.round) +
        ' m'
      : 'Classic arena') + (state.credits != null ? ' · ' + state.credits + ' credits' : '');
}
function builtAction() {
  const a = tributeBySlot($('builder-actor').value),
    b = tributeBySlot($('builder-target').value),
    kind = $('builder-verb').value;
  const source =
    a.displayName +
    ' ' +
    {
      fight: 'fights',
      alliance: 'teams up with',
      betrayal: 'betrays',
      assist: 'assists',
      chase: 'chases',
    }[kind] +
    ' ' +
    b.displayName;
  return { kind, participants: [a.slot, b.slot], source, local: true };
}
function renderQueue() {
  $('run-orders').hidden = !orders.length;
  $('orders').replaceChildren(
    ...orders.map((order, index) => {
      const row = document.createElement('div'),
        title = document.createElement('span');
      title.textContent = index + 1 + '. ' + order.source;
      row.append(title);
      for (const [label, handler] of [
        [
          'Move up',
          () => {
            if (index) orders.splice(index - 1, 0, ...orders.splice(index, 1));
          },
        ],
        ['Remove', () => orders.splice(index, 1)],
      ]) {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = () => {
          handler();
          renderQueue();
        };
        row.append(b);
      }
      return row;
    })
  );
}
$('builder-actor').onchange = $('builder-verb').onchange = builderTargets;
$('build-order').onclick = () => {
  const action = builtAction();
  $('event-input').value = action.source;
  showCommandPreview({ text: action.source, actions: [action] }, action.source);
};
$('queue-order').onclick = () => {
  orders.push(builtAction());
  renderQueue();
};
$('run-orders').onclick = async () => {
  while (orders.length && !activeAction && !state.finished) {
    const action = orders[0];
    const [a, b] = action.participants.map(tributeBySlot);
    const allied = a.alliance && a.alliance === b.alliance;
    if (
      !a.alive ||
      !b.alive ||
      !inOrderRange(a, b, action.kind) ||
      (action.kind !== 'assist' && !!allied !== (action.kind === 'betrayal'))
    ) {
      $('ai-status').textContent = 'Queue stopped. The next order is no longer valid.';
      return;
    }
    const round = state.round;
    orders.shift();
    renderQueue();
    await runCommand(
      { actions: [structuredClone(action)], text: action.source },
      { narrate: false }
    );
    if (state.round === round) {
      orders.unshift(action);
      renderQueue();
      return;
    }
  }
};
$('step-stage').onclick = async () => {
  const command = resolveHungerGamesEvent(state, {
    random,
    improvise: $('improvise-mode').checked,
  });
  if (command) await runCommand(command, { narrate: false });
};
function updateForecast() {
  if (!state) return;
  const sections = [...selectedMapSections];
  const type = $('environment-event').value;
  $('threat-forecast').textContent =
    (state.credits != null
      ? state.credits +
        ' credits · ' +
        (supplyNames[type] || beaconRewards[type] ? 20 : 10) +
        ' per section. '
      : '') +
    (sections.length ? 'Nearby exits · ' + (forecast(state, sections) || 'No tributes here.') : '');
}

updateDraftList();
loadRecovery();
$('spin').addEventListener('click', spinCurrentSlot);
$('next-character').addEventListener('click', () => {
  const count = draftSize();
  if (!selectedIds[activeSlot.value] || activeSlot.value >= count - 1) return;
  slotCategories[activeSlot.value + 1] = slotCategories[activeSlot.value] || 'all';
  activeSlot.value++;
  updateDraftSlots();
});
$('adaptive').checked = readQol().adaptive !== false;
$('adaptive').onchange = () => writeQol({ adaptive: $('adaptive').checked });
$('character-search').oninput = () => {
  const picker = $('character-choice');
  const hits = searchRoster(
    [...availableRosterForSlot(activeSlot.value)],
    $('character-search').value,
    (h) => [h.id, h.name, heroes[h.id]?.short, heroAliases(h.id)].join(' ')
  ).sort((a, b) => a.name.localeCompare(b.name));
  picker.replaceChildren(
    new Option(hits.length ? 'Choose a character…' : 'No matches', ''),
    ...hits.map((h) => new Option(h.name, h.id))
  );
  if (hits.length === 1) picker.value = hits[0].id;
  picker.dispatchEvent(new Event('change'));
};
$('character-choice').addEventListener('change', () => {
  updateEraMenu();
  $('choose-character').disabled = !$('character-choice').value;
});
$('character-era').addEventListener('change', () => {
  const slot = activeSlot.value;
  if (selectedIds[slot] && selectedIds[slot] === $('character-choice').value) {
    selectedEras[slot] = $('character-era').value;
    $('setup-status').textContent =
      heroes[selectedIds[slot]].name +
      ' · ' +
      (selectedEras[slot] || 'Standard') +
      ' selected for slot ' +
      (slot + 1) +
      '.';
  }
});
$('choose-character').addEventListener('click', () => {
  const heroId = $('character-choice').value;
  const hero = heroes[heroId];
  if (!hero) return;
  const slot = activeSlot.value;
  selectedEras[slot] = $('character-era').value;
  selectedIds[slot] = heroId;
  $('setup-status').textContent = `${hero.name} selected for slot ${slot + 1}.`;
  updateDraftSlots();
});
$('autofill-draft').addEventListener('click', autofillDraft);
$('start-game').addEventListener('click', beginDraftedGame);
$('tribute-count').addEventListener('change', updateDraftSlots);
$('duplicates').addEventListener('change', () => {
  if (!$('duplicates').checked) {
    selectedIds.forEach((id, index) => {
      if (selectedIds.indexOf(id) !== index) selectedIds[index] = '';
    });
  }
  updateDraftSlots();
});
$('draft-category').addEventListener('change', () => {
  const slot = activeSlot.value;
  slotCategories[slot] = $('draft-category').value;
  if (
    selectedIds[slot] &&
    !hungerGamesCategoryMatches(heroes[selectedIds[slot]], slotCategories[slot])
  ) {
    selectedIds[slot] = '';
  }
  const available = availableRosterForSlot(slot).length;
  $('setup-status').textContent = `${available} characters available for slot ${slot + 1}.`;
  updateDraftSlots();
});
$('play-suggestion').addEventListener('click', suggestOneAction);
$('play-event').addEventListener('click', handleTypedEvent);
$('confirm-event').addEventListener('click', () => {
  if (!pendingCommand || activeAction) return;
  const { command, text } = pendingCommand;
  command.text = text;
  dismissCommandPreview();
  $('event-input').value = '';
  runCommand(command);
});
$('edit-event').addEventListener('click', () => {
  dismissCommandPreview();
  $('event-input').focus();
});
$('apply-correction').addEventListener('click', () => {
  $('event-input').value = $('apply-correction').dataset.prompt || '';
  $('apply-correction').hidden = true;
  $('event-input').focus();
});
$('event-input').addEventListener('input', () => {
  dismissCommandPreview();
  $('apply-correction').hidden = true;
});
$('save-game').addEventListener('click', saveCurrentGame);
$('resume-game').addEventListener('click', resumeSavedGame);
$('undo-event').addEventListener('click', undoLastEvent);
$('close-arena-map').addEventListener('click', () => {
  closeArenaMap();
});
$('rematch').addEventListener('click', rematch);
$('signal').addEventListener('click', openArenaMap);
$('send-runner').addEventListener('click', () => {
  const action = beaconMove(state, tributeBySlot($('beacon-runner').value));
  if (!action || activeAction) return;
  closeArenaMap(false);
  $('event-panel').hidden = false;
  $('event-log-panel').hidden = !dispatchesVisible;
  runCommand({ text: action.source, actions: [action] }, { narrate: false });
});
$('director-map').addEventListener('click', openArenaMap);
$('pause-map').addEventListener('click', openArenaMap);
$('pause-toggle').addEventListener('click', () => togglePauseMenu());
$('close-pause-menu').addEventListener('click', () => togglePauseMenu(false));
$('environment-event').addEventListener('change', () => {
  updateForecast();
  $('environment-status').textContent = '';
});
$('trigger-environment').addEventListener('click', () => {
  triggerEnvironment(
    $('environment-event').value,
    [...selectedMapSections].sort((a, b) => a - b)
  );
});
$('dispatch-toggle').addEventListener('click', () => {
  dispatchesVisible = !dispatchesVisible;
  $('event-log-panel').hidden = !dispatchesVisible || $('status-panel').hidden === false;
  $('dispatch-toggle').textContent = dispatchesVisible ? 'Hide dispatches' : 'Show dispatches';
  $('dispatch-toggle').setAttribute('aria-pressed', String(dispatchesVisible));
});
$('auto-play-game').addEventListener('click', autoplayToWinner);
$('stop-autoplay').addEventListener('click', () => {
  autoPlayActive = false;
  $('stop-autoplay').textContent = 'Stopping after this stage…';
  $('ai-status').textContent = 'Autoplay will stop after the current stage finishes.';
});
$('status-toggle').addEventListener('click', toggleStatus);
$('status-close').addEventListener('click', () => {
  showStatusPanel(false);
});
$('new-game').addEventListener('click', () => location.reload());
$('continue-after-victory').addEventListener('click', () => {
  $('victory-panel').hidden = true;
  $('event-panel').hidden = false;
  $('event-log-panel').hidden = !dispatchesVisible;
  $('pause-toggle').hidden = false;
  $('ai-status').textContent = 'Only Talzin can revive an eliminated tribute.';
  $('event-input').focus();
});
$('return-to-menu').addEventListener('click', () => location.reload());
$('event-input').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) handleTypedEvent();
});
$('ui-toggle').addEventListener('click', () => setUiVisible(true));
$('camera-mode').addEventListener('change', () => {
  cameraPitch = cameraSelect.value === 'bird' ? 1.35 : 0.72;
  cameraDistance = cameraSelect.value === 'bird' ? 76 : 56;
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Tab' && activeAction && !autoPlayActive) {
    event.preventDefault();
    setUiVisible(!uiRevealed);
  }
  if (!activeAction && $('status-panel').hidden === false && event.code === 'Escape')
    showStatusPanel(false);
  else if (!activeAction && $('arena-map-panel').hidden === false && event.code === 'Escape')
    closeArenaMap();
  else if (!activeAction && $('pause-menu').hidden === false && event.code === 'Escape')
    togglePauseMenu(false);
  else if (event.code === 'Escape' && !activeAction && $('pause-toggle').hidden === false)
    togglePauseMenu(true);
  if (event.target.matches('textarea,input,select')) return;
  if (
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
      event.code
    )
  )
    keys.add(event.code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
const canvas = $('arena');
canvas.addEventListener('pointerdown', (event) => {
  if (cameraSelect.value === 'bird') return;
  drag = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  cameraYaw -= (event.clientX - drag.x) * 0.006;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + (event.clientY - drag.y) * 0.004, 0.2, 1.45);
  drag.x = event.clientX;
  drag.y = event.clientY;
});
canvas.addEventListener('pointerup', () => {
  drag = null;
});
canvas.addEventListener(
  'wheel',
  (event) => {
    if (!state) draftInteracted = true;
    cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * 0.025, 5, 90);
  },
  { passive: true }
);
window.addEventListener('resize', onResize);
window.addEventListener(
  'pagehide',
  () => {
    cinema?.dispose();
    if (renderer) renderer.dispose();
  },
  { once: true }
);

createArena();
initializeArenaMap();
updateDraftSlots();
try {
  $('resume-game').hidden = !localStorage.getItem(savedGameKey);
} catch (error) {
  $('setup-status').textContent = `Saved games are unavailable in this browser: ${error.message}`;
}
setupGeminiStatus();
requestAnimationFrame(frame);
