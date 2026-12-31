import { primaryChannelActive } from '../../characters/runtime/hero-runtime.js';
import { huntLaunch, huntLairURL, huntTeam, completeHunt } from '../trails/hunt-records.js';
import { huntById } from '../trails/hunt-content.js';
import { createOffscreenThreats } from '../../combat/offscreen-threats.js';
import { createSoundCaptions } from '../../audio/sound-captions.js';
import { readinessCue, attackCue } from '../../ui/visual-cues.js';
import { installGamepad, controllerMovement } from '../../input/gamepad-controls.js';
import { updatePauseSettings } from '../../ui/pause-settings.js';
import { kaijuScoreMood } from './kaiju-music.js';
import { createKaijuSoundObserver, kaijuSoundAction } from './kaiju-sound-events.js';
import { createWorldFoley } from '../../audio/world-foley.js';
import { createCharacterAudio } from '../../audio/character-audio.js';
import { passiveRecoveryState } from '../../characters/runtime/hero-recovery.js';
import { createRecoveryHUD } from '../../ui/recovery-feedback.js';
import { nextKaijuObjective } from './kaiju-simulation.js';
import { readBattlePreferences, saveBattlePreferences } from '../../ui/battle-preferences.js';
import { abilityReadout } from '../../combat/ability-readout.js';
import { heroControlHints } from '../../characters/runtime/hero-control-hints.js';
import { observeCombatSoundSettings } from '../../audio/combat-sound-settings.js';
import { placeWorldLabel, objectiveBearing } from '../../ui/hud-layout.js';
import { shipReturnURL } from '../../ui/ship-return.js';
import { kaijuAttackReadout } from './kaiju-threats.js';
import { createVoiceAudio } from '../../audio/voice-audio.js';
import { createVoiceObserver } from '../../audio/voice-observer.js';
import { abilityCard } from '../../ui/heroes/battle-pause.js';
import { kaijuAbility } from './kaiju-abilities.js';
import { expansionInteractionMechanics, expansionInteractionReady } from './kaiju-expansion.js';
import { kaijuMovement, kaijuHealthSegments } from './kaiju-camera.js';
import { keepGameHostAwake } from '../../game/game-host.js';
import {
  createKaiju,
  recentKaijuDamage,
  beginKaiju,
  stepKaiju,
  fireKaiju,
  setKaijuPaused,
  currentPhase,
  currentHero,
  activeHealth,
  weakPoint,
  vulnerable,
  stationReady,
  targetReady,
  kaijuTargetColor,
} from './kaiju-simulation.js';
import { createKaijuWorld } from './kaiju-world.js';
import { recordKaijuClear } from './kaiju-records.js';
import { createKaijuAudio } from './kaiju-audio.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
const $ = (id) => document.getElementById(id);
export let encounter, world;
let huntRun = null;
const huntParams = new URLSearchParams(location.search);
const huntBoardURL = () => `hub.html?side=${huntRun?.config.hub || 'light'}&panel=hunt&return=1`;
const keys = new Set(),
  audio = createKaijuAudio();
const kaijuSounds = createKaijuSoundObserver(audio);
const recoveryHUDs = {};
let voicedHero = null;
function syncHeroVoice() {
  const hero = currentHero(encounter);
  if (hero !== voicedHero) {
    voicedHero = hero;
    voices.reset(hero);
    voiceObserver.reset();
    voices.emit('arrival');
    $('result-back').href = backURL();
  }
}
const characterAudio = createCharacterAudio();
const worldFoley = createWorldFoley();
let voiceBrood = [];
let voices,
  voiceObserver,
  voiceResult = false;
let mouseDown = false,
  guard = false,
  draggingCamera = false,
  hadPointerLock = false,
  pointer = { x: innerWidth / 2, y: innerHeight / 2 },
  previous = performance.now(),
  resultShown = false,
  victoryTime = 0,
  performanceMode = false;
const controls = () => {
  const x =
    Number(keys.has('KeyD') || keys.has('ArrowRight')) -
    Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  const z =
    Number(keys.has('KeyS') || keys.has('ArrowDown')) -
    Number(keys.has('KeyW') || keys.has('ArrowUp'));
  const movement = controllerMovement(x, z);
  return {
    ...kaijuMovement(movement.x, movement.z, world?.heading || 0),
    interact: keys.has('KeyF'),
    guard,
    jump: keys.has('Space'),
    dodge: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    ability: keys.has('KeyE'),
  };
};
function capturePointer() {
  if (navigator.userActivation && !navigator.userActivation.isActive) {
    $('kaiju-view').focus();
    return;
  }
  const result = $('kaiju-view').requestPointerLock?.();
  result?.catch?.(() => {});
}
function aimPosition() {
  return document.pointerLockElement === $('kaiju-view')
    ? { x: innerWidth / 2, y: innerHeight / 2 }
    : pointer;
}
function toggleView() {
  world.setView(world.viewMode === 'grounded' ? 'raised' : 'grounded');
  $('camera-view').textContent = `Camera: ${world.viewMode} · C to switch`;
}
function clearInput() {
  world?.clearScope?.();
  keys.clear();
  mouseDown = false;
  guard = false;
  draggingCamera = false;
}
function backURL() {
  if (huntRun) return shipReturnURL(huntBoardURL(), currentHero(encounter));
  return shipReturnURL(
    `hub.html?${new URLSearchParams({ panel: 'kaijuClash', ...encounter.config, side: encounter.config.hub })}`,
    currentHero(encounter)
  );
}
function pause() {
  if (encounter.status !== 'playing') return;
  setKaijuPaused(encounter, true);
  document.exitPointerLock?.();
  clearInput();
  $('pause-hint').textContent = currentPhase(encounter).instruction;
  const active = currentPhase(encounter).role;
  const reserve = active === 'saber' ? 'blaster' : 'saber';
  const teamCard = (role) => {
    const id = encounter.config[role];
    const member = encounter.team[role];
    return abilityCard(id, {
      remaining: member.cooldown,
      energy: member.energy,
      description: kaijuAbility(id).description,
    });
  };
  const more = document.createElement('details');
  const label = document.createElement('summary');
  label.textContent = 'Reserve · ' + heroes[encounter.config[reserve]].name;
  more.append(label, teamCard(reserve));
  $('pause-techniques').replaceChildren(teamCard(active), more);
  $('pause-menu').showModal();
  $('pause-menu').scrollTop = 0;
}
function resume() {
  $('pause-menu').close();
  clearInput();
  setKaijuPaused(encounter, false);
  previous = performance.now();
  capturePointer();
}
function restart() {
  if (huntRun) {
    const current = huntLaunch(huntParams, localStorage, 'lair');
    location.href = current ? huntLairURL(current) : backURL();
    return;
  }
  location.href = `kaiju.html?${new URLSearchParams({ ...encounter.config, ...encounter.practice, autodeploy: '1', ...(performanceMode ? { quality: 'performance' } : {}) })}`;
}
function init() {
  keepGameHostAwake();
  if (huntParams.has('hunt')) {
    $('fatal').hidden = false;
    $('fatal').textContent =
      'Standalone Hunt has been retired. Tracking is now part of the character field assignments.';
    const back = document.createElement('a');
    back.href = 'hub.html?panel=fieldAssignments';
    back.textContent = 'View character field assignments';
    $('fatal').append(document.createElement('br'), back);
    return;
  }
  encounter = createKaiju(
    huntRun
      ? {
          beast: huntById(huntRun.config.contract).beast,
          ...huntTeam(huntRun.config),
          difficulty: huntRun.config.difficulty,
          hub: huntRun.config.hub,
        }
      : Object.fromEntries(new URLSearchParams(location.search))
  );
  voices = createVoiceAudio({ hero: currentHero(encounter), onSettings: pause });
  voiceObserver = createVoiceObserver(voices);
  voicedHero = currentHero(encounter);
  world = createKaijuWorld($('kaiju-view'), encounter);
  const cameraPreferences = readBattlePreferences();
  const cameraSettings = () => {
    $('kaiju-sensitivity').value = cameraPreferences.sensitivity;
    $('kaiju-sensitivity-value').textContent = cameraPreferences.sensitivity.toFixed(1) + '×';
    $('kaiju-invert').checked = cameraPreferences.invertY;
    $('kaiju-reduce-motion').checked = cameraPreferences.reduceMotion;
    world.setCameraPreferences(cameraPreferences);
    saveBattlePreferences(cameraPreferences);
  };
  $('kaiju-sensitivity').oninput = (e) => {
    cameraPreferences.sensitivity = Number(e.target.value);
    cameraSettings();
  };
  $('kaiju-invert').onchange = (e) => {
    cameraPreferences.invertY = e.target.checked;
    cameraSettings();
  };
  $('kaiju-reduce-motion').onchange = (e) => {
    cameraPreferences.reduceMotion = e.target.checked;
    cameraSettings();
  };
  cameraSettings();
  performanceMode = new URLSearchParams(location.search).get('quality') === 'performance';
  const detail = () => {
    world.setPerformance(performanceMode);
    $('detail').textContent = performanceMode ? 'Detail: performance' : 'Detail: high';
    $('detail').setAttribute('aria-pressed', String(performanceMode));
  };
  $('detail').onclick = () => {
    performanceMode = !performanceMode;
    detail();
  };
  detail();
  $('result-back').href = backURL();
  const beast = encounter.beast;
  if (huntRun) {
    document.title = `Hunt · ${beast.name}`;
    document.querySelector('#kaiju-hud header .eyebrow').textContent =
      'SHIP SIMULATOR / HUNT · LAIR';
    $('kaiju-view').setAttribute('aria-label', 'Hunt lair battlefield');
  }
  $('beast-name').textContent = beast.name;
  if (encounter.practice) {
    document.querySelector('#kaiju-hud header .eyebrow').textContent =
      'PRACTICE · PHASE ' +
      encounter.practice.practicePhase +
      ' · ' +
      encounter.practice.practiceSpeed +
      '%';
    $('retry').textContent = $('result-retry').textContent = 'Retry phase';
  }
  $('beast-map').textContent = beast.world;
  $('briefing-title').textContent = `${beast.name} · ${beast.epithet}`;
  $('briefing-copy').textContent = huntRun
    ? `Hunt · ${huntById(huntRun.config.contract).name}. Your survey located the lair. ${beast.introduction}`
    : beast.introduction;
  for (const [i, p] of beast.phases.entries()) {
    const li = document.createElement('li'),
      title = document.createElement('strong'),
      text = document.createElement('p');
    title.textContent = `${i + 1}. ${p.role.toUpperCase()} · ${p.name}`;
    text.textContent = p.instruction;
    li.append(title, text);
    $('briefing-phases').append(li);
    const marker = document.createElement('span');
    marker.textContent = `${i + 1} · ${p.role.toUpperCase()}`;
    $('phase-track').append(marker);
  }
  for (const boundary of kaijuHealthSegments(encounter).boundaries) {
    const divider = document.createElement('i');
    divider.style.left = `${boundary * 100}%`;
    $('phase-dividers').append(divider);
  }
  $('camera-view').textContent = `Camera: ${world.viewMode} · C to switch`;
  $('camera-view').onclick = toggleView;
  for (const role of ['saber', 'blaster']) {
    const profile = heroes[encounter.config[role]],
      card = document.createElement('article');
    card.className = 'hero-card';
    card.id = `team-${role}`;
    card.innerHTML = `<div class="hero-identity"><img alt=""><div><strong></strong><b id="role-${role}"></b></div></div>
      <meter id="hp-${role}" min="0" max="180" value="180"></meter>
      <div class="active-meters"><div class="telemetry-row"><span>ENERGY</span><b id="energy-label-${role}"></b></div>
      <meter id="energy-${role}" min="0" max="100" value="100"></meter>
      <div class="ability-readout"><span id="ability-label-${role}"></span><b id="ability-state-${role}"></b>
      <progress id="ability-progress-${role}" max="1" value="1"></progress><small id="ability-effect-${role}" style="grid-column:1 / -1;color:#b9efce"></small></div></div>`;
    card.querySelector('img').src = profile.portrait;
    card.querySelector('img').alt = profile.name;
    card.querySelector('strong').textContent = profile.short || profile.name;
    card.querySelector('meter').setAttribute('aria-label', `${profile.name} health`);
    card.querySelector(`#energy-${role}`).setAttribute('aria-label', `${profile.name} energy`);
    card.querySelector('progress').setAttribute('aria-label', `${profile.name} ability readiness`);
    $('team').append(card);
    recoveryHUDs[role] = createRecoveryHUD(card.querySelector(`#hp-${role}`));
  }
  const abilityHelp = ['saber', 'blaster']
    .map(
      (role) =>
        `${heroes[encounter.config[role]].name}: ${kaijuAbility(encounter.config[role], role).description}`
    )
    .join(' ');
  $('team-techniques').textContent = abilityHelp;
  $('briefing').showModal();
  $('deploy').onclick = () => {
    $('briefing').close();
    beginKaiju(encounter);
    voices.reset(currentHero(encounter));
    voices.emit('arrival');
    $('result-back').href = backURL();
    clearInput();
    capturePointer();
    audio.handoff();
  };
  $('briefing').addEventListener('cancel', (e) => e.preventDefault());
  $('pause').onclick = pause;
  $('resume').onclick = resume;
  $('retry').onclick = $('result-retry').onclick = restart;
  $('pause-menu').addEventListener('cancel', (e) => {
    e.preventDefault();
    resume();
  });
  $('result').addEventListener('cancel', (e) => e.preventDefault());
  const updateSoundButton = () => {
    $('sound').textContent = audio.enabled ? 'Combat FX on' : 'Combat FX off';
    $('sound').setAttribute('aria-pressed', String(audio.enabled));
  };
  const stopSoundSettings = observeCombatSoundSettings(updateSoundButton);
  updateSoundButton();
  $('sound').onclick = async () => {
    await audio.toggle();
    updateSoundButton();
  };
  const unlockSound = () => {
    audio.unlock();
    audio.prepare(encounter.beast.id, [
      ...new Set(encounter.beast.phases.flatMap((p) => p.attacks).map(kaijuSoundAction)),
    ]);
  };
  addEventListener('pointerdown', unlockSound, { capture: true });
  addEventListener('keydown', unlockSound, { capture: true });
  addEventListener(
    'pagehide',
    () => {
      stopSoundSettings();
      removeEventListener('pointerdown', unlockSound, true);
      removeEventListener('keydown', unlockSound, true);
    },
    { once: true }
  );
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (encounter.status === 'playing') {
        e.preventDefault();
        pause();
      }
      return;
    }
    if (encounter.status === 'won' && e.code === 'Enter' && !resultShown) {
      e.preventDefault();
      result();
      return;
    }
    if (encounter.status !== 'playing') return;
    if (e.code === 'KeyC' && !e.repeat && !keys.has('KeyF')) {
      toggleView();
      return;
    }
    if (
      ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) &&
      e.code !== 'Tab'
    )
      e.preventDefault();
    if (!e.repeat || !['Space', 'KeyE', 'ShiftLeft', 'ShiftRight'].includes(e.code))
      keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  $('kaiju-view').addEventListener('pointerdown', (e) => {
    if (encounter.status !== 'playing') return;
    if (e.button === 1) {
      e.preventDefault();
      draggingCamera = true;
      return;
    }
    if (e.button === 0) {
      mouseDown = true;
      if (!keys.has('KeyF')) {
        const at = document.pointerLockElement
          ? { x: innerWidth / 2, y: innerHeight / 2 }
          : { x: e.clientX, y: e.clientY };
        const aim = world.aim(at.x, at.y);
        encounter.holdingF = false;
        if (fireKaiju(encounter, aim.target, aim.angle, aim.point))
          audio.shot(currentPhase(encounter).role === 'saber', currentHero(encounter));
      }
    }
    if (e.button === 2) guard = true;
    pointer = { x: e.clientX, y: e.clientY };
    if (!document.pointerLockElement && !e.gamepad) capturePointer();
  });
  addEventListener('pointermove', (e) => {
    if (
      encounter.status === 'playing' &&
      (document.pointerLockElement === $('kaiju-view') || draggingCamera || e.gamepad)
    )
      world.look(e.movementX, e.movementY, !!e.gamepad);
    pointer = { x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === $('kaiju-view');
    if (!locked && hadPointerLock && encounter.status === 'playing') pause();
    hadPointerLock = locked;
  });
  addEventListener('pointerup', (e) => {
    if (e.button === 0) mouseDown = false;
    if (e.button === 2) guard = false;
    if (e.button === 1) draggingCamera = false;
  });
  $('kaiju-view').addEventListener('contextmenu', (e) => e.preventDefault());
  $('kaiju-view').addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      world.zoom(Math.sign(e.deltaY) * 0.05);
    },
    { passive: false }
  );
  addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  addEventListener('blur', () => {
    clearInput();
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  addEventListener(
    'pagehide',
    () => {
      voices.dispose();
      audio.dispose();
      characterAudio.dispose();
      worldFoley.dispose();
      world.dispose();
    },
    { once: true }
  );
  if (huntParams.get('autodeploy') === '1' && !huntParams.has('hunt')) $('deploy').onclick();
  requestAnimationFrame(frame);
}
let labels = [],
  lastPhase = -1,
  lastContact = null,
  lastHealth = 180;
function hud(dt = 0) {
  const s = encounter,
    p = currentPhase(s),
    hp = activeHealth(s);
  $('boss-health').value = kaijuHealthSegments(s).value;
  $('boss-health').setAttribute(
    'aria-valuetext',
    `Phase ${s.phase + 1} of ${s.beast.phases.length}, ${Math.ceil(s.phaseHp)} armour health remaining`
  );
  $('phase-role').textContent =
    `${heroes[currentHero(s)].name} · ${p.role === 'blaster' ? 'RANGED' : p.role.toUpperCase()} LEADS`;
  $('phase-title').textContent = s.finalObjective
    ? s.finalObjective.kind === 'escape'
      ? 'Get the team out'
      : 'Capture the Zillo alive'
    : p.name;
  document.querySelector('footer .controls span').textContent = heroControlHints(currentHero(s), {
    blasterMode: s.player.blasterMode,
    kaiju: true,
  });
  let tell = document.getElementById('kaiju-attack-readout');
  if (!tell) {
    tell = document.createElement('aside');
    tell.id = 'kaiju-attack-readout';
    tell.setAttribute('role', 'status');
    tell.style.cssText =
      'position:fixed;top:335px;left:20px;width:270px;padding:12px;background:#101c29ed;border-left:4px solid #ffbf57;color:#fff;font:14px/1.5 system-ui;z-index:12;pointer-events:none';
    document.body.append(tell);
  }
  const warning = kaijuAttackReadout(s);
  tell.hidden = !warning || s.status !== 'playing';
  if (warning) {
    const cue = attackCue(warning.counter, warning.active);
    tell.style.borderStyle = cue.border;
    tell.style.borderColor = warning.active ? '#ff6559' : '#ffbf57';
    tell.textContent = `${cue.symbol} ${cue.phase} · ${warning.name} · ${warning.active ? 'IMPACT' : warning.remaining.toFixed(1) + 's'} — ${warning.counter}`;
  }
  $('phase-hint').textContent = s.finalObjective?.instruction || p.instruction;
  tell.style.top = `${Math.min(innerHeight - 250, document.querySelector('.phase-order').getBoundingClientRect().bottom + 10)}px`;
  $('counter-progress').textContent =
    `${s.completed}/${p.count} counters · ${vulnerable(s) ? 'WEAK POINT EXPOSED' : s.completed >= p.count ? 'Wait for attack recovery' : p.target}`;
  if (s.finalObjective)
    $('counter-progress').textContent =
      s.finalObjective.kind === 'escape'
        ? 'Reach extraction · both heroes return together'
        : `Capture field · ${Math.round((s.finalObjective.progress / 5) * 100)}% · stay inside the ring`;
  if (s.powerLink)
    $('counter-progress').textContent +=
      ` · LINK ${Math.max(0, s.powerLink.expires - s.phaseTime).toFixed(1)}s`;
  [...$('phase-track').children].forEach(
    (el, i) => (el.className = i < s.phase ? 'done' : i === s.phase ? 'active' : '')
  );
  for (const role of ['saber', 'blaster']) {
    $(`hp-${role}`).value = s.team[role].hp;
    recoveryHUDs[role].update(
      {
        hero: s.config[role],
        hp: s.team[role].hp,
        maxHp: 180,
        time: s.time,
        running: s.status === 'playing' && role === p.role,
      },
      dt
    );
    $(`team-${role}`).classList.toggle('active', role === p.role);
    const member = s.team[role],
      technique = kaijuAbility(s.config[role], role);
    $(`role-${role}`).textContent = `${Math.ceil(member.hp)} / 180`;
    $(`energy-${role}`).value = member.energy;
    $(`energy-label-${role}`).textContent = `${Math.floor(member.energy)} / 100`;
    $(`ability-label-${role}`).textContent =
      technique.id === 'weaponswap'
        ? `E · Swap · ${s.player.blasterMode ? 'BLASTER' : 'DARKSABER'}`
        : `E · ${technique.name}`;
    $(`ability-label-${role}`).title = technique.description;
    const active = role === p.role && s.abilityVisual?.outcome !== 'miss' ? s.heroAbility : null;
    const activeTime = active
      ? active.duration || active.tick
        ? active.remaining
        : active.pending > 0
          ? active.pending
          : 0
      : 0;
    const abilityUI = abilityReadout({
      name: technique.name,
      cooldown: member.cooldown,
      cooldownDuration: technique.cooldown,
      energy: member.energy,
      cost: technique.cost,
      active: activeTime,
    });
    $(`ability-state-${role}`).textContent = abilityUI.state;
    $(`ability-progress-${role}`).value = abilityUI.progress;
    $(`ability-effect-${role}`).textContent = [
      abilityUI.active,
      role === p.role && s.abilityFeedback,
      role === p.role && passiveRecoveryState(s.config[role], member.hp, 180, member.quiet).message,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  $('combat-time').textContent =
    `${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`;
  $('notice').textContent = s.messageTime > 0 ? s.message : '';
  $('interaction').hidden = !s.interaction;
  if (s.interaction) {
    $('interaction-progress').value = s.interaction.progress;
    $('interaction-name').textContent =
      s.targets.find((t) => t.id === s.interaction.id)?.name || '';
  }
  $('phase-transition').hidden = s.transition <= 0;
  if (s.transition > 0) {
    $('handoff-title').textContent = p.name;
    $('handoff-text').textContent =
      `${heroes[currentHero(s)].name} takes point · ${p.role.toUpperCase()} PHASE`;
  }
  if (lastPhase !== s.phase) {
    lastPhase = s.phase;
    $('world-labels').replaceChildren();
    labels = [];
    for (const t of [...s.targets, { id: 'weak' }, { id: 'finale' }]) {
      const el = document.createElement('span');
      el.className = `world-label${t.id === 'weak' ? ' weak' : ''}`;
      $('world-labels').append(el);
      labels.push({ id: t.id, el });
    }
    audio.handoff();
    clearInput();
  }
  const next = s.finalObjective || nextKaijuObjective(s);
  const occupiedLabels = [];
  const reservedLabels = [
    ...document.querySelectorAll(
      '.phase-order, .boss-bar, header > div, #kaiju-attack-readout, #interaction, #notice, #phase-transition, .voice-subtitle, .sound-captions, .commando-health'
    ),
  ]
    .filter((el) => !el.hidden && el.getBoundingClientRect().height > 0)
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
  for (const { id, el } of labels) {
    const t =
      id === 'finale'
        ? s.finalObjective
        : id === 'weak'
          ? weakPoint(s)
          : s.targets.find((t) => t.id === id);
    if (!t) {
      el.hidden = true;
      continue;
    }
    const distance = Math.hypot(t.x - s.player.x, t.z - s.player.z),
      projected = world.project({ ...t, y: t.y + 2.8 });
    // Keep a clamped bearing label even when the nearest required counter is outside the view.
    const visible =
      (!s.finalObjective || id === 'finale') &&
      !t.done &&
      (p.mechanic !== 'parry' || id === 'weak' || t.id === next?.id) &&
      (id !== 'weak' || vulnerable(s)) &&
      (id === next?.id || id === 'weak' || id === 'finale');
    el.hidden = !visible;
    el.classList.toggle('primary-objective', id === next?.id);
    el.classList.toggle('secondary-objective', id !== next?.id);
    if (visible) {
      const bearing = objectiveBearing(projected, { width: innerWidth, height: innerHeight });
      el.classList.toggle('edge-bearing', bearing.edge);
      el.textContent = `${bearing.edge ? bearing.arrow + ' ' + (projected.behind ? 'BEHIND' : '') + ' ' : ''}${id === 'weak' ? 'EXPOSED · ' : t.armed ? 'ARMED · ' : ''}${t.name} · ${Math.round(distance)}m${id !== 'finale' && distance < 3.5 && ['activate', 'gate', 'detonate', 'mine', 'winch', ...expansionInteractionMechanics].includes(p.mechanic) && !t.armed ? (stationReady(s, t) ? ' · HOLD F' : ' · WAIT FOR OPENING') : ''}`;
      if (id !== 'weak') {
        const ready = id === 'finale' || stationReady(s, t) || targetReady(s, t);
        const cue = readinessCue(ready);
        el.textContent = `${cue.symbol} ${cue.label} · ${el.textContent}`;
        el.style.borderColor = id === 'finale' ? '#69dfff' : kaijuTargetColor(s, t);
      }
      const placement = placeWorldLabel(
        bearing,
        { width: el.offsetWidth, height: el.offsetHeight },
        { width: innerWidth, height: innerHeight },
        reservedLabels,
        occupiedLabels
      );
      if (!placement) {
        el.hidden = true;
        continue;
      }
      occupiedLabels.push(placement);
      el.style.left = `${placement.x + placement.width / 2}px`;
      el.style.top = `${placement.y + placement.height}px`;
    }
  }
  kaijuSounds.update(s);
  const contact = s.effects.findLast((e) => e.type === 'deflect');
  if (contact && contact !== lastContact) audio.ricochet(contact);
  lastContact = contact;
  if (hp.hp < lastHealth) audio.impact();
  lastHealth = hp.hp;
}
function result() {
  if (resultShown) return;
  resultShown = true;
  clearInput();
  document.exitPointerLock?.();
  const won = encounter.status === 'won';
  $('result-title').textContent = won
    ? `${encounter.beast.name} neutralized`
    : 'The team needs another approach';
  $('result-copy').textContent =
    `${won ? 'All three phases cleared.' : `Reached phase ${encounter.phase + 1}. ${currentPhase(encounter).instruction}`} ${Math.floor(encounter.time)} seconds · ${encounter.hits} weak-point hits · ${encounter.parries} parries · ${encounter.dodges} dodges · ${encounter.supportHits} partner assists. Campaign progress, lives and credits are unchanged.`;
  if (!won) {
    const hits = recentKaijuDamage(encounter);
    if (hits.length) $('result-copy').append(' Last 10 seconds · ' + hits.join(' / '));
  }
  if (encounter.practice) {
    if (won) {
      $('result-title').textContent = 'Practice phase cleared';
      $('result-copy').textContent =
        currentPhase(encounter).name + ' · ' + Math.round(encounter.time) + ' simulation seconds';
    }
    $('save-note').textContent = 'Practice does not change your clear record.';
  } else if (won) {
    try {
      if (huntRun) {
        if (!completeHunt(localStorage, huntRun.id, encounter))
          throw Error('This Hunt was already recorded or replaced.');
        $('save-note').textContent =
          `Complete Hunt and best combined time saved · ${Math.round(huntRun.trace.seconds + encounter.time)}s.`;
        $('result-retry').textContent = 'Back to Hunt board';
      } else {
        recordKaijuClear(encounter, localStorage);
        $('save-note').textContent = 'Simulator clear and best time saved for this player.';
      }
    } catch (e) {
      $('save-note').textContent =
        `The fight is won, but its simulator record could not be saved: ${e.message}`;
    }
  }
  if (huntRun && !won)
    $('save-note').textContent =
      'Your survey remains complete. Retry the lair or resume it later from the Hunt board.';
  $('result').showModal();
}
const soundCaptions = createSoundCaptions();
const offscreenThreats = createOffscreenThreats();
function frame(now) {
  audio.setActive(
    (encounter.status === 'playing' || (encounter.status === 'won' && victoryTime < 6)) &&
      !document.hidden
  );
  const soundForward = world.camera.getWorldDirection(world.camera.position.clone());
  audio.setListener(world.camera.position, soundForward);
  voices.setListener(world.camera.position, soundForward);
  const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  characterAudio.update(dt, {
    hero: currentHero(encounter),
    saber:
      (currentPhase(encounter).role === 'saber' && !encounter.player.blasterMode) ||
      (['sidious', 'plagueis'].includes(currentHero(encounter)) && guard),
    jet:
      encounter.player.jetting ||
      (encounter.heroAbility?.kind === 'jet' && encounter.heroAbility.remaining > 0) ||
      (currentHero(encounter) === 'bokatan' && encounter.player.y > 0),
    active: encounter.status === 'playing',
  });
  if (!document.hidden) {
    const input = controls();
    syncHeroVoice();
    const voiceHero = currentHero(encounter);
    if (
      encounter.status === 'playing' &&
      !input.interact &&
      input.ability &&
      activeHealth(encounter).energy < kaijuAbility(voiceHero, currentPhase(encounter).role).cost
    )
      voices.emit('energy', { speaker: voiceHero });
    const secondaryShots = encounter.secondaryShots || 0;
    const secondaryOrigin = { ...encounter.player };
    stepKaiju(encounter, input, dt);
    soundCaptions.update(dt, encounter.status === 'playing', encounter.player, soundForward);
    offscreenThreats.update(
      encounter.status === 'playing',
      encounter.player,
      world.camera,
      encounter.attack && encounter.recovery <= 0 && !encounter.transition
        ? [{ position: encounter.boss, name: encounter.beast.name }]
        : []
    );
    if ((encounter.secondaryShots || 0) > secondaryShots) audio.lightning(secondaryOrigin);
    worldFoley.update(dt, {
      position: encounter.player,
      biome: encounter.beast.biome,
      hero: currentHero(encounter),
      grounded: encounter.player.y === 0,
      active: encounter.status === 'playing' && encounter.transition <= 0,
    });
    syncHeroVoice();
    voiceObserver.observe({
      hero: currentHero(encounter),
      hp: activeHealth(encounter).hp,
      maxHp: 180,
      kills: encounter.minionKills || 0,
      completed: encounter.phase * 100 + encounter.completed,
      cooldown: activeHealth(encounter).cooldown,
      attacks: 0,
      attackCooldown: encounter.player.shot || 0,
    });
    if (!voiceResult && ['won', 'lost'].includes(encounter.status)) {
      voiceResult = true;
      voices.emit(encounter.status === 'won' ? 'win' : 'fail', { speaker: currentHero(encounter) });
    }
    voices.update(dt, {
      active: encounter.status !== 'paused' && encounter.status !== 'briefing',
      mood: kaijuScoreMood(encounter),
      musicIntensity: encounter.transition > 0 ? 0.55 : encounter.recovery > 0 ? 0.8 : 1,
      interacting: !!encounter.interaction && input.interact && encounter.status === 'playing',
      interactionKind: currentPhase(encounter).mechanic,
      chatter: encounter.status === 'playing' && encounter.transition <= 0,
      missionContext:
        encounter.attack || encounter.hazards.some((h) => h.age < h.warning + h.duration)
          ? 'danger'
          : 'combat',
      quiet: input.interact || encounter.transition > 0,
    });
    const at = aimPosition();
    const aim = world.aim(at.x, at.y);
    $('kaiju-reticle').hidden = encounter.status !== 'playing' || encounter.transition > 0;
    $('kaiju-reticle').style.left = `${at.x}px`;
    $('kaiju-reticle').style.top = `${at.y}px`;
    encounter.player.channel = primaryChannelActive(currentHero(encounter), {
      fire: mouseDown,
      guard,
      working: input.interact,
      active: encounter.status === 'playing' && encounter.transition <= 0,
      energy: activeHealth(encounter).energy,
    });
    encounter.player.lightningTo = { x: aim.point.x, y: aim.point.y, z: aim.point.z };
    if (encounter.status === 'playing' && !input.interact && encounter.transition <= 0) {
      encounter.player.yaw = aim.angle;
      encounter.player.aimPoint = { x: aim.point.x, y: aim.point.y, z: aim.point.z };
      if (mouseDown && fireKaiju(encounter, aim.target, aim.angle, aim.point))
        audio.shot(currentPhase(encounter).role === 'saber', currentHero(encounter));
    }
    syncHeroVoice();
    for (const m of voiceBrood)
      if (m.hp <= 0) {
        voices.emit('kill');
        voices.emit('death', { speaker: 'enemy-creature', position: m });
      }
    voiceBrood = [...encounter.minions];
    for (const key of ['KeyE', 'ShiftLeft', 'ShiftRight']) keys.delete(key);
    if (encounter.status !== 'paused') {
      world.update(dt, voices.speech);
    }
    updatePauseSettings(
      $('pause-menu'),
      encounter.status === 'paused',
      encounter.status === 'playing'
    );
    hud(dt);
    if (encounter.status === 'won') {
      victoryTime += dt;
      $('notice').textContent = 'KAIJU NEUTRALIZED · team victory · Enter to debrief';
      if (victoryTime >= 4.5 || keys.has('Enter')) result();
    } else if (encounter.status === 'lost') result();
  }
  requestAnimationFrame(frame);
}
try {
  init();
} catch (e) {
  $('fatal').hidden = false;
  $('fatal').textContent = huntParams.has('hunt')
    ? `Hunt could not start: ${e.message}`
    : `Kaiju Clash could not start: ${e.message}. Return to the menu or reload with hardware acceleration enabled.`;
  const back = document.createElement('a');
  back.href = 'index.html';
  back.textContent = 'Back to menu';
  $('fatal').append(document.createElement('br'), back);
  console.error(e);
}

installGamepad(document.getElementById('kaiju-view'));
