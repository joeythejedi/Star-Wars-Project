import {
  createScoreLibrary,
  scoreTheme,
  nearMusicalBoundary,
  scoreTempos,
} from './score-library.js';
import { habitatMusic } from './habitat-music.js';
import { stationSoundFamily, stationSoundCue } from './station-audio.js';
import { addCombatSoundControls } from './combat-sound-settings.js';
import { soundtrackStore } from './soundtrack-store.js';
export const soundtrackFiles = {
  hub: 'ship',
  explore: 'tension',
  canopy: 'canopy',
  tidal: 'tidal',
  wetlands: 'wetlands',
  sanctuary: 'sanctuary',
  frost: 'frost',
  industry: 'industry',
  dunes: 'dunes',
  skyline: 'skyline',
  combat: 'battle',
  cinematic: 'flight',
  flight: 'flight',
  clashRise: 'clash-rise',
  clashFinale: 'clash-finale',
  victory: 'victory',
  defeat: 'defeat',
};
const outcomeTracks = new Set(['victory', 'defeat']);
const directedTrack = (id) => id.startsWith('clash-') || outcomeTracks.has(id);
const clamp = (n) => Math.max(0, Math.min(1, n));
// Hold battle/exploration changes long enough to avoid musical flapping at an enemy's range edge.
export function createMusicSelector() {
  let current = '',
    candidate = '',
    stable = 0,
    age = 0;
  return (dt, target, urgent = false) => {
    age += dt;
    if (candidate !== target) {
      candidate = target;
      stable = 0;
    } else stable += dt;
    if (
      target !== current &&
      (!current ||
        (urgent && target === 'battle') ||
        target === 'flight' ||
        current === 'flight' ||
        target === 'custom' ||
        current === 'custom' ||
        directedTrack(target) ||
        directedTrack(current) ||
        (stable >= 3 && age >= 12))
    ) {
      current = target;
      age = 0;
    }
    return current;
  };
}
export function createSoundscape(controls) {
  let settings = { music: 0.35, effects: 0.65 };
  try {
    Object.assign(
      settings,
      JSON.parse(localStorage.getItem('outer-rim-sound-settings-v1') || '{}')
    );
  } catch {}
  for (const key of ['music', 'effects'])
    settings[key] = Number.isFinite(settings[key]) ? clamp(settings[key]) : 0.35;
  const selectMusic = createMusicSelector();
  let scoreStorage;
  try {
    scoreStorage = sessionStorage;
  } catch {}
  const library = createScoreLibrary(scoreStorage);
  const music = [new Audio(), new Audio()],
    engine = new Audio(),
    effects = Array.from({ length: 8 }, () => new Audio());
  for (const a of [...music, engine, ...effects]) a.preload = 'none';
  music.forEach((a) => (a.loop = true));
  engine.loop = true;
  engine.src = 'assets/audio/ship-engine.mp3';
  let unlocked = false,
    disposed = false,
    active = false,
    mode = '',
    slot = 0,
    fade = 1,
    gains = [0, 0],
    fadeFrom = [0, 0],
    scoreLevel = 0.7,
    duck = 1,
    custom = null,
    customURL = '',
    customVersion = 0;
  let engineLevel = 0,
    track = '',
    cursorClock = 0,
    pendingMoodAge = 0;
  function rememberScore() {
    library.remember(mode, track, music[slot].currentTime);
  }
  globalThis.addEventListener?.('pagehide', rememberScore);
  function changeScore(target, theme, advance = false) {
    rememberScore();
    const choice =
      target === 'custom' || outcomeTracks.has(target)
        ? { track: target, time: 0 }
        : library.choose(target, theme, advance);
    mode = target;
    track = choice.track;
    slot = gains[0] < gains[1] ? 0 : 1;
    fadeFrom = [...gains];
    fadeFrom[slot] = 0;
    const a = music[slot];
    a.pause();
    a.src = customURL || `assets/audio/${track}.mp3`;
    a.loop = target === 'custom';
    a.volume = 0;
    a.onloadedmetadata = () => {
      if (choice.time > 0 && Number.isFinite(a.duration))
        a.currentTime = Math.min(choice.time, Math.max(0, a.duration - 5));
    };
    blocked.delete(a);
    fade = 0;
    pendingMoodAge = 0;
  }
  let oldFlight = 0,
    oldInteraction = false,
    interactionFamily = 'terminal',
    beepClock = 0,
    effectSlot = 0,
    clock = 0;
  let blocked = new WeakSet();
  const pending = new WeakSet(),
    last = new Map();
  controls.insertAdjacentHTML(
    'beforeend',
    '<label>Music volume <input aria-label="Music volume" type="range" min="0" max="100" step="5"></label><label>World / terminals / ships <input aria-label="Terminal and ship volume" type="range" min="0" max="100" step="5"></label><label>Your music <input aria-label="Choose your music file" type="file" accept=".mp3,.ogg,.wav,.m4a,audio/*"></label><button type="button" class="restore-score">Use game music</button><small class="music-status" role="status">Original game score · audio starts after a click or key.</small>'
  );
  const sliders = [
    controls.querySelector('[aria-label="Music volume"]'),
    controls.querySelector('[aria-label="Terminal and ship volume"]'),
  ];
  const file = controls.querySelector('[type=file]'),
    status = controls.querySelector('.music-status');
  status.style.cssText = 'display:block;max-width:240px;margin-top:10px;line-height:1.4';
  file.style.maxWidth = '170px';
  const stopCombatControls = addCombatSoundControls(controls);
  function persist() {
    try {
      const combat = JSON.parse(localStorage.getItem('outer-rim-sound-settings-v1') || '{}');
      localStorage.setItem(
        'outer-rim-sound-settings-v1',
        JSON.stringify({
          ...combat,
          ...settings,
          combat: combat.combat,
          combatEnabled: combat.combatEnabled,
        })
      );
    } catch {}
  }
  function setVolume(key, value) {
    settings[key] = clamp(value);
    sliders[key === 'music' ? 0 : 1].value = settings[key] * 100;
    persist();
  }
  sliders.forEach((input, i) => {
    input.value = settings[i ? 'effects' : 'music'] * 100;
    input.oninput = () => setVolume(i ? 'effects' : 'music', Number(input.value) / 100);
  });
  function play(a) {
    if (!unlocked || !active || disposed || blocked.has(a) || pending.has(a) || !a.paused) return;
    pending.add(a);
    a.play()
      .catch((error) => {
        // Pausing during a pending play (tab switch or crossfade) is recoverable.
        if (!disposed && error?.name !== 'AbortError') blocked.add(a);
      })
      .finally(() => pending.delete(a));
  }
  function pauseAll() {
    for (const a of [...music, engine, ...effects]) a.pause();
  }
  function useCustom(blob) {
    if (disposed) return;
    if (customURL) URL.revokeObjectURL(customURL);
    custom = blob;
    customURL = blob ? URL.createObjectURL(blob) : '';
    mode = '';
    status.textContent = blob ? `Your track: ${blob.name || 'saved audio'}` : 'Original game score';
  }
  soundtrackStore()
    .then((blob) => {
      if (customVersion === 0 && blob instanceof Blob) useCustom(blob);
    })
    .catch(() => {});
  file.onchange = async () => {
    const blob = file.files?.[0];
    if (!blob) return;
    customVersion++;
    useCustom(blob);
    try {
      await soundtrackStore(blob, true);
    } catch {
      if (!disposed)
        status.textContent = 'Your track is playing; it could not be saved for the next page.';
    }
  };
  controls.querySelector('.restore-score').onclick = () => {
    customVersion++;
    useCustom(null);
    file.value = '';
    soundtrackStore(null, true).catch(() => {});
  };
  function effect(name, gain = 1) {
    if (
      !unlocked ||
      !active ||
      settings.effects === 0 ||
      clock - (last.get(name) ?? -Infinity) < 0.18
    )
      return;
    last.set(name, clock);
    const a = effects.find((a) => a.paused || a.ended);
    if (!a) return;
    a.pause();
    a.src = `assets/audio/${name}.mp3`;
    a.effectGain = gain;
    a.volume = settings.effects * gain;
    blocked.delete(a);
    play(a);
  }
  for (const a of music)
    a.onerror = () => {
      if (disposed) return;
      if (custom && a.src === customURL) {
        customVersion++;
        useCustom(null);
        soundtrackStore(null, true).catch(() => {});
        status.textContent = 'That file could not be played. Game music restored.';
      }
    };
  return {
    get musicVolume() {
      return settings.music;
    },
    setVolume,
    unlock() {
      unlocked = true;
      active = !document.hidden;
      blocked = new WeakSet();
    },
    suspend() {
      active = false;
      pauseAll();
    },
    interact(mechanic) {
      interactionFamily = stationSoundFamily(mechanic);
      effect(stationSoundCue(interactionFamily, 'start'), 0.65);
    },
    complete() {
      effect(stationSoundCue(interactionFamily, 'complete'), 0.7);
    },
    update(
      dt,
      {
        active: running = true,
        mood = 'explore',
        musicUrgent = false,
        musicIntensity = 1,
        biome = '',
        musicHero = '',
        flight = 0,
        interacting = false,
        interactionKind = '',
        speaking = false,
      } = {}
    ) {
      if (disposed) return;
      const resume = unlocked && running && !document.hidden;
      if (resume && !active) blocked = new WeakSet();
      active = resume;
      if (!active) {
        pauseAll();
        return;
      }
      dt = Math.max(0, Math.min(0.1, dt));
      clock += dt;
      const target = selectMusic(
        dt,
        custom ? 'custom' : soundtrackFiles[habitatMusic(mood, biome)] || 'tension',
        musicUrgent
      );
      const current = music[slot];
      pendingMoodAge = target === mode ? 0 : pendingMoodAge + dt;
      const urgent =
        musicUrgent ||
        outcomeTracks.has(target) ||
        !mode ||
        target === 'custom' ||
        mode === 'custom';
      if (
        target !== mode &&
        (urgent || nearMusicalBoundary(track, current.currentTime) || pendingMoodAge > 3.7)
      )
        changeScore(target, scoreTheme(musicHero));
      else if (
        target === mode &&
        !custom &&
        !outcomeTracks.has(target) &&
        fade === 1 &&
        Number.isFinite(current.duration) &&
        current.duration > 0 &&
        current.duration - current.currentTime <
          Math.max(4, 480 / (scoreTempos[track] || 100) + 0.15) &&
        (nearMusicalBoundary(track, current.currentTime, 0.15) ||
          current.ended ||
          current.duration - current.currentTime < 0.4)
      )
        changeScore(target, scoreTheme(musicHero), true);
      if ((cursorClock += dt) > 5) {
        cursorClock = 0;
        rememberScore();
      }
      fade = Math.min(1, fade + dt / 2.8);
      duck += ((speaking ? 0.3 : 1) - duck) * (1 - Math.exp(-dt / (speaking ? 0.12 : 0.8)));
      const contrast =
        target === 'custom' ||
        target === 'battle' ||
        target.startsWith('clash-') ||
        target === 'flight'
          ? 1
          : target === 'ship'
            ? 0.8
            : 0.65;
      scoreLevel += (contrast * clamp(musicIntensity) - scoreLevel) * (1 - Math.exp(-dt / 2));
      music.forEach((a, i) => {
        gains[i] =
          i === slot
            ? Math.sin((fade * Math.PI) / 2)
            : fadeFrom[i] * Math.cos((fade * Math.PI) / 2);
        a.volume = clamp(settings.music * duck * scoreLevel * gains[i]);
        if (a.volume > 0.001 && a.src && !(a.ended && !a.loop)) play(a);
        else a.pause();
      });
      flight = clamp(flight);
      engineLevel += (flight - engineLevel) * (1 - Math.exp(-dt / 0.18));
      engine.volume = settings.effects * engineLevel * 0.65;
      engine.playbackRate = 0.8 + engineLevel * 0.55;
      if (engineLevel > 0.01 && settings.effects > 0) play(engine);
      else engine.pause();
      if (flight > 0 && oldFlight === 0) effect('ship-pass', 0.5);
      oldFlight = flight;
      if (interacting && !oldInteraction) {
        interactionFamily = stationSoundFamily(interactionKind);
        effect(stationSoundCue(interactionFamily, 'start'), 0.65);
        beepClock = 0.6;
      }
      if (interacting && (beepClock -= dt) <= 0) {
        effect(stationSoundCue(interactionFamily, 'work'), 0.45);
        beepClock = interactionFamily === 'gong' ? 1.6 : 0.7;
      }
      oldInteraction = interacting;
      for (const a of effects) {
        a.volume = settings.effects * (a.effectGain ?? 1);
        if (settings.effects === 0) a.pause();
      }
    },
    dispose() {
      disposed = true;
      rememberScore();
      globalThis.removeEventListener?.('pagehide', rememberScore);
      stopCombatControls();
      pauseAll();
      for (const a of [...music, engine, ...effects]) {
        a.removeAttribute('src');
        a.load();
      }
      if (customURL) URL.revokeObjectURL(customURL);
    },
  };
}
