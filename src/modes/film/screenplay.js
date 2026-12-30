import { outsideShip } from './set-cues.js';
import { crowdCue } from './crowd-cues.js';
import { presentClause, skipTimePhrase } from './story-time.js';
import { openingSetting, physicalText, laterSubject } from './scene-plan.js';
import {
  contact,
  beside,
  travelCue,
  crossing,
  directed,
  departures,
  performers,
  stepsOf,
} from './movement.js';
import { effectIn, propIn } from './story-cues.js';
import { layouts, namedSpace, roomPlace, layoutOf } from './spaces.js';
import { matchingModel, rosterPronoun } from './game-cast.js';
import { sentences } from './pacing.js';
import { readStory } from './reading.js';
import { readCast } from './casting.js';
import { changeSpecies } from './species.js';
// A local, editable interpretation. Nothing in the script is evaluated as markup or code.
export const example = `INT. Relay station — Quarters — Night
Mira lay asleep on the floor.
Orin crouched beside Mira.
Orin: Wake up. The beacon is back.
Mira sat up and shook her head.
Mira: That's impossible. I took it apart.
Mira rose to her feet.
Orin stood up. Orin handed the datapad to Mira.

INT. Relay station — Corridor
Red warning lights flashed along the walls.
Mira entered the corridor. Orin came in and approached Mira.
Orin: It's coming from the old power core.

INT. Relay station — Reactor
Mira knelt beside the console and reached for the switch.
A holographic map appeared over the console.
Orin folded his arms.
Mira: Wait. Listen to the signal.
Orin: That's our own distress call.
Sparks showered from the ceiling. The lights went out.

EXT. Frozen ridge — Snow
Mira ran across the ridge. Orin followed her.
Mira: It's coming from tomorrow.`;
export const outfits = ['Pilot', 'Scout', 'Sentinel', 'Traveller', 'Robes', 'Envoy'];
export const cameras = [
  'Wide',
  'Two shot',
  'Close-up',
  'Shoulder',
  'Tracking',
  'Handheld',
  'Push in',
  'Low angle',
  'Arc',
  'Insert',
  'Reaction',
];
export const actions = [
  'Stand',
  'Hold pose',
  'Watch',
  'Look up',
  'Look down',
  'Search',
  'Take a breath',
  'Close eyes',
  'Open eyes',
  'Walk',
  'Run',
  'Enter',
  'Exit',
  'Run out',
  'Approach',
  'Check on',
  'Take hand',
  'Follow',
  'Face',
  'Point',
  'Nod',
  'Kneel',
  'Crouch',
  'Sit',
  'Meditate',
  'Lie down',
  'Lie face down',
  'Lie on side',
  'Sleep',
  'Rise',
  'Fold arms',
  'Hands up',
  'Wave',
  'Shrug',
  'Shake head',
  'Bow',
  'Turn away',
  'Pace',
  'Back away',
  'Jump',
  'Recoil',
  'Fall',
  'Reach',
  'Aim',
  'Shoot',
  'Ignite',
  'Strike',
  'Guard',
  'Listen',
  'Think',
  'Sigh',
  'Laugh',
  'Talk',
];
export const moods = ['Calm', 'Angry', 'Afraid', 'Sad', 'Excited', 'Quiet'];
export const weather = ['Sunset', 'Day', 'Night', 'Rain', 'Snow', 'Mist'];
const places = [
  ['Cantina', /cantina|tavern|taproom|nightclub|music lounge/],
  [
    'Spaceport',
    /spaceport|landing (?:pad|platform)|docking (?:bay|port)|freight terminal|cargo terminal|mos eisley|mos espa/,
  ],
  ['Lava fields', /mustafar|lava|magma|volcanic|volcano|lava fields?|foundry/],
  ['Swamp', /dagobah|swamps?|wetlands?|bog|marsh(?:es)?/],
  [
    'Ocean platform',
    /kamino|tipoca city|ocean platform|sea deck|cloning (?:facility|lab|centre|center)|ocean research station/,
  ],
  [
    'Cavern',
    /cave|caverns?|caves|mine shaft|mines|tunnels?|underground|cave-in|mineshaft|grotto|subterranean|stalactites?|stalagmites?/,
  ],
  ['Temple', /korriban|moraband|temple|shrine|ruins?|cathedral|tomb|sanctuary/],
  ['Forest', /kashyyyk|endor|yavin 4|forest|woods|woodland|jungle|trees|grove/],
  ['Desert', /tatooine|jakku|geonosis|desert|dunes?|sands?|canyon|wasteland/],
  ['Ice field', /hoth|ilum|ice|icy|frozen|glacier|tundra|snowfield|snowy/],
  ['Laboratory', /lab|laboratory|infirmary|hospital|medical bay/],
  ['Palace', /throne|palace|mansion|castle|great hall/],
  [
    'Starship',
    /spaceship|ship|starship|cockpit|hangar|corridor|bridge|station|cabin|shuttle|freighter|hallway|cruiser|bunker|room/,
  ],
  ['Orbit', /space|orbit|stars|galaxy|cosmos/],
  [
    'City',
    /coruscant|nar shaddaa|cloud city|bespin|theed|city|streets?|town|skyline|market|rooftop|village|alley/,
  ],
  ['Highlands', /naboo|alderaan|mountains?|fields?|valley|plain|cliffs?|hills?|ridge|meadow/],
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
  [
    'Take hand',
    /(?:takes?|took|grasped|held|squeezed|clasped|reached for) (?:his|her|their|[\w-]+['’]s) (?:right |left )?hand|(?:held|holding|joined) hands/,
  ],
  [
    'Check on',
    /(?:checked|checks|felt|searched for) (?:his|her|their|[\w-]+['’]s|a|the) (?:pulse|breathing|heartbeat)|(?:leaned|bent|stooped) over (?:him|her|them|the body)|(?:checked|checks) on|(?:rested|laid|placed|put) (?:his|her|their|a) hand on/,
  ],
  [
    'Open eyes',
    /(?:opened|opens) (?:his |her |their )?eyes|eyes (?:opened|open|fluttered open|snapped open)/,
  ],
  [
    'Close eyes',
    /(?:closed|closes|shut|shuts) (?:his |her |their )?eyes|eyes (?:closed|shut|fell shut|slid shut)/,
  ],
  [
    'Look up',
    /looked up|looks up|raised (?:his|her|their) (?:eyes|gaze|head)|lifted (?:his|her|their) (?:chin|head|eyes)|glanced up|gazed up/,
  ],
  [
    'Look down',
    /looked down|looks down|lowered (?:his|her|their) (?:head|gaze|eyes)|bowed (?:his|her|their) head|glanced down|hung (?:his|her|their) head/,
  ],
  [
    'Search',
    /looked (?:all )?around|scanned|surveyed|searched|peered (?:around|into)|looked from side to side|glanced (?:around|about)/,
  ],
  [
    'Take a breath',
    /took (?:a |another )?(?:deep |shaky |slow )?breath|drew (?:a )?(?:deep |shaky )?breath|breathed (?:in|deeply|slowly|out)|breathing (?:deeply|heavily)|inhaled/,
  ],
  [
    'Reach',
    /raised (?:his |her |their )?(?:right |left )?hand(?! (?:in greeting|to wave))\b|extended (?:his|her|their) hand/,
  ],
  ['Wave', /raised (?:his |her |their )?hand (?:in greeting|to wave)/],
  ['Listen', /heard|overheard|listened|caught (?:a |the )?sound/],
  [
    'Think',
    /knew|understood|realized|realised|suspected|recalled|regretted|reflected|contemplated|puzzled|thought of|mind raced|crossed (?:his|her|their) mind/,
  ],
  [
    'Lie on side',
    /(?:lay|lies?|lying|rolled|rolls?|turned|curled) (?:over|(?:on|onto) (?:his |her |their |one )?(?:left |right )?side|up in a ball)/,
  ],
  ['Sleep', /(?:fell|falls?|falling) asleep|sleeps?|sleeping|slept|asleep|dozed off/],
  [
    'Lie face down',
    /(?:lay|lies?|lying|fell|fallen|dropped) (?:flat )?(?:on (?:his|her|their) (?:stomach|belly|front)|face[- ]?down|prone)|went prone/,
  ],
  [
    'Lie down',
    /(?:lay|lies?|lying|laid|lays?) (?:herself |himself |themselves )?(?:down|back|still|flat|motionless|unconscious|dead|on|in|across|against|there|beside|beneath|under|sprawled)|lay|reclined|was unconscious|lying flat|(?:was|is|were|still|already|remained) (?:still )?(?:lying|prone)/,
  ],
  ['Meditate', /meditat(?:ed|es?|ing)|(?:sat|sits?) cross[- ]legged/],
  ['Sit', /sat|sits?|sitting|seated|took a seat/],
  [
    'Rise',
    /stood up|(?:rose|got|climbed|sprang|staggered) (?:back )?to (?:his|her|their) feet|rose|got up|stands? up|stood back up|straightened|awoke|woke up/,
  ],
  [
    'Fold arms',
    /(?:folded|folds?|crossed|crosses) (?:his |her |their )?arms|arms (?:folded|crossed)/,
  ],
  [
    'Hands up',
    /(?:raised|raises?|lifted|held up) (?:both )?(?:(?:of )?(?:his|her|their) )?(?:hands|arms)|surrendered/,
  ],
  ['Wave', /waved|waves|waving/],
  ['Shrug', /shrugs?|shrugged/],
  ['Shake head', /(?:shook|shakes?) (?:his |her |their )?head/],
  ['Bow', /bowed|bows?|bowing/],
  ['Turn away', /turn(?:ed|s)? (?:away|around|(?:his|her|their) back)|spun around/],
  ['Pace', /paced|paces|pacing|walked back and forth/],
  ['Back away', /back(?:ed|s)? away|retreated|stepped (?:back|away)|recoiled backwards/],
  ['Jump', /jumps?|jumped|leapt|leaped|sprang/],
  ['Recoil', /flinched|recoiled|staggered|winced/],
  ['Crouch', /crouch(?:ed|es|ing)?|ducked|squatted|hunched down/],
  ['Fall', /fell|falls?|collaps(?:ed|es)|died|dies|stumbled/],
  ['Kneel', /kneels?|kneeling|knelt|dropped to (?:one|his|her|their) knee(?:s)?/],
  ['Shoot', /shoots?|shot|fires?|fired|blasted/],
  ['Strike', /strikes?|struck|slashed|attacks?|attacked|swung|hit|fought|lunged|punched|fights?/],
  ['Guard', /parried|blocked|blocks?|defended|guarded|dodged/],
  ['Ignite', /ignited|ignites?|drew|draws?|unsheathed/],
  ['Aim', /raised|raises|aim(?:ed|s)?/],
  ['Run', /ran|runs?|running|hurried|fled|raced|sprinted|charged|rushed/],
  [
    'Walk',
    /walk(?:ed|s|ing)?|entered|enters?|went|stepped|approached|arrived|followed|marched|crossed|strode|wandered|moved/,
  ],
  ['Point', /point(?:ed|s)?|gestured/],
  ['Nod', /nods?|nodded|agreed/],
  [
    'Reach',
    /opened|opens|reached|offered|held|grabbed|handed|passed|gave|picked up|placed|retrieved|examined|activated|inspected|caught|touched|waved|lifted|gave/,
  ],
  ['Listen', /listen(?:s|ed|ing)?|strained to hear|cocked (?:his|her|their) head/],
  ['Think', /pondered|thought|considered|wondered|hesitated|paused|hesitates|hesitating/],
  ['Sigh', /sighed|sighs|exhaled|let out a breath/],
  ['Laugh', /laugh(?:ed|s|ing)?|chuckled|giggled/],
  [
    'Watch',
    /watch(?:ed|es)?|stared|gazed|glanced|look(?:ed|s)?|observed|noticed|studied|saw|eyes narrowed|peered|regarded|sensed|smiled|frowned|turned/,
  ],
];
const emotions = [
  ['Angry', /angry|angrily|shouting|furious|yelled|roared|shouted|snapped/],
  ['Afraid', /scared|terrified|afraid|frightened|trembled|screamed/],
  ['Sad', /sad|sadly|tearfully|crying|cried|wept|sobbed|grief/],
  ['Quiet', /whisper(?:ed|s)?|softly|quietly|whispering|in a whisper|muttered/],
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
  const route = travelCue(text);
  if (route) return route;
  // Weather and scenery can fall, and a campfire is not a gunshot.
  return detect(
    gestures,
    text
      .replace(
        /\b(?:waves (?:crashed|broke|of)|lay (?:ahead|beyond|between|before|claim)|rose (?:garden|petals))\b/gi,
        ''
      )
      .replace(
        /\b(?:rain|snow|night|silence|darkness|leaves)\s+(?:fell|falls?)\b|\b(?:the|a|camp) fire\b/gi,
        ''
      )
  );
}
// Preserve the wording for narration and captions. Only stage events that happen.
export function enacted(text) {
  return presentClause(text).split(
    /\b(?:not|never|almost|nearly|without|might|would|could|should|if|unless|imagined|dreamed|remembered|planned to|pretended to|[a-z]+n['’]t)\b/i,
    1
  )[0];
}
function roleMap(cast) {
  const map = new Map();
  for (const person of cast)
    for (const alias of [person.name, ...(person.aliases || [])]) {
      const key = alias.toLowerCase();
      map.set(key, map.has(key) && map.get(key) !== person.name ? null : person.name);
    }
  return map;
}
function subject(part, roles) {
  const words = part
    .trim()
    .replace(/^(?:and |then |the |suddenly |slowly |quietly )+/i, '')
    .split(/\s+/, 5);
  while (words.length) {
    const match = roles.get(
      words
        .join(' ')
        .toLowerCase()
        .replace(/[.!?:]+$/, '')
    );
    if (match) return match;
    words.pop();
  }
}
function actionSequence(text, actor, roles) {
  const steps = [],
    actors = [];
  let current = actor;
  let companion;
  // With a shared subject (“Mira and Orin nodded”), stagger the same
  // motion across the two performers instead of dropping the first one.
  const pair = text.match(/^(?:Both )?(.{1,48}?)\s+and\s+(.+)$/i);
  const first = pair && roles.get(pair[1].toLowerCase());
  const second = pair && subject(pair[2], roles);
  // A parenthetical relative clause shouldn't hand the main action to the
  // last name mentioned inside it.
  const mainClause = presentClause(text)
    .replace(/(?:—|–)/g, ', ')
    .replace(/,\s*who\b[^,]*,\s*/gi, ' ');
  for (const part of mainClause.split(/(?:[,;]\s*|\s+(?:and|then|while|before|but|as)\s+)/i)) {
    const actual = enacted(part);
    const action =
      motion(actual) ||
      (/^\b(?:remembered|imagined|dreamed|planned to)\b/i.test(part.slice(actual.length))
        ? 'Think'
        : null);
    if (!action) continue;
    current = subject(part, roles) || current;
    if (contact.has(action) && steps.at(-1) === action && actors.at(-1) === current) continue;
    if (!steps.length && first && second && second !== first && current === second) {
      if (
        crossing(action) ||
        ['Walk', 'Run', 'Back away'].includes(action) ||
        /\b(?:both|together|in unison|at once)\b/i.test(text)
      ) {
        companion = second;
        current = first;
      } else {
        steps.push(action);
        actors.push(first);
      }
    }
    steps.push(action);
    actors.push(current);
    if (steps.length === 4) break;
  }
  return { steps, actors, companion };
}
function addressed(text, roles) {
  const parts = text
    .toLowerCase()
    .replace(/[!?.…]+$/, '')
    .split(/\s*[,—]\s*/);
  if (parts.length > 1) return roles.get(parts[0]) || roles.get(parts.at(-1));
}
function arrival(text) {
  if (
    /\b(?:dreamed|remembered|discussed|imagined|about|recalled|thought of|picture of|map of|towards?|could see|looked at)\b/i.test(
      text
    )
  )
    return;
  const cue = text.match(
    /(?:^(?:meanwhile[, ]*|back (?:in|at|on) |in |inside |at |outside |on )|\b(?:entered|enters|reached|(?:stepped|rushed|hurried|moved|went|walked|ran|strode|headed|slipped|followed) (?:down|through|to|into|onto|along)|arrived (?:at|in|on)|returned to|crossed into|travelled to)\b)/i
  );
  if (cue) return text.slice(cue.index + cue[0].length);
}
export function duration(shot) {
  return Math.max(
    shot.dialogue ? 1.8 : 3,
    (shot.beats?.length || 1) *
      (stepsOf(shot).some((a) => crossing(a) || contact.has(a) || beside(a, shot.text))
        ? 2.35
        : 1.58),
    1.15 + shot.text.trim().split(/\s+/).length / 2.45 + shot.text.length / 72
  );
}
export function compile(story, previous = [], removed = []) {
  let nextTransition;
  const credits = story.match(/^\s*cast[ \t]*:[ \t]*([^\r\n]+)\r?\n/i);
  const declared = credits?.[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const events = readStory(declared?.length ? story.slice(credits[0].length) : story);
  const profiles = readCast(
    events,
    previous,
    (w) =>
      namedSpace(w) ||
      detect(places, w) ||
      detect(conditions, w) ||
      detect(gestures, w) ||
      detect(emotions, w),
    declared
  );
  const excluded = new Set(removed.map((n) => n.toLowerCase()));
  // An explicit cast line can restore a name excluded on an earlier build.
  if (declared?.length)
    for (const p of profiles.values())
      for (const alias of [p.name, ...p.aliases]) excluded.delete(alias.toLowerCase());
  const omitted = new Set();
  const cast = [];
  for (const { name, old, type, aliases, context, evidence, role } of profiles.values()) {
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
      evidence,
    };
    if (role && !old) person.gameModel = '';
    if (type && !old?.species) {
      changeSpecies(person, type);
      if (old?.outfit === 'Automaton') person.outfit = 'Scout';
    }
    cast.push(person);
  }
  const roles = roleMap(cast);
  const scenes = [],
    shots = [];
  let scene,
    last = '',
    speaker = '',
    heading = '';
  const pronouns = new Map();
  const hints = new Map(cast.map((person) => [person.name, rosterPronoun(person.name)]));
  let pair = [];
  const departed = new Set();
  // Keep the last pair actually interacting on this set, never an arbitrary
  // pair from the cast. A departure or explicit scene heading breaks the link.
  function remember(shot, previous) {
    if (!shot.actor || shot.offscreen || shot.scenery) return;
    departed.delete(shot.actor);
    const other =
      shot.listener || shot.withActors?.[0] || (shot.others?.length === 1 && shot.others[0]);
    if (other && !departed.has(other) && other !== shot.actor) pair = [shot.actor, other];
    else if (
      previous &&
      !departed.has(previous) &&
      previous !== shot.actor &&
      !pair.includes(shot.actor)
    )
      pair = [shot.actor, previous];
    if (
      stepsOf(shot).some((a) => departures.has(a)) ||
      (/\b(?:vanished|died)\b/i.test(enacted(shot.text)) && !shot.dialogue)
    ) {
      stepsOf(shot).forEach((action, i) => {
        if (departures.has(action)) for (const name of performers(shot, i)) departed.add(name);
      });
      if (!shot.dialogue && /\b(?:vanished|died)\b/i.test(enacted(shot.text)))
        departed.add(shot.actor);
      pair = [];
    }
  }
  function inferPronoun(word, candidates, exclude) {
    const opposite = word === 'he' ? 'she' : word === 'she' ? 'he' : '';
    const options = [...new Set([...candidates, pronouns.get(word)])].filter(
      (n) => n && !exclude.includes(n) && !departed.has(n)
    );
    if (!opposite) return options[0];
    // Prefer the recent subject and their conversation partner to people
    // from earlier in the scene who share a pronoun.
    const recent = options.slice(0, 2);
    return (
      recent.find((n) => hints.get(n) === word) ||
      recent.find((n) => n === pronouns.get(word)) ||
      recent.find((n) => n !== pronouns.get(opposite) && !hints.get(n)) ||
      options.find((n) => hints.get(n) === word) ||
      options[0]
    );
  }
  let currentSky, currentLight, eventIndex;
  let visits = new Map();
  // Keep a snapshot of the present while the past is being directed.
  // A time cue may be followed by a normal INT./EXT. heading.
  let suspended,
    past = false,
    cut = '';
  function changeTime(time) {
    if (time === 'past' && !past) {
      suspended = scene && {
        scene,
        index: scenes.length - 1,
        last,
        speaker,
        pair,
        visits,
        currentLight,
        currentSky,
        pronouns: new Map(pronouns),
        departed: new Set(departed),
      };
      visits = new Map();
    }
    past = time === 'past';
    cut = time;
    scene = null;
    heading = '';
    last = speaker = '';
    pair = [];
    pronouns.clear();
    departed.clear();
  }
  function resumePresent() {
    const state = suspended;
    if (!state) return false;
    scene = {
      ...state.scene,
      startPoses: undefined,
      resume: state.index,
      returning: true,
      light: state.currentLight,
      sky: state.currentSky,
      transition: 'Dissolve',
    };
    scenes.push(scene);
    currentSky = state.currentSky;
    currentLight = state.currentLight;
    last = state.last;
    speaker = state.speaker;
    pair = state.pair;
    visits = state.visits;
    visits.set(scene.place + '|' + scene.layout, { index: scenes.length - 1, actor: last });
    for (const [word, name] of state.pronouns) pronouns.set(word, name);
    for (const name of state.departed) departed.add(name);
    suspended = undefined;
    return true;
  }
  const locate = (text) =>
    detect(
      places,
      outsideShip(text)
        ? text.replace(/\b(?:spaceship|ship|starship|shuttle|freighter)\b/gi, '')
        : text
    );
  function start(label, text, place, detail) {
    const pinned = place || locate(label) || namedSpace(label);
    const clue = !pinned && openingSetting(events, eventIndex, locate);
    const description = pinned ? label || text : physicalText(clue?.source || '');
    const space = detail || clue?.space || namedSpace(description);
    // A room name may also match a broader setting (a medbay, for
    // example). Prefer the host in the heading or the current location.
    const parent = description.match(
      /\b(?:starship|spaceship|ship|cruiser|station|laboratory|temple|palace|cavern|forest|city|desert)\b/i
    )?.[0];
    const destination = locate(description);
    const explicit = ['Cantina', 'Spaceport', 'Lava fields', 'Swamp', 'Ocean platform'].includes(
      destination
    )
      ? destination
      : parent && !outsideShip(description) && detect(places, parent);
    const location =
      place ||
      explicit ||
      (clue && space && layouts[clue.place]?.includes(space) && clue.place) ||
      (space && roomPlace(space, scene?.place)) ||
      clue?.place ||
      locate(description) ||
      scene?.place ||
      'City';
    const previous = location === scene?.place ? scene : null;
    const variants = layouts[location];
    const layout = variants.includes(space) ? space : variants[0];
    const key = location + '|' + layout;
    const prior = visits.get(key);
    const cutBack =
      /\b(?:back (?:in|at|on|inside)|cut back to|returned to|same (?:room|place|cave|chamber)|as before|continuous)\b/i.test(
        label || text
      );
    const repeated =
      label && prior && scenes[prior.index].label.toLowerCase() === label.toLowerCase();
    const resume =
      prior &&
      (cutBack || repeated) &&
      !/\b(?:later|earlier|years? ago|flashback|next day)\b/i.test(label || text);
    const old = resume && scenes[prior.index];
    scene = {
      flashback: past || undefined,
      autoExtras: crowdCue(label) ?? old?.autoExtras,
      transition: cut ? 'Dissolve' : undefined,
      resume: resume ? prior.index : undefined,
      settingClue: clue?.source || (pinned ? description : undefined),
      uncertain: !!clue?.tentative || (!pinned && !clue) || clue?.score === 0,
      label: label || (space ? location + ' · ' + layout : location),
      place: location,
      layout,
      light:
        detect(conditions.slice(3), text) ||
        old?.light ||
        (previous && currentLight) ||
        (['Orbit', 'Cavern'].includes(location) ? 'Night' : 'Sunset'),
      sky:
        detect(conditions.slice(0, 3), text) ||
        old?.sky ||
        (previous && currentSky) ||
        (location === 'Ice field'
          ? 'Snow'
          : location === 'Ocean platform'
            ? 'Rain'
            : location === 'Swamp'
              ? 'Mist'
              : 'Clear'),
      weather:
        detect(conditions, text) ||
        (location === 'Ice field'
          ? 'Snow'
          : ['Orbit', 'Cavern'].includes(location)
            ? 'Night'
            : 'Sunset'),
    };
    currentSky = scene.sky;
    currentLight = scene.light;
    if (old) scene.room = old.room || old.label.split(/\s+[—–-]/)[0];
    scenes.push(scene);
    visits.set(key, { index: scenes.length - 1 });
    departed.clear();
    pair = [];
    pronouns.clear();
    speaker = '';
    last = resume ? prior.actor || '' : (cut === 'past' && suspended?.last) || '';
  }
  function add(text, who, dialogue, context = text, reflection = false) {
    const opening = shots.at(-1)?.scene !== scenes.length - 1;
    const staged = dialogue || reflection ? '' : enacted(text);
    const effect = effectIn(staged);
    const { steps, actors, companion } =
      reflection || dialogue || !who || (effect && !subject(text, roles))
        ? { steps: [], actors: [] }
        : actionSequence(text, who, roles);
    if (actors[0]) who = actors[0];
    const shared = actors.some((n) => n !== who);
    const action =
      steps[0] ||
      (reflection && who
        ? 'Think'
        : dialogue
          ? motion(context.replace(text, '')) || 'Talk'
          : 'Hold pose');
    const insert =
      effect === 'Hologram' ||
      ((propIn(staged) || /\b(?:handed|passed|gave) it\b/i.test(staged)) &&
        action === 'Reach' &&
        steps.length <= 1);
    const mood = detect(emotions, context) || (/!$/.test(text) ? 'Excited' : 'Calm');
    for (const part of reflection ? [text] : sentences(text)) {
      const reaction =
        !dialogue &&
        who &&
        steps.length <= 1 &&
        [
          'Think',
          'Listen',
          'Watch',
          'Sigh',
          'Look up',
          'Look down',
          'Take a breath',
          'Close eyes',
          'Open eyes',
          'Recoil',
          'Shake head',
          'Nod',
        ].includes(action);
      const camera = !who
        ? 'Wide'
        : reaction && !companion
          ? 'Close-up'
          : opening
            ? 'Wide'
            : dialogue
              ? shots.length % 2
                ? 'Close-up'
                : 'Shoulder'
              : ['Walk', 'Run', 'Pace', 'Back away'].includes(action)
                ? 'Tracking'
                : ['Strike', 'Shoot', 'Guard', 'Ignite'].includes(action)
                  ? 'Low angle'
                  : 'Two shot';
      shots.push({
        scene: scenes.length - 1,
        actor: who,
        skyCue: currentSky !== scene.sky ? currentSky : undefined,
        lightCue: currentLight !== scene.light ? currentLight : undefined,
        sourceActor: who,
        sourceText: part,
        reflection: reflection || undefined,
        withActors: companion && !shared ? [companion] : undefined,
        beats: steps.length > 1 ? steps : undefined,
        beatActors: shared ? actors : undefined,
        dialogue,
        action,
        camera: steps.some(crossing)
          ? 'Wide'
          : companion
            ? 'Two shot'
            : insert
              ? 'Insert'
              : shared && !opening
                ? 'Two shot'
                : effect === 'Alarm'
                  ? 'Arc'
                  : camera,
        mood,
        text: part,
      });
    }
    if (who) {
      last = actors.at(-1) || who;
      const visit = visits.get(scene.place + '|' + scene.layout);
      if (visit && !steps.some((a) => departures.has(a))) visit.actor = last;
    }
    if (dialogue) speaker = who;
  }
  for (eventIndex = 0; eventIndex < events.length; eventIndex++) {
    const event = events[eventIndex];
    const { kind, text, tag } = event;
    const names = event.names.filter((name) => !omitted.has(name));
    if (event.timeCut) {
      changeTime(event.timeCut);
      continue;
    }
    if (kind === 'heading') {
      heading = text;
      nextTransition = event.transition;
      pair = [];
      last = speaker = '';
      pronouns.clear();
      continue;
    }
    if (!scene || heading) {
      const restore =
        cut === 'present' &&
        suspended &&
        (!heading || heading.toLowerCase() === suspended.scene.label.toLowerCase());
      if (!restore || !resumePresent()) {
        if (cut === 'present') {
          visits = suspended?.visits || new Map();
          suspended = undefined;
        }
        start(heading, heading + ' ' + (kind === 'narration' ? enacted(text) : ''));
      }
      if (nextTransition) scene.transition = nextTransition;
      nextTransition = undefined;
      cut = '';
      heading = '';
    }
    if (kind === 'reflection') {
      const tagPronoun = tag?.match(/\b(he|she|they)\b/i)?.[1].toLowerCase();
      const thinker =
        names[0] || (tagPronoun && inferPronoun(tagPronoun, [last, ...pair], [])) || last;
      add(text, departed.has(thinker) ? '' : thinker, false, text, true);
      continue;
    }
    if (event.unlisted || omitted.has(event.names[0])) {
      const first = shots.length;
      add(text, '', false);
      for (let i = first; i < shots.length; i++)
        Object.assign(shots[i], { action: 'Stand', camera: 'Wide', scenery: true });
      continue;
    }
    const previousActor = last;
    if (kind === 'narration') {
      const visible = enacted(text);
      const destination =
        shots.at(-1)?.scene === scenes.length - 1 && arrival(physicalText(visible));
      const another =
        scene &&
        destination &&
        /\b(?:another|(?:the )?(?:next|adjacent|other|adjoining)) (?:room|chamber|area)\b/i.test(
          destination
        );
      const options = scene && layouts[scene.place];
      const space = another
        ? options[(options.indexOf(layoutOf(scene)) + 1) % options.length]
        : destination && namedSpace(destination);
      const place = space ? roomPlace(space, scene?.place) : destination && locate(destination);
      if (
        !heading &&
        scene &&
        place &&
        (place !== scene.place || (space && layoutOf(scene) !== space))
      ) {
        const traveller = last;
        start('', text, place, space);
        if (scene.resume === undefined || /\breturned to\b/i.test(text)) last = traveller;
      } else if (!heading && scene) {
        // A storm starting halfway through a scene must not change its opening.
        if (!/\b(?:forecast|predicted|remembered|expected|talked about|dreamed)\b/i.test(text)) {
          currentSky =
            /\b(?:rain|snow|fog|storm|mist) (?:stopped|ended|cleared|lifted|let up)\b/i.test(
              visible
            )
              ? 'Clear'
              : detect(conditions.slice(0, 3), visible) || currentSky;
          currentLight = detect(conditions.slice(3), visible) || currentLight;
        }
      }
      const cue = crowdCue(visible);
      if (cue !== undefined && (scene.autoExtras === undefined || cue > scene.autoExtras))
        scene.autoExtras = cue;
      const pronoun = skipTimePhrase(text)
        .replace(/^(?:back )?(?:in|at|on|inside|beneath) [^,.!?]{1,64},\s*/i, '')
        .match(
          /^(?:(?:however|and|but|then|as|while|when|together|finally|at last|suddenly|slowly|quietly|quickly|silently|carefully|instead|now|after a moment|a moment later)\s*[,—–-]?\s+)*(he|she|they|both|(?:his|her|their)(?= (?:head|hands?|arms?|eyes?|gaze|mind|shoulders?|breath|face|lips|heart|voice|fingers?|thoughts?)\b))\b/i
        )?.[1]
        .toLowerCase();
      const reference = { his: 'he', her: 'she', their: 'they' }[pronoun] || pronoun;
      const recent = shots
        .slice(-6)
        .reverse()
        .filter((s) => s.scene === scenes.length - 1);
      const candidate =
        pronoun &&
        !heading &&
        inferPronoun(
          reference,
          [last, ...recent.flatMap((s) => [s.actor, ...(s.others || [])])],
          names
        );
      const collective =
        /^(?:they|both)$/.test(reference) &&
        pair.length === 2 &&
        !names.some((n) => pair.includes(n));
      // Fronted objects ("Beside Mira stood Orin") and incidental mentions
      // must not displace the performer of the main action.
      const inverted =
        /^(?:beside|behind|near|opposite|next to|before|facing|in front of)\b.+\b(?:stood|sat|lay|knelt|appeared|waited|was)\s+[^,.!?]+[.!?]?$/i.test(
          text
        );
      const subjectName =
        inverted && names.length > 1
          ? names.at(-1)
          : names.includes(event.subject)
            ? event.subject
            : names[0];
      const later =
        pronoun && !last && !candidate && !subjectName && laterSubject(events, eventIndex);
      const introduced =
        later && !omitted.has(later) && (!hints.get(later) || hints.get(later) === reference)
          ? later
          : '';
      const actor = collective
        ? pair[0]
        : pronoun
          ? candidate || last || subjectName || introduced
          : subjectName;
      // Without a subject, leave the action to the set. A shadow moving
      // across the room or a wind rising must not move the previous actor.
      add(text, actor || '', false);
      const shot = shots.at(-1);
      shot.others = names.filter((n) => n !== shot.actor);
      if (collective && !shot.beatActors) {
        shot.withActors = [pair[1]];
        if (!stepsOf(shot).some(crossing)) shot.camera = 'Two shot';
      }
      if (shot.others.length === 1 && ['Watch', 'Listen'].includes(shot.action))
        shot.listener = shot.others[0];
      // A possessive in “Mira took his hand” describes the other actor.
      // Keep that distinction for subsequent speech and actions.
      const objectWord = visible.match(
        /\b(?:to|at|beside|over|towards?|approached|followed|faced|checked on|next to)\s+(him|her|them)\b(?=\s*(?:[.,;!?]|$|and\b|but\b))|\b(?:took|takes|held|checked|felt|squeezed|grasped|clasped|reached for)\s+(his|her|their)\s+(?:hand|pulse|heartbeat|breathing)\b/i
      );
      const objectReference = (objectWord?.[1] || objectWord?.[2])?.toLowerCase();
      const targetPronoun = { him: 'he', his: 'he', her: 'she', them: 'they', their: 'they' }[
        objectReference
      ];
      if (
        shot.actor &&
        (stepsOf(shot).some((a) => directed.has(a) || beside(a, visible)) || targetPronoun) &&
        !shot.withActors
      ) {
        const possible = [
          previousActor,
          ...pair,
          ...recent.flatMap((s) => [s.actor, ...(s.others || [])]),
        ].filter((n) => n && n !== shot.actor && !departed.has(n));
        const target =
          shot.others.length === 1
            ? shot.others[0]
            : !shot.others.length
              ? targetPronoun
                ? inferPronoun(targetPronoun, possible, [shot.actor])
                : possible[0]
              : null;
        if (target && !departed.has(target)) {
          shot.listener = target;
          if (targetPronoun && !hints.get(target)) {
            pronouns.set(targetPronoun, target);
            hints.set(target, targetPronoun);
          }
          if (stepsOf(shot).some((a) => contact.has(a) || beside(a, text)))
            shot.camera = 'Two shot';
        }
      }
      remember(shot, previousActor);
      if (pronoun && actor) {
        shot.inferred = true;
        shot.reason = collective
          ? '“' + pronoun + '” refers to the last pair'
          : introduced
            ? '“' + pronoun + '” may refer to ' + introduced + ' named later'
            : '“' + pronoun + '” follows a recent character';
        pronouns.set(reference, actor);
      }
      const identity = text
        .match(
          /\b(his|her|their) (?:head|hand|hands|arms|eyes|feet|face|side|back|voice|breath|chin|gaze|lips|shoulders?)\b/i
        )?.[1]
        .toLowerCase();
      if (
        identity &&
        !targetPronoun &&
        !pronoun &&
        actor &&
        names.at(-1) === actor &&
        !shot.beatActors
      ) {
        const word = { his: 'he', her: 'she', their: 'they' }[identity];
        pronouns.set(word, actor);
        if (!hints.get(actor)) hints.set(actor, word);
      }
      continue;
    }
    const tagged = tag?.match(/\b(he|she|they)\b/i)?.[1].toLowerCase();
    const addressedRole = addressed(text, roles);
    const pronounTag = !event.name && tagged && /^(?:he|she|they)\b/i.test(tag);
    const listener = addressedRole || (pronounTag ? names[0] : undefined);
    let who = !pronounTag && (names.includes(event.speaker) ? event.speaker : names[0]);
    const previous = shots.at(-1);
    const recent = heading
      ? []
      : shots
          .slice(-8)
          .reverse()
          .filter((s) => s.scene === scenes.length - 1);
    const nearby = recent.flatMap((s) => [s.actor, ...(s.others || [])]).filter(Boolean);
    let reason = 'No speaker named';
    if (!who && event.continuing) who = speaker;
    if (!who && tagged && !heading) {
      who = inferPronoun(tagged, [last, ...nearby], listener ? [listener] : []);
      reason = 'Speaker tagged “' + tagged + '”';
    }
    if (!who && listener) {
      who = [last, ...nearby, ...cast.map((c) => c.name)].find((n) => n && n !== listener);
      reason = 'Addresses ' + listener;
    }
    if (!who && previous?.dialogue && !tag && !heading && previous.listener) {
      who = previous.listener;
      reason = 'Reply to ' + previous.actor;
    }
    if (!who && (tag || !previous?.dialogue || last !== speaker)) {
      who = last;
      reason = 'Follows the last action';
    }
    if (!who && speaker) {
      who = nearby.find((n) => n !== speaker);
      reason = 'Possible reply to ' + speaker;
    }
    if (!who && !cast.length && (declared?.length || omitted.size || excluded.has('speaker'))) {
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
      prior.sourceText = prior.text;
      if (!more.length) continue;
      add(more.join(' '), who, true, tag + ' ' + text);
      continue;
    }
    const first = shots.length;
    add(text, who, true, tag + ' ' + text);
    if (tagged && !event.name) pronouns.set(tagged, who);
    const otherActors = [...new Set(nearby.filter((n) => n !== who))];
    const target =
      listener ||
      names.find((n) => n !== who) ||
      (otherActors.length === 1 && /[?]$/.test(text) ? otherActors[0] : undefined);
    for (let i = first; i < shots.length; i++) {
      if (
        /\b(?:v\.?\s*o\.?|o\.?\s*s\.?|off[ -]?screen|voice[ -]?over|over (?:the )?radio)\b/i.test(
          tag || ''
        )
      ) {
        shots[i].offscreen = true;
        shots[i].camera = 'Reaction';
      } else if (target && target !== who && /\?$/.test(shots[i].text))
        shots[i].camera = 'Reaction';
      if (target && target !== who) shots[i].listener = target;
      if ((!names.length || pronounTag) && !event.continuing)
        Object.assign(shots[i], { inferred: true, reason });
    }
    remember(shots.at(-1), previousActor);
  }
  if (!shots.length)
    throw new Error('Add a sentence or a line of dialogue after your scene heading.');
  planCoverage(shots);
  return { story, declared, cast, scenes, shots, removed: [...removed] };
}

// Keep a speaker's framing across consecutive lines. Let a change of
// speaker, movement or reaction motivate the next cut.
function planCoverage(shots) {
  let prior;
  for (const shot of shots) {
    if (prior?.scene !== shot.scene) prior = undefined;
    if (shot.dialogue && ['Close-up', 'Shoulder'].includes(shot.camera)) {
      if (
        prior?.dialogue &&
        prior.actor === shot.actor &&
        ['Shoulder', 'Close-up', 'Push in'].includes(prior.camera)
      ) {
        shot.camera = prior.camera === 'Push in' ? 'Close-up' : prior.camera;
      } else if (shot.mood === 'Quiet' || shot.mood === 'Afraid') {
        shot.camera = 'Push in';
      } else if (prior?.dialogue && prior.actor !== shot.actor) {
        shot.camera = prior.camera === 'Close-up' ? 'Shoulder' : 'Close-up';
      }
    }
    if (shot.camera === 'Tracking' && shot.action === 'Run' && !shot.beatActors)
      shot.camera = 'Handheld';
    prior = shot;
  }
}
