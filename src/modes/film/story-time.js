// A recollection in prose stays with the person remembering. Explicit time
// cues, on the other hand, get their own set and a separate cast on stage.
const memory =
  /\b(?:remembered|recalled|imagined|dreamed|envisioned|pictured|wondered (?:if|whether|what|how)|thought (?:about|of|that)|wished (?:that|he|she|they))\b/i;
export function presentClause(text) {
  const m = memory.exec(text);
  if (!m) return text;
  const start = m.index + m[0].length;
  // Keep a subsequent explicit return to action, e.g. “but then she ran”.
  const resume = text.slice(start).match(/[,;]\s*(?:but|and then|then|instead|now)\s+/i);
  return text.slice(0, start) + (resume ? text.slice(start + resume.index) : '');
}

const marker =
  /^(?:\[\s*)?(flashback|begin flashback|end (?:of )?flashback|back (?:to|in) (?:the )?present|present day|return to (?:the )?present)(?:\s*\])?(?:\s*[:.—–-]\s*|$)/i;
const earlier =
  /^(?:(?:\d+|a|one|two|three|four|five|ten|many|several|a few|twenty|thirty|hundreds? of|thousands? of) )?(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|decades?|centuries) (?:earlier|before)\s*[,—–]/i;
const present =
  /^(?:back (?:in|to) (?:the )?present|back in (?:the )?here and now|in the present day|back in reality)\s*[,—–]/i;
export const timeMarker = (line) => marker.exec(line);
export function timePhrase(text) {
  return earlier.test(text) ? 'past' : present.test(text) ? 'present' : '';
}
export function skipTimePhrase(text) {
  return text.replace(earlier, '').replace(present, '').trimStart();
}
export function timeHeading(match) {
  return {
    kind: 'heading',
    text: '',
    timeCut: /^(?:begin )?flashback$/i.test(match[1]) ? 'past' : 'present',
  };
}
