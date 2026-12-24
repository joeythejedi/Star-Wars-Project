// A shot can contain several subtitle cues. Only a sentence or a change of
// speaker can cause a cut. A soft line wrap or a caption change never does.
const abbreviation =
  /(?:\b(?:mr|mrs|ms|dr|prof|gen|lt|cmdr|capt|sgt|sr|jr|st|vs|e\.g|i\.e)|(?:\b[A-Z]\.)+[A-Z])\.$/i;

export function endsSentence(text, next = '') {
  const end = text.trimEnd().replace(/["”’')\]]+$/u, '');
  if (!/[.?!…]$/.test(end) || abbreviation.test(end)) return false;
  if (/\bno\.$/i.test(end) && /^\d/.test(next)) return false;
  if (/\b[A-Z]\.$/.test(end) && /^\p{Lu}/u.test(next)) return false;
  return !(/(?:\.\.\.|…)$/.test(end) && /^\p{Ll}/u.test(next));
}
export function sentences(text) {
  const result = [];
  let start = 0;
  for (const match of text.matchAll(/[.!?…]+["”’')\]]*\s+/gu)) {
    const end = match.index + match[0].length;
    if (!endsSentence(text.slice(Math.max(start, end - 30), end), text[end])) continue;
    result.push(text.slice(start, end).trim());
    start = end;
  }
  if (start < text.length) result.push(text.slice(start).trim());
  return result.filter(Boolean);
}

// Keep a clause together where possible. Balance the final two cues instead
// of leaving a single word flashing on screen at the end of a long sentence.
export function subtitleCues(text) {
  const words = text.trim().split(/\s+/);
  const cues = [];
  let start = 0;
  while (start < words.length) {
    let i = start,
      length = 0,
      clause = start;
    while (i < words.length) {
      const n = words[i].length + (i === start ? 0 : 1);
      if (i > start && length + n > 112) break;
      length += n;
      if (length >= 54 && /[,;:—–]$/.test(words[i])) clause = i + 1;
      i++;
    }
    if (i < words.length) {
      if (clause > start) i = clause;
      if (words.length - i < 4 && i - start >= 6) i -= 2;
    }
    const part = words.slice(start, i).join(' ');
    cues.push({ text: part, weight: i - start + part.length / 32 });
    start = i;
  }
  const total = cues.reduce((sum, cue) => sum + cue.weight, 0);
  let consumed = 0;
  return cues.map(({ text, weight }) => ({ text, until: (consumed += weight) / total }));
}

export function visibleCaption(shot, progress, spokenIndex) {
  const cues = shot.cues;
  if (!cues?.length) return '';
  const timed = cues.find((c) => progress < c.until) || cues.at(-1);
  const cue = cues[spokenIndex] || timed;
  if (!shot.dialogue) return cue.text;
  return (cue === cues[0] ? '“' : '') + cue.text + (cue === cues.at(-1) ? '”' : '');
}
