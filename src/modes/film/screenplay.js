import { matchingModel } from './game-cast.js';
import { sentences } from './pacing.js';
import { readStory } from './reading.js';
import { readCast } from './casting.js';
import { changeSpecies } from './species.js';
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
export const outfits = ['Pilot', 'Scout', 'Sentinel', 'Traveller', 'Robes', 'Envoy'];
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
  ['Cavern', /cave|caverns?|caves|mine shaft|mines|tunnels?|underground|cave-in|mineshaft|grotto/],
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
        ['Robes', /robes?|robed|monk|lord|darth|scholar|apprentice/],
        ['Sentinel', /armou?red|guard|soldier|helmet|trooper|knight/],
        ['Traveller', /hooded|stranger|wizard/],
        ['Pilot', /pilot|captain|commander/],
        ['Envoy', /queen|princess|king|prince|senator/],
      ],
      description
    ) || ['Pilot', 'Scout', 'Envoy', 'Traveller'][index % 4];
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
    ) ||
    (outfit === 'Robes'
      ? '#433b50'
      : ['#d66036', '#4d96a0', '#c9af75', '#905b98', '#455d8c'][index % 5]);
  return {
    name,
    gameModel: matchingModel(name),
    species: 'Human',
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
export function duration(shot) {
  return Math.max(3, 1.15 + shot.text.trim().split(/\s+/).length / 2.45 + shot.text.length / 72);
}
export function compile(story, previous = [], removed = []) {
  const events = readStory(story);
  const profiles = readCast(
    events,
    previous,
    (w) => detect(places, w) || detect(conditions, w) || detect(gestures, w) || detect(emotions, w)
  );
  const excluded = new Set(removed.map((n) => n.toLowerCase()));
  const omitted = new Set();
  const cast = [];
  for (const { name, old, type, aliases, context } of profiles.values()) {
    if (
      excluded.has(name.toLowerCase()) ||
      [...aliases].some((n) => excluded.has(n.toLowerCase()))
    ) {
      omitted.add(name);
      continue;
    }
    const person = {
      ...(old || character(name, name + ' ' + context, cast.length)),
      name,
      aliases: [...aliases],
    };
    if (type && !old?.species) {
      changeSpecies(person, type);
      if (old?.outfit === 'Automaton') person.outfit = 'Scout';
    }
    cast.push(person);
  }
  const scenes = [],
    shots = [];
  let scene,
    last = '',
    speaker = '',
    heading = '';
  function start(label, text, place) {
    const location =
      place || detect(places, label) || detect(places, text) || scene?.place || 'City';
    scene = {
      label: label || location,
      place: location,
      weather:
        detect(conditions, text) ||
        (location === 'Ice field'
          ? 'Snow'
          : ['Orbit', 'Cavern'].includes(location)
            ? 'Night'
            : 'Sunset'),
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
    for (const part of sentences(text)) {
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
  for (const event of events) {
    const { kind, text, tag } = event;
    const names = event.names.filter((name) => !omitted.has(name));
    if (kind === 'heading') {
      heading = text;
      last = speaker = '';
      continue;
    }
    if (omitted.has(event.names[0])) {
      const first = shots.length;
      add(text, '', false);
      for (let i = first; i < shots.length; i++)
        Object.assign(shots[i], { action: 'Stand', camera: 'Wide', scenery: true });
      continue;
    }
    if (kind === 'narration') {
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
      add(text, names[0] || last, false);
      shots.at(-1).others = names.slice(1);
      continue;
    }
    let who = names[0];
    if (!who && event.continuing) who = speaker;
    if (!who && (tag || last !== speaker)) who = last;
    if (!who && speaker) {
      const recent = shots
        .slice(-8)
        .reverse()
        .filter((s) => s.scene === scenes.length - 1);
      who = recent.flatMap((s) => [s.actor, ...(s.others || [])]).find((n) => n && n !== speaker);
    }
    if (!who && !cast.length && (omitted.size || excluded.has('speaker'))) {
      add(text, '', false);
      continue;
    }
    if (!who && !cast.length) cast.push(character('Speaker', '', 0));
    who ||= last || cast[0].name;
    // An attribution interrupting one sentence is not a new camera setup.
    const prior = shots.at(-1);
    if (event.continuing && prior?.dialogue && prior.actor === who && /[,—-]$/.test(prior.text)) {
      const [rest, ...more] = sentences(text);
      prior.text += ' ' + rest;
      if (!more.length) continue;
      add(more.join(' '), who, true, tag + ' ' + text);
      continue;
    }
    const first = shots.length;
    add(text, who, true, tag + ' ' + text);
    if (!names.length && !event.continuing) {
      for (let i = first; i < shots.length; i++) shots[i].inferred = true;
    }
  }
  if (!shots.length)
    throw new Error('Add a sentence or a line of dialogue after your scene heading.');
  return { story, cast, scenes, shots, removed: [...removed] };
}
