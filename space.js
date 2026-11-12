import {
  createSpaceCombat,
  spaceStageNames,
  spaceTargets,
  spaceObjective,
  spaceLeadPoint,
  flightForward,
  stepSpaceCombat,
  setSpacePaused,
  advanceSpaceStage,
} from './space-combat.js';
import {
  readSpaceOperations,
  spaceLaunch,
  claimSpaceOperation,
  saveSpaceStage,
} from './space-records.js';
import { createSpaceWorld } from './space-world.js';
import { createVoiceAudio } from './voice-audio.js';
import { createKaijuAudio } from './kaiju-audio.js';
import { CombatAudio } from './combat-audio.js';
import { installGamepad, controllerMovement } from './gamepad-controls.js';
import { playerSaves } from './player-saves.js';
import { shipReturnURL } from './ship-return.js';
import { createSoundCaptions } from './sound-captions.js';
import { keepGameHostAwake } from './game-host.js';
const $ = (id) => document.getElementById(id),
  keys = new Set(),
  canvas = $('space-view');
let run,
  sim,
  world,
  voices,
  shots,
  sounds,
  captions,
  baseSeconds = 0,
  baseKills = 0,
  started = false,
  fire = false,
  drag = false,
  lookX = 0,
  lookY = 0,
  cycle = false,
  previous = performance.now(),
  saveClock = 0,
  pendingSave = null,
  fatal = false,
  disposed = false,
  noticeClock = 0,
  gamepad = false,
  hadPointerLock = false;
const panel = $('space-panel');
function clearInput() {
  keys.clear();
  fire = drag = false;
  lookX = lookY = 0;
  cycle = false;
}
function notice(text, duration = 2.5) {
  $('flight-notice').textContent = text;
  $('flight-notice').hidden = false;
  noticeClock = duration;
}
function showPanel(title, copy, buttons = []) {
  clearInput();
  document.exitPointerLock?.();
  panel.hidden = false;
  $('panel-title').textContent = title;
  $('panel-copy').textContent = copy;
  for (const id of ['deploy-space', 'resume', 'continue-space', 'retry-space', 'retry-save'])
    $(id).hidden = !buttons.includes(id);
  $('brief-controls').hidden = !buttons.includes('deploy-space') && !buttons.includes('resume');
  const focus = buttons[0] ? $(buttons[0]) : $('space-back');
  requestAnimationFrame(() => focus.focus());
}
function save(stage, onSaved, defeat = false) {
  if (!run || fatal) return false;
  const seconds = baseSeconds + sim.time,
    kills = baseKills + sim.kills;
  pendingSave = () => {
    try {
      run = saveSpaceStage(localStorage, run.id, stage, seconds, kills, {
        defeat,
        attempt: run.attempt,
      });
      pendingSave = null;
      $('save-error').hidden = true;
      saveClock = 0;
      if (onSaved) onSaved();
      else if (sim.status === 'paused')
        showPanel('Flight paused', 'Progress saved. Resume when ready.', ['resume']);
      return true;
    } catch (e) {
      setSpacePaused(sim, true);
      clearInput();
      $('save-error').hidden = false;
      $('save-error').textContent = e.message;
      showPanel(
        'Progress could not be saved',
        'Your last secured stage is retained. Retry saving or return to the station in the active player tab.',
        ['retry-save']
      );
      return false;
    }
  };
  return pendingSave();
}
function pause() {
  if (!started || !sim || sim.status !== 'playing') return;
  setSpacePaused(sim, true);
  save(sim.stage, () =>
    showPanel(
      'Flight paused',
      'Secured stages are saved. Returning to the ship lets you resume this stage.',
      ['resume']
    )
  );
  voices.update(0, { active: false });
  shots.setActive(false);
  sounds.setActive(false);
}
function resume() {
  if (fatal || pendingSave || sim.status !== 'paused') return;
  clearInput();
  setSpacePaused(sim, false);
  panel.hidden = true;
  shots.setActive(true);
  sounds.setActive(true);
  previous = performance.now();
  canvas.focus();
}
function resetFlightPresentation() {
  world.resetCamera();
  world.update(sim, 0);
  captions?.dispose();
  captions = createSoundCaptions();
}
function resupply() {
  if (pendingSave || fatal) return;
  if (advanceSpaceStage(sim)) {
    resetFlightPresentation();
    panel.hidden = true;
    previous = performance.now();
    shots.setActive(true);
    sounds.setActive(true);
    notice('FIELD RESUPPLY · HULL, SHIELDS AND TORPEDOES RESTORED');
    voices.emit('arrival');
  }
}
function retry() {
  if (pendingSave || fatal) return;
  try {
    run = claimSpaceOperation(localStorage, run.id);
    baseSeconds = run.seconds;
    baseKills = run.kills;
    sim = createSpaceCombat(run.config, run.stage);
    resetFlightPresentation();
    panel.hidden = true;
    started = true;
    clearInput();
    previous = performance.now();
    shots.setActive(true);
    sounds.setActive(true);
    voices.emit('arrival');
  } catch (e) {
    showPanel('Operation unavailable', e.message);
  }
}
function handle(event) {
  world.effect(event);
  if (event.type === 'laser') shots.shot(false);
  if (['hurt', 'collision', 'escort-hit'].includes(event.type)) sounds.play('hit');
  if (event.type === 'impact') sounds.play('enemy-hit', event);
  if (event.type === 'armour') notice('SHIELDED · destroy the blue-marked systems first.', 1.2);
  if (event.type === 'explosion') {
    sounds.play('explosion', event);
    voices.emit('kill');
  }
  if (event.type === 'torpedo') sounds.play('rocket');
  if (event.type === 'missile') {
    notice(
      event.target === 'escort'
        ? 'MISSILE TRACKING SHUTTLE · E countermeasures'
        : 'MISSILE INBOUND · E countermeasures',
      3
    );
    sounds.play('enemy-windup', null, 'Missile inbound · countermeasures ready');
  }
  if (event.type === 'flare') {
    notice(event.count ? 'COUNTERMEASURES · MISSILES DIVERTED' : 'COUNTERMEASURES RELEASED', 1.5);
    sounds.play('dash');
  }
  if (event.type === 'lock-needed')
    notice(
      sim.player.torpedoes
        ? 'Keep the target ahead until LOCKED before firing a torpedo.'
        : 'No torpedoes · lasers remain available.',
      1.5
    );
  if (event.type === 'reinforcements') notice('PURSUERS INBOUND · PROTECT THE SHUTTLE');
  if (event.type === 'boundary') notice('Returning to the combat area');
  if (event.type === 'secured') {
    save(event.stage, () => {
      voices.emit(event.stage === 3 ? 'win' : 'objective');
      if (event.stage === 3)
        showPanel(
          'Blockade broken',
          `Evacuation corridor secured · ${Math.round(run.seconds)} active seconds · ${run.kills} targets destroyed. Your fleet story is unchanged.`
        );
      else
        showPanel(
          'Sector secured',
          `${event.stage}/3 stages saved. Resupply, then ${spaceStageNames[event.stage].toLowerCase()}.`,
          ['continue-space']
        );
    });
  }
  if (event.type === 'defeat')
    save(
      sim.stage,
      () => {
        voices.emit('fail');
        showPanel(
          'Fighter recovered',
          `${event.reason} Your secured stages are retained. Retry this stage with a fresh fighter.`,
          ['retry-space']
        );
      },
      true
    );
}
function hud() {
  const p = sim.player,
    target = spaceTargets(sim).find((t) => t.id === sim.selected);
  $('stage-label').textContent =
    `RISHI · STAGE ${sim.stage + 1}/3 · ${run.config.difficulty.toUpperCase()}`;
  $('objective').textContent = spaceObjective(sim);
  $('flight-status').textContent = sim.boundary
    ? 'Combat boundary · turn toward the markers'
    : `${Math.round(p.speed)} m/s · ${sim.stage === 2 ? 'Yellow lines warn fire · destroying systems silences guns.' : 'Blue frame: target · green pip: laser lead'}`;
  $('capital-health').hidden = sim.stage !== 2;
  $('escort-health').hidden = sim.stage !== 1;
  if (sim.stage === 2) {
    $('capital-meter').value =
      sim.targets.reduce((n, t) => n + t.hp, 0) / sim.targets.reduce((n, t) => n + t.maxHp, 0);
  }
  if (sim.stage === 1) {
    $('escort-meter').value = sim.escort.hp;
    $('escort-label').textContent =
      `${Math.ceil(sim.escort.hp)} hull · ${Math.round(sim.escort.progress * 100)}% to safety`;
  }
  $('hull-meter').max = sim.craft.hull;
  $('hull-meter').value = p.hp;
  $('hull-label').textContent = Math.ceil(p.hp);
  $('shield-meter').max = sim.craft.shields;
  $('shield-meter').value = p.shield;
  $('boost-meter').value = p.energy;
  $('resources').textContent =
    `${p.torpedoes} torpedoes · ${p.flare > 0 ? `countermeasures ${Math.ceil(p.flare)}s` : 'countermeasures ready'}`;
  document.body.classList.toggle('damage-flash', sim.hit > 0);
  const marker = $('target-marker'),
    bearing = $('bearing'),
    lead = $('lead-pip');
  marker.hidden = true;
  lead.hidden = true;
  bearing.hidden = !target;
  if (target) {
    const projected = world.project(target),
      range = Math.round(Math.hypot(target.x - p.x, target.y - p.y, target.z - p.z));
    $('target-name').textContent = (target.name || 'Enemy fighter') + ` · ${range}m`;
    $('target-lock').textContent =
      sim.lockTime >= 1
        ? 'LOCKED · R torpedo'
        : sim.lockTime > 0
          ? `Locking ${Math.floor((sim.lockTime / 1.1) * 100)}%`
          : 'Keep target ahead';
    marker.dataset.locked = String(sim.lockTime >= 1);
    if (projected.visible) {
      marker.hidden = false;
      marker.style.left = projected.x + 'px';
      marker.style.top = projected.y + 'px';
      bearing.hidden = true;
      if (target.dir) {
        const pip = world.project(spaceLeadPoint(p, target));
        if (pip.visible) {
          lead.hidden = false;
          lead.style.left = pip.x + 'px';
          lead.style.top = pip.y + 'px';
        }
      }
    } else {
      const a = Math.atan2(target.x - p.x, -(target.z - p.z)) - p.yaw,
        d = Math.atan2(Math.sin(a), Math.cos(a)),
        vertical = target.y - p.y;
      bearing.textContent = `${d < 0 ? '←' : '→'} ${Math.abs(d) > Math.PI * 0.55 ? 'Turn behind' : 'Turn toward target'}${Math.abs(vertical) > 35 ? (vertical > 0 ? ' · climb ↑' : ' · descend ↓') : ''} · ${range}m`;
    }
  } else if (sim.stage === 1) {
    const pos = world.project(sim.escort);
    bearing.hidden = pos.visible;
    bearing.textContent = 'Follow the evacuation shuttle · stay within 180m';
  }
  const escortMarker = $('escort-marker');
  escortMarker.hidden = true;
  if (sim.stage === 1) {
    const e = world.project(sim.escort),
      range = Math.round(Math.hypot(sim.escort.x - p.x, sim.escort.y - p.y, sim.escort.z - p.z));
    if (e.visible) {
      escortMarker.hidden = false;
      escortMarker.style.left = e.x + 'px';
      escortMarker.style.top = e.y + 'px';
      escortMarker.querySelector('span').textContent = 'Shuttle · ' + range + 'm';
    } else if (range > 135) {
      const a = Math.atan2(sim.escort.x - p.x, -(sim.escort.z - p.z)) - p.yaw;
      const angle = Math.atan2(Math.sin(a), Math.cos(a));
      bearing.hidden = false;
      bearing.textContent = (angle < 0 ? '←' : '→') + ' Regroup with shuttle · ' + range + 'm';
    }
  }
  const aim = flightForward(p.yaw, p.pitch),
    reticle = world.project({ x: p.x + aim.x * 100, y: p.y + aim.y * 100, z: p.z + aim.z * 100 });
  $('flight-reticle').style.left = reticle.x + 'px';
  $('flight-reticle').style.top = reticle.y + 'px';
  const hints =
    'Mouse / WASD steer · Space brake · Shift boost\nLMB fire · F target · R torpedo · E countermeasures · Esc pause';
  $('flight-hints').textContent = gamepad
    ? 'Left stick / right stick steer · × brake · L3 boost\nR2 fire · △ target · □ torpedo · L1 countermeasures · Options pause'
    : hints;
}
function frame(now) {
  if (disposed) return;
  const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  if (sim && started) {
    if (sim.status === 'playing') {
      const a = controllerMovement(
        (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
        (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0)
      );
      stepSpaceCombat(
        sim,
        {
          yaw: a.x,
          pitch: -a.z,
          lookX,
          lookY,
          boost: keys.has('ShiftLeft'),
          brake: keys.has('Space'),
          fire,
          torpedo: keys.has('KeyR'),
          flare: keys.has('KeyE'),
          cycle,
        },
        dt
      );
      lookX = lookY = 0;
      cycle = false;
      for (const event of sim.events) handle(event);
      if (sim.status === 'playing' && (saveClock += dt) >= 10) save(sim.stage);
      world.update(sim, dt);
      const heading = flightForward(sim.player.yaw, sim.player.pitch);
      voices.setListener(sim.player, heading);
      sounds.setListener(sim.player, heading);
      shots.setListener(sim.player, heading);
      hud();
      noticeClock = Math.max(0, noticeClock - dt);
      if (noticeClock === 0) $('flight-notice').hidden = true;
    }
    const active =
      (sim.status !== 'paused' && panel.hidden) ||
      (['won', 'secured', 'lost'].includes(sim.status) && !pendingSave);
    voices.update(dt, {
      active,
      missionContext: 'danger',
      chatter: false,
      mood:
        sim.status === 'won'
          ? 'victory'
          : sim.status === 'lost'
            ? 'defeat'
            : sim.stage === 2
              ? 'boss'
              : 'battle',
      flight: sim.status === 'playing' ? 0.45 + (sim.player.speed / sim.craft.speed) * 0.2 : 0,
      musicUrgent: sim.stage === 2,
      musicIntensity: sim.stage === 2 ? 1.1 : 0.85,
    });
    captions?.update(
      dt,
      sim.status === 'playing',
      sim.player,
      flightForward(sim.player.yaw, sim.player.pitch)
    );
    world.draw();
  }
  requestAnimationFrame(frame);
}
function initialize() {
  try {
    playerSaves();
    run = spaceLaunch(localStorage, new URLSearchParams(location.search));
    if (!run)
      throw Error(
        'No active sortie. Start or resume one at the Starfighter Operations station on your ship.'
      );
    run = claimSpaceOperation(localStorage, run.id);
    baseSeconds = run.seconds;
    baseKills = run.kills;
    sim = createSpaceCombat(run.config, run.stage);
    world = createSpaceWorld(canvas, run.config);
    voices = createVoiceAudio({ hero: run.config.hero, onSettings: pause });
    shots = createKaijuAudio();
    document.querySelector('.pause-settings').append(document.querySelector('.voice-settings'));
    sounds = new CombatAudio();
    captions = createSoundCaptions();
    $('space-back').href = shipReturnURL(
      `hub.html?side=${run.config.hub}&panel=space&return=1`,
      run.config.hero
    );
    $('fighter-name').textContent =
      run.config.craft === 'strike' ? 'STRIKE FIGHTER' : 'INTERCEPTOR';
    world.update(sim, 1 / 60);
    world.draw();
    showPanel(
      'Rishi · Debris corridor',
      `${spaceStageNames[sim.stage]}. ${run.stage}/3 stages secured. Your last secured stage survives defeat or a ship visit.`,
      ['deploy-space']
    );
    canvas.tabIndex = 0;
    installGamepad(canvas);
    requestAnimationFrame(frame);
  } catch (e) {
    fatal = true;
    showPanel('Operation unavailable', e.message);
  }
}
$('deploy-space').onclick = () => {
  if (fatal) return;
  started = true;
  clearInput();
  panel.hidden = true;
  $('space-hud').hidden = false;
  previous = performance.now();
  shots.unlock();
  voices.sound.unlock();
  voices.emit('arrival');
  canvas.focus();
};
$('resume').onclick = resume;
$('continue-space').onclick = resupply;
$('retry-space').onclick = retry;
$('retry-save').onclick = () => pendingSave?.();
$('space-back').onclick = (e) => {
  if (started && !pendingSave && !fatal && sim.status === 'paused' && !save(sim.stage))
    e.preventDefault();
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.gamepad) gamepad = true;
  else gamepad = false;
  if (e.code === 'Escape') {
    e.preventDefault();
    if (sim?.status === 'paused') resume();
    else pause();
    return;
  }
  if (!started || sim?.status !== 'playing' || !panel.hidden) return;
  if (
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyE', 'KeyR', 'KeyF'].includes(e.code)
  ) {
    e.preventDefault();
    keys.add(e.code);
    if (e.code === 'KeyF' && !e.repeat) cycle = true;
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('mousedown', (e) => {
  if (!started || sim.status !== 'playing' || !panel.hidden) return;
  if (e.button === 0) {
    gamepad = !!e.gamepad;
    fire = true;
    if (!e.gamepad) canvas.requestPointerLock?.()?.catch?.(() => {});
  }
  drag = true;
});
addEventListener('mouseup', () => {
  fire = false;
  drag = false;
});
addEventListener('mousemove', (e) => {
  if (!started || sim?.status !== 'playing' || !panel.hidden) return;
  if (e.gamepad) gamepad = true;
  if (e.gamepad || drag || document.pointerLockElement === canvas) {
    lookX += e.movementX * 0.002;
    lookY += e.movementY * 0.002;
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (hadPointerLock && !locked) {
    clearInput();
    pause();
  }
  hadPointerLock = locked;
});
addEventListener('gamepaddisconnected', () => {
  if (gamepad) {
    clearInput();
    pause();
  }
});
addEventListener('blur', () => {
  clearInput();
  pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInput();
    pause();
  }
});
addEventListener('storage', () => {
  if (run && readSpaceOperations(localStorage).run?.attempt !== run.attempt) {
    pause();
    fatal = true;
    showPanel(
      'Sortie moved to another tab',
      'Resume this operation at the station in the active player tab.'
    );
  }
});
addEventListener(
  'pagehide',
  () => {
    disposed = true;
    clearInput();
    voices?.dispose();
    shots?.dispose();
    sounds?.dispose();
    captions?.dispose();
    world?.dispose();
  },
  { once: true }
);
keepGameHostAwake();
initialize();
