import { storyModeContext, completeStoryMode } from '../../story/story-mode-bridge.js';
import { spaceScoreMood } from '../../audio/score-state.js';
import { spaceAbilities, spaceOperation, capitalNames } from './space-content.js';
import {
  createSpaceCombat,
  wingOrders,
  orderWingman,
  spaceStage,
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
import { createVoiceAudio } from '../../audio/voice-audio.js';
import { createKaijuAudio } from '../kaiju/kaiju-audio.js';
import { CombatAudio } from '../../audio/combat-audio.js';
import { installGamepad, controllerMovement } from '../../input/gamepad-controls.js';
import { playerSaves } from '../../story/player-saves.js';
import { shipReturnURL } from '../../ui/ship-return.js';
import { createSoundCaptions } from '../../audio/sound-captions.js';
import { keepGameHostAwake } from '../../game/game-host.js';
import { updatePauseSettings } from '../../ui/pause-settings.js';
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
  storyAssignment = null,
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
function stageTitle(stage) {
  return {
    dogfight: 'Clear the fighter screen',
    escort: 'Escort the evacuation ship',
    capital: 'Disable the enemy capital ship',
    strike: 'Destroy the relay platforms',
    rescue: 'Recover the escape pods',
    defend: 'Defend the relief station',
    raid: 'Intercept the munitions convoy',
  }[sim.operation.stages[stage]];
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
    storyAssignment = storyModeContext('flight', run, localStorage);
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
  if (event.type === 'power') {
    notice(spaceAbilities[event.kind].name.toUpperCase(), 2);
    sounds.play(
      event.kind === 'ion'
        ? 'shield'
        : event.kind === 'barrage'
          ? 'rocket'
          : event.kind === 'repair'
            ? 'heal'
            : 'order'
    );
  }
  if (event.type === 'power-unavailable') notice(event.text, 1.5);
  if (event.type === 'pod-rescued') {
    notice('ESCAPE POD RECOVERED');
    voices.emit('objective');
    sounds.play('order');
  }
  if (event.type === 'repair-interrupted') notice('FIELD REPAIR INTERRUPTED', 1.5);
  if (event.type === 'ion-warning') {
    notice('HEAVY ION LANCE · TURN OUT OF THE PURPLE LINE', 2);
    sounds.play('enemy-windup', null, 'Heavy ion lance charging');
  }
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
      (event.target === 'escort'
        ? spaceStage(sim) === 'defend'
          ? 'MISSILE TRACKING STATION'
          : 'MISSILE TRACKING SHUTTLE'
        : 'MISSILE INBOUND') +
        ' · ' +
        (sim.player.flare > 0 ? 'EVADE' : (gamepad ? 'R1' : 'T') + ' countermeasures'),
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
  if (event.type === 'reinforcements')
    notice(
      spaceStage(sim) === 'capital'
        ? 'CARRIER LAUNCH · FIGHTERS INBOUND'
        : spaceStage(sim) === 'defend'
          ? 'BOMBERS INBOUND · DEFEND THE STATION'
          : 'PURSUERS INBOUND · PROTECT THE SHUTTLE'
    );
  if (event.type === 'boundary') notice('Returning to the combat area');
  if (event.type === 'secured') {
    save(event.stage, () => {
      voices.emit(event.stage === 3 ? 'win' : 'objective');
      if (event.stage === 3) {
        const storyResult = completeStoryMode('flight', run, localStorage);
        showPanel(
          'Blockade broken',
          `${sim.operation.name} secured · ${Math.round(run.seconds)} active seconds · ${run.kills} targets destroyed. ${storyResult?.mode === 'story' ? 'The fleet story has advanced.' : 'Your fleet story is unchanged.'}`
        );
      } else
        showPanel(
          'Sector secured',
          `${event.stage}/3 stages saved. Resupply, then ${stageTitle(event.stage).toLowerCase()}.`,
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
    `${sim.operation.name.toUpperCase()} · ${sim.stage + 1}/3 · ${run.config.difficulty.toUpperCase()}`;
  $('objective').textContent = spaceObjective(sim);
  $('flight-status').textContent = sim.boundary
    ? 'Combat boundary · turn toward the markers'
    : `${Math.round(p.speed)} m/s · ${sim.stage === 2 ? 'Tracer lines warn fire · destroying systems silences guns.' : 'Blue frame: target · green pip: laser lead'}`;
  if (sim.config.wingman && !sim.boundary)
    $('flight-status').textContent =
      Math.round(p.speed) +
      ' m/s · Wingman ' +
      (sim.wingOrder || sim.config.wingman) +
      ' · 1 Cover / 2 Intercept / 3 Escort';
  $('capital-health').hidden = sim.stage !== 2;
  $('escort-health').hidden = !['escort', 'defend'].includes(spaceStage(sim));
  if (sim.stage === 2) {
    $('capital-health').querySelector('strong').textContent = capitalNames[sim.operation.capital];
    document.querySelector('#capital-health > span').textContent =
      sim.operation.capital === 'lucrehulk'
        ? 'Shields → hangars → tower'
        : sim.operation.capital === 'providence'
          ? 'Shields → ion arrays → spire'
          : sim.operation.capital === 'venator'
            ? 'Shields → drives → bridge'
            : 'Shields → engines → bridge';
    const total = sim.targets.reduce((n, t) => n + t.maxHp, 0);
    document.querySelectorAll('.capital-gauge i').forEach((line, i) => {
      const remaining = sim.targets
        .filter((t) => t.tier >= (i === 0 ? 2 : 1))
        .reduce((n, t) => n + t.maxHp, 0);
      line.style.left = (remaining / total) * 100 + '%';
    });
    $('capital-meter').value =
      sim.targets.reduce((n, t) => n + t.hp, 0) / sim.targets.reduce((n, t) => n + t.maxHp, 0);
  }
  if (['escort', 'defend'].includes(spaceStage(sim))) {
    $('escort-meter').max = sim.escort.maxHp;
    $('escort-health').querySelector('strong').textContent =
      spaceStage(sim) === 'defend' ? 'RELIEF STATION' : 'EVACUATION SHUTTLE';
    $('escort-meter').value = sim.escort.hp;
    $('escort-label').textContent =
      `${Math.ceil(sim.escort.hp)} hull · ${spaceStage(sim) === 'defend' ? Math.max(0, Math.ceil(45 - sim.stageTime)) + 's to relief' : Math.round(sim.escort.progress * 100) + '% to safety'}`;
  }
  $('hull-meter').max = sim.craft.hull;
  $('hull-meter').value = p.hp;
  $('hull-label').textContent = Math.ceil(p.hp);
  $('shield-meter').max = sim.craft.shields;
  $('shield-meter').value = p.shield;
  $('boost-meter').value = p.energy;
  $('resources').textContent =
    `${p.torpedoes} torpedoes · ${gamepad ? 'R1' : 'T'} ${p.flare > 0 ? 'decoys ' + Math.ceil(p.flare) + 's' : 'decoys ready'}`;
  const ability = spaceAbilities[sim.craft.ability],
    cooldown = sim.craft.ability === 'countermeasures' ? p.flare : p.abilityCooldown;
  $('ship-ability').textContent =
    `${gamepad ? 'L1' : 'E'} · ${ability.name} · ${cooldown > 0 ? Math.ceil(cooldown) + 's' : 'READY'}${sim.power ? ' · ACTIVE' : ''}`;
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
    $('target-name').textContent =
      (target.name || 'Enemy fighter') + ` · ${Math.ceil(target.hp)} hull · ${range}m`;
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
  const required =
    spaceStage(sim) === 'rescue'
      ? sim.pods
          .filter((p) => !p.rescued)
          .sort(
            (a, b) =>
              Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) -
              Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z)
          )[0]
      : ['escort', 'defend'].includes(spaceStage(sim))
        ? sim.escort
        : null;
  if (required) {
    if (spaceStage(sim) === 'rescue' && required.progress > 0)
      $('flight-status').textContent =
        'Recovering pod · ' + Math.floor(required.progress * 100) + '% · keep braking';
    const e = world.project(required),
      range = Math.round(Math.hypot(required.x - p.x, required.y - p.y, required.z - p.z)),
      label =
        spaceStage(sim) === 'rescue'
          ? 'Escape pod'
          : spaceStage(sim) === 'defend'
            ? 'Relief station'
            : 'Shuttle';
    if (e.visible) {
      escortMarker.hidden = false;
      escortMarker.style.left = e.x + 'px';
      escortMarker.style.top = e.y + 'px';
      escortMarker.querySelector('span').textContent = label + ' · ' + range + 'm';
    } else if (spaceStage(sim) === 'rescue' || range > 135) {
      const a = Math.atan2(required.x - p.x, -(required.z - p.z)) - p.yaw,
        angle = Math.atan2(Math.sin(a), Math.cos(a));
      bearing.hidden = false;
      bearing.textContent =
        (angle < 0 ? '←' : '→') +
        ' ' +
        label +
        ' · ' +
        range +
        'm' +
        (required.y - p.y > 20 ? ' · climb ↑' : required.y - p.y < -20 ? ' · descend ↓' : '');
    }
  }
  const aim = flightForward(p.yaw, p.pitch),
    reticle = world.project({ x: p.x + aim.x * 100, y: p.y + aim.y * 100, z: p.z + aim.z * 100 });
  $('flight-reticle').style.left = reticle.x + 'px';
  $('flight-reticle').style.top = reticle.y + 'px';
  const hints =
    'Mouse / WASD steer · Space brake · Shift boost\nLMB fire · F target · R torpedo · E ability · T countermeasures · Esc pause';
  $('flight-hints').textContent = gamepad
    ? 'Left stick / right stick steer · × brake · L3 boost\nR2 fire · △ target · □ torpedo · L1 ability · R1 countermeasures · Options pause'
    : hints;
}
function frame(now) {
  if (disposed) return;
  const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  updatePauseSettings($('space-panel'), sim?.status === 'paused', sim?.status === 'playing');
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
          ability: keys.has('KeyE'),
          flare: keys.has('KeyT'),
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
      mood: spaceScoreMood(sim.status, sim.stage),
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
    storyAssignment = storyModeContext('flight', run, localStorage);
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
      `hub.html?side=${run.config.hub}&${storyAssignment ? '' : 'panel=space&'}return=1`,
      run.config.hero
    );
    $('space-location').textContent =
      'STARFIGHTER OPERATIONS / ' + sim.operation.name.split(' · ')[0].toUpperCase();
    $('fighter-name').textContent = sim.craft.name.toUpperCase();
    world.update(sim, 1 / 60);
    world.draw();
    showPanel(
      sim.operation.name,
      `${stageTitle(sim.stage)}. ${run.stage}/3 stages secured. Your last secured stage survives defeat or a ship visit.`,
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
    if (e.repeat) return;
    e.preventDefault();
    if (sim?.status === 'paused') resume();
    else pause();
    return;
  }
  if (!started || sim?.status !== 'playing' || !panel.hidden) return;
  if (/^Digit[123]$/.test(e.code)) orderWingman(sim, wingOrders[Number(e.code.at(-1)) - 1]);
  if (
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyE', 'KeyR', 'KeyF', 'KeyT'].includes(
      e.code
    )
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
if (new URLSearchParams(location.search).get('autodeploy') === '1' && !fatal && sim)
  $('deploy-space').onclick();

document.documentElement.classList.remove('direct-space-launch');
