import { missionLineAllowed } from './voice-mission-context.js';
// Pure scheduling: one bounded conversation, driven only by active gameplay time.
export const voicePriorities = {
  combat: 0,
  crew: 4,
  mission: 1,
  attack: 1,
  kill: 2,
  hurt: 3,
  energy: 3,
  ship: 4,
  arrival: 4,
  objective: 4,
  ability: 4,
  win: 10,
  fail: 10,
  death: 2,
};
const cooldowns = {
  hurt: 3,
  energy: 7,
  objective: 5,
  ability: 2,
  attack: 12,
  kill: 5,
  combat: 10,
  mission: 30,
  death: 2,
};
export function createVoiceDirector({
  content,
  random = Math.random,
  play = () => {},
  stop = () => {},
}) {
  let clock = 0,
    nextMission = 40,
    nextSpeech = 0,
    busy = false,
    active = null,
    queue = [],
    hero = '',
    damage = 0;
  const last = new Map(),
    previous = new Map(),
    usedLines = new Map();
  function emit(event, options = {}) {
    const speaker = options.speaker || hero;
    const poolEvent = options.pool || event;
    const pool = content[speaker]?.lines[poolEvent];
    if (!pool?.length) return false;
    const key = `${speaker}:${poolEvent}`;
    if (clock - (last.get(key) ?? -Infinity) < (cooldowns[event] || 0)) return false;
    const chance = options.chance ?? (event === 'kill' ? 0.1 : event === 'attack' ? 0.025 : 1);
    if (random() >= chance) return false;
    // Pairs remain independent 50/50 choices; larger pools choose uniformly among other lines.
    const lastIndex = previous.get(key);
    let choices = pool
      .map((_, i) => i)
      .filter(
        (i) =>
          (event !== 'mission' || missionLineAllowed(content[speaker], i, options.context)) &&
          (!options.lineAllowed || options.lineAllowed(pool[i]))
      );
    if (!choices.length) return false;
    if (pool.length > 2 && choices.length > 1) {
      let used = usedLines.get(key) || new Set();
      let fresh = choices.filter((i) => !used.has(i));
      if (!fresh.length) {
        used = new Set();
        fresh = choices.filter((i) => i !== lastIndex);
      }
      choices = fresh;
      usedLines.set(key, used);
    }

    const index = choices[Math.floor(random() * choices.length)];
    previous.set(key, index);
    usedLines.get(key)?.add(index);
    const priority = voicePriorities[event] ?? 1;
    last.set(key, clock);
    const line = {
      speaker,
      position: options.position,
      event,
      pool: poolEvent,
      index,
      text: pool[index],
      priority,
      gain: Math.max(0, Math.min(1, options.gain ?? 1)),
      expires: clock + (priority >= 4 ? 14 : 4),
    };
    if (priority >= 3 && active?.event === 'mission') {
      stop();
      busy = false;
      active = null;
      nextSpeech = clock;
    }
    if (priority === 10) {
      queue = [];
      stop();
      busy = false;
      active = null;
      nextSpeech = clock;
    }
    if (priority >= 3 && !busy) nextSpeech = Math.min(nextSpeech, clock);
    queue.push(line);
    queue.sort((a, b) => b.priority - a.priority);
    queue = queue.slice(0, 4);
    return true;
  }
  function step(
    dt,
    {
      active: running = true,
      chatter = false,
      quiet = false,
      missionContext = 'calm',
      incidental = true,
    } = {}
  ) {
    if (!running) return;
    clock += Math.max(0, Math.min(dt, 0.1));
    queue = queue.filter(
      (q) =>
        q.expires > clock &&
        (incidental || !['mission', 'attack', 'kill', 'combat', 'death'].includes(q.event)) &&
        (q.event !== 'mission' || missionLineAllowed(content[q.speaker], q.index, missionContext))
    );
    if (chatter && incidental && clock >= nextMission && missionContext !== 'danger') {
      nextMission = clock + 40 + random() * 35;
      if (!quiet) emit('mission', { context: missionContext });
    }
    if (!busy && clock >= nextSpeech && queue.length) {
      const line = queue.shift();
      if (quiet && line.priority < 4) return;
      busy = true;
      active = line;
      const done = () => {
        if (active !== line) return;
        busy = false;
        active = null;
        nextSpeech = clock + (line.priority <= 2 ? 2.5 : 0.75);
      };
      play(line, done);
    }
  }
  return {
    emit,
    step,
    damage(amount, maxHealth) {
      if (!(amount > 0 && maxHealth > 0)) return;
      damage += amount / maxHealth;
      if (damage >= 0.1 - 1e-9) {
        damage %= 0.1;
        if (damage < 1e-9 || 0.1 - damage < 1e-9) damage = 0;
        emit('hurt');
      }
    },
    reset(speaker) {
      stop();
      hero = speaker;
      damage = 0;
      clock = 0;
      nextMission = 40 + random() * 20;
      nextSpeech = 0;
      busy = false;
      active = null;
      queue = [];
      last.clear();
      previous.clear();
      usedLines.clear();
    },
    clearIncidental() {
      queue = queue.filter(
        (q) => !['mission', 'attack', 'kill', 'combat', 'death'].includes(q.event)
      );
      if (active && ['mission', 'attack', 'kill', 'combat', 'death'].includes(active.event)) {
        stop();
        busy = false;
        active = null;
        nextSpeech = clock;
      }
    },
    clear() {
      stop();
      queue = [];
      busy = false;
      active = null;
    },
    get pending() {
      return queue.length;
    },
  };
}
