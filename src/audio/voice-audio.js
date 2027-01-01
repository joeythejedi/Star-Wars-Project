import { createVoiceSpatialAudio } from './voice-spatial-audio.js';
import { subtitleLane } from '../ui/hud-layout.js';
import { createSoundscape } from './game-soundscape.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { voiceContent } from './voice-content.js';
import { createVoiceDirector } from './voice-director.js';
const storageKey = 'outer-rim-voice-settings-v1';
// Cache identity includes authored content and the offline delivery revision.
export function voiceManifestURL(speaker, profile = voiceContent[speaker]) {
  let hash = 2166136261;
  for (const character of JSON.stringify(profile || null))
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return `assets/voices/${encodeURIComponent(speaker)}.json?v=delivery5-${(hash >>> 0).toString(16)}`;
}
export function createVoiceAudio({
  hero,
  name = (id) => heroes[id]?.name || voiceContent[id]?.name || id,
  onSettings = () => {},
} = {}) {
  let settings = { volume: 0.65, subtitles: true, incidental: true, soundCaptions: true },
    disposed = false,
    unlocked = false,
    paused = false,
    voiceHero = hero;
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(storageKey) || '{}'));
  } catch {}
  settings.volume = Number.isFinite(settings.volume)
    ? Math.max(0, Math.min(1, settings.volume))
    : 0.65;
  const audio = new Audio();
  const spatial = createVoiceSpatialAudio(audio);
  audio.preload = 'none';
  audio.volume = settings.volume;
  const manifests = new Map();
  let current = null,
    finish = null,
    token = 0;
  const style = document.createElement('style');
  style.textContent = `
.voice-subtitle{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);width:max-content;max-width:min(620px,calc(100vw - 36px));padding:10px 16px;background:rgba(7,18,28,.94);border-left:3px solid #79dfff;color:#fff;font:16px/1.4 system-ui;text-align:center;z-index:100;pointer-events:none;box-sizing:border-box;text-shadow:0 1px 2px #000}
.voice-subtitle b{color:#9ae9ff;font-size:13px;display:block}.voice-settings{position:fixed;left:14px;top:72px;z-index:110;color:#edfaff;font:13px system-ui}.voice-settings summary{cursor:pointer;background:#102c39;border:1px solid #81a6b4;border-radius:5px;padding:7px 12px;list-style:none}.voice-settings[open]{padding:10px;background:#10232f;border:1px solid #81a6b4;border-radius:6px}.voice-settings label{display:flex;gap:8px;align-items:center;margin-top:12px}.voice-settings input[type=range]{width:125px}.voice-settings input:focus-visible,.voice-settings summary:focus-visible{outline:3px solid #ffdc83;outline-offset:3px}@media(max-width:700px){.voice-subtitle{bottom:18px;font-size:14px;max-width:85vw}.voice-settings{top:116px}}
`;
  const subtitle = document.createElement('div');
  subtitle.className = 'voice-subtitle';
  subtitle.hidden = true;
  subtitle.setAttribute('role', 'status');
  subtitle.setAttribute('aria-live', 'polite');
  const controls = document.createElement('details');
  controls.className = 'voice-settings';
  controls.innerHTML =
    '<summary>Audio</summary><label>Voice volume <input aria-label="Voice volume" type="range" min="0" max="100" step="5"></label><label><input type="checkbox"> Voice subtitles</label><label><input type="checkbox" class="incidental-voices"> Incidental chatter</label><label><input type="checkbox" class="sound-captions-toggle"> Sound captions</label>';
  const volume = controls.querySelector('[type=range]'),
    captions = controls.querySelector('[type=checkbox]');
  volume.value = settings.volume * 100;
  captions.checked = settings.subtitles !== false;
  const soundCaptions = controls.querySelector('.sound-captions-toggle');
  soundCaptions.checked = settings.soundCaptions !== false;
  soundCaptions.onchange = () => {
    settings.soundCaptions = soundCaptions.checked;
    save();
    document.dispatchEvent(new Event('outer-rim-caption-settings'));
  };
  const incidental = controls.querySelector('.incidental-voices');
  incidental.checked = settings.incidental !== false;
  incidental.onchange = () => {
    settings.incidental = incidental.checked;
    if (!incidental.checked) director.clearIncidental();
    save();
  };
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {}
  }
  volume.oninput = () => {
    settings.volume = Number(volume.value) / 100;
    audio.volume = settings.volume * (current?.gain ?? 1);
    save();
  };
  captions.onchange = () => {
    settings.subtitles = captions.checked;
    subtitle.hidden = !captions.checked || !current || paused;
    save();
  };
  const sound = createSoundscape(controls);
  controls.addEventListener('toggle', () => {
    if (controls.open) onSettings();
  });
  for (const type of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'click'])
    controls.addEventListener(type, (e) => e.stopPropagation());
  document.head.append(style);
  document.body.append(subtitle, controls);
  function fullscreenHost() {
    const host =
      [...document.querySelectorAll('dialog[open]')].at(-1) ||
      document.fullscreenElement ||
      document.body;
    if (subtitle.parentNode !== host) host.append(subtitle, controls);
    if (!subtitle.hidden) {
      const reserved = [
        ...document.querySelectorAll(
          '.telemetry, #team, #weapon-readout, #interaction, #interaction-timer, #local-vitals, #partner-vitals, .flight-health, .flight-hints, #revive-info'
        ),
      ]
        .filter((el) => !el.hidden && el.getBoundingClientRect().height > 0)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        });
      for (let i = 0; i < 2; i++) {
        const lane = subtitleLane(
          { width: innerWidth, height: innerHeight },
          subtitle.getBoundingClientRect().height,
          reserved
        );
        subtitle.style.left = lane.left + 'px';
        subtitle.style.maxWidth = lane.maxWidth + 'px';
        subtitle.style.bottom = lane.bottom + 'px';
      }
    }
  }
  function visibility() {
    if (document.hidden) {
      paused = true;
      audio.pause();
      sound.suspend();
      subtitle.hidden = true;
    } else if (unlocked) sound.unlock();
  }
  document.addEventListener('fullscreenchange', fullscreenHost);
  document.addEventListener('visibilitychange', visibility);
  function stop() {
    token++;
    audio.onloadedmetadata = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    subtitle.hidden = true;
    current = null;
    finish = null;
  }
  function finishMedia() {
    if (!current?.cue || current.mediaDone) return;
    current.mediaDone = true;
    audio.pause();
  }
  function end() {
    const done = finish;
    stop();
    done?.();
  }
  const director = createVoiceDirector({
    content: voiceContent,
    stop,
    play(line, done) {
      stop();
      const mine = token;
      current = line;
      finish = done;
      if (settings.subtitles !== false) {
        subtitle.replaceChildren();
        const who = document.createElement('b');
        who.textContent = name(line.speaker) || voiceContent[line.speaker]?.name || line.speaker;
        subtitle.append(who, document.createTextNode(line.text));
        subtitle.hidden = false;
      }
      // Captions still work if audio is muted, offline, or a browser denies playback.
      const captionTime = Math.max(1.2, Math.min(8, line.text.length / 15));
      current.remaining = captionTime;
      if (!unlocked || settings.volume === 0) return;
      load(line.speaker)
        .then((manifest) => {
          if (disposed || mine !== token) return;
          const cue = manifest.cues[line.pool || line.event]?.[line.index];
          if (!cue) return;
          current = { ...line, cue, captionTime };
          audio.src = `assets/voices/${line.speaker}.mp3?v=${manifest.signature.slice(0, 12)}`;
          audio.volume = settings.volume * (line.gain ?? 1);
          spatial.play(line.position);
          audio.onloadedmetadata = () => {
            if (mine !== token) return;
            audio.currentTime = cue.start;
            if (!paused)
              audio.play().catch(() => {
                if (mine === token && current) current.remaining = captionTime;
              });
          };
          // Fallback also bounds a stalled or blocked media request; active time handles pause.
          current.remaining = Math.max(cue.duration, captionTime) + 8;
          audio.load();
        })
        .catch(() => {});
    },
  });
  function load(speaker) {
    if (!manifests.has(speaker))
      manifests.set(
        speaker,
        fetch(voiceManifestURL(speaker))
          .then((r) => {
            if (!r.ok) throw Error('Voice unavailable');
            return r.json();
          })
          .catch((e) => {
            manifests.delete(speaker);
            throw e;
          })
      );
    return manifests.get(speaker);
  }
  audio.ontimeupdate = () => {
    if (current?.cue && audio.currentTime >= current.cue.start + current.cue.duration)
      finishMedia();
  };
  audio.onplaying = () => {
    if (current?.cue && !current.started) {
      current.started = true;
      current.remaining = Math.max(current.cue.duration, current.captionTime) + 0.15;
    }
  };
  audio.onended = finishMedia;
  audio.onerror = () => {
    if (current?.captionTime) current.remaining = current.captionTime;
  };
  function unlock() {
    unlocked = true;
    sound.unlock();
  }
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  director.reset(hero);
  return {
    get speech() {
      return {
        speaker: current?.speaker || '',
        level:
          current?.cue && !audio.paused && !current.mediaDone && settings.volume > 0
            ? spatial.level()
            : 0,
      };
    },
    get settingsOpen() {
      return controls.open;
    },
    sound,
    setListener(position, forward) {
      spatial.setListener(position, forward, current?.position);
    },
    emit(event, options) {
      if (event === 'objective') sound.complete();
      if (
        settings.incidental === false &&
        ['mission', 'attack', 'kill', 'combat', 'death'].includes(event)
      )
        return false;
      return director.emit(event, options);
    },
    damage: director.damage,
    reset(speaker) {
      voiceHero = speaker;
      director.reset(speaker);
      load(speaker).catch(() => {});
    },
    update(dt, options = {}) {
      fullscreenHost();
      const running = options.active !== false && !document.hidden;
      if (!running && !paused) {
        paused = true;
        audio.pause();
        subtitle.hidden = true;
      }
      if (running && paused) {
        paused = false;
        if (current) {
          subtitle.hidden = settings.subtitles === false;
          if (current.cue && !current.mediaDone && unlocked && settings.volume)
            audio.play().catch(() => {});
        }
      }
      if (running && current?.cue && audio.currentTime >= current.cue.start + current.cue.duration)
        finishMedia();
      if (running && current?.remaining !== undefined && (current.remaining -= dt) <= 0) end();
      if (unlocked)
        director.step(dt, {
          ...options,
          active: running,
          incidental: settings.incidental !== false,
        });
      sound.update(dt, {
        musicHero: voiceHero,
        ...options,
        active: options.soundActive ?? running,
        speaking: !!current?.cue && !current.mediaDone && !audio.paused && settings.volume > 0,
      });
    },
    dispose() {
      disposed = true;
      document.removeEventListener('fullscreenchange', fullscreenHost);
      document.removeEventListener('visibilitychange', visibility);
      director.clear();
      sound.dispose();
      spatial.dispose();
      subtitle.remove();
      controls.remove();
      style.remove();
      removeEventListener('pointerdown', unlock, { capture: true });
      removeEventListener('keydown', unlock, { capture: true });
    },
  };
}
