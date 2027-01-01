import { deckCover, practiceFloor, frameTest, testViews } from './test-floor.js';
import { adaptiveResolution } from '../../ui/adaptive-resolution.js';
import { THREE as T } from '../../world/geometry/frontlines-primitives.js';
import { arenaProfile } from '../arena/arena-content.js';
import { buildFlightDeck } from '../arena/flight-deck.js';
import { animateActor } from '../../characters/models/shared-character-actors.js';
import {
  installCharacterSkin,
  updateCharacterSkin,
} from '../../characters/models/character-skin.js';
import { registerCharacterFeet } from '../../characters/animation/character-footwork.js';
import { disposeCharacterArt } from '../../characters/models/character-assets.js';
import { setEnemyReaction } from '../../combat/enemy-reactions.js';
import { createImpactEffects } from '../../combat/impact-effects.js';
import { animateKaiju } from '../kaiju/kaiju-models.js';
import { createKaijuEffectPool } from '../kaiju/kaiju-effect-pool.js';
import { drawKaijuAttack } from '../kaiju/kaiju-attack-effects.js';
import { startRound, duration, arenaId } from './lab-round.js';
import { studies, studyRig } from './study-models.js';

const $ = (id) => document.getElementById(id);
const views = ['Director', 'Shoulder', 'Opponent', 'Wide'];
const step = 1 / 60;
const position = (unit, y = 0) => new T.Vector3(unit.x, unit.y + y, unit.z);

function arena(renderer, environment) {
  const scene = new T.Scene();
  scene.background = new T.Color('#091728');
  scene.environment = environment;
  scene.environmentIntensity = 0.72;
  const profile = arenaProfile(arenaId);
  buildFlightDeck(scene, { id: arenaId, ground: profile.ground }, profile);
  const key = new T.DirectionalLight('#ffe7c9', 3.6);
  key.position.set(-8, 13, 8);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -16, right: 16, bottom: -16, top: 16, far: 52 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.022;
  key.shadow.bias = -0.00028;
  const rim = new T.DirectionalLight('#90c8ff', 3.1);
  rim.position.set(3, 5, -8);
  scene.add(key, rim, new T.HemisphereLight('#d8ecff', '#8f7b72', 1.28));
  renderer.setPixelRatio(Math.min(1.25, devicePixelRatio));
  renderer.autoClear = true;
  return scene;
}

function createPair(scene, kind, build) {
  return [false, true].map((after) => {
    const group = new T.Group();
    scene.add(group);
    const hero = studyRig('commandos', after, group);
    const enemy = studyRig(kind, after, group, build);
    installCharacterSkin(hero);
    registerCharacterFeet(hero);
    if (kind !== 'reek') registerCharacterFeet(enemy);
    return { group, hero, enemy };
  });
}

function pose(rig, unit, time, dt) {
  const moving = Math.min(
    1,
    Math.hypot(rig.root.position.x - unit.x, rig.root.position.z - unit.z) / Math.max(0.001, dt * 3)
  );
  rig.root.position.set(unit.x, unit.y, unit.z);
  rig.root.rotation.set(0, unit.yaw, 0);
  rig.aiming = true;
  if (rig.reaction) rig.reaction.remaining -= dt;
  const recoil = Math.max(0, 1 - (time - (rig.lastShot ?? -1)) / 0.165);
  animateActor(rig, time, moving, 0, false, unit.reload > 0 ? 1 - unit.reload / 1.65 : -1);
  if (rig.kind === 'probe') {
    rig.body.position.y = Math.sin(time * 3.5) * 0.12;
    rig.body.rotation.x = 0.08 * recoil;
  } else if (rig.kind === 'spider') {
    rig.body.position.z = 0.084 * recoil;
  } else if (!rig.skin) {
    // Shoulder and wrist counter-rotate so the barrel follows the target.
    rig.arms[1].rotation.set(1.37 + recoil * 0.09, 0, 0);
    rig.weapon.rotation.set(-1.37, 0, 0);
    if (rig.kind === 'heavy') rig.arms[0].rotation.x = 1.39 + recoil * 0.07;
    else rig.arms[0].rotation.x = 0.7 + Math.sin(time * 4) * 0.073;
    rig.body.rotation.x -= recoil * 0.048;
  } else {
    rig.muzzleFlash.visible = recoil > 0.63;
    rig.body.rotation.x -= recoil * 0.042;
    updateCharacterSkin(rig);
  }
}

// Keep the subjects in the same part of the frame as they circle each other.
// Switching the model never touches the match, the camera or the shot clock.
function frameFight(camera, round, view, focusHero, giant) {
  const {
    hero,
    enemy,
    match: { time: t },
  } = round;
  const player = position(hero, 1.32),
    foe = position(enemy, giant ? 3.68 : enemy.kind === 'probe' ? 1.54 : 1.22);
  const axis = player.clone().sub(foe).setY(0).normalize();
  const side = new T.Vector3(axis.z, 0, -axis.x);
  const shot =
    view ||
    (t < 3.6 ? (focusHero ? 4 : 2) : t < 6.1 ? 1 : t < 9.4 ? (focusHero ? 2 : 4) : t < 12 ? 3 : 2);
  const fit = Math.max(1, 1.16 / camera.aspect);
  const aim = foe.clone();
  if (shot === 1) {
    camera.position.copy(player).addScaledVector(axis, 3.62).addScaledVector(side, 1);
    camera.position.y += 1.14;
    aim.lerp(player, 0.24);
  } else if (shot === 3) {
    aim.lerp(player, 0.5);
    const span = player.distanceTo(foe) + (giant ? 14 : 5);
    camera.position
      .copy(aim)
      .addScaledVector(side, span * 0.68 * fit)
      .addScaledVector(axis, span * 0.18);
    camera.position.y += span * 0.225;
  } else {
    const reverse = shot === 4;
    if (reverse) aim.copy(player);
    const size = reverse ? 1 : giant ? 4.75 : enemy.kind === 'spider' ? 1.21 : 1.06;
    const sweep = 0.51 + 0.25 * Math.sin(t * 0.83);
    camera.position
      .copy(aim)
      .addScaledVector(axis, (reverse ? -1 : 1) * 3.78 * size * fit)
      .addScaledVector(side, sweep * 3.75 * size * fit);
    camera.position.y += (0.36 + 0.35 * Math.sin(t * 0.65)) * size;
  }
  camera.lookAt(aim);
}

export function openTrial(renderer, environment, initial, play = false) {
  const scene = arena(renderer, environment);
  const adjustResolution = adaptiveResolution(renderer);
  const stage = $('stage'),
    canvas = renderer.domElement;
  const camera = new T.PerspectiveCamera(44, 1, 0.045, 240);
  const impacts = createImpactEffects(scene);
  const practice = play ? practiceFloor(scene, impacts) : null;
  const buildMenu = $('build');
  let build = buildMenu.value,
    driving = play;
  const hazardRoot = new T.Group();
  scene.add(hazardRoot);
  const pool = createKaijuEffectPool(hazardRoot);
  const keys = new Set();
  let drag;
  const bolts = [];
  let selected,
    kind,
    round,
    pair = [],
    upgraded = true,
    manual = play,
    held = false,
    paused = false,
    ended = false;
  let last = 0,
    carry = 0,
    serial = 0,
    view = 0,
    aftermath = 0,
    dirty = true;
  const focus = () => selected === 'commandos';
  const giant = () => kind === 'reek';
  const hud = (name, value) => ($(name).textContent = String(value));
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function showVersion(after) {
    upgraded = after;
    $('before').setAttribute('aria-pressed', String(!after));
    $('after').setAttribute('aria-pressed', String(after));
    pair.forEach((p, i) => (p.group.visible = i === Number(after)));
    dirty = true;
  }
  function announce() {
    $('outcome').hidden = !paused && !ended;
    hud(
      'outcome',
      ended
        ? round.enemy.dead
          ? 'Target destroyed'
          : round.hero.down
            ? 'Commando down'
            : 'Trial complete'
        : 'Paused'
    );
    hud('freeze', paused ? 'Resume' : 'Pause');
    $('freeze').disabled = ended;
    $('score').hidden = driving;
    $('practice-score').hidden = !driving;
    hud('fire', driving && giant() ? 'Charge' : 'Hold to fire');
    hud('pilot', play ? (driving ? 'Spar' : 'Drive model') : manual ? 'Watch AI' : 'Take control');
    $('fire').hidden = !manual;
    hud('lens', (driving ? testViews : views)[view]);
    hud(
      'summary',
      driving
        ? 'WASD to move, ← → to steer or drag to drive. Hold Space to ' +
            (giant() ? 'charge through' : 'shoot') +
            ' the gold targets.'
        : manual
          ? 'Move with WASD or drag on the arena. Hold Space or Fire to shoot. Aim locks onto your opponent.'
          : '15-second AI skirmish. Switch models mid-fight or take control of the commando.'
    );
    dirty = true;
  }
  function release() {
    keys.clear();
    held = false;
    drag = null;
  }
  function links() {
    const suffix = buildMenu.hidden ? '' : '&build=' + build;
    $('watch').href =
      'model-lab.html' + (buildMenu.hidden ? '' : '?build=' + build) + '#' + selected;
    $('play').href = (play ? '?combat=' : '?play=') + selected + suffix;
    history.replaceState(null, '', (play ? '?play=' : '?combat=') + selected + suffix);
  }
  function restart(id) {
    const change = selected !== id;
    selected = id;
    if (change) $('loading').hidden = false;
    kind = focus() ? 'heavy' : id;
    release();
    const first = !round;
    round = startRound(kind, play);
    if (first) deckCover(scene, round.match.solids);
    practice?.reset(driving);
    if (driving) {
      round.match.bolts = [];
      Object.assign(round.hero, { x: 0, z: 6, yaw: 0 });
    }
    paused = ended = false;
    last = carry = serial = aftermath = 0;
    impacts.reset();
    pool.begin(hazardRoot);
    pool.end();
    if (change) {
      for (const p of pair) disposeCharacterArt(p.group);
      pair = createPair(scene, kind, build);
      view = manual && !driving ? 1 : 0;
    }
    for (const p of pair)
      for (const rig of [p.hero, p.enemy]) {
        rig.root.visible = !driving || (focus() ? rig === p.hero : rig === p.enemy);
        rig.weightMotion = null;
        rig.lastShot = -1;
        rig.reaction = null;
        rig.presentationMotion = null;
        rig.root.rotation.set(0, driving && giant() && rig === p.enemy ? Math.PI : 0, 0);
      }
    if (driving) practice.step(round, 0, { forward: 0, side: 0 }, giant(), pair, focus());
    showVersion(upgraded);
    for (const b of document.querySelectorAll('[data-model]'))
      b.setAttribute('aria-pressed', String(b.dataset.model === id));
    buildMenu.hidden = !['droid', 'sniper', 'reek'].includes(id);
    links();
    hud('title', driving ? studies[id].title : 'Commando vs ' + studies[kind].title);
    hud('opponent', studies[kind].title);
    announce();
    draw(0);
  }
  function feedback() {
    const { match, hero, enemy } = round;
    for (const event of match.events) {
      if (event.id <= serial) continue;
      serial = event.id;
      const pilot = event.owner === hero.id;
      const point = position(event, pilot ? 1.52 : giant() ? 2.95 : 1.4);
      const target = pilot ? enemy : hero;
      const direction = position(target, 1.3).sub(point).normalize();
      if (event.type === 'impact') {
        impacts.hit(point.setY(event.y), event.color || '#ffbb69');
      } else if (event.type === 'hit') {
        for (const p of pair) setEnemyReaction(pilot ? p.hero : p.enemy, 'hit', 0.24);
      } else if (event.type === 'shot' || event.type === 'rocket') {
        for (const p of pair) (pilot ? p.hero : p.enemy).lastShot = match.time;
        const rig = pair[Number(upgraded)][pilot ? 'hero' : 'enemy'];
        if (pilot) rig.muzzleFlash.getWorldPosition(point);
        else if (rig.weapon.parent && rig.weapon.visible)
          rig.weapon.localToWorld(point.set(0, 0.03, kind === 'sniper' ? -1.14 : -0.59));
        else point.addScaledVector(direction, 0.86);
        impacts.muzzle(point, event.color || '#ffb955');
      } else if (event.type === 'blast' || event.type === 'defeat') {
        impacts.blast(position(event, event.type === 'blast' ? 0.1 : 1.17), 0.76);
      }
    }
  }
  function projectiles() {
    const shots = round.match.bolts;
    while (bolts.length < shots.length) {
      const bolt = new T.Mesh(
        new T.CylinderGeometry(0.043, 0.043, 1.52, 7).rotateX(Math.PI / 2),
        new T.MeshBasicMaterial()
      );
      scene.add(bolt);
      bolts.push(bolt);
    }
    for (const [i, bolt] of bolts.entries()) {
      const b = shots[i];
      bolt.visible = !!b;
      if (!b) continue;
      bolt.position.set(b.x, b.y, b.z);
      bolt.lookAt(b.x + b.vx, b.y + b.vy, b.z + b.vz);
      bolt.material.color.set(b.color).multiplyScalar(3.5);
    }
  }
  function draw(dt) {
    const { hero, enemy, match } = round;
    if (driving) {
      for (const p of pair) {
        if (giant()) animateKaiju(p.enemy, enemy.arenaGiant.state, dt);
        else pose(focus() ? p.hero : p.enemy, hero, match.time, dt);
      }
      impacts.update(dt);
      projectiles();
      hud('practice-score', 'Dawnwatch  ·  Targets  ' + practice.hits);
      return;
    }
    for (const p of pair) {
      pose(p.hero, hero, match.time, dt);
      if (giant()) {
        animateKaiju(p.enemy, enemy.arenaGiant.state, dt);
      } else {
        pose(p.enemy, enemy, match.time, dt);
        if (enemy.dead) {
          p.enemy.root.rotation.x = -Math.min(1.5, aftermath * 3.5);
          p.enemy.root.position.y += Math.min(0.41, aftermath);
        }
      }
    }
    if (giant()) {
      const state = enemy.arenaGiant.state;
      pool.begin(hazardRoot);
      for (const hazard of state.hazards) drawKaijuAttack(state, hazard, hazardRoot, pool.tools);
      pool.end();
    }
    impacts.update(dt);
    projectiles();
    for (const [id, bar, u] of [
      ['hp', 'left-health', hero],
      ['enemy-hp', 'right-health', enemy],
    ]) {
      $(bar).max = u.maxHp;
      $(bar).value = u.hp;
      hud(id, Math.ceil(u.hp));
    }
    hud('time', play ? 'Spar' : Math.max(0, duration - match.time - aftermath).toFixed(1) + 's');
  }
  function tick(now) {
    const dt = last ? Math.min(0.12, (now - last) / 1000) : 0;
    last = now;
    if (!paused && !ended) {
      adjustResolution(now);
      carry += dt;
      const input = manual
        ? {
            turn:
              driving && drag
                ? -drag.side
                : Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')),
            side:
              !driving && drag ? drag.side : Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
            forward: drag?.forward ?? Number(keys.has('KeyW')) - Number(keys.has('KeyS')),
            fire: held || keys.has('Space'),
          }
        : null;
      while (carry >= step) {
        if (driving) practice.step(round, step, input, giant(), pair, focus());
        else if (!round.finished) {
          round.step(step, input);
          feedback();
        } else aftermath += step;
        carry -= step;
      }
      draw(dt);
      if (aftermath > (round.enemy.dead ? 0.73 : 0.1)) {
        if (play) restart(selected);
        else {
          ended = true;
          announce();
        }
      }
      dirty = true;
    }
    if (dirty) {
      if (driving) frameTest(camera, round, giant(), view);
      else frameFight(camera, round, view, focus(), giant());
      renderer.render(scene, camera);
      $('loading').hidden = true;
      dirty = false;
    }
    requestAnimationFrame(tick);
  }
  function pause() {
    if (ended) return;
    paused = !paused;
    last = 0;
    release();
    announce();
  }
  function cycle() {
    view = (view + 1) % views.length;
    announce();
  }
  stage.dataset.view = 'fight';
  document.querySelector('.labels').hidden = true;
  $('studio-actions').hidden = true;
  $('score').hidden = $('fight-actions').hidden = false;
  canvas.setAttribute('aria-label', 'Arena combat preview');
  hud('watch', '‹ Inspect models');
  const help = document.querySelectorAll('footer span');
  help[0].textContent = 'Dawnwatch · Local simulation · Boosted target health';
  help[1].textContent = 'C  Camera   ·   P  Pause   ·   R  Replay   ·   Esc  Studio';
  if (play) {
    hud('play', 'Watch combat');
    hud('replay', 'Reset');
    help[0].textContent = 'Dawnwatch · Untimed · No progress saved';
    help[1].textContent = 'C  Camera   ·   P  Pause   ·   R  Reset   ·   Esc  Studio';
  }
  buildMenu.onchange = () => {
    buildMenu.blur();
    build = buildMenu.value;
    // Keep the old simulation and camera alive when switching meshes.
    const old = pair[1].enemy;
    const enemy = studyRig(kind, true, pair[1].group, build);
    if (!giant()) registerCharacterFeet(enemy);
    enemy.root.visible = old.root.visible;
    enemy.root.position.copy(old.root.position);
    enemy.root.rotation.copy(old.root.rotation);
    enemy.lastShot = old.lastShot;
    disposeCharacterArt(old.root);
    pair[1].enemy = enemy;
    showVersion(true);
    links();
    draw(0);
    last = 0;
  };
  $('pilot').onclick = () => {
    if (play) {
      driving = !driving;
      view = driving ? 0 : 1;
      restart(selected);
      return;
    }
    manual = !manual;
    view = manual ? 1 : 0;
    release();
    if (ended) restart(selected);
    else announce();
  };
  $('before').onclick = () => showVersion(false);
  $('after').onclick = () => showVersion(true);
  $('freeze').onclick = pause;
  $('lens').onclick = cycle;
  $('replay').onclick = () => restart(selected);
  canvas.onpointerdown = (e) => {
    if (!manual || paused || ended || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, side: 0, forward: 0 };
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.side = T.MathUtils.clamp((e.clientX - drag.x) / 55, -1, 1);
    drag.forward = T.MathUtils.clamp((drag.y - e.clientY) / 55, -1, 1);
  };
  canvas.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  $('fire').onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    held = true;
  };
  $('fire').onlostpointercapture = () => (held = false);
  document
    .querySelectorAll('[data-model]')
    .forEach((b) => (b.onclick = () => restart(b.dataset.model)));
  addEventListener('keydown', (e) => {
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      (e.target === buildMenu && e.code.startsWith('Arrow'))
    )
      return;
    if (driving && e.code.startsWith('Arrow')) e.preventDefault();
    if (e.code === 'Space' && manual) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') location.href = $('watch').href;
    if (e.code === 'KeyC') cycle();
    if (e.code === 'KeyP') pause();
    if (e.code === 'KeyR') restart(selected);
    if (!paused) keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused && !ended) pause();
  });
  restart(initial);
  resize();
  new ResizeObserver(resize).observe(stage);
  requestAnimationFrame(tick);
}
