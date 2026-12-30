import { surfaceFinish, planetLimb } from '../environment/surface-finish.js';
import { deckDetails } from './deck-details.js';
import { adaptiveResolution } from '../../ui/adaptive-resolution.js';
import { readQol } from '../../ui/qol-preferences.js';
import { readBattlePreferences } from '../../ui/battle-preferences.js';
import { chooseShipService } from '../../ui/ship-navigation.js';
import { releaseCharacterArtIn } from '../../characters/models/character-assets.js';
import { controllerMovement } from '../../input/gamepad-controls.js';
import { createCommandoSquad } from '../../combat/commando-squad.js';
import { animateCharacterFace } from '../../characters/models/character-face.js';
import { createWorldFoley } from '../../audio/world-foley.js';
import { finishCombatMotion } from '../../combat/combat-motion.js';
import { kaijus } from '../../modes/kaiju/kaiju-content.js';
import { createStationHologram, animateStationHologram } from '../../ui/station-holograms.js';
import {
  clearCharacterDance,
  performanceDurations,
} from '../../characters/animation/character-dances.js';
import { poseHomecoming } from '../../characters/animation/homecoming-poses.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../../characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../../characters/models/character-skin.js';
import { buildRepublicGunship } from '../../story/fleet-models.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { createCrewActor } from '../../ui/ship-crew-models.js';
import { crewRoster } from '../../ui/crew-roster.js';

export const hubStations = [
  {
    id: 'online',
    name: 'Online · Two players',
    detail: 'F · Team Arena · 1v1 duels',
    x: 13,
    z: 8,
    color: '#87d4ff',
  },
  {
    id: 'space',
    name: 'Starfighter Operations',
    detail: 'F · Dogfight · escort · break the blockade',
    x: -7,
    z: 16,
    color: '#8cbcec',
  },
  {
    id: 'frontline',
    name: 'Frontline Assault',
    detail: 'F · Capture · escort · push the front',
    x: 18,
    z: 2,
    color: '#8dd5e5',
  },
  {
    id: 'arena',
    name: 'Arena · Survival',
    detail: 'F · Fight waves · choose upgrades',
    x: -5,
    z: -2,
    color: '#dfb469',
  },
  {
    id: 'kaijuClash',
    name: 'Kaiju Clash',
    detail: `F · Two heroes against giant creatures`,
    x: -13,
    z: -5,
    color: '#94dca9',
  },
  {
    id: 'bossBattle',
    name: 'Boss Battle',
    detail: 'F · Duel a hero controlled by AI',
    x: 13,
    z: -5,
    color: '#ed9c87',
  },
  {
    id: 'hungerGames',
    name: 'Hunger Games',
    detail: 'F · Direct a survival match',
    x: 5,
    z: 9,
    color: '#d2ad71',
  },
  {
    id: 'briefing',
    name: 'Next mission',
    detail: 'F · Continue your story',
    x: 0,
    z: -12,
    color: '#8cdbf3',
  },
  {
    id: 'freeplay',
    name: 'Freeplay',
    detail: 'F · Choose any hero and mission',
    x: -13,
    z: 8,
    color: '#9bd5ba',
  },
  {
    id: 'filmCreator',
    name: 'Film Creator',
    detail: 'F · Turn a story into a 3D film',
    x: 7,
    z: 16,
    color: '#ffc57d',
  },
  {
    id: 'transfer',
    name: 'Transfer shuttle',
    detail: 'F · Visit the other ship',
    x: 0,
    z: 19,
    color: '#c5b1e7',
  },
];
function sign(parent, text, detail, x, y, z, color = '#b7e4f2') {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#040a10ef';
  ctx.fillRect(0, 0, 768, 192);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 768, 4);
  ctx.fillRect(24, 167, 74, 3);
  ctx.font = '600 49px "Barlow Semi Condensed", sans-serif';
  ctx.fillText(text, 28, 75, 710);
  ctx.fillStyle = '#afbdc8';
  ctx.font = '29px "Barlow Semi Condensed", sans-serif';
  ctx.fillText(detail, 28, 127, 710);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = mesh(
    new THREE.PlaneGeometry(3.8, 0.95),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }),
    parent,
    x,
    y,
    z
  );
  label.castShadow = false;
  return label;
}
export function createHubWorld(
  canvas,
  side,
  hero,
  onNear,
  advisers = crewRoster[side],
  credits = 0
) {
  const foley = createWorldFoley();
  const dark = side === 'dark';
  const { quality } = readBattlePreferences();
  const pixelLimit = { high: 1.5, balanced: 1, performance: 0.75 };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, pixelLimit[quality]));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = quality !== 'performance';
  const adjustResolution = adaptiveResolution(renderer);
  const adaptive = readQol().adaptive !== false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050b15');
  scene.fog = new THREE.Fog('#0b1520', 70, 180);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 220);
  scene.add(new THREE.HemisphereLight(dark ? '#9bbcb5' : '#b7d6f5', '#3a3434', 2.1));
  const sun = new THREE.DirectionalLight(dark ? '#9de2d3' : '#e9d6bc', 3);
  sun.position.set(-15, 28, -10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
  sun.shadow.bias = -0.00038;
  sun.shadow.normalBias = 0.032;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);
  const architecture = new THREE.Group();
  scene.add(architecture);
  const blockers = [];
  const metal = material(dark ? '#374844' : '#687888', { metalness: 0.5, roughness: 0.45 }),
    panel = material(dark ? '#192d2d' : '#aab4b8', { metalness: 0.35 }),
    floor = surfaceFinish(material('#465769', { metalness: 0.37 }), 'deck', 6, 7),
    accent = material(dark ? '#94c2a0' : '#a94e4c', {
      emissive: dark ? '#294f3c' : '#3e1416',
      emissiveIntensity: 0.4,
    }),
    light = material('#9bd9ec', { emissive: '#8bd5ee', emissiveIntensity: 1.5 });
  function solid(surface, w, h, d, x, y, z) {
    const object = box(architecture, surface, [w, h, d], [x, y, z]);
    if (y - h / 2 < 2.4) blockers.push({ x, z, w: w / 2, d: d / 2 });
    return object;
  }
  box(architecture, floor, [48, 0.3, 56], [0, -0.16, 0]);
  // Progress lights are flush with the deck and do not change navigation.
  for (const [index, threshold] of [35, 120, 240].entries()) {
    if (credits < threshold) continue;
    const stripe = material('#ffe2a0', { emissive: '#f6b854', emissiveIntensity: 1.4 });
    for (const x of [-2.7, 2.7])
      box(architecture, stripe, [1.5, 0.018, 0.16], [x, 0.018, 9 - index * 0.44]);
  }
  for (const side of [-1, 1]) {
    solid(metal, 1, 17, 56, side * 24, 8.4, 0);
    for (let z = -24; z <= 24; z += 8) {
      const support = solid(panel, 2, 13, 1.2, side * 22.8, 6.5, z);
      if (dark) {
        support.rotation.z = side * 0.1;
        blockers.at(-1).w = 1.7;
      }
      box(architecture, accent, [0.22, 0.1, 5], [side * 20, 0.02, z]);
      box(architecture, light, [0.1, 3, 0.12], [side * 21.7, 5, z]);
    }
    solid(panel, 12, 10, 1, side * 17, 5, -27);
    for (let z = -22; z <= 22; z += 4)
      box(architecture, metal, [0.06, 0.02, 3], [side * 7, 0.02, z]);
    for (let i = 0; i < 3; i++) {
      solid(metal, 2, 1.5, 2, side * 19, 0.75, -19 + i * 6);
      box(architecture, accent, [1.5, 0.12, 2.05], [side * 19, 1.3, -19 + i * 6]);
    }
    const lamp = new THREE.PointLight(dark ? '#7dccac' : '#a8cfff', 55, 32, 1.6);
    lamp.position.set(side * 16, 10, 4);
    scene.add(lamp);
  }
  solid(metal, 48, 14, 1, 0, 7, 27);
  // The bow viewport frames space; the invisible boundary matches its glass surface.
  blockers.push({ x: 0, z: -27, w: 12, d: 0.5 });
  const glass = box(
    architecture,
    new THREE.MeshPhysicalMaterial({
      color: dark ? '#496a5f' : '#6587a0',
      transparent: true,
      opacity: 0.14,
      roughness: 0.1,
      metalness: 0.25,
    }),
    [22, 11, 0.14],
    [0, 6, -26.8]
  );
  glass.castShadow = false;
  for (const x of [-11, 0, 11]) box(architecture, metal, [0.28, 12, 0.4], [x, 6, -26.5]);
  for (let z = -24; z <= 24; z += 8) {
    if (dark) {
      for (const side of [-1, 1]) {
        const rib = box(architecture, metal, [25, 0.9, 1.3], [side * 11, 16.5, z]);
        rib.rotation.z = -side * 0.25;
      }
    } else box(architecture, metal, [48, 0.65, 1], [0, 14, z]);
    box(architecture, light, [12, 0.04, 0.22], [0, 13.65, z]);
  }
  for (let x = -22; x <= 22; x += 4) box(architecture, metal, [0.035, 0.01, 54], [x, 0.01, 0]);
  for (let z = -26; z < 26; z += 4) box(architecture, metal, [46, 0.01, 0.035], [0, 0.01, z]);
  if (dark) {
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const rib = box(architecture, accent, [0.25, 5, 0.25], [s * (12 + i), 7 + i * 0.5, -26.3]);
        rib.rotation.z = s * -0.5;
      }
  } else {
    for (const s of [-1, 1]) box(architecture, accent, [2, 0.025, 44], [s * 16, 0.02, -1]);
  }
  const stars = new Float32Array(1200);
  let seed = 671;
  for (let i = 0; i < stars.length; i += 3) {
    seed = (seed * 16807) % 2147483647;
    stars[i] = (seed % 220) - 110;
    seed = (seed * 16807) % 2147483647;
    stars[i + 1] = (seed % 100) - 25;
    stars[i + 2] = -70 - (i % 160);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#dce6f1', size: 0.18 })));
  const planet = mesh(
    new THREE.SphereGeometry(19, 40, 28),
    material(dark ? '#75675d' : '#597d90'),
    scene,
    35,
    2,
    -100
  );
  planet.rotation.z = 0.25;
  planet.position.set(9, -6, -98);
  planetLimb(scene, planet, dark ? '#fc9f6c' : '#79d7ff');
  const orbitRing = mesh(new THREE.TorusGeometry(22, 0.07, 6, 100), accent, scene, 9, -6, -98);
  orbitRing.rotation.x = 1;
  const craft = new THREE.Group();
  scene.add(craft);
  craft.position.set(-6, 1, -20);
  craft.rotation.y = Math.PI;
  if (!dark) craft.add(buildRepublicGunship());
  else {
    box(craft, metal, [4, 2, 6], [0, 1, 0]);
    for (const s of [-1, 1]) {
      const wing = box(craft, panel, [0.2, 5, 4], [s * 3, 2, 0]);
      wing.rotation.z = -s * 0.4;
    }
    box(craft, light, [2, 0.2, 0.1], [0, 1, 3.1]);
  }
  blockers.push({ x: -6, z: -20, w: dark ? 3.7 : 6, d: 4 });
  const stations = hubStations.map((s) => ({
    ...s,
    ...(dark && s.id === 'briefing'
      ? { z: -8 }
      : dark && s.id === 'freeplay'
        ? { x: s.x, z: 5 }
        : {}),
  }));
  if (dark) {
    const dais = mesh(new THREE.CylinderGeometry(6, 6, 0.04, 6), metal, architecture, 0, 0.025, -8);
    const circuit = mesh(new THREE.RingGeometry(5.8, 5.88, 6), accent, architecture, 0, 0.055, -8);
    circuit.rotation.x = -Math.PI / 2;
    dais.castShadow = false;
    for (const side of [-1, 1]) box(architecture, light, [0.07, 0.012, 34], [side * 4, 0.03, -3]);
  }
  for (const station of stations) {
    station.hologram = createStationHologram(station, scene);
    if (station.id === 'transfer') {
      // The old sign crossed the follow-camera path and could cover the whole view.
      sign(
        architecture,
        'TRANSFER BAY',
        dark ? 'REPUBLIC STORY / FREEPLAY' : 'DARK-SIDE STORY / FREEPLAY',
        6,
        3.2,
        21,
        station.color
      );
      solid(panel, 3, 1.1, 2, station.x, 0.55, station.z);
      box(
        architecture,
        material(station.color, { emissive: station.color, emissiveIntensity: 0.65 }),
        [2.4, 0.04, 1.4],
        [station.x, 1.12, station.z]
      );
      const ring = mesh(
        new THREE.RingGeometry(2.2, 2.27, 40),
        new THREE.MeshBasicMaterial({ color: station.color, side: THREE.DoubleSide }),
        architecture,
        station.x,
        0.025,
        station.z
      );
      ring.rotation.x = -Math.PI / 2;
      continue;
    }
    solid(panel, station.id === 'briefing' ? 5 : 3, 1.1, 2, station.x, 0.55, station.z);
    if (station.id === 'arena') {
      const glow = material(station.color, { emissive: station.color, emissiveIntensity: 0.8 });
      box(architecture, glow, [2.6, 0.06, 1.6], [station.x, 1.13, station.z]);
      for (const side of [-1, 1])
        box(architecture, glow, [0.16, 2.1, 0.16], [station.x + side * 1.7, 1.05, station.z - 0.6]);
    }
    const ring = mesh(
      new THREE.TorusGeometry(station.id === 'briefing' ? 2 : 1, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({ color: station.color }),
      scene,
      station.x,
      1.6,
      station.z
    );
    ring.rotation.x = -Math.PI / 2;
    station.ring = ring;
    sign(
      architecture,
      station.name.toUpperCase(),
      station.detail,
      station.x,
      3.2,
      station.z - 0.4,
      station.color
    );
  }
  // Low consoles furnish the walls without crossing the routes to services or crew.
  for (const side of [-1, 1]) {
    for (const z of [-9, 7, 20]) {
      solid(metal, 2.2, 1.3, 2.8, side * 21, 0.65, z);
      const screen = box(
        architecture,
        material(dark ? '#80cead' : '#73b7de', {
          emissive: dark ? '#26745b' : '#245b84',
          emissiveIntensity: 0.8,
        }),
        [0.035, 0.48, 1.8],
        [side * 19.87, 1.35, z]
      );
      screen.rotation.z = -side * 0.2;
      for (let i = 0; i < 4; i++)
        box(architecture, light, [0.04, 0.018, 0.22], [side * 19.8, 1.02, z - 0.6 + i * 0.4]);
    }
  }
  // Flush deck markings guide the first walk to the story table.
  for (let z = 5; z > -9; z -= 3) {
    const arrow = new THREE.Shape();
    arrow.moveTo(-0.2, 0.25);
    arrow.lineTo(0, -0.18);
    arrow.lineTo(0.2, 0.25);
    arrow.lineTo(0, 0.05);
    arrow.closePath();
    const marker = mesh(
      new THREE.ShapeGeometry(arrow),
      new THREE.MeshBasicMaterial({ color: dark ? '#8abfa1' : '#83b7d1', side: THREE.DoubleSide }),
      architecture,
      0,
      0.025,
      z
    );
    marker.rotation.x = Math.PI / 2;
  }
  deckDetails(architecture, stations, dark);
  consolidateRig(architecture);
  const actor = createActor(hero, scene);
  actor.root.position.set(0, 0, 10);
  if (actor.weapon) actor.weapon.visible = false;
  if (actor.offhand) actor.offhand.visible = false;
  actor.root.rotation.y = 0;
  const crew = advisers.map((person) => {
    const unit = createCrewActor(person, scene);
    unit.weapon && (unit.weapon.visible = false);
    unit.root.position.set(person.x, 0, person.z);
    unit.root.rotation.y = Math.PI;
    const marker = mesh(
      new THREE.RingGeometry(0.9, 0.95, 36),
      new THREE.MeshBasicMaterial({
        color: dark ? '#90d2b2' : '#8fc8e8',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      }),
      scene,
      person.x,
      0.04,
      person.z
    );
    marker.rotation.x = -Math.PI / 2;
    return { ...person, unit, marker };
  });
  let time = 0,
    yaw = 0,
    performanceTime = 0,
    result = { won: false },
    currentNear = null,
    flight = null,
    trackedStation = null;
  const route = document.createElement('p');
  route.className = 'ship-route';
  route.hidden = true;
  route.style.cssText =
    'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);z-index:8;padding:10px 18px;background:#102c3beb;border:1px solid #9edada;color:#edffff;font:14px system-ui;pointer-events:none';
  document.body.append(route);
  const cancelGuide = document.createElement('button');
  cancelGuide.className = 'qol-route-cancel';
  cancelGuide.textContent = 'Cancel guide';
  cancelGuide.hidden = true;
  cancelGuide.onclick = () => {
    trackedStation = null;
    route.hidden = cancelGuide.hidden = true;
  };
  document.body.append(cancelGuide);
  const safe = (x, z) =>
    Math.abs(x) < 22.3 &&
    z > -25.5 &&
    z < 25.2 &&
    !blockers.some((b) => Math.abs(x - b.x) < b.w + 0.65 && Math.abs(z - b.z) < b.d + 0.65) &&
    !crew.some((c) => Math.hypot(x - c.unit.root.position.x, z - c.unit.root.position.z) < 0.9);
  const deltaSquad = createCommandoSquad(scene, {
    player: () => actor,
    yaw: () => yaw,
    active: () => hero === 'commandos',
    showHealth: () => false,
    safe,
    fire: () => {},
    dispose: (unit) => {
      unit.root.removeFromParent();
      unit.root.traverse((o) => {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose();
      });
    },
  });
  deltaSquad.reset(hero === 'commandos');
  function update(dt, keys, blocked, speech) {
    time += dt;
    planet.rotation.y += dt * 0.008;
    if (flight) {
      flight.time += dt;
      const phase = Math.min(1, flight.time / 1.6);
      const t = phase * phase * (3 - 2 * phase);
      craft.rotation.z = Math.sin(phase * Math.PI) * 0.055 * (flight.arriving ? -1 : 1);
      craft.rotation.x = -Math.sin(phase * Math.PI) * 0.07;
      craft.position.z = flight.arriving ? -48 + t * 28 : -20 - t * 45;
      craft.position.y = flight.arriving ? 5 - t * 4 : 1 + t * 7;
      if (t === 1) {
        const done = flight.done;
        flight = null;
        done?.();
      }
    }
    let moving = 0;
    const p = actor.root.position;
    if (!blocked && !result && !flight) {
      const keyboardX =
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
        keyboardZ =
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      const { x: dx, z: dz } = controllerMovement(keyboardX, keyboardZ);
      if (dx || dz) {
        const len = Math.hypot(dx, dz),
          speed = (keys.has('ShiftLeft') ? 7 : 4.8) * Math.min(1, len),
          x = (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / len,
          z = (-dx * Math.sin(yaw) + dz * Math.cos(yaw)) / len;
        const nx = p.x + x * speed * dt,
          nz = p.z + z * speed * dt;
        if (safe(nx, p.z)) p.x = nx;
        if (safe(p.x, nz)) p.z = nz;
        actor.root.rotation.y = Math.atan2(-x, -z);
        moving = 1;
      }
    }
    if (
      result &&
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(
        (k) => keys.has(k)
      )
    ) {
      result = null;
      clearCharacterDance(actor);
      actor.body.position.y = 0;
      actor.body.rotation.set(0, 0, 0);
      if (actor.head) actor.head.rotation.x = 0;
    }
    animateActor(actor, time, moving);
    if (actor.weapon) actor.weapon.visible = false;
    if (actor.offhand) actor.offhand.visible = false;
    if (result) {
      if (!blocked) performanceTime += dt;
      poseHomecoming(actor, hero, performanceTime, result.won);
      if (performanceTime >= performanceDurations[result.won ? 'victory' : 'arrival']) {
        clearCharacterDance(actor);
        result = null;
        actor.body.position.y = 0;
        actor.body.rotation.set(0, 0, 0);
        actor.head && (actor.head.rotation.x = 0);
      }
    }
    if (!result) finishCombatMotion(actor, time);
    actor.presentationControls = {
      grounded: true,
      working: blocked,
      unarmed: true,
      floorAt: () => 0,
    };
    animateCharacterFace(actor, dt, speech);
    updateCharacterSkin(actor);
    for (const c of crew) {
      animateActor(c.unit, time, 0);
      c.unit.head && (c.unit.head.rotation.y = Math.sin(time * 0.4 + c.z) * 0.13);
      c.marker.material.opacity = 0.25 + 0.12 * (1 + Math.sin(time * 1.8 + c.x));
      finishCombatMotion(c.unit, time);
      animateCharacterFace(
        c.unit,
        dt,
        speech?.speaker === 'crew-' + c.id ? { ...speech, speaker: c.unit.kind } : null
      );
      updateCharacterSkin(c.unit);
    }
    for (const s of stations) {
      const reduced = document.documentElement.dataset.qolMotion === 'reduced';
      if (s.ring) {
        s.ring.rotation.z = reduced ? 0 : time * 0.3;
        s.ring.scale.setScalar(currentNear?.id === s.id ? 1.12 : 1);
      }
      animateStationHologram(s.hologram, reduced ? 0 : time);
    }
    const next = chooseShipService(
      [...stations, ...crew.map((c) => ({ ...c, interactionRange: 2.8 }))],
      currentNear,
      p
    );
    if (next?.id !== currentNear?.id) {
      currentNear = next;
      onNear(next);
    }
    route.hidden = !trackedStation || blocked || !!flight;
    cancelGuide.hidden = route.hidden;
    if (trackedStation) {
      const dx = trackedStation.x - p.x,
        dz = trackedStation.z - p.z,
        distance = Math.hypot(dx, dz),
        a = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw));
      const direction =
        Math.abs(a) > 2.4
          ? '↓ Turn around'
          : a > 0.35
            ? '← Left'
            : a < -0.35
              ? '→ Right'
              : '↑ Ahead';
      route.textContent = `${trackedStation.name} · ${Math.ceil(distance)}m · ${currentNear?.id === trackedStation.id ? 'Arrived · F to open' : direction}`;
    }
    const target = p.clone().add(new THREE.Vector3(0, 1.2, 0));
    const desired = p
      .clone()
      .add(new THREE.Vector3(Math.sin(yaw) * 7.25, 4.25, Math.cos(yaw) * 7.25));
    // Keep the follow camera inside the hull, including at the aft transfer bay.
    desired.x = THREE.MathUtils.clamp(desired.x, -21.4, 21.4);
    desired.z = THREE.MathUtils.clamp(desired.z, -24.3, 25.3);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 5));
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -21.4, 21.4);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -24.3, 25.3);
    camera.lookAt(target);
    foley.update(dt, {
      position: actor.root.position,
      biome: 'ship',
      hero,
      grounded: !blocked && !flight,
      active: !document.hidden,
    });
    if (hero === 'commandos')
      deltaSquad.update(blocked ? 0 : dt, time, {
        x: p.x - Math.sin(yaw) * 20,
        y: 1.4,
        z: p.z - Math.cos(yaw) * 20,
      });
    adjustResolution(performance.now(), adaptive);
    renderer.render(scene, camera);
  }
  camera.position.set(0, 4.25, 17.25);
  camera.lookAt(0, 1.2, 10);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  return {
    update,
    actor,
    camera,
    crew,
    stations,
    safe,
    depart(done) {
      flight = { time: 0, arriving: false, done };
    },
    arrive(done) {
      flight = { time: 0, arriving: true, done };
    },
    get flight() {
      return flight ? { time: flight.time, arriving: flight.arriving } : null;
    },
    get trackedStation() {
      return trackedStation?.id || null;
    },
    get near() {
      return currentNear;
    },
    turn(delta) {
      yaw += delta;
    },
    celebrate(last) {
      clearCharacterDance(actor);
      result = last;
      performanceTime = 0;
    },
    get performing() {
      return !!result;
    },
    trackStation(id) {
      trackedStation = stations.find((s) => s.id === id) || null;
      return !!trackedStation;
    },
    focus(id) {
      const s = [...stations, ...crew].find((s) => s.id === id);
      if (s) {
        actor.root.position.set(s.x, 0, s.z + 3.2);
        actor.root.rotation.y = 0;
      }
    },
    dispose() {
      releaseCharacterArtIn(scene);
      deltaSquad.dispose();
      route.remove();
      cancelGuide.remove();
      foley.dispose();
      removeEventListener('resize', resize);
      scene.traverse((o) => {
        o.geometry?.dispose();
        const surfaces = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of surfaces)
          if (m) {
            m.map?.dispose();
            m.dispose();
          }
      });
      renderer.dispose();
    },
  };
}
