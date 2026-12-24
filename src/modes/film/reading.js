import { endsSentence, sentences } from './pacing.js';
// Split the source before looking for actors. Spoken words never establish a new cast member.
const attribution =
  /\b(?:said|says?|asks?|asked|replied|replies|answered|called|cried|yelled|shouted|whispered|whispers|muttered|demanded|snapped|exclaimed|screamed|remarked|warned|added|told|murmured|spoke|laughed|continued|sighed|growled|hissed|breathed|rasped|gasped|insisted|began|responded|interrupted|repeated|admitted|declared|pleaded|ordered|suggested|countered|retorted|chuckled|called out|boomed|mused|stammered|explained|inquired)\b/i;
const sceneHeading = /^(?:(?:INT|EXT|INT\/EXT)\.|SCENE\b|CHAPTER\b|#\s|\[.+\]$)/i;
const label = /^([\p{L}\d][\p{L}\d .’'_-]{0,46}?)(?:\s*\(([^)]+)\))?\s*:\s*(.+)$/u;
function* paragraphs(story) {
  let open = false,
    pending = '';
  for (let line of story.replace(/[“”„«»]/g, '"').split(/\r?\n/)) {
    line = line.trim();
    if (
      !open &&
      pending &&
      (!line ||
        sceneHeading.test(line) ||
        label.test(line) ||
        (line.startsWith('"') && !/[,—-]$/.test(pending) && !attribution.test(pending)) ||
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
    if (!open && (sceneHeading.test(pending) || /^(?:written by|by)\s+[A-Z]/.test(pending))) {
      yield pending;
      pending = '';
    }
  }
  if (pending) yield pending + (open ? '"' : '');
}

export function readStory(story) {
  const events = [];
  function narrate(prose) {
    for (const text of sentences(prose.trim())) {
      if (/[\p{L}\d]/u.test(text)) events.push({ kind: 'narration', text });
    }
  }
  for (const line of paragraphs(story)) {
    if (!line.includes('"') && sceneHeading.test(line)) {
      events.push({
        kind: 'heading',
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
      narrate(before.slice(0, before.length - lead.length));
      const after = pieces[i + 2]?.trim() || '';
      const clause = after.match(/^[^.!?…]+[.!?…]?/)?.[0] || '';
      const tail = !lead && attribution.test(clause) ? clause : '';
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
