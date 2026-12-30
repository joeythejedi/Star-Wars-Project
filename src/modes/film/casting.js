import { presentClause } from './story-time.js';
import { matchingModel, gameModel, searchKey } from './game-cast.js';
import { mentionedSpecies } from './species.js';

// A capital at a sentence boundary is weak evidence. Look for named speakers,
// titles, actions and roster matches before resolving short forms.
const titles =
  /^(?:mother|darth|lord|lady|master|padawan|knight|captain|commander|general|admiral|senator|doctor|dr|sir|king|queen|princess|prince|chief|professor|agent|colonel|lieutenant|director|chancellor|emperor|count|mr|mrs|ms)$/i;
const roles =
  /^(?:stranger|traveller|traveler|captain|pilot|soldier|knight|guard|warrior|droid|queen|king|prince|princess|officer|hunter|monk|wizard|thief|scout|sailor|trooper|doctor|general|commander|apprentice|master|man|woman|boy|girl|figure|child|mechanic|miner|scientist)$/i;
const ordinary = new Set(
  `a an the as and it its him himself hers herself his he her she they them themselves their theirs i
  me my mine myself we our ourselves us you your yours yourself all this those these that there here
  whom who what where which whose when why how whatever whoever nothing no nor yes not never now
  neither either another any everything everyone someone anyone somebody something anything nobody
  only one two three four five six seven much little many more most some both every each few less
  other greater still always already once twice yet even so then again perhaps maybe such right just
  very rather quite too also indeed actually certainly clearly with into in near inside outside at on
  to over under behind through beyond towards toward upon until by between from below above of off
  around after before across while during since for down up along deep long far out back away later
  meanwhile without together but if than despite or instead well finally suddenly slowly soon quickly
  silently strangely quietly first next last earlier simply especially day ever else though although
  because however thus therefore unless whether beneath against within almost had has have having will
  must can could should would ought might may shall do did does was were are is am be been being don't
  can't wouldn't couldn't shouldn't hadn't wasn't isn't didn't he's she's it's he'd he'll i'll i've
  that's there's we're you're they'd how's i'm dying wounded injured young ancient old elder fallen
  dead tall short small dark light large strange powerful former new great pale silent terrified angry
  frozen surprised startled frightened lost desperate red blue black green white silver golden unknown
  distant hooded rising looming beside opposite nearby directly facing underneath amongst tomorrow
  yesterday today tonight morning evening afternoon dawn dusk midnight whenever somewhere anywhere
  elsewhere nowhere meantime nevertheless furthermore amidst among alongside unlike whereas minute
  second several thousands hundred half dozen numerous single enough sometimes often afterwards ago
  thanks okay hello hey alright believe know understand none bleeding exhausted trembling broken
  unconscious motionless standing kneeling sitting smiling grinning approaching mysterious remaining
  older younger severed massive enormous narrow vast hidden cloaked masked weary beloved final open
  closed cold warm hot bright thick surrounding written loud slow soft high low familiar destiny
  surprise history effort answer question place room ceiling floor tunnel corridor path passage
  thunder cloud clouds storm sunlight breeze smoke metal steel glass ships engines stars star fleet
  army noise shock thought rumble crash roar scream whisper footsteps movement eternity distance
  reality narrator narration action camera cut fade introduction
  worse worst better best moreover otherwise conversely nevertheless regardless thus hence subsequently
  consequently eventually alternatively apparently indeed admittedly especially presumably quite naturally
  surely merely rather hardly still simply absolutely invariably literally ultimately somehow somewhere
  nonetheless doubtless stillness notwithstanding truly undeterred barely scarcely momentarily
  briefly forcibly inevitably simultaneously mostly except concerning obviously incredibly
  tens hundreds dozens fifty sixty forty thirty twenty eleven twelve countless
  crowd crowds passengers patrons citizens locals workers travelers travellers smugglers visitors
  droids spectators people aliens soldiers merchants shoppers onlookers guards vendors pilots
  strangers troopers civilians figures musicians guests customers bystanders refugees traders
  mon calamari kel dor mos eisley espa nar shaddaa jedha outer rim republic separatist
  crates crate cargo shuttle shuttles speeder freighter starfighters starfighter fighter beacon barrels console terminal engines thrusters vehicles hauler transport landing pad hull ramp randoms
  music laughter chaos cries echoes screams sounds footsteps voices flames flashes dust mist ash ashes
  waves drops rain snow panic confusion dread terror sadness despair doubt regret exhaustion horror
  determination grief relief awareness rage guilt hatred memories thoughts words whispers events
  dreams logic gravity machinery
  foresight revelation remains thousandth millionth self-deception rubble debris ceiling lifetime`
    .toLowerCase()
    .split(/\s+/)
);
const concepts =
  /^(?:hologram|sparks|lights|alarm|sirens|datapad|canister|crystal|warning|explosion|chapter|prologue|epilogue|part|act|scene|way|story|end|beginning|title|author|copyright|legends|wars?|force|galaxy|jedi|sith|republic|empire|order|council|senate|rebellion|alliance|resistance|darkness|death|life|pain|mind|thoughts?|consciousness|fear|anger|silence|voices?|eyes?|hands?|heart|body|head|blood|wind|water|rocks?|lightning|air|earth|ground|walls?|stone|dust|shadows?|sound|fire|sun|moon|time|space|planets?|world|god|fate|power|seconds?|moments?|hours?|years?|door|sky|sudden|light|further|distant|universe|nature|reason|course|flesh|energy|knowledge|truth|vision|very|flash|memories|memory|future|past|life|side|presence|breath|breathing|strange|battle|blade|lightsaber|voice|yes|no|silently|wait|help|that’s|look|please|stop|go|come|oh|ah)$/i;
const personVerb =
  /^(?:checked|leaned|stooped|bent|clasped|squeezed|grasped|believed|inhaled|awakened|marched|searched|scanned|studied|noticed|realised|recalled|regarded|peered|observed|ran|flew|gripped|clenched|shut|stood|paused|narrowed|smiled|took|stopped|scowled|looked|sa(?:id|ys?)|ask(?:ed|s)?|replie[sd]|spoke|shout(?:ed|s)?|cried|called|whisper(?:ed|s)?|muttered|laughed|smile[ds]|snapped|answered|sighed|responded|told|thought|think[s]?|knew|knows?|wondered|remembered|realized|understood|feels?|felt|saw|sees?|look(?:ed|s)?|watched|stared|frowned|whirled|turned|heard|listened|could|would|wanted|tried|took|takes?|moved|stood|sat|waited|waits|raised|drew|pointed|stepped|fled|leapt|followed|reached|began|walked|walks?|ran|runs?|met|arrived|nodded|woke|entered|opened|closed|found|gave|left|held|lay|knelt|rose|fell|died|breathed|groaned|blinked|collapsed|stopped|lived|travelled|fought|stumbled|rode|slept|dreamed|decided|bowed|shook|faced|grinned|gasped|wore|crept|screamed|lifted|jumped|greeted|approached|vanished|fired|aimed|waved|emerged|gazed|appeared|paused|sensed|shuddered|escaped|hesitated|whispered|trembled|swung|struck|asked|ignited|attacked|demanded|lowered|expected|killed|awoke|leaves|slumped|lies|lying|laid|crouched|crouches|crouch|meditates|meditated|reclined|sits|sitting|folded|crossed|paced|paces|hurried|shrugged|flinched|ducked|recoiled|backed|retreated|surrendered|straightened|yawned|sleeps|sleeping|dropped|strode|leaped|staggered|leans|leaned|squatted|rests|rested|went|rolled|curled|slipped|headed|stands|waves|raises|folds|shrugs|jumps|chuckled|giggled|exhaled|listens|sighs|laughs|nodding|nods|winced|pondered|considered|did|almost|caught|started|helped|spun|glanced|returned|returns|exited|departed|entered|enters|reentered|arrived|came|approaches|follows|faces|sprinted|dashed|handed|passed|picked|placed|activated|inspected|examined|carried|retrieved|tossed|lunged|grabbed|shivered|dodged|kissed|hugged|embraced|pulled)$/i;
const key = (s) =>
  s
    .trim()
    .replace(/’/g, "'")
    .replace(/[‐‑–]/g, '-')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
const display = (s) =>
  s.toUpperCase() === s && !/\d/.test(s)
    ? s.toLowerCase().replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase())
    : s;
const word = /(?:Mon (?:Calamari|Cala)|Kel Dor)\b|[\p{L}\d]+(?:['’‐‑-][\p{L}\d]+)*/giu;
const tokens = (text) =>
  [...text.matchAll(word)].map((m) => ({
    raw: m[0].replace(/[’']s$/i, ''),
    index: m.index,
    end: m.index + m[0].length,
    possessive: /[’']s$/i.test(m[0]),
  }));
// A colon or an uppercase line is formatting, not proof of a speaker.
// Apply the same word checks here as for names found in ordinary prose.
function proseWord(value) {
  const text = key(value);
  if (matchingModel(value)) return false;
  return (
    ordinary.has(text) ||
    concepts.test(text) ||
    personVerb.test(text) ||
    (text.includes('-') && text.split('-').every((piece) => ordinary.has(piece)))
  );
}
export function plausibleSpeaker(label) {
  const clean = label.trim().replace(/^(?:the )?(?:dying|wounded|young|old|injured)\s+/i, '');
  if (matchingModel(clean)) return true;
  const words = tokens(clean).map((w) => w.raw);
  if (!words.length || words.length > 4 || !/\p{L}/u.test(clean)) return false;
  if (
    /^the$/i.test(words[0]) &&
    (roles.test(words[1]) || titles.test(words[1]) || mentionedSpecies(words[1] || ''))
  )
    words.shift();
  // Numeric designators are valid for supporting roles such as GUARD 2.
  return words.every(
    (w, i) =>
      titles.test(w) ||
      roles.test(w) ||
      !!mentionedSpecies(w) ||
      (/^\d+$/.test(w) ? i > 0 : !proseWord(w))
  );
}

function mentions(text, kind, isBackdrop) {
  const list = tokens(text),
    result = [];
  const named = (w) =>
    w &&
    /^\p{Lu}/u.test(w) &&
    !proseWord(w) &&
    !titles.test(w) &&
    (!roles.test(w) || !!matchingModel(w)) &&
    !mentionedSpecies(w) &&
    !isBackdrop(w);
  const adjacent = (i) => list[i + 1] && /^\s+$/.test(text.slice(list[i].end, list[i + 1].index));
  const usedSpecies = new Set(),
    describedRoles = new Set();
  for (let i = 0; i < list.length; i++) {
    const start = i;
    const current = list[i].raw;
    // Prefer the longest exact roster name, including hyphenated names written
    // with spaces and names containing a lowercase connector.
    let full = '';
    for (let end = i; end < list.length && end < i + 4; end++) {
      if (end > i && !adjacent(end - 1)) break;
      if (!/^\p{Lu}/u.test(list[end].raw) && list[end].raw !== 'the') break;
      const phrase = list
        .slice(i, end + 1)
        .map((w) => w.raw)
        .join(' ');
      const model = gameModel(matchingModel(phrase));
      if (model && end > i && searchKey(model.name) === searchKey(phrase)) full = phrase;
    }
    let title = '';
    if (!full && titles.test(current) && adjacent(i) && named(list[i + 1].raw)) {
      title = current;
      i++;
    }
    if (!full && !named(list[i].raw)) continue;
    // Allow "Hope said" but avoid casting the subject in "Hope returned".
    if (
      !title &&
      !full &&
      !start &&
      kind === 'narration' &&
      /^(?:Hope|Faith|Joy|Grace|Mercy|Glory|Chance|Fortune|Fate|Justice|Pride|Strength|Courage)$/i.test(
        current
      ) &&
      /^(?:returned|left|died|rose|fell|fled|followed|came|vanished|was|had|seemed|took|appeared)$/i.test(
        list[i + 1]?.raw
      )
    )
      continue;
    // Adverbs before a proper name are not part of that name.
    if (
      !full &&
      !title &&
      /ly$/i.test(current) &&
      (named(list[i + 1]?.raw) || /^\s*,/.test(text.slice(list[i].end)))
    )
      continue;
    let base = full || list[i].raw;
    if (full) {
      i += full.split(' ').length - 1;
      if (titles.test(current)) {
        title = current;
        base = full.slice(current.length + 1);
      }
    }
    if (
      !full &&
      !list[i].possessive &&
      adjacent(i) &&
      named(list[i + 1].raw) &&
      !personVerb.test(list[i + 1].raw)
    ) {
      base += ' ' + list[++i].raw;
    }
    const prev = list[start - 1]?.raw || '',
      next = list[i + 1]?.raw || '';
    const before = text.slice(0, list[start].index);
    const model = matchingModel((title ? title + ' ' : '') + base);
    const common = /^(?:hunter|echo|savage|tech|crosshair|kit|wreck(er)?|trench|fives|bane)$/i.test(
      base
    );
    if (!title && common && /^(?:the|a|an|his|her|its|their|my|our)$/i.test(prev)) continue;
    const addressee =
      /\b(?:checked on|knelt beside|leaned over|turned to|turning to|looked at|smiled at|nodded to|spoke to|whispered to|listened to|aimed at|talked to|turned to|turned to face|approached|walked over to|walked up to|stepped towards|walked towards|faced|stared at|called to|glanced at|gazed at|pointed at)\s+$/i.test(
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
    // Descriptions such as “Renn, a pilot” identify the same person when
    // “the pilot” acts later. Keep the alias only if it stays unambiguous.
    const description = text.slice(list[i].end);
    const occupation = description.match(
      /^(?:,\s*|\s+(?:was|is)\s+)(?:an?|the|his|her|their)\s+(\w+)\b/i
    )?.[1];
    let job = '';
    if (occupation && roles.test(occupation)) {
      job = occupation;
      describedRoles.add(i + 2);
    } else if (/^(?:named|called)$/i.test(prev) && roles.test(list[start - 2]?.raw)) {
      job = list[start - 2].raw;
      describedRoles.add(start - 2);
    } else if (roles.test(prev) && !titles.test(prev)) {
      job = prev;
      describedRoles.add(start - 1);
    }
    const strong = !!(
      /^(?:stood|sat|knelt|lay|appeared|waited)$/i.test(prev) ||
      job ||
      /^,\s*(?:who|wearing|holding|carrying|seated|standing|kneeling|dying|asleep)\b/i.test(
        description
      ) ||
      addressee ||
      (kind === 'dialogue' &&
        (personVerb.test(prev) || personVerb.test(next) || list.length === 1)) ||
      (model && !common) ||
      title ||
      type ||
      /\b(?:handed|passed|tossed|gave|offered)\b.{0,30}\bto\s+$/i.test(before) ||
      (personVerb.test(next) && !/^(?:could|would|almost|did|began|started)$/i.test(next)) ||
      (list[i].possessive &&
        /^(?:eyes?|arms?|hands?|feet|face|head|body|mouth|lips|voice|gaze|heart|fingers|shoulders?|thoughts?|mind|father|mother|friend|apprentice|master)$/i.test(
          next
        )) ||
      /^(?:named|called|met|saw|watched|joined|greeted|told|asked|found|followed|attacked|killed|beside|with|facing|master|apprentice|friend)$/i.test(
        prev
      ) ||
      (/^and$/i.test(next) && list.slice(i + 2, i + 6).some((w) => personVerb.test(w.raw))) ||
      (/^(?:was|is|has|had|will|would|must|could|did|can)$/i.test(next) &&
        list
          .slice(i + 2, i + 6)
          .some(
            (w) =>
              personVerb.test(w.raw) ||
              /^(?:asleep|dead|dying|alive|lying|sitting|injured|afraid|wounded|unconscious)$/i.test(
                w.raw
              )
          )) ||
      (/^and$/i.test(prev) && personVerb.test(list[i - 2]?.raw))
    );
    result.push({
      name: display((title ? title + ' ' : '') + base),
      base: display(base),
      title,
      type,
      strong,
      // A sentence opening with "Vibrations followed" or "Disbelief
      // took hold" needs independent evidence before it gets a role.
      ambiguousOpening:
        !start &&
        kind === 'narration' &&
        !model &&
        !title &&
        !job &&
        !type &&
        !list[i].possessive &&
        !base.includes(' ') &&
        (/^(?:took|followed|fell|came|rose|fled|returned|appeared|vanished|left|died|moved|began|stopped|flew|stood|waited|entered|gripped|crept|filled|trembled|struck|rolled|marched|approached|gathered|ran|emerged)$/i.test(
          next
        ) ||
          (!adjacent(i) && personVerb.test(next))),
      position: start,
      job,
      related:
        job &&
        (/^,\s*(?:his|her|their)\s+/i.test(description) ||
          /\b(?:his|her|their)\s+\w+[, ]+$/i.test(before)),
      acts:
        /^,\s*who\b/i.test(description) ||
        personVerb.test(next) ||
        /^(?:was|is|has|had|lay|sat|stands|stood|smiled|turned|knelt)$/i.test(next),
      speaker:
        kind === 'dialogue' &&
        (/^(?:said|asked|whispered|shouted|replied|muttered|answered|told|cried|called|spoke|demanded|sighed|added|warned|snapped|exclaimed|hissed|murmured|continued|responded|says|asks)$/i.test(
          next
        ) ||
          (!result.length && personVerb.test(prev))),
      indirect:
        /\b(?:remembered|recalled|imagined|dreamed of|thought (?:about|of)|story of|portrait of|memory of|picture of|mentioned|heard about|spoke of|name of|news of)\s+(?:the )?$/i.test(
          before
        ),
      model,
    });
  }
  for (let i = 0; i < list.length; i++) {
    const w = list[i].raw,
      type = mentionedSpecies(w);
    if (type && roles.test(list[i + 1]?.raw)) continue;
    if ((!type && !roles.test(w)) || usedSpecies.has(i) || describedRoles.has(i)) continue;
    if (result.some((r) => r.position === i || r.position === i + 1)) continue;
    if (result.some((r) => r.position === i + 2 && /^named$|^called$/i.test(list[i + 1]?.raw)))
      continue;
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
    const possessive = /^(?:his|her|their|its|my|our|your)$/i.test(list[i - 1]?.raw);
    if (possessive && !personVerb.test(list[i + 1]?.raw)) continue;
    if (
      kind !== 'dialogue' &&
      !personVerb.test(list[i + 1]?.raw) &&
      !type &&
      !/\b(?:beside|at|to|saw|with|towards?|watched|followed|approached|faced|met) (?:the|an?) $/i.test(
        text.slice(0, list[i].index)
      )
    )
      continue;
    const name = type || w[0].toUpperCase() + w.slice(1).toLowerCase();
    result.push({
      name,
      base: name,
      role: true,
      possessive,
      type: type || mentionedSpecies(list[i - 1]?.raw || ''),
      position: i,
      strong: true,
    });
  }
  return result.sort((a, b) => a.position - b.position);
}

// Search narration and attribution, never a character's quoted words.
// A shared surname is not enough to identify a member of a family.
function declaredCast(names, events, previous, isBackdrop) {
  const profiles = new Map(),
    lookup = new Map();
  let longest = 1;
  const tokenKey = (label) =>
    tokens(label)
      .map((w) => key(w.raw))
      .join(' ');
  for (const name of names) {
    const old = previous.find((p) => key(p.name) === key(name));
    const pieces = tokens(name)
      .map((t) => t.raw)
      .filter((w) => !titles.test(w));
    const aliases = new Set([...(old?.aliases || []), ...pieces]);
    aliases.delete(name);
    profiles.set(name, { name, old, aliases, context: '', evidence: [] });
    for (const alias of [name, ...aliases]) {
      const id = tokenKey(alias);
      if (!id) continue;
      longest = Math.max(longest, id.split(' ').length);
      lookup.set(id, lookup.has(id) && lookup.get(id) !== name ? null : name);
    }
  }
  for (const p of profiles.values()) {
    lookup.set(tokenKey(p.name), p.name);
    for (const alias of p.aliases) if (!lookup.get(tokenKey(alias))) p.aliases.delete(alias);
  }
  for (const event of events) {
    event.names = [];
    if (event.kind === 'heading') continue;
    const line =
      event.name || (event.kind === 'narration' ? presentClause(event.text) : event.tag || '');
    const refs = mentions(line, event.kind, isBackdrop);
    const words = tokens(line).map((w) => key(w.raw));
    for (let i = 0; i < words.length; i++) {
      for (let end = Math.min(i + longest, words.length); end > i; end--) {
        const label = words.slice(i, end).join(' ');
        const name = lookup.get(label);
        if (!name) continue;
        i = end - 1;
        const ref = refs.find((r) => key(r.name) === label || key(r.base) === label);
        if (ref?.indirect || event.names.includes(name)) break;
        const profile = profiles.get(name);
        profile.type ||= ref?.type;
        profile.context ||= line;
        if (profile.evidence.length < 5)
          profile.evidence.push(event.name ? line + ' · ' + event.text : event.tag || event.text);
        event.names.push(name);
        if (ref?.acts) event.subject ||= name;
        if (ref?.speaker || event.name) event.speaker = name;
        break;
      }
    }
    if (
      event.kind === 'dialogue' &&
      !event.names.length &&
      (event.name || refs.some((r) => r.speaker))
    )
      event.unlisted = true;
  }
  return profiles;
}

export function readCast(events, previous, isBackdrop, declared) {
  if (declared?.length) return declaredCast(declared, events, previous, isBackdrop);

  const candidates = [],
    identities = new Map(),
    known = new Map(),
    aliases = new Map();
  // Only resolve a shortened name if it points to exactly one performer.
  function link(alias, full) {
    alias = key(alias);
    if (aliases.has(alias) && aliases.get(alias) !== full) aliases.set(alias, null);
    else aliases.set(alias, full);
  }
  for (const event of events) {
    if (event.kind === 'heading' || (event.kind === 'reflection' && !event.tag)) continue;
    const text = event.kind === 'narration' ? presentClause(event.text) : event.tag;
    if (event.name && plausibleSpeaker(event.name)) {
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
    } else
      event.refs = mentions(
        text,
        event.kind === 'reflection' ? 'dialogue' : event.kind,
        isBackdrop
      );
    for (const c of event.refs) {
      candidates.push(c);
      if (c.role) continue;
      if (event.name) c.model = matchingModel(c.name);
      if (!c.model || !c.strong) continue;
      const best = identities.get(c.model);
      const score = (r) => (key(r.name) === key(gameModel(r.model).name) ? 100 : 0) + r.name.length;
      if (!best || score(c) > score(best)) identities.set(c.model, c);
    }
  }
  // Repeated lower-case uses are evidence that a capital was imposed
  // by punctuation. Names with speech tags or independent introductions
  // elsewhere are resolved in the usual second pass.
  const commonNouns = new Set();
  for (const event of events)
    if (event.kind === 'narration')
      for (const w of tokens(event.text)) if (/^\p{Ll}/u.test(w.raw)) commonNouns.add(key(w.raw));
  for (const c of candidates) {
    if (
      c.ambiguousOpening &&
      (commonNouns.has(key(c.base)) ||
        /(?:ness|tions?|sions?|ments?|ities|ances?|ences?|ings|ers|ists|ians|ism|hood|ships|belief)$/i.test(
          c.base
        ))
    )
      continue;
    if (
      !c.strong &&
      !previous.some((p) => [p.name, ...(p.aliases || [])].some((n) => key(n) === key(c.base)))
    )
      continue;
    if (c.model && identities.has(c.model)) {
      known.set(key(c.base), identities.get(c.model));
      continue;
    }
    const existing = known.get(key(c.base));
    if (!existing || (!existing.title && c.title)) known.set(key(c.base), c);
  }
  for (const c of known.values()) {
    if (c.base.includes(' '))
      for (const piece of c.base.split(' ')) if (!ordinary.has(key(piece))) link(piece, c.base);
    if (c.title) link(c.title, c.base);
    if (c.job) link(c.job, c.base);
  }
  const profiles = new Map(),
    saved = new Map();
  for (const person of previous) {
    for (const alias of [person.name, ...(person.aliases || [])]) saved.set(key(alias), person);
  }
  const resolve = (c) => {
    const alias = aliases.get(key(c.base));
    // A surname alone cannot distinguish two family members.
    if (alias === null && !c.title) return null;
    if (c.model && identities.has(c.model)) return identities.get(c.model);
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
  const relations = new Map();
  let lastNamed;
  for (const event of events) {
    if (event.kind === 'heading') {
      relations.clear();
      lastNamed = undefined;
    }
    const names = new Set();
    for (const ref of event.refs || []) {
      const local = ref.role && relations.get(key(ref.base));
      const main = local || resolve(ref);
      if (ref.possessive && main?.role) continue;
      if (!main || (ref.indirect && event.kind !== 'dialogue')) continue;
      if (!ref.role) {
        const rank = key(ref.job || ref.title || '');
        if (rank) relations.set(rank, main);
        if (
          ref.related &&
          lastNamed &&
          lastNamed !== main &&
          ['apprentice', 'master'].includes(rank)
        ) {
          relations.set(rank === 'master' ? 'apprentice' : 'master', lastNamed);
        }
        if (ref.acts || ref.related || !names.size) lastNamed = main;
      }
      const prior = saved.get(key(main.name)) || saved.get(key(main.base));
      // A previous false positive can have the real name as an alias. Avoid
      // reattaching it on a rebuild, while keeping explicit custom roles.
      const old = prior && (prior.manual || plausibleSpeaker(prior.name)) ? prior : undefined;
      const name = old?.aliases?.length ? old.name : main.name.replace(/\bGrevious\b/i, 'Grievous');
      if (!profiles.has(name))
        profiles.set(name, {
          name,
          old,
          type: main.type,
          role: main.role,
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
      for (const alias of [ref.name, ref.base, main.name, main.base])
        if (alias !== name) profile.aliases.add(alias);
      if (ref.speaker) event.speaker = name;
      if (ref.acts && !event.subject) event.subject = name;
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
  for (const scene of film.scenes) {
    const pose = scene.startPoses?.find((p) => p.name === from);
    if (!pose) continue;
    if (to && !scene.startPoses.some((p) => p.name === to)) pose.name = to;
    else scene.startPoses = scene.startPoses.filter((p) => p !== pose);
  }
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
