import { mentionedSpecies } from './species.js';

// A capital at a sentence boundary is weak evidence. Look for named speakers,
// titles, actions and repeated proper nouns before resolving short forms.
const titles =
  /^(?:darth|lord|lady|master|padawan|knight|captain|commander|general|admiral|senator|doctor|dr|sir|king|queen|princess|prince|chief|professor|agent|colonel|lieutenant|director|chancellor|emperor|count|mr|mrs|ms)$/i;
const roles =
  /^(?:stranger|traveller|traveler|captain|pilot|soldier|knight|guard|warrior|droid|queen|king|prince|princess|officer|hunter|monk|wizard|thief|scout|sailor|trooper|doctor|general|commander|apprentice|master|man|woman|boy|girl|figure|child|mechanic|miner|scientist)$/i;
const ordinary = new Set(
  `a an the as and it its him himself hers herself his he her she they them themselves their theirs i me my mine myself we our ourselves us you your yours yourself all this those these that there here whom who what where which whose when why how whatever whoever nothing no nor yes not never now neither either another any everything everyone someone anyone somebody something anything nobody only one two three four five six seven much little many more most some both every each few less other greater still always already once twice yet even so then again perhaps maybe such right just very rather quite too also indeed actually certainly clearly with into in near inside outside at on to over under behind through beyond towards toward upon until by between from below above of off around after before across while during since for down up along deep long far out back away later meanwhile without together but if than despite or instead well finally suddenly slowly soon quickly silently strangely quietly first next last earlier simply especially day ever else though although because however thus therefore unless whether beneath against within almost had has have having will must can could should would ought might may shall do did does was were are is am be been being don't can't wouldn't couldn't shouldn't hadn't wasn't isn't didn't he's she's it's he'd he'll i'll i've that's there's we're you're they'd how's i'm dying wounded injured young ancient old elder fallen dead tall short small dark light large strange powerful former new great pale silent terrified angry frozen surprised startled frightened lost desperate red blue black green white silver golden unknown distant hooded rising looming`
    .toLowerCase()
    .split(/\s+/)
);
const concepts =
  /^(?:hologram|sparks|lights|alarm|sirens|datapad|canister|crystal|warning|explosion|chapter|prologue|epilogue|part|act|scene|way|story|end|beginning|title|author|copyright|legends|wars?|force|galaxy|jedi|sith|republic|empire|order|council|senate|rebellion|alliance|resistance|darkness|death|life|pain|mind|thoughts?|consciousness|fear|anger|silence|voices?|eyes?|hands?|heart|body|head|blood|wind|water|rocks?|lightning|air|earth|ground|walls?|stone|dust|shadows?|sound|fire|sun|moon|time|space|planets?|world|god|fate|power|seconds?|moments?|hours?|years?|door|sky|sudden|light|further|distant|universe|nature|reason|course|flesh|energy|knowledge|truth|vision|very|flash|memories|memory|future|past|life|side|presence|breath|breathing|strange|battle|blade|lightsaber|voice|yes|no|silently|wait|help|that’s|look|please|stop|go|come|oh|ah)$/i;
const personVerb =
  /^(?:sa(?:id|ys?)|ask(?:ed|s)?|replie[sd]|spoke|shout(?:ed|s)?|cried|called|whisper(?:ed|s)?|muttered|laughed|smile[ds]|snapped|answered|sighed|responded|told|thought|think[s]?|knew|knows?|wondered|remembered|realized|understood|feels?|felt|saw|sees?|look(?:ed|s)?|watched|stared|frowned|whirled|turned|heard|listened|could|would|wanted|tried|took|takes?|moved|stood|sat|waited|waits|raised|drew|pointed|stepped|fled|leapt|followed|reached|began|walked|walks?|ran|runs?|met|arrived|nodded|woke|entered|opened|closed|found|gave|left|held|lay|knelt|rose|fell|died|breathed|groaned|blinked|collapsed|stopped|lived|travelled|fought|stumbled|rode|slept|dreamed|decided|bowed|shook|faced|grinned|gasped|wore|crept|screamed|lifted|jumped|greeted|approached|vanished|fired|aimed|waved|emerged|gazed|appeared|paused|sensed|shuddered|escaped|hesitated|whispered|trembled|swung|struck|asked|ignited|attacked|demanded|lowered|expected|killed|awoke|leaves|slumped|lies|lying|laid|crouched|crouches|crouch|meditates|meditated|reclined|sits|sitting|folded|crossed|paced|paces|hurried|shrugged|flinched|ducked|recoiled|backed|retreated|surrendered|straightened|yawned|sleeps|sleeping|dropped|strode|leaped|staggered|leans|leaned|squatted|rests|rested|went|rolled|curled|slipped|headed|stands|waves|raises|folds|shrugs|jumps|chuckled|giggled|exhaled|listens|sighs|laughs|nodding|nods|winced|pondered|considered|did|almost|caught|started|helped|spun|glanced|returned|returns|exited|departed|entered|enters|reentered|arrived|came|approaches|follows|faces|sprinted|dashed|handed|passed|picked|placed|activated|inspected|examined|carried|retrieved|tossed|lunged|grabbed|shivered|dodged|kissed|hugged|embraced|pulled)$/i;
const key = (s) => s.trim().replace(/’/g, "'").toLowerCase();
const display = (s) =>
  s.toUpperCase() === s && !/\d/.test(s)
    ? s.toLowerCase().replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase())
    : s;
const word = /[\p{L}\d]+(?:['’‐‑-][\p{L}\d]+)*/gu;
const tokens = (text) =>
  [...text.matchAll(word)].map((m) => ({
    raw: m[0].replace(/[’']s$/i, ''),
    index: m.index,
    end: m.index + m[0].length,
    possessive: /[’']s$/i.test(m[0]),
  }));
function mentions(text, kind, isBackdrop) {
  const list = tokens(text),
    result = [];
  const named = (w) =>
    w &&
    /^\p{Lu}/u.test(w) &&
    !ordinary.has(key(w)) &&
    !titles.test(w) &&
    !personVerb.test(w) &&
    !roles.test(w) &&
    !concepts.test(w) &&
    !mentionedSpecies(w) &&
    !isBackdrop(w);
  const adjacent = (i) => list[i + 1] && /^\s+$/.test(text.slice(list[i].end, list[i + 1].index));
  const usedSpecies = new Set();
  for (let i = 0; i < list.length; i++) {
    const start = i;
    const current = list[i].raw;
    let title = '';
    if (titles.test(current) && adjacent(i) && named(list[i + 1].raw)) {
      title = current;
      i++;
    }
    if (!named(list[i].raw)) continue;
    let base = list[i].raw;
    if (adjacent(i) && named(list[i + 1].raw) && !personVerb.test(list[i + 1].raw)) {
      base += ' ' + list[++i].raw;
    }
    const prev = list[start - 1]?.raw || '',
      next = list[i + 1]?.raw || '';
    const before = text.slice(0, list[start].index),
      after = text.slice(list[i].end);
    const addressee =
      /\b(?:looked at|turned to|turned to face|approached|walked over to|walked up to|stepped towards|walked towards|faced|stared at|called to|glanced at|gazed at|pointed at)\s+$/i.test(
        before
      );
    if (
      !addressee &&
      /^(?:in|at|from|toward|above|over|on|planet|system|near|beneath|beyond|orbiting|inside)$/i.test(
        prev
      ) &&
      !title &&
      !personVerb.test(next)
    )
      continue;
    if (
      /^(?:city|mountains?|station|way|temple|system|sector|planet|valley|river|ocean|forest|caves?|ship|wars|order|academy|castle|empire|galaxy|square|palace|base)$/i.test(
        next
      )
    )
      continue;
    let type = '';
    // Bind descriptions only next to a name. Never give the second person in a
    // sentence the first person's species.
    for (let j = start - 1; j >= Math.max(0, start - 3); j--) {
      const s = mentionedSpecies(list[j].raw);
      if (s && !usedSpecies.has(j)) {
        type = s;
        usedSpecies.add(j);
        break;
      }
      if (
        !/^(?:named|called|known|as|the|a|an|pilot|soldier|guard|scientist|master|lord|apprentice)$/i.test(
          list[j].raw
        )
      )
        break;
    }
    for (let j = i + 1; !type && j <= Math.min(list.length - 1, i + 6); j++) {
      const s = mentionedSpecies(list[j].raw);
      if (s) {
        type = s;
        usedSpecies.add(j);
        break;
      }
      if (
        !/^(?:was|is|a|an|the|tall|short|young|old|pale|elderly|dying|male|female|slender|hooded|wounded|blue|green|red|skinned|thin|powerful|elder|aged|last|of|his|her|only|brilliant|mysterious)$/i.test(
          list[j].raw
        )
      )
        break;
    }
    const strong = !!(
      addressee ||
      kind === 'dialogue' ||
      title ||
      type ||
      /\b(?:handed|passed|tossed|gave|offered)\b.{0,30}\bto\s+$/i.test(before) ||
      personVerb.test(next) ||
      list[i].possessive ||
      /^(?:named|called|met|saw|watched|joined|greeted|told|asked|found|followed|attacked|killed|beside|and|with|facing|master|apprentice|friend)$/i.test(
        prev
      ) ||
      /^(?:and|was|is|has|had|felt|will|would|must|could|did|wasn’t|can)$/i.test(next) ||
      (/\w/.test(before) && base.includes(' ') && after.length > 0)
    );
    result.push({
      name: display((title ? title + ' ' : '') + base),
      base: display(base),
      title,
      type,
      strong,
      position: start,
    });
  }
  for (let i = 0; i < list.length; i++) {
    const w = list[i].raw,
      type = mentionedSpecies(w);
    if ((!type && !roles.test(w)) || usedSpecies.has(i)) continue;
    if (result.some((r) => r.position === i || r.position === i + 1)) continue;
    if (
      roles.test(w) &&
      result.some((r) => r.type && r.position < i) &&
      mentionedSpecies(list[i - 1]?.raw || '')
    )
      continue;
    if (
      !personVerb.test(list[i + 1]?.raw) &&
      kind !== 'dialogue' &&
      !/^(?:the|an?|another)$/i.test(list[i - 1]?.raw)
    )
      continue;
    if (/^(?:his|her|their|its|my|our|your)$/i.test(list[i - 1]?.raw) && kind !== 'dialogue')
      continue;
    const name = type || w[0].toUpperCase() + w.slice(1).toLowerCase();
    result.push({ name, base: name, role: true, type, position: i, strong: true });
  }
  return result.sort((a, b) => a.position - b.position);
}

export function readCast(events, previous, isBackdrop) {
  const candidates = [],
    counts = new Map(),
    known = new Map(),
    aliases = new Map();
  // Only resolve a shortened name if it points to exactly one performer.
  function link(alias, full) {
    alias = key(alias);
    if (aliases.has(alias) && aliases.get(alias) !== full) aliases.set(alias, null);
    else aliases.set(alias, full);
  }
  for (const event of events) {
    if (event.kind === 'heading') continue;
    const text = event.kind === 'dialogue' ? event.tag : event.text;
    if (event.name) {
      const label = event.name.replace(/^(?:dying|wounded|young|old|injured|the dying)\s+/i, '');
      const first = label.split(' ')[0],
        title = titles.test(first) && first !== label ? first : '';
      event.refs = [
        {
          name: display(label),
          base: display(title ? label.slice(title.length + 1) : label),
          strong: true,
          title,
          type: tokens(event.tag)
            .map((w) => mentionedSpecies(w.raw))
            .find(Boolean),
        },
      ];
    } else event.refs = mentions(text, event.kind, isBackdrop);
    for (const c of event.refs) {
      candidates.push(c);
      counts.set(key(c.base), (counts.get(key(c.base)) || 0) + 1);
    }
  }
  for (const c of candidates) {
    if (
      !c.strong &&
      counts.get(key(c.base)) < 2 &&
      !previous.some((p) => [p.name, ...(p.aliases || [])].some((n) => key(n) === key(c.base)))
    )
      continue;
    const existing = known.get(key(c.base));
    if (!existing || (!existing.title && c.title)) known.set(key(c.base), c);
  }
  for (const c of known.values()) {
    if (c.base.includes(' ')) for (const piece of c.base.split(' ')) link(piece, c.base);
    if (c.title) link(c.title, c.base);
  }
  const profiles = new Map(),
    saved = new Map();
  for (const person of previous) {
    for (const alias of [person.name, ...(person.aliases || [])]) saved.set(key(alias), person);
  }
  const resolve = (c) => {
    const alias = aliases.get(key(c.base));
    // A surname alone cannot distinguish two family members.
    if (alias === null && !c.title && !c.role) return null;
    return known.get(key(alias || c.base));
  };
  for (const c of candidates) {
    if (!c.type || c.role) continue;
    const person = resolve(c);
    if (person) {
      person.type = c.type;
      link(c.type, person.base);
    }
  }
  for (const event of events) {
    const names = new Set();
    for (const ref of event.refs || []) {
      const main = resolve(ref);
      if (!main) continue;
      const old = saved.get(key(main.name)) || saved.get(key(main.base));
      const name = old?.aliases?.length ? old.name : main.name;
      if (!profiles.has(name))
        profiles.set(name, {
          name,
          old,
          type: main.type,
          aliases: new Set(old?.aliases || []),
          context: event.tag || event.text,
          evidence: [],
        });
      const profile = profiles.get(name);
      if (profile.evidence.length < 5)
        profile.evidence.push(
          event.kind === 'dialogue'
            ? [event.name, event.tag, '“' + event.text + '”'].filter(Boolean).join(' ')
            : event.text
        );
      for (const alias of [ref.name, main.name, main.base])
        if (alias !== name) profile.aliases.add(alias);
      names.add(name);
    }
    event.names = [...names];
    delete event.refs;
  }
  return profiles;
}

// Cast corrections change the direction only. Never rewrite the source or spoken lines.
export function recast(film, person, newName) {
  const from = person.name;
  const target = film.cast.find((c) => c !== person && key(c.name) === key(newName));
  const to = target?.name || newName;
  if (to) {
    const survivor = target || person;
    survivor.aliases = [
      ...new Set([...(survivor.aliases || []), ...(person.aliases || []), from]),
    ].filter((alias) => alias !== to);
    survivor.name = to;
  }
  if (target || !to) film.cast = film.cast.filter((c) => c !== person);
  for (const shot of film.shots) {
    if (shot.beatActors?.includes(from))
      shot.beatActors = shot.beatActors.map((n) => (n === from ? to : n));
    if (shot.actor === from) {
      shot.actor = to || (!shot.dialogue && shot.withActors?.[0]) || '';
      if (!shot.actor) {
        shot.dialogue = false;
        shot.action = 'Stand';
        shot.camera = 'Wide';
        shot.inferred = false;
        shot.scenery = true;
      }
    }
    for (const field of ['frame', 'withActors'])
      if (shot[field])
        shot[field] = [...new Set(shot[field].map((n) => (n === from ? to : n)).filter(Boolean))];
    if (shot.withActors) shot.withActors = shot.withActors.filter((name) => name !== shot.actor);
    for (const field of ['listener', 'partner', 'holder'])
      if (shot[field] === from) shot[field] = to;
    if (shot.path?.actor === from) shot.path = to ? { ...shot.path, actor: to } : undefined;
    shot.others = [...new Set((shot.others || []).map((n) => (n === from ? to : n)))].filter(
      (n) => n && n !== shot.actor
    );
  }
  return to;
}
