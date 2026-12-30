import { timeMarker, timeHeading, timePhrase } from './story-time.js';
import { plausibleSpeaker } from './casting.js';
import { endsSentence, sentences } from './pacing.js';
// Split the source before looking for actors. Spoken words never establish a new cast member.
const thoughtLead =
  /\b(?:thought|wondered|asked (?:himself|herself|themselves)|said to (?:himself|herself|themselves) silently|thought to (?:himself|herself|themselves))\s*[,—:]?$/i;
const thoughtTail =
  /^(?:(?:[\p{L}'’\-]+\s+){1,3}(?:thought|wondered|asked (?:himself|herself|themselves))|(?:thought|wondered) (?:[\p{L}'’\-]+\s*){1,3})\s*[,.!?…]?$/iu;
const attribution =
  /\b(?:said|says?|asks?|asked|replied|replies|answered|called|cried|yelled|shouted|whispered|whispers|muttered|demanded|snapped|exclaimed|screamed|remarked|warned|added|told|murmured|spoke|laughed|continued|sighed|growled|hissed|breathed|rasped|gasped|insisted|began|responded|interrupted|repeated|admitted|declared|pleaded|ordered|suggested|countered|retorted|chuckled|called out|boomed|mused|stammered|explained|inquired)\b/i;
const sceneHeading = /^(?:(?:INT|EXT|INT\/EXT)\.|SCENE\b|CHAPTER\b|#\s|\[.+\]$)/i;
// Time cards and book headings can look like uppercase screenplay cues.
const transition =
  /^(?:the |a |an |several |many |one |two |three |some )?(?:(?:long |short |few )?(?:[a-z]+ )?(?:times?|days?|minutes?|moments?|years?|hours?|seconds?|weeks?|months?) (?:later|earlier|ago|before)|meanwhile|later|elsewhere|finally|suddenly|in the beginning|at last|the end|end of (?:chapter|part|scene))\b/i;
const label = /^([\p{L}\d][\p{L}\d .’'_-]{0,46}?)(?:\s*\(([^)]+)\))?\s*:\s*(.+)$/u;
// Convert paired English speech marks only outside double-quoted dialogue.
// Internal apostrophes in names, contractions and possessives are left alone.
function dialogueMarks(story) {
  return story
    .replace(/[“”„«»]/g, '"')
    .split('"')
    .map((part, i) => {
      if (i % 2) return part;
      // Keep plural possessives inside a line with a punctuated closing quote.
      return part.replace(
        /(?<![\p{L}\d])['‘](?!\s)([^‘\n]+?(?:\r?\n[^‘\n]+?)?)(?<!\s)(?<![sS](?=['’]\s+\w[^'‘’\n]*[.!?,]['’]))['’](?![\p{L}\d])/gu,
        (_, words) => '"' + words + '"'
      );
    })
    .join('"');
}
// Work on a reading copy. Markdown emphasis and PDF line wraps often
// surround prose pasted into the editor. Preserve real hyphenated names.
function readingCopy(story) {
  return story
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00ad\u200b\ufeff]/g, '')
    .replace(/\*\*|__/g, '')
    .replace(
      /\b(however|instead|then|still|yet|therefore|nevertheless|but|or|perhaps|worse|better|meanwhile)[‐‑–-]+(?=as\b|when\b|if\b|while\b|the\b|he\b|she\b|they\b|[A-Z][a-z])/gi,
      '$1 — '
    )
    .replace(/\b(as|when|while|if)[‐‑–-]+(?=\p{Lu})/gu, '$1 ');
}
const asideLead =
  /(?:^|[.!?…]\s+)(?:(?:or|and|but)\s+)?(?:even\s+)?(?:worse|worst of all|better|more importantly|more likely|perhaps|what if|in other words)\s*[:,—–-]?$/i;
// Convert standalone screenplay cues to the same representation as labelled lines.
function* scriptLines(story) {
  const lines = dialogueMarks(readingCopy(story))
    .split(/\r?\n/)
    .map((line) => line.trim());
  const cue = /^([\p{Lu}][\p{Lu}\d'’\-]*(?: [\p{Lu}\d'’\-]+){0,3})(?:\s*\(([^()]+)\))?$/u;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(?:CUT TO|FADE (?:IN|OUT|TO BLACK)|DISSOLVE TO)[:.]?$/i.test(line)) {
      yield '';
      continue;
    }
    if (i === 0 && /^(?:THE|A|AN) [A-Z'-]+(?: [A-Z'-]+){1,6}$/.test(line) && !/[.!?]$/.test(line))
      continue;
    if (timeMarker(line)) {
      yield line;
      continue;
    }
    const match = cue.exec(line);
    if (
      !match ||
      transition.test(line) ||
      (!/^(?:narrator|narration|action)$/i.test(match[1]) && !plausibleSpeaker(match[1])) ||
      sceneHeading.test(line) ||
      !lines[i + 1] ||
      sceneHeading.test(lines[i + 1]) ||
      timeMarker(lines[i + 1]) ||
      label.test(lines[i + 1])
    ) {
      yield line;
      continue;
    }
    let hint = match[2] || '';
    const aside = lines[i + 1].match(/^\(([^()]+)\)$/);
    if (aside && lines[i + 2]) {
      hint += ' ' + aside[1];
      i++;
    }
    const words = [lines[++i]];
    while (
      lines[i + 1] &&
      !cue.test(lines[i + 1]) &&
      !sceneHeading.test(lines[i + 1]) &&
      !timeMarker(lines[i + 1]) &&
      !label.test(lines[i + 1]) &&
      !/^(?:CUT TO|FADE |DISSOLVE TO)/i.test(lines[i + 1])
    )
      words.push(lines[++i]);
    yield match[1] + (hint ? ' (' + hint.trim() + ')' : '') + ': ' + words.join(' ');
  }
}
function* paragraphs(story) {
  let open = false,
    pending = '';
  for (let line of scriptLines(story)) {
    line = line.trim();
    if (
      !open &&
      pending &&
      (!line ||
        sceneHeading.test(line) ||
        timeMarker(line) ||
        label.test(line) ||
        (line.startsWith('"') &&
          !asideLead.test(pending) &&
          !/[,—-]$/.test(pending) &&
          !attribution.test(pending)) ||
        (label.test(pending) && /^\p{Lu}/u.test(line) && !/[,—-]$/.test(pending)) ||
        endsSentence(pending, line))
    ) {
      yield pending;
      pending = '';
    }
    if (!line) continue;
    if (open && line.startsWith('"') && line.length > 1 && !/^"[,;.!?]/.test(line))
      line = line.slice(1);
    pending += (pending ? ' ' : '') + line;
    if ((line.match(/"/g) || []).length % 2) open = !open;
    if (
      !open &&
      (timeMarker(pending) ||
        sceneHeading.test(pending) ||
        /^(?:written by|by)\s+[A-Z]/.test(pending))
    ) {
      yield pending;
      pending = '';
    }
  }
  if (pending) yield pending + (open ? '"' : '');
}

export function readStory(story) {
  const events = [];
  function narrate(prose) {
    for (let text of sentences(prose.trim())) {
      const mark = timeMarker(text);
      if (mark) {
        events.push(timeHeading(mark));
        text = text.slice(mark[0].length).trim();
      }
      const timeCut = timePhrase(text);
      if (timeCut) events.push({ kind: 'heading', text: '', timeCut });
      if (/[\p{L}\d]/u.test(text)) events.push({ kind: 'narration', text });
    }
  }
  for (let line of paragraphs(story)) {
    const mark = timeMarker(line);
    if (mark) {
      events.push(timeHeading(mark));
      line = line.slice(mark[0].length).trim();
      if (!line) continue;
    }
    if (!line.includes('"') && sceneHeading.test(line)) {
      const transition = line.match(/\s+\[(Fade|Cut|Dissolve)\]$/);
      if (transition) line = line.slice(0, transition.index);
      events.push({
        kind: 'heading',
        transition: transition?.[1],
        text:
          line.replace(/^(?:(?:INT|EXT|INT\/EXT)\.|SCENE\s*\d*[:.\s-]*|#\s|\[)|\]$/gi, '').trim() ||
          line,
      });
      continue;
    }
    // Skip book cover metadata rather than reading it as a screenplay label.
    if (
      /^(?:written by|by)\s+[A-Z][\p{L} .'-]{1,60}$/u.test(line) ||
      /^(?:star wars|title|author|copyright)\s*:/i.test(line)
    )
      continue;
    const script = line.match(label);
    let body = line,
      name = '',
      direction = '';
    if (script) {
      const [, prefix, hint, rest] = script;
      if (/^(narrator|action|narration)$/i.test(prefix)) body = rest;
      else if (
        plausibleSpeaker(prefix) &&
        !transition.test(prefix) &&
        !attribution.test(prefix) &&
        !/^(?:he|she|they|it|the following|so|even|was|were|but|then|that|this|there|now|and|as|when|what|why|how|where|if|in|on|to|from|his|her)\b/i.test(
          prefix
        ) &&
        !/[.!?]/.test(prefix) &&
        prefix.trim().split(/\s+/).length <= 4
      ) {
        name = prefix.trim();
        direction = hint || '';
        body = rest;
      }
    }
    if (!body.includes('"')) {
      if (name) events.push({ kind: 'dialogue', text: body, name, tag: direction });
      else narrate(body);
      continue;
    }
    const pieces = body.split('"');
    let continuing = false;
    for (let i = 0; i < pieces.length; i += 2) {
      const before = pieces[i].trim();
      const text = pieces[i + 1]?.trim();
      if (!text) {
        narrate(before);
        continue;
      }
      const intro = before.match(/(?:^|[.!?…]\s+)([^.!?…]+)$/)?.[1] || '';
      const lead = attribution.test(intro) ? intro : '';
      const after = pieces[i + 2]?.trim() || '';
      const clause = after.match(/^[^.!?…]+[.!?…]?/)?.[0] || '';
      const tail = !lead && attribution.test(clause) ? clause : '';
      // Keep a character's internal words on the narrator track and only
      // look for a name in the thought attribution.
      const mind = thoughtLead.test(intro)
        ? intro
        : !lead && thoughtTail.test(clause)
          ? clause
          : '';
      if (!name && mind) {
        const prefix = mind === intro;
        narrate(prefix ? before.slice(0, before.length - intro.length) : before);
        if (!prefix) pieces[i + 2] = after.slice(clause.length);
        const lines = sentences(text);
        lines.forEach((line, j) =>
          events.push({
            kind: 'reflection',
            tag: mind,
            text:
              (j === 0 ? (prefix ? mind + ' ' : '') + '“' : '') +
              line +
              (j === lines.length - 1 ? '”' + (prefix ? '' : ' ' + mind) : ''),
          })
        );
        continuing = false;
        continue;
      }
      // A quoted hypothetical after a connective is part of the narration.
      // Do not mine the quoted text for cast, motion or set changes.
      if (!name && !lead && !tail && asideLead.test(before)) {
        const prefix = before.match(asideLead)[0].replace(/^[.!?…]\s+/, '');
        narrate(before.slice(0, before.length - prefix.length));
        const lines = sentences(text);
        lines.forEach((line, index) =>
          events.push({
            kind: 'reflection',
            text:
              (index === 0 ? prefix + ' “' : '') + line + (index === lines.length - 1 ? '”' : ''),
          })
        );
        continue;
      }
      narrate(before.slice(0, before.length - lead.length));
      if (tail) pieces[i + 2] = after.slice(tail.length);
      events.push({
        kind: 'dialogue',
        text,
        name,
        tag: [direction, lead || tail].filter(Boolean).join(' '),
        continuing,
      });
      continuing = !!tail && /[,—-]$/.test(tail.trim()) && !pieces[i + 2]?.trim();
    }
  }
  return events;
}
export function caption(shot) {
  return shot.dialogue ? '“' + shot.text + '”' : shot.text;
}
