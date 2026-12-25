import { recast } from './casting.js';
import { visibleCaption } from './pacing.js';

export const uid = () =>
  crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
export const sourceKey = (s) => s.sourceText ?? s.text;
export function markSources(film) {
  for (const s of film.shots) {
    s.sourceText ??= s.text;
    s.sourceActor ??= s.actor;
  }
  for (const scene of film.scenes) scene.origin ??= scene.label;
}
// Match ordered occurrences within a scene. Repeated short replies in different
// scenes must never inherit each other's takes.
const sourcePart = (shot) => [sourceKey(shot), shot.sourceActor ?? shot.actor];
const sourceParts = (shot) => shot.sources || [sourcePart(shot)];
function sceneKeys(film) {
  const counts = new Map();
  return film.scenes.map((s) => {
    const name = s.origin,
      occurrence = counts.get(name) || 0;
    counts.set(name, occurrence + 1);
    return [name, occurrence];
  });
}
export function preserveCuts(previous, next) {
  markSources(previous);
  markSources(next);
  const before = sceneKeys(previous),
    after = sceneKeys(next);
  const queues = new Map(),
    actors = new Map(
      next.cast.flatMap((c) => [c.name, ...(c.aliases || [])].map((a) => [a.toLowerCase(), c.name]))
    );
  const nameOf = (n) => actors.get(n?.toLowerCase()) || '';
  const key = (scene, part) => JSON.stringify([scene, part[0], nameOf(part[1]) || part[1]]);
  // Treat consecutive splits or joins as a single edit. Reuse the entire
  // group only if every original sentence still occurs in sequence.
  let group;
  for (const shot of previous.shots) {
    if (shot.group && group?.[0].group === shot.group) {
      group.push(shot);
      continue;
    }
    const k = key(before[shot.scene], sourceParts(shot)[0]);
    if (!queues.has(k)) queues.set(k, []);
    group = [shot];
    queues.get(k).push(group);
  }
  let kept = 0,
    takes = 0;
  const shots = [],
    changed = [];
  for (let i = 0; i < next.shots.length; i++) {
    const shot = next.shots[i],
      scene = shot.scene;
    const match = queues.get(key(after[scene], sourcePart(shot)))?.shift();
    const sources = match && sourceParts(match[0]);
    if (
      !match ||
      match.some((old) => old.actor && !nameOf(old.actor)) ||
      !sources.every((part, j) => {
        const candidate = next.shots[i + j];
        return (
          candidate?.scene === scene &&
          key(after[scene], sourcePart(candidate)) === key(after[scene], part)
        );
      })
    ) {
      changed.push(shot.text);
      shots.push(shot);
      continue;
    }
    i += sources.length - 1;
    const prior = previous.scenes[match[0].scene];
    if (prior.custom) Object.assign(next.scenes[scene], prior);
    for (const old of match) {
      kept++;
      if (old.take) takes++;
      const copy = { ...old, scene, actor: nameOf(old.actor) };
      for (const field of ['others', 'frame', 'withActors'])
        if (copy[field]) copy[field] = copy[field].map(nameOf).filter(Boolean);
      for (const field of ['listener', 'partner', 'holder'])
        if (copy[field] && copy[field] !== '@table') copy[field] = nameOf(copy[field]);
      if (copy.beatActors) copy.beatActors = copy.beatActors.map(nameOf);
      shots.push(copy);
    }
  }
  next.shots = shots;
  return { kept, takes, changed };
}
export function aliasesFor(person, value, cast) {
  const unique = new Map();
  for (const name of value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const key = name.toLowerCase();
    if (key === person.name.toLowerCase()) continue;
    const conflict = cast.find(
      (c) => c !== person && [c.name, ...(c.aliases || [])].some((a) => a.toLowerCase() === key)
    );
    if (conflict)
      throw new Error(
        name + ' already belongs to ' + conflict.name + '. Merge the roles or choose another alias.'
      );
    unique.set(key, name);
  }
  person.aliases = [...unique.values()];
}
export function applyReview(film, choices) {
  for (const [name, value] of choices) {
    if (value === name) continue;
    const person = film.cast.find((c) => c.name === name);
    if (!person) continue;
    if (value && choices.get(value) !== value)
      throw new Error('Keep ' + value + ' in the cast to merge into that role.');
    if (!value)
      film.removed = [...new Set([...(film.removed || []), name, ...(person.aliases || [])])];
    recast(film, person, value);
  }
}
export function splitShot(film, i, at) {
  const shot = film.shots[i],
    a = shot.text.slice(0, at).trim(),
    b = shot.text.slice(at).trim();
  if (!a || !b || shot.take) return false;
  shot.group ||= uid();
  shot.sources = sourceParts(shot);
  const next = {
    ...shot,
    text: b,
    hold: shot.hold,
    beats: undefined,
    beatActors: undefined,
    transition: undefined,
  };
  shot.text = a;
  shot.hold = 0;
  delete shot.seconds;
  delete next.seconds;
  film.shots.splice(i + 1, 0, next);
  return true;
}
export function canJoin(s, n) {
  return (
    n &&
    !n.take &&
    !s.take &&
    n.actor === s.actor &&
    s.scene === n.scene &&
    s.dialogue === n.dialogue
  );
}
export function joinShot(film, i) {
  const [s, n] = film.shots.slice(i, i + 2);
  if (!canJoin(s, n)) return;
  if (!s.group || s.group !== n.group) {
    const combined = [...sourceParts(s), ...sourceParts(n)],
      id = uid();
    const groupIds = new Set([s.group, n.group].filter(Boolean));
    for (const part of film.shots)
      if (part === s || groupIds.has(part.group)) {
        part.group = id;
        part.sources = combined;
      }
  }
  s.text += ' ' + n.text;
  s.hold = n.hold;
  delete s.seconds;
  film.shots.splice(i + 1, 1);
}
export function spokenText(text, rules = '') {
  const map = new Map();
  for (const line of rules.split('\n')) {
    const [word, say] = line.split('=').map((t) => t.trim());
    if (word && say) map.set(word.toLowerCase(), say);
  }
  if (!map.size) return text;
  const pattern = [...map.keys()]
    .sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return text.replace(
    new RegExp('(?<![\\p{L}\\d])(?:' + pattern + ')(?![\\p{L}\\d])', 'giu'),
    (m) => map.get(m.toLowerCase()) || m
  );
}
export function subtitles(film) {
  const time = (seconds) =>
    new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23).replace('.', ',');
  let result = '',
    n = 0;
  for (const s of film.shots) {
    let prev = 0;
    for (const [i, c] of s.cues.entries()) {
      const end = c.until * s.contentLength;
      result +=
        ++n +
        '\n' +
        time(s.start + prev) +
        ' --> ' +
        time(s.start + end) +
        '\n' +
        (s.dialogue ? s.actor + ' — ' : '') +
        visibleCaption(s, 0, i) +
        '\n\n';
      prev = end;
    }
  }
  return result;
}
export function download(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
