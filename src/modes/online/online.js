import { installPicker } from '../../ui/visual-picker.js';
import { createCharacterAudio } from '../../audio/character-audio.js';
import { hasGuardSaber, canSaberGuard } from '../../characters/runtime/hero-guard.js';
import { installQolDisplay } from '../../ui/qol-display.js';
import { createBladeDuelUI } from '../../ui/blade-duel-ui.js';
import { createOnlineFlightWorld } from './online-flight-world.js';
import { spaceCraft, spaceAbilities } from '../starfighter/space-content.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { onlineScoreMood } from '../../audio/score-state.js';
import {
  onlineHeroes,
  onlineMaps,
  onlineDuelMaps,
  onlineFirstKaijuWave,
  onlineProfile,
  onlinePerks,
  onlineProtocol,
  clamp,
} from './online-rules.js';
import { createOnlineClient } from './online-client.js';
import { createOnlineWorld } from './online-world.js';
import { CombatAudio } from '../../audio/combat-audio.js';
import { createVoiceAudio } from '../../audio/voice-audio.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { updatePauseSettings } from '../../ui/pause-settings.js';
const $ = (id) => document.getElementById(id),
  canvas = $('online-view'),
  panel = $('online-panel'),
  keys = new Set(),
  params = new URLSearchParams(location.search);
let room = null,
  localId = null,
  world = null,
  worldId = '',
  lastStage = '',
  lastMenu = '',
  lookYaw = 0,
  lookPitch = 0,
  fire = false,
  guard = false,
  seq = 0,
  pending = [],
  previous = performance.now(),
  menuRequested = false,
  eventSeen = 0,
  disposed = false,
  toastUntil = 0,
  wasLocked = false;
const actions = { jump: 0, ability: 0, dodge: 0, reload: 0 },
  sound = new CombatAudio(),
  characterAudio = createCharacterAudio(),
  voices = createVoiceAudio({ hero: 'anakin', onSettings: () => pause(true) });
$('online-help').append(document.querySelector('.voice-settings'));
installQolDisplay($('online-help'));
const option = (value, text) => {
  const e = document.createElement('option');
  e.value = value;
  e.textContent = text;
  return e;
};
for (const id of [...onlineHeroes].sort((a, b) =>
  onlineProfile(a).name.localeCompare(onlineProfile(b).name)
))
  $('lobby-hero').append(option(id, onlineProfile(id).name));
for (const [id, c] of Object.entries(spaceCraft)) $('lobby-craft').append(option(id, c.name));
for (const [id, name] of onlineMaps) $('online-map').append(option(id, name));
const pilotChoice = installPicker($('lobby-hero'), 'hero', 'Your hero');
const fighterChoice = installPicker($('lobby-craft'), 'craft', 'Your fighter');
const worldChoice = installPicker($('online-map'), 'map', 'Map');
$('join-code').value = params.get('room') || '';
let gameServer =
  params.get('server') ||
  (!location.hostname.endsWith('github.io')
    ? location.origin
    : 'https://star-wars-project-g1qf.onrender.com');
const back = $('back-ship');
back.href = 'index.html';
function status(text, error = false) {
  $('connection').textContent = text;
  $('connection').classList.toggle('error', error);
}
function toast(text) {
  $('combat-toast').textContent = text;
  toastUntil = performance.now() + 3000;
}
function clearInput() {
  keys.clear();
  fire = guard = false;
  pending = [];
}
function showMenu(show) {
  panel.hidden = !show;
  $('online-hud').hidden = !room?.match;
  if (show) {
    clearInput();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
}
function pause(value) {
  if (!room?.match || room.match.stage === 'ended') return;
  menuRequested = value;
  bladeDuelUI.update(room.match.bladeDuel, localId, true);
  clearInput();
  client.send({ type: 'pause', paused: value });
  renderRoom();
}
const client = createOnlineClient({
  onStatus: status,
  onError: (message) => {
    status(message, true);
    if (!room) for (const id of ['create-room', 'join-room', 'reconnect']) $(id).disabled = false;
  },
  onJoined: (session) => {
    localId = session.id;
    seq = Math.max(seq, session.inputSeq || 0);
    bladeDuelUI.setSequence(session.duelSeq || 0);
    Object.assign(actions, session.actions || { jump: 0, ability: 0, dodge: 0, reload: 0 });
    gameServer = session.endpoint;
    $('reconnect').hidden = true;
  },
  onLeft: () => {
    room = null;
    world?.dispose();
    world = null;
    worldId = '';
    lastStage = lastMenu = '';
    showMenu(true);
    $('connect-form').hidden = false;
    $('lobby').hidden = $('match-menu').hidden = true;
    $('panel-title').textContent = 'Team up. Or face off.';
    $('panel-copy').textContent = 'Create a private room or join your friend.';
    for (const id of ['create-room', 'join-room', 'reconnect']) $(id).disabled = false;
  },
  onRoom: (next) => {
    const old = room;
    const oldDuel = room?.match?.bladeDuel?.id;
    room = next;
    if (room.match?.bladeDuel && room.match.bladeDuel.id !== oldDuel) clearInput();
    menuRequested =
      room.match?.stage !== 'ended' && !!room.players.find((p) => p.id === localId)?.paused;
    bladeDuelUI.update(room.match?.bladeDuel, localId, room.paused || menuRequested);
    if (room.match) {
      const id = room.code + ':' + room.matchId + ':' + room.config.mode + ':' + room.config.map;
      if (worldId !== id) {
        if (old && (old.code !== room.code || old.matchId !== room.matchId))
          Object.keys(actions).forEach((k) => (actions[k] = 0));
        world?.dispose();
        world =
          room.config.mode === 'starfighter'
            ? createOnlineFlightWorld(canvas)
            : createOnlineWorld(canvas, room.config.map, {
                ...room.config,
                onDuelBeat: (kind, point) => sound.play(kind, point),
              });
        worldId = id;
        lookYaw = room.match.players.find((p) => p.id === localId)?.yaw || 0;
        lookPitch = 0;
        pending = [];
        lastStage = lastMenu = '';
        eventSeen = 0;
        voices.reset(room.players.find((p) => p.id === localId).hero);
        voices.emit('arrival');
        world.setQuality($('online-quality').value);
      }
      const p = room.match.players.find((p) => p.id === localId);
      if (old?.match?.stage === 'round' && room.match.stage === 'countdown') {
        lookYaw = p.yaw;
        lookPitch = 0;
      }

      pending = pending.filter((i) => i.seq > (p?.ack ?? -1)).slice(-90);
      world.snapshot(room.match, localId);
      for (const e of room.match.events)
        if (e.id > eventSeen) {
          eventSeen = e.id;
          const position = new THREE.Vector3(e.x, e.y, e.z);
          if (e.type === 'shot') {
            const owner = room.match.players.find((p) => p.id === e.owner);
            sound.weapon = owner?.hero || e.weapon;
            sound.play(owner ? 'blaster' : 'enemy-shot', position, null, sound.weapon);
          }
          if (e.type === 'swing') sound.play('saber', position);
          if (e.type === 'lightning') sound.play('lightning', position);
          if (e.type === 'block') sound.play('parry', position);
          if (['breach', 'evacuate', 'sealed'].includes(e.type))
            sound.play(e.type === 'sealed' ? 'explosion' : 'enemy-windup', position);
          if (['blast', 'slam'].includes(e.type)) sound.play('explosion', position);
          if (e.type === 'warning') {
            sound.play('enemy-windup', position);
            if (room.match.enemies.find((t) => t.id === e.owner)?.type === 'kaiju')
              toast('Giant slam — jump over the shockwave');
          }
          if (e.type === 'revive') {
            toast('Teammate revived');
            sound.play('order', position);
          }
          if (e.owner === localId) {
            if (e.type === 'ability') voices.emit('ability');
            if (e.type === 'hit') voices.damage(e.amount || 0, p?.maxHp || 200);
          }
          if (e.type === 'down')
            toast(
              (room.players.find((p) => p.id === e.owner)?.name || 'Teammate') +
                ' is down — hold F nearby to revive'
            );
        }
      if (old?.match?.stage !== room.match.stage && room.match.stage === 'ended')
        voices.emit(room.match.winner === localId ? 'win' : 'fail');
    } else if (world) {
      world.dispose();
      world = null;
      worldId = '';
    }
    renderRoom();
  },
});
$('reconnect').hidden = !client.session;
if (client.session && !params.has('server')) gameServer = client.session.endpoint;
function connect(type) {
  try {
    clearInput();
    for (const id of ['create-room', 'join-room', 'reconnect']) $(id).disabled = true;
    client.connect(gameServer, {
      type,
      protocol: onlineProtocol,
      code: $('join-code').value,
      name: $('player-name').value,
      hero: 'anakin',
    });
  } catch (e) {
    status(e.message, true);
    for (const id of ['create-room', 'join-room', 'reconnect']) $(id).disabled = false;
  }
}
$('create-room').onclick = () => connect('create');
$('join-room').onclick = () => connect('join');
$('reconnect').onclick = () => {
  try {
    client.reconnect();
  } catch (e) {
    status(e.message, true);
  }
};
$('lobby-hero').onchange = $('lobby-craft').onchange = () =>
  client.send({ type: 'hero', hero: $('lobby-hero').value, craft: $('lobby-craft').value });
for (const id of [
  'online-mode',
  'online-map',
  'online-difficulty',
  'online-rounds',
  'online-modifier',
  'online-intensity',
])
  $(id).onchange = () =>
    client.send({
      type: 'config',
      config: {
        mode: $('online-mode').value,
        map: $('online-map').value,
        difficulty: $('online-difficulty').value,
        rounds: Number($('online-rounds').value),
        modifier: $('online-modifier').value,
        arena: $('online-intensity').value,
      },
    });
$('ready').onclick = () =>
  client.send({ type: 'ready', ready: !room.players.find((p) => p.id === localId)?.ready });
$('start-match').onclick = () => {
  voices.sound.unlock();
  sound.play('order');
  client.send({ type: 'start' });
};
for (const id of ['leave-lobby', 'leave-match'])
  $(id).onclick = () => {
    client.leave();
    status('Left the room. You can create or join another.');
  };
$('copy-invite').onclick = async () => {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('room', room.code);
  if (client.session.endpoint !== location.origin)
    u.searchParams.set('server', client.session.endpoint);
  try {
    await navigator.clipboard.writeText(u.href);
    status('Invite copied. Send this link to your friend.');
  } catch {
    status('Invite link: ' + u.href);
  }
};
$('pause-online').onclick = () => pause(true);
$('resume-online').onclick = () => {
  voices.sound.unlock();
  sound.play('order');
  pause(false);
};
$('rematch').onclick = () => client.send({ type: 'rematch' });
$('back-lobby').onclick = () => client.send({ type: 'lobby' });
$('online-quality').onchange = () => world?.setQuality($('online-quality').value);
$('online-sound').onchange = () => {
  sound.setActive($('online-sound').checked);
};
back.onclick = () => client.leave();
function renderRoom() {
  if (!room) return;
  const own = room.players.find((p) => p.id === localId),
    host = room.host === localId,
    s = room.match;
  $('connect-form').hidden = true;
  $('lobby').hidden = !!s;
  $('match-menu').hidden = !s;
  $('room-code').textContent = 'ROOM ' + room.code;
  if (s) document.querySelector('dialog.choice-browser[open]')?.close();
  if (!s) {
    const together = room.players.filter((p) => p.connected).length === 2;
    $('lobby-setup').hidden = !together;
    $('ready').disabled = !together;
    showMenu(true);
    $('panel-title').textContent = 'Your private room';
    $('panel-copy').textContent = together
      ? 'Choose your heroes. The host chooses the mode and map, then both players ready up.'
      : 'Share the room code or invite link. Hero and mode choices open when your friend joins.';
    $('players').replaceChildren(
      ...room.players.map((p) => {
        const li = document.createElement('li');
        li.textContent = together
          ? `${p.name} · ${onlineProfile(p.hero).name} · ${p.ready ? 'READY' : 'choosing'}${p.connected ? '' : ' · disconnected'}`
          : `${p.name} · ${p.connected ? 'in room' : 'disconnected'}`;
        return li;
      })
    );
    $('lobby-hero').value = own?.hero || 'anakin';
    fighterChoice.trigger.hidden = room.config.mode !== 'starfighter';
    worldChoice.trigger.hidden = room.config.mode === 'starfighter';
    $('lobby-craft').value = own?.craft || 'interceptor';
    const p = onlineProfile(own?.hero);
    $('power-copy').textContent = p.power.name + ' · ' + (p.description || powerHelp(p.power.type));
    if (room.config.mode === 'starfighter')
      $('power-copy').textContent = spaceCraft[$('lobby-craft').value].description;
    const maps = room.config.mode === 'duel' ? onlineDuelMaps : onlineMaps;
    if ($('online-map').dataset.mode !== room.config.mode) {
      $('online-map').replaceChildren(...maps.map(([id, name]) => option(id, name)));
      $('online-map').dataset.mode = room.config.mode;
    }
    $('rounds-choice').hidden = $('intensity-choice').hidden = room.config.mode !== 'duel';
    $('modifier-choice').hidden = room.config.mode !== 'coop';
    $('online-rounds').value = room.config.rounds;
    $('online-modifier').value = room.config.modifier;
    $('online-intensity').value = room.config.arena;
    for (const id of ['online-rounds', 'online-modifier', 'online-intensity'])
      $(id).disabled = !host || !together;
    $('online-mode').value = room.config.mode;
    $('online-map').value = room.config.map;
    $('online-difficulty').value = room.config.difficulty;
    for (const id of ['online-mode', 'online-map', 'online-difficulty'])
      $(id).disabled =
        !together ||
        !host ||
        (id !== 'online-mode' && room.config.mode === 'starfighter') ||
        (id === 'online-difficulty' && room.config.mode === 'duel');
    for (const choice of [pilotChoice, fighterChoice, worldChoice]) choice.paint();
    $('ready').textContent = own?.ready ? 'Not ready' : 'Ready';
    $('start-match').hidden = !host;
    $('start-match').disabled =
      room.players.length !== 2 || !room.players.every((p) => p.ready && p.connected);
    $('lobby-note').textContent = !together
      ? 'Waiting for your friend to join.'
      : room.config.mode === 'starfighter'
        ? 'Destroy the enemy capital ship first. Fighters respawn after 10 seconds.'
        : room.config.mode === 'duel'
          ? 'Boss Battle · both fighters controlled by players · best of ' + room.config.rounds
          : 'Survive together. Hold F near a downed teammate. Choose a perk every three waves.';
    return;
  }
  const me = s.players.find((p) => p.id === localId),
    other = s.players.find((p) => p.id !== localId),
    paused = room.paused || menuRequested || !client.connected;
  if (!me) return;
  $('hero-name').textContent = onlineProfile(me.hero).name;
  back.href = 'index.html';
  $('health-label').textContent = me.down
    ? 'DOWNED · ' + Math.ceil(me.bleedout) + 's to revive'
    : me.dead
      ? 'Waiting for the next cleared wave'
      : Math.ceil(me.hp) + ' / ' + me.maxHp + ' health';
  $('online-health').max = me.maxHp;
  $('online-health').value = me.hp;
  $('online-energy').value = me.energy;
  $('energy-label').textContent = Math.floor(me.energy) + '% energy';
  $('ability-label').textContent =
    'E · ' +
    onlineProfile(me.hero).power.name +
    ' · ' +
    (me.cooldown > 0
      ? Math.ceil(me.cooldown) + 's'
      : me.energy < onlineProfile(me.hero).power.cost
        ? 'Need energy'
        : 'Ready');
  $('ammo-label').textContent = onlineProfile(me.hero).canGuard
    ? 'Right click · guard incoming shots'
    : me.reload > 0
      ? 'Reloading…'
      : me.ammo + ' / ' + onlineProfile(me.hero).ammo + ' · R reload';
  $('partner-name').textContent =
    (s.config.mode !== 'coop' ? 'OPPONENT · ' : 'TEAMMATE · ') + other.name;
  $('partner-health').max = other.maxHp;
  $('partner-health').value = other.hp;
  const allyDistance = Math.hypot(other.x - me.x, other.z - me.z),
    bearing = Math.atan2(
      Math.sin(Math.atan2(-(other.x - me.x), -(other.z - me.z)) - lookYaw),
      Math.cos(Math.atan2(-(other.x - me.x), -(other.z - me.z)) - lookYaw)
    );
  const direction =
    Math.abs(bearing) > Math.PI * 0.75
      ? 'behind'
      : Math.abs(bearing) < Math.PI * 0.25
        ? 'ahead'
        : bearing > 0
          ? 'left'
          : 'right';
  $('partner-status').textContent = other.down
    ? `DOWNED · ${Math.round(allyDistance)}m · ${direction}`
    : other.dead
      ? 'Defeated'
      : Math.ceil(other.hp) + ' health';
  $('wave-title').textContent =
    s.config.mode === 'duel'
      ? `BOSS BATTLE · ROUND ${s.round} · ${me.score} – ${other.score}`
      : `CO-OP ARENA · WAVE ${s.wave || 1} · Perk after wave ${me.rewards?.next ?? 3}`;
  $('network-status').textContent = client.connected
    ? `${client.latency} ms round trip · room ${room.code}`
    : 'Connection lost · reconnecting';
  $('objective-copy').textContent =
    s.stage === 'countdown'
      ? 'Prepare · ' + Math.max(1, Math.ceil(s.clock))
      : s.stage === 'round'
        ? 'Round complete · next round shortly'
        : s.config.mode === 'duel'
          ? 'First to ' + (Math.floor(s.config.rounds / 2) + 1) + ' round wins'
          : `${s.enemies.filter((e) => !e.dead).length + s.queued} hostiles remain · protect each other`;
  $('capital-vitals').hidden = s.config.mode !== 'starfighter';
  if (s.config.mode === 'starfighter') {
    const craft = spaceCraft[me.craft];
    $('hero-name').textContent = craft.name;
    $('health-label').textContent = me.dead
      ? 'RESPAWNING · ' + Math.ceil(me.respawn) + 's'
      : Math.ceil(me.hp) + ' hull · ' + Math.ceil(me.shield) + ' shields';
    $('ability-label').textContent =
      'E · ' +
      spaceAbilities[craft.ability].name +
      ' · ' +
      (me.cooldown > 0 ? Math.ceil(me.cooldown) + 's' : 'Ready');
    $('ammo-label').textContent =
      'R torpedo · ' +
      me.torpedoes +
      ' · ' +
      (me.lockTime >= 1 ? 'TARGET LOCKED' : 'Keep target in sights to lock');
    $('wave-title').textContent = 'CAPITAL SHIP DUEL';
    $('objective-copy').textContent =
      s.stage === 'countdown'
        ? 'Launch in ' + Math.ceil(s.clock)
        : 'Break shields → enter blue hangar → blast reactor → escape before doors seal';
    const aboard = s.capitals.find((c) => c.id === me.interior);
    if (aboard?.phase === 'exposed')
      $('objective-copy').textContent =
        'BLAST THE REACTOR · Hold S to brake while turning · W to leave';
    if (aboard?.phase === 'evacuate')
      $('objective-copy').textContent =
        'LEAVE THE HANGAR NOW · DOORS SEAL IN ' + Math.ceil(aboard.phaseTime) + 's';
    $('capital-vitals').replaceChildren(
      ...s.capitals.map((c) => {
        const row = document.createElement('label'),
          bar = document.createElement('meter');
        row.textContent =
          (c.owner === localId ? 'YOUR CAPITAL' : 'ENEMY CAPITAL') +
          ' · ' +
          (c.phase === 'shield'
            ? 'SHIELDS ACTIVE'
            : c.phase === 'opening'
              ? 'HANGAR OPENING'
              : c.phase === 'exposed'
                ? 'CORE EXPOSED ' + Math.ceil(c.phaseTime) + 's'
                : 'EVACUATE ' + Math.ceil(c.phaseTime) + 's') +
          ' · ' +
          Math.ceil(c.hp) +
          ' hull / ' +
          Math.ceil(c.shield) +
          ' shields';
        bar.min = 0;
        bar.max = c.maxHp + c.maxShield;
        bar.value = c.hp + c.shield;
        row.append(bar);
        return row;
      })
    );
  }
  if (s.config.mode === 'coop' && s.wave < onlineFirstKaijuWave(s.config.difficulty))
    $('objective-copy').textContent +=
      ' · first Kaiju: wave ' + onlineFirstKaijuWave(s.config.difficulty);
  const target = me.down ? me : other.down && s.config.mode === 'coop' ? other : null;
  $('revive-info').hidden = !target || paused;
  if (target) {
    const near = allyDistance <= 3.2 && Math.abs(me.y - other.y) < 2.2;
    $('revive-info').firstElementChild.textContent = me.down
      ? 'Hold on — your teammate can revive you'
      : near
        ? 'HOLD F TO REVIVE YOUR TEAMMATE'
        : `REACH YOUR TEAMMATE · ${Math.round(allyDistance)}m · ${direction}`;
    $('revive-info').lastElementChild.hidden = !me.down && !near;
    $('revive-info').lastElementChild.value = target.reviveProgress;
  }
  const open = paused || ['upgrade', 'ended'].includes(s.stage);
  showMenu(open);
  if (open) {
    $('panel-title').textContent = paused
      ? 'Match paused'
      : s.stage === 'upgrade'
        ? 'Wave ' + s.wave + ' secured'
        : s.config.mode !== 'coop'
          ? s.winner === localId
            ? s.config.mode === 'starfighter'
              ? 'Capital ship victory'
              : 'Duel won'
            : 'Duel complete'
          : 'Team run complete';
    $('panel-copy').textContent = paused
      ? room.players.some((p) => !p.connected)
        ? `Connection lost. Room reserved for ${room.reconnectSeconds}s. Reconnect to continue.`
        : 'The shared match is paused. Both players must resume.'
      : s.stage === 'upgrade'
        ? !me.offers.length
          ? 'Your teammate earned a perk. Your next pick is after wave ' + me.rewards.next + '.'
          : me.choice
            ? 'Your next pick is after wave ' + me.rewards.next + '.'
            : me.rewards.regular > s.wave
              ? 'Bonus pick · Legendary guaranteed.'
              : 'Choose one of three perks for this run.'
        : s.reason;
    $('resume-online').hidden = !paused;
    $('resume-online').disabled = paused && !own.paused;
    $('resume-online').textContent = own.paused
      ? 'Resume / return to match'
      : 'Waiting for the other player';
    $('rematch').hidden = s.stage !== 'ended';
    $('rematch').disabled = !!own.rematch;
    $('rematch').textContent = own.rematch ? 'Rematch vote sent' : 'Vote for rematch';
    $('back-lobby').hidden = s.stage !== 'ended' || !host;
    $('menu-status').textContent =
      s.stage === 'upgrade'
        ? !me.offers.length
          ? 'Waiting for teammate'
          : me.choice
            ? 'Upgrade chosen · waiting for teammate'
            : 'Choose a perk to continue'
        : s.stage === 'ended'
          ? `Waves cleared: ${s.config.mode === 'coop' ? (s.cleared ?? Math.max(0, s.wave - 1)) : '—'} · Enemies defeated: ${me.kills}`
          : '';
    const menuKey = room.matchId + ':' + s.wave + ':' + s.stage + ':' + me.choice;
    if (lastMenu !== menuKey) {
      lastMenu = menuKey;
      $('perk-list').replaceChildren();
      if (s.stage === 'upgrade' && !me.choice)
        for (const id of me.offers) {
          const perk = onlinePerks.find((p) => p.id === id),
            button = document.createElement('button'),
            small = document.createElement('small');
          button.dataset.perk = id;
          button.textContent = perk.name;
          button.dataset.rarity = perk.rarity;
          button.style.borderColor = perk.color;
          button.style.borderTopWidth = '4px';
          const tier = document.createElement('strong');
          tier.style.display = 'block';
          tier.style.color = perk.color;
          tier.textContent = perk.rarity;
          button.prepend(tier);
          small.textContent = perk.text;
          button.append(small);
          button.onclick = () => client.send({ type: 'perk', perk: id });
          $('perk-list').append(button);
        }
    }
  }
  if (lastStage !== s.stage) {
    lastStage = s.stage;
    if (!open) canvas.focus();
  }
}
function powerHelp(type) {
  return (
    {
      soresu: 'Perfect defence from every direction for a short time.',
      pull: 'Draw visible enemies into saber range.',
      push: 'Push back nearby enemies.',
      dash: 'Evade forwards and strike nearby enemies.',
      throw: 'Throw a saber along your aim.',
      choke: 'Lift and briefly choke a visible opponent.',
      lightning: 'Yellow lightning strikes enemies ahead.',
      grenade: 'Throw a warned grenade ahead.',
      ricochet: 'Strike a clear target and ricochet to nearby enemies.',
      heal: 'Heal yourself or a nearby wounded teammate.',
      gas: 'Place a lingering dioxis trap ahead.',
      rocket: 'Fire a visible explosive rocket.',
      support: 'The Bad Batch provides supporting fire for a short time.',
    }[type] || 'Your character’s personal power. Costs and cooldown match their current loadout.'
  );
}
function input() {
  const x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
    z = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0),
    len = Math.max(1, Math.hypot(x, z));
  return {
    seq: ++seq,
    jumpHeld: keys.has('Space'),
    x: (x * Math.cos(lookYaw) - z * Math.sin(lookYaw)) / len,
    z: (-x * Math.sin(lookYaw) - z * Math.cos(lookYaw)) / len,
    yaw: lookYaw,
    pitch: lookPitch,
    fire,
    guard,
    revive: keys.has('KeyF'),
    ...actions,
  };
}
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && room?.match && !['upgrade', 'ended'].includes(room.match.stage)) {
    if (e.repeat) return;
    e.preventDefault();
    pause(!menuRequested);
    return;
  }
  if (!panel.hidden || !room?.match || e.ctrlKey || e.metaKey || e.altKey) return;
  if (
    [
      'Space',
      'ShiftLeft',
      'ShiftRight',
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyF',
      'KeyE',
      'KeyR',
    ].includes(e.code)
  )
    e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space') actions.jump++;
  if (e.code === 'KeyE') actions.ability++;
  if (e.code === 'KeyR') actions.reload++;
  if (['ShiftLeft', 'ShiftRight'].includes(e.code)) actions.dodge++;
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointerdown', (e) => {
  if (!panel.hidden) return;
  voices.sound.unlock();
  if (document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.()?.catch(() => toast('Click again to capture mouse'));
    return;
  }
  if (e.button === 0) fire = true;
  if (e.button === 2) guard = true;
});
addEventListener('pointerup', (e) => {
  if (e.button === 0) fire = false;
  if (e.button === 2) guard = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas && panel.hidden) {
    lookYaw -= e.movementX * 0.0024;
    lookPitch = clamp(lookPitch - e.movementY * 0.0024, -1.05, 1.05);
  }
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (wasLocked && !locked && panel.hidden && !room?.match?.bladeDuel) pause(true);
  wasLocked = locked;
});
addEventListener('blur', () => {
  clearInput();
  if (room?.match && panel.hidden) pause(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInput();
    pause(true);
  }
});
// Network input must not wait for an expensive rendering frame.
const inputTimer = setInterval(() => {
  if (
    !room?.match ||
    room.match.bladeDuel ||
    ['ended', 'upgrade'].includes(room.match.stage) ||
    room.paused ||
    menuRequested ||
    !client.connected
  )
    return;
  const next = input();
  if (!panel.hidden) {
    next.x = next.z = 0;
    next.fire = next.guard = next.revive = false;
  }
  client.send({ type: 'input', input: next });
  pending.push(next);
  if (pending.length > 90) pending.shift();
}, 1000 / 30);
const bladeDuelUI = createBladeDuelUI({
  action: (duelId, input) => client.send({ type: 'duel-action', duelId, input }),
  pause: () => pause(true),
});
function frame(now) {
  if (disposed) return;
  const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
  previous = now;
  updatePauseSettings(
    $('match-menu'),
    !!room?.paused || menuRequested,
    !!room?.match && !room?.paused && !menuRequested
  );
  if (room?.match) {
    const paused = room.paused || menuRequested || !client.connected;
    const view = { yaw: lookYaw, pitch: lookPitch, guard, revive: keys.has('KeyF') };
    bladeDuelUI.update(room.match.bladeDuel, localId, paused);
    sound.setActive(!paused && panel.hidden && $('online-sound').checked);
    world?.frame(dt, view, pending, paused);
    const active = !paused && !room.match.bladeDuel && panel.hidden && $('online-sound').checked;

    voices.update(dt, {
      active,
      soundActive: active,
      chatter: false,
      mood: onlineScoreMood(room.match, localId),
      biome: room.config.map,
      missionContext: 'danger',
    });
    const actor = room.match.players.find((p) => p.id === localId);
    if (actor)
      characterAudio.update(dt, {
        hero: actor.hero,
        saber:
          canSaberGuard(actor.hero, actor.blasterMode) &&
          (!hasGuardSaber(actor.hero) ||
            guard ||
            !!room.match.bladeDuel ||
            actor.signature?.kind === 'spin') &&
          !actor.down &&
          !actor.dead,
        jet: actor.jetting,
        active:
          room.match.stage === 'round' && !paused && panel.hidden && $('online-sound').checked,
      });
    if (world) {
      sound.setListener(world.camera.position, world.camera.getWorldDirection(new THREE.Vector3()));
      voices.setListener(
        world.camera.position,
        world.camera.getWorldDirection(new THREE.Vector3())
      );
    }
  } else {
    bladeDuelUI.update(null, localId);
    sound.setActive(false);
    characterAudio.update(0, { active: false });
    voices.update(dt, { active: false });
  }
  if (now > toastUntil) $('combat-toast').textContent = '';
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener(
  'pagehide',
  () => {
    disposed = true;
    clearInterval(inputTimer);
    client.dispose();
    world?.dispose();
    voices.dispose();
    sound.dispose();
    characterAudio.dispose();
  },
  { once: true }
);
