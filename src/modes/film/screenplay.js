// A local, editable interpretation. Nothing in the script is evaluated as markup or code.
export const example = `EXT. Meridian City — Sunset
Mira and Orin watched the last transport vanish over the skyline.
Orin: The beacon stopped an hour ago.
Mira: Then who's still answering?
Orin pointed to the old tower.

INT. Relay station — Night
Mira entered the station. Orin raised his blaster.
Mira: Wait. Listen to the signal.
Orin lowered his weapon.
Orin: That's our own distress call.

EXT. Frozen ridge — Snow
Mira ran across the ridge. Orin followed her.
Mira: It's coming from tomorrow.`;
export const outfits = ['Pilot', 'Scout', 'Sentinel', 'Traveller', 'Automaton', 'Envoy'];
export const cameras = ['Wide', 'Two shot', 'Close-up', 'Shoulder', 'Tracking', 'Low angle'];
export const actions = [
  'Stand',
  'Watch',
  'Walk',
  'Run',
  'Point',
  'Nod',
  'Kneel',
  'Fall',
  'Reach',
  'Aim',
  'Shoot',
  'Ignite',
  'Strike',
  'Guard',
  'Talk',
];
export const moods = ['Calm', 'Angry', 'Afraid', 'Sad', 'Excited', 'Quiet'];
export const weather = ['Sunset', 'Day', 'Night', 'Rain', 'Snow', 'Mist'];
const places = [
  ['Temple', /temple|shrine|ruins?|cathedral|tomb|sanctuary/],
  ['Forest', /forest|woods|woodland|jungle|trees|grove/],
  ['Desert', /desert|dunes?|sands?|canyon|wasteland/],
  ['Ice field', /ice|icy|frozen|glacier|tundra|snowfield|snowy/],
  ['Laboratory', /lab|laboratory|infirmary|hospital|medical bay/],
  ['Palace', /throne|palace|mansion|castle|great hall/],
  [
    'Starship',
    /spaceship|ship|starship|cockpit|hangar|corridor|bridge|station|cabin|shuttle|freighter|hallway|cruiser|bunker|room/,
  ],
  ['Orbit', /space|orbit|stars|galaxy|cosmos/],
  ['City', /city|streets?|town|skyline|market|rooftop|village|alley/],
  ['Highlands', /mountains?|fields?|valley|plain|cliffs?|hills?|ridge|meadow/],
];
export const locations = places.map(([name]) => name);
const conditions = [
  ['Rain', /rain(?:y|ing|ed|fall)?|storm|thunder|downpour/],
  ['Snow', /snow(?:ed|ing)?|blizzard/],
  ['Mist', /misty?|fog(?:gy)?|mist/],
  ['Night', /night|midnight|darkness|moonlit|dusk/],
  ['Sunset', /sunset|sunrise|twilight|dawn/],
  ['Day', /day|morning|noon|sunny|afternoon/],
];
const gestures = [
  ['Fall', /fell|falls?|collaps(?:ed|es)|died|dies|stumbled/],
  ['Kneel', /kneels?|knelt|crouch(?:ed|es)?|bow(?:ed|s)?/],
  ['Shoot', /shoots?|shot|fires?|fired|blasted/],
  ['Strike', /strikes?|struck|slashed|attacks?|attacked|swung|hit|fought|lunged|punched|fights?/],
  ['Guard', /parried|blocked|blocks?|defended|guarded|dodged/],
  ['Ignite', /ignited|ignites?|drew|draws?|unsheathed/],
  ['Aim', /raised|raises|aim(?:ed|s)?/],
  ['Run', /ran|runs?|running|fled|raced|sprinted|charged|rushed/],
  [
    'Walk',
    /walk(?:ed|s|ing)?|entered|enters?|stepped|approached|arrived|followed|marched|crossed|strode|wandered|moved/,
  ],
  ['Point', /point(?:ed|s)?|gestured/],
  ['Nod', /nods?|nodded|agreed/],
  ['Reach', /reached|offered|held|grabbed|touched|waved|lifted|gave/],
  ['Watch', /watch(?:ed|es)?|stared|gazed|look(?:ed|s)?|surveyed/],
];
const emotions = [
  ['Angry', /angry|furious|yelled|roared|shouted|snapped/],
  ['Afraid', /scared|terrified|afraid|frightened|trembled|screamed/],
  ['Sad', /sad|cried|wept|sobbed|grief/],
  ['Quiet', /whisper(?:ed|s)?|softly|quietly|muttered/],
  ['Excited', /excited|laughed|cheered|grinned/],
];
const patterns = new Map();
function detect(rules, text) {
  return rules.find(([, pattern]) => {
    let match = patterns.get(pattern.source);
    if (!match) {
      match = new RegExp('\\b(?:' + pattern.source + ')\\b', 'i');
      patterns.set(pattern.source, match);
    }
    return match.test(text);
  })?.[0];
}
export function hash(text) {
  let seed = 17;
  for (const letter of text) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  return seed;
}
export function character(name, description = '', index = 0) {
  const seed = hash(name.toLowerCase());
  const outfit =
    detect(
      [
        ['Automaton', /droid|android|robot|machine/],
        ['Sentinel', /armou?red|guard|soldier|helmet|trooper|knight/],
        ['Traveller', /robe|robed|hooded|stranger|wizard|monk/],
        ['Pilot', /pilot|captain|commander/],
        ['Envoy', /queen|princess|king|prince|senator/],
      ],
      description
    ) || ['Pilot', 'Sentinel', 'Scout', 'Envoy'][index % 4];
  const color =
    detect(
      [
        ['#ba4939', /red|crimson/],
        ['#173154', /blue/],
        ['#20584d', /green/],
        ['#d5d8d4', /white/],
        ['#25273b', /black/],
        ['#e99032', /orange|gold/],
      ],
      description
    ) || ['#d66036', '#4d96a0', '#c9af75', '#905b98', '#455d8c'][index % 5];
  return {
    name,
    outfit,
    color,
    skin: ['#ad674b', '#754337', '#efb088', '#cb855c'][seed % 4],
    hair: /grey|silver|old |elder/i.test(description)
      ? '#b5a89d'
      : ['#35232b', '#1e1c27', '#743c29', '#b07745'][seed % 4],
    voice: '',
    pitch: [1.08, 0.83, 1, 1.16, 0.94][index % 5],
  };
}
const words = /[\p{L}\d][\p{L}\d’'_-]*/gu;
const ignore =
  /^(?:the|a|an|in|on|at|to|from|through|for|as|and|or|into|across|under|behind|after|before|inside|outside|when|with|while|then|but|of|once|later|meanwhile|now|it|its|they|there|their|her|his|him|she|he|we|i|you|my|our|this|that|two|one|near|suddenly|finally|above|below|beyond|no|yes|chapter|long|far|all|everyone|something|everything|dark|light|back|deep|old|new|some|another|both|high|over|just|only|without|by|sudden|until|every|out|first|next|last|together|again)$/i;
const roles =
  /^(?:stranger|traveller|traveler|man|woman|captain|pilot|soldier|knight|guard|warrior|girl|boy|droid|robot|android|queen|king|prince|princess|officer|hunter|monk|wizard|thief|scout|sailor|child|hero|trooper|doctor|dragon|general|commander|friend|figure|master)$/i;
const said =
  /\b(?:said|says|asks?|asked|replied|replies|answered|called|cried|yelled|shouted|whispered|muttered|demanded|snapped|exclaimed|screamed|remarked|warned|added|told|murmured|spoke|laughed|continued|sighed)\b/i;
const titleCase = (name) => name.replace(/\b\w/g, (c) => c.toUpperCase());
function motion(text) {
  // Weather and scenery can fall, and a campfire is not a gunshot.
  return detect(
    gestures,
    text.replace(
      /\b(?:rain|snow|night|silence|darkness|leaves)\s+(?:fell|falls?)\b|\b(?:the|a|camp) fire\b/gi,
      ''
    )
  );
}
function names(text) {
  const list = (text.match(words) || []).map((w) => w.replace(/['’]s$/i, ''));
  const result = [];
  for (let i = 0; i < list.length; i++) {
    const w = list[i];
    if (ignore.test(w) || detect(places, w) || detect(conditions, w) || said.test(w)) continue;
    if (roles.test(w)) {
      if (!/^\p{Lu}/u.test(list[i + 1] || '') && !/^(?:his|her|their)$/i.test(list[i - 1]))
        result.push(titleCase(w));
    } else if (/^\p{Lu}/u.test(w) && !detect(gestures, w) && !detect(emotions, w)) {
      let name = w;
      if (
        /^\p{Lu}/u.test(list[i + 1] || '') &&
        !ignore.test(list[i + 1]) &&
        !roles.test(list[i + 1]) &&
        !detect(places, list[i + 1])
      )
        name += ' ' + list[++i];
      result.push(name);
    }
  }
  return result;
}
export function duration(shot) {
  return Math.max(3, 1.15 + shot.text.trim().split(/\s+/).length / 2.45 + shot.text.length / 72);
}
function chunks(text) {
  // Keep captions and speech utterances short, also for long sentences without punctuation.
  const parts = [];
  while (text.length > 142) {
    const split = text.lastIndexOf(' ', 142);
    const end = split > 55 ? split : 142;
    parts.push(text.slice(0, end));
    text = text.slice(end).trimStart();
  }
  if (text) parts.push(text);
  return parts;
}
export function compile(story, previous = []) {
  const cast = [],
    scenes = [],
    shots = [],
    byName = new Map();
  let scene,
    last = '',
    speaker = '',
    heading = '';
  function actor(raw, context) {
    const key = raw.toLowerCase();
    if (byName.has(key)) return byName.get(key);
    const name = raw === raw.toUpperCase() ? titleCase(key) : raw;
    const person =
      previous.find((c) => c.name.toLowerCase() === key) || character(name, context, cast.length);
    cast.push({ ...person });
    byName.set(key, person.name);
    if (name.includes(' ')) byName.set(key.split(' ')[0], person.name);
    return person.name;
  }
  function start(label, text, place) {
    const location =
      place || detect(places, label) || detect(places, text) || scene?.place || 'City';
    scene = {
      label: label || location,
      place: location,
      weather:
        detect(conditions, text) ||
        (location === 'Ice field' ? 'Snow' : location === 'Orbit' ? 'Night' : 'Sunset'),
    };
    scenes.push(scene);
    speaker = '';
    last = '';
  }
  function add(text, who, dialogue, context = text) {
    if (!scene || heading) {
      start(heading, heading + ' ' + (dialogue ? '' : text));
      heading = '';
    }
    const opening = shots.at(-1)?.scene !== scenes.length - 1;
    const action =
      motion(dialogue ? context.replace(text, '') : text) || (dialogue ? 'Talk' : 'Stand');
    const mood = detect(emotions, context) || (/!$/.test(text) ? 'Excited' : 'Calm');
    for (const part of chunks(text)) {
      const camera = opening
        ? 'Wide'
        : dialogue
          ? shots.length % 2
            ? 'Close-up'
            : 'Shoulder'
          : ['Walk', 'Run'].includes(action)
            ? 'Tracking'
            : ['Strike', 'Shoot', 'Guard', 'Ignite'].includes(action)
              ? 'Low angle'
              : 'Two shot';
      shots.push({
        scene: scenes.length - 1,
        actor: who,
        dialogue,
        action,
        camera,
        mood,
        text: part,
      });
    }
    if (who) last = who;
    if (dialogue) speaker = who;
  }
  function narration(line) {
    for (const sentence of line.split(/(?<=[.!?…])\s+/)) {
      const text = sentence.trim();
      if (!text) continue;
      const place = detect(places, text),
        condition = detect(conditions, text);
      if (
        !heading &&
        scene &&
        place &&
        place !== scene.place &&
        /\b(in|at|into|inside|outside|entered|reached|to|through|across|on|arrived|meanwhile)\b/i.test(
          text
        )
      ) {
        const prior = last;
        start('', text, place);
        last = prior;
      } else if (!heading && scene && condition) scene.weather = condition;
      const mentions = names(text).map((n) => actor(n, text));
      let who = mentions[0] || last;
      if (!who && motion(text)) who = actor('Traveller', text);
      add(text, who, false);
      shots.at(-1).others = mentions.slice(1);
    }
  }
  function dialogue(text, tag = '', explicit = '') {
    let who = explicit ? actor(explicit, explicit) : names(tag).map((n) => actor(n, tag))[0];
    if (!who && tag) who = last;
    if (!who && last && speaker !== last) who = last;
    if (!who && speaker) {
      const recent = shots
        .slice(-8)
        .reverse()
        .filter((s) => s.scene === scenes.length - 1);
      who = recent
        .flatMap((s) => [s.actor, ...(s.others || [])])
        .find((name) => name && name !== speaker);
    }
    who ||= last || cast[0]?.name || actor('Speaker', '');
    add(text, who, true, tag + ' ' + text);
  }
  for (const raw of story.replace(/[“”«»]/g, '"').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^(?:(?:INT|EXT|INT\/EXT)\.|SCENE\b|CHAPTER\b|#\s|\[.+\]$)/i.test(line)) {
      heading =
        line.replace(/^(?:(?:INT|EXT|INT\/EXT)\.|SCENE\s*\d*[:.\s-]*|#\s|\[)|\]$/gi, '').trim() ||
        line;
      last = speaker = '';
      continue;
    }
    const script = line.match(/^([\p{L}\d][\p{L}\d .’'_-]{0,40})(?:\s*\(([^)]+)\))?\s*:\s*(.+)$/u);
    if (script) {
      if (/^(narrator|action|narration)$/i.test(script[1])) narration(script[3]);
      else dialogue(script[3].replace(/^"|"$/g, ''), script[2] || '', script[1].trim());
      continue;
    }
    const parts = line.split('"');
    if (parts.length < 3) {
      narration(line);
      continue;
    }
    for (let i = 0; i < parts.length; i += 2) {
      const pre = parts[i].trim();
      const prefix = pre.match(/(?:^|[.!?]\s+)([^.!?]+)$/)?.[1] || '';
      const tag = parts[i + 1] && said.test(prefix) ? prefix : '';
      narration(pre.slice(0, pre.length - tag.length));
      if (!parts[i + 1]?.trim()) continue;
      const post = parts[i + 2]?.trim() || '';
      const tail = post.match(/^[^.!?]+[.!?]?/)?.[0] || '';
      const suffix = said.test(tail) ? tail : '';
      if (suffix) parts[i + 2] = post.slice(suffix.length);
      dialogue(parts[i + 1].trim(), tag || suffix);
    }
  }
  if (!shots.length)
    throw new Error('Add a sentence or a line of dialogue after your scene heading.');
  if (!cast.length) actor('Traveller', '');
  return { story, cast, scenes, shots };
}
