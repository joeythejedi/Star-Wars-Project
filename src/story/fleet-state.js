import { recordRevision } from './fleet-history.js';
import { eraFleetEntries } from '../characters/definitions/old-republic-content.js';
import { storyFieldEntries } from './story-field-content.js';
import { storyTrailEntries } from './story-trails.js';
import { lightHeroes, sideFor } from '../characters/definitions/hero-factions.js';
export { lightHeroes, sideFor };
import { cloneWarsFleet } from '../characters/definitions/clone-wars-roster.js';
import { assertPlayerSession } from './player-saves.js';
import { chapters, getMission } from './campaign.js';
import { freeplayURL } from './frontlines-campaign.js';

export const fleetKey = 'outer-rim-fleet-v1';
const browserStorage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};
export const fleetStory = [
  {
    chapter: 'story-yoda-1',
    year: '22 BBY',
    title: 'A disturbance in the Archives',
    text: 'A missing hyperspace ledger links a Temple security breach to a Separatist factory. Yoda secures the archive before the fleet departs.',
    next: 'Anakin follows the recovered coordinates to a Geonosian foundry.',
  },
  {
    chapter: 'story-anakin-1',
    year: '22 BBY',
    title: 'Into the furnace',
    text: 'Anakin and Rex recover the factory’s shipment records. Rescue the stranded clones and open the route through Furnace Nine.',
    next: 'Rex takes the frontline while Anakin studies the recovered route.',
  },
  {
    chapter: 'story-rex-1',
    year: '22 BBY',
    title: 'Brothers on the line',
    text: 'Rex holds a Christophsis relay so civilian ships can leave. The factory’s orders point to a shipment moving through Ryloth.',
    next: 'Obi-Wan opens a safe corridor for the villagers.',
  },
  {
    chapter: 'story-obiwan-1',
    year: '22 BBY',
    title: 'A corridor for hope',
    text: 'Obi-Wan protects a Ryloth evacuation. The survivors carry evidence of medical supplies diverted from Felucia.',
    next: 'Ahsoka follows the evacuation line to Felucia.',
  },
  {
    chapter: 'story-ahsoka-2',
    year: '21 BBY',
    title: 'The living forest',
    text: 'Ahsoka recovers the stolen medical route. Help the stranded specialists; their skills can change the final extraction.',
    next: 'Padmé carries the evidence into a diplomatic operation.',
  },
  {
    chapter: 'story-padme-3',
    year: '21 BBY',
    title: 'Words behind the war',
    text: 'Padmé traces diverted war credits through Muunilinst without a lightsaber. These local operations connect an original fleet story around the established war.',
    next: 'Plo Koon leads the next rescue operation.',
  },
  {
    chapter: 'story-plo-finale',
    year: '21 BBY',
    title: 'The rescue signal',
    text: 'Plo Koon follows the recovered frequencies to Cato Neimoidia. Defeat the local saboteur and bring the rescue team home. This mission takes place before Order 66.',
    next: 'The dossier moves forward to the final year of the war: Tarfful defends Kashyyyk.',
  },
];
const legacyLightFleetStory = fleetStory.slice();
fleetStory.push({
  chapter: 'story-tarfful-1',
  year: '19 BBY · BEFORE ORDER 66',
  title: 'The roots of resistance',
  text: 'Years after the earlier relief dossier, Tarfful defends a Wookiee evacuation signal on Kashyyyk. This original defence precedes Order 66; Tarfful survives and later helps Yoda escape.',
  next: 'The Republic archive closes with the Wookiee evacuation secure.',
});
const legacyDarkFleetStory = [
  {
    chapter: 'story-plagueis-1',
    year: 'WHAT IF · ALTERNATE PROLOGUE',
    title: 'The hidden ledger',
    text: 'An alternate-history Holocron recording follows Plagueis through the hidden accounts of Skako Minor. This prologue is a separate continuity, not a claim he survived into the Clone Wars.',
    next: 'The archive turns to a pre-war bounty contract: Jango Fett on Kamino.',
  },
  {
    chapter: 'story-jango-1',
    year: 'PRE-WAR · 22 BBY',
    title: 'Before the first shot',
    text: 'Jango completes an original pre-war contract. His later death on Geonosis remains fixed; the following chapters move into the Clone Wars.',
    next: 'Count Dooku opens the wartime intelligence archive.',
  },
  {
    chapter: 'story-dooku-1',
    year: 'CLONE WARS',
    title: 'The count’s archive',
    text: 'Dooku secures his private records on Serenno while Republic forces close in. The shadow dossier follows different operatives, not one allied squad.',
    next: 'Grievous takes the fighting to the Geonosian production lines.',
  },
  {
    chapter: 'story-grievous-1',
    year: 'CLONE WARS',
    title: 'Iron command',
    text: 'Grievous leads an original raid on Geonosis. Cut the Republic response and secure the war-production records.',
    next: 'A different thread follows Ventress after her betrayal.',
  },
  {
    chapter: 'story-ventress-1',
    year: 'CLONE WARS',
    title: 'No master’s refuge',
    text: 'Ventress protects her escape on Dathomir. She has her own loyalties; surviving this operation does not make her a servant of Dooku again.',
    next: 'Cad Bane follows a contract through the intelligence trail.',
  },
  {
    chapter: 'story-cadbane-1',
    year: 'CLONE WARS',
    title: 'The hunter’s price',
    text: 'Cad Bane pursues an original bounty contract. Use his blasters and aerial burst to break through the security cordon.',
    next: 'Savage Opress enters the dossier before the Mandalore confrontation.',
  },
  {
    chapter: 'story-savage-1',
    year: 'BEFORE THE MANDALORE DUEL',
    title: 'Brother of the shadow',
    text: 'Savage fights through an original operation while still alive. His established death at Sidious’s hands is not undone.',
    next: 'Maul establishes his own foothold after his recovery.',
  },
  {
    chapter: 'story-maul-1',
    year: 'BEFORE THE MANDALORE DUEL',
    title: 'A shadow restored',
    text: 'Maul returns to the field with his double-bladed saber. The dossier now closes on the confrontation with his former master.',
    next: 'Sidious arrives on Mandalore to assert his rule.',
  },
  {
    chapter: 'story-sidious-finale',
    year: 'MANDALORE',
    title: 'There is only one master',
    text: 'Play Sidious’s confrontation with Maul. Savage’s established death and Maul’s capture remain fixed. Completing this playable phase closes the main Sith confrontation.',
    next: 'Two recovered archive perspectives remain: Talzin’s coven and Embo’s farming contract.',
  },
];
legacyDarkFleetStory.push(
  {
    chapter: 'story-talzin-1',
    year: 'ARCHIVE EPILOGUE · BEFORE TALZIN’S DEATH',
    title: 'Embers beneath Dathomir',
    text: 'The completed dossier opens another archived perspective: Mother Talzin protects a ritual sanctuary before her established final confrontation. This is an earlier recording, not a resurrection after the Mandalore chapters.',
    next: 'A separate archive follows the Kyuzo hunter Embo’s defence of Felucian farmers.',
  },
  {
    chapter: 'story-embo-1',
    year: 'ARCHIVE EPILOGUE · CLONE WARS',
    title: 'A hunter stands with farmers',
    text: 'Embo defends a Felucian farmstead in an original local raid inspired by Bounty Hunters. This earlier contract is separate from the Sith confrontation and does not make the hunters their allies.',
    next: 'All current dark-side and independent perspectives are complete.',
  }
);
// The archive follows time, not a single allied squad. Each operative visits a distinct map.
export const darkFleetStory = [
  legacyDarkFleetStory[0],
  {
    ...legacyDarkFleetStory[1],
    chapter: 'story-jango-finale',
    text: 'Jango escapes Obi-Wan on Kamino before the Clone Wars. His later death on Geonosis remains fixed.',
    next: 'The archive enters the war with Embo’s defence of Felucian farmers.',
  },
  {
    ...legacyDarkFleetStory[10],
    year: 'CLONE WARS · FELUCIA',
    next: 'The count secures his private archive on Serenno.',
  },
  legacyDarkFleetStory[2],
  {
    ...legacyDarkFleetStory[3],
    next: 'Ventress pursues her own account on Rodia after her betrayal.',
  },
  {
    ...legacyDarkFleetStory[4],
    chapter: 'story-ventress-2',
    title: 'No master’s account',
    text: 'Ventress recovers a hidden account on Rodia after Dooku’s betrayal. She is an independent operative, not his apprentice again.',
    next: 'Talzin protects a surviving sanctuary on Dathomir.',
  },
  {
    ...legacyDarkFleetStory[9],
    year: 'CLONE WARS · BEFORE TALZIN’S DEATH',
    text: 'Mother Talzin recovers coven relics from a ritual sanctuary. This operation precedes her established sacrifice and death; she is not resurrected.',
    next: 'Savage raids a freight express for his brother’s syndicate.',
  },
  {
    ...legacyDarkFleetStory[6],
    chapter: 'story-savage-3',
    title: 'Spoils for the syndicate',
    text: 'Savage raids the Ord Mantell freight express before the Mandalore duel. His death at Sidious’s hands remains fixed.',
  },
  { ...legacyDarkFleetStory[7], next: 'Cad Bane follows a separate contract above Coruscant.' },
  {
    ...legacyDarkFleetStory[5],
    next: 'The dossier returns to Mandalore: Sidious asserts his rule.',
  },
  {
    ...legacyDarkFleetStory[8],
    next: 'Years pass. The final archive follows Darth Vader to his fortress on Mustafar.',
  },
  {
    chapter: 'story-vader-1',
    year: 'IMPERIAL ERA · AFTER THE CLONE WARS',
    title: 'The fortress awakens',
    text: 'The last recording belongs to Darth Vader. Seal a security breach across the lava causeway and fortress courtyard on Mustafar. This original Imperial operation is later history, not a Clone Wars deployment or a continuation of Plagueis’s What If survival.',
    next: 'The shadow dossier is complete, from the alternate prologue to the Imperial fortress.',
  },
];
// Append only: existing deck indices and completed-hero records retain their meaning.
fleetStory.push(...cloneWarsFleet('light'));
darkFleetStory.push(...cloneWarsFleet('dark'));
fleetStory.push(...storyTrailEntries('light'));
darkFleetStory.push(...storyTrailEntries('dark'));
fleetStory.push(...storyFieldEntries('light'));
darkFleetStory.push(...storyFieldEntries('dark'));
fleetStory.push(...eraFleetEntries('light'));
darkFleetStory.push(...eraFleetEntries('dark'));
fleetStory.push(...storyFieldEntries('light', true));
darkFleetStory.push(...storyFieldEntries('dark', true));
export const fleetStories = { light: fleetStory, dark: darkFleetStory };
function advancePastCompleted(story, side) {
  while (
    story.step < fleetStories[side].length &&
    !getMission(fleetStories[side][story.step].chapter).storyField &&
    story.completedHeroes.includes(getMission(fleetStories[side][story.step].chapter).hero)
  )
    story.step++;
}
export const storyFor = (state) => fleetStories[state.side];
const freshStory = () => ({
  completedHeroes: [],
  step: 0,
  difficulty: 'story',
  started: false,
  lives: null,
});
export function switchFleetSide(state, side) {
  state.stories[state.side] = state.story;
  state.shipHeroes[state.side] = state.hero;
  state.side = side === 'dark' ? 'dark' : 'light';
  state.story = state.stories[state.side];
  state.hero = state.shipHeroes[state.side];
}
export const fleetUpgrades = [
  {
    id: 'health',
    name: 'Field conditioning',
    cost: 90,
    detail: '+12% maximum health per rank in hub-launched missions.',
  },
  {
    id: 'damage',
    name: 'Weapon calibration',
    cost: 100,
    detail: '+8% damage per rank in hub-launched missions.',
  },
  {
    id: 'recovery',
    name: 'Ability drills',
    cost: 80,
    detail: '8% shorter ability cooldown per rank in hub-launched missions.',
  },
];
const defaults = () => ({
  version: 1,
  deckVersion: 3,
  revision: 0,
  side: 'light',
  hero: 'yoda',
  credits: 0,
  upgrades: { health: 0, damage: 0, recovery: 0 },
  story: freshStory(),
  stories: { light: freshStory(), dark: freshStory() },
  shipHeroes: { light: 'yoda', dark: 'plagueis' },
  pending: null,
  last: null,
  history: [],
});
export function loadFleet(storage = browserStorage()) {
  const base = defaults();
  try {
    const raw = JSON.parse(storage.getItem(fleetKey));
    if (!raw || raw.version !== 1) return base;
    base.revision = Number.isSafeInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 0;
    base.side = raw.side === 'dark' ? 'dark' : 'light';
    base.hero = chapters.some((c) => c.hero === raw.hero) ? raw.hero : 'yoda';
    base.credits =
      Number.isSafeInteger(raw.credits) && raw.credits >= 0 ? Math.min(raw.credits, 1000000) : 0;
    for (const key of Object.keys(base.upgrades))
      base.upgrades[key] = Math.max(0, Math.min(3, Math.trunc(raw.upgrades?.[key]) || 0));
    for (const side of ['light', 'dark']) {
      const old = raw.stories?.[side] || (side === 'light' ? raw.story : null) || {};
      const difficulty = ['story', 'standard', 'master', 'nightmare'].includes(old.difficulty)
        ? old.difficulty
        : 'story';
      const legacyRoute = side === 'dark' ? legacyDarkFleetStory : legacyLightFleetStory;
      const completedHeroes =
        raw.deckVersion >= 3
          ? [
              ...new Set(
                (Array.isArray(old.completedHeroes) ? old.completedHeroes : []).filter((hero) =>
                  fleetStories[side].some((entry) => getMission(entry.chapter).hero === hero)
                )
              ),
            ]
          : legacyRoute
              .slice(0, Math.max(0, Math.trunc(old.step) || 0))
              .map((entry) => getMission(entry.chapter).hero);
      base.stories[side] = {
        completedHeroes,
        step:
          raw.deckVersion >= 3
            ? Math.max(0, Math.min(fleetStories[side].length, Math.trunc(old.step) || 0))
            : 0,
        difficulty,
        started: !!old.started,
        lives: null,
      };
      advancePastCompleted(base.stories[side], side);
      const hero = raw.shipHeroes?.[side];
      if (chapters.some((c) => c.hero === hero) && sideFor(hero) === side)
        base.shipHeroes[side] = hero;
    }
    base.story = base.stories[base.side];
    base.shipHeroes[base.side] = base.hero;
    base.pending =
      raw.pending &&
      typeof raw.pending.id === 'string' &&
      chapters.some((c) => c.id === raw.pending.chapter)
        ? raw.pending
        : null;
    const validRecord = (r) =>
      r &&
      typeof r.id === 'string' &&
      typeof r.won === 'boolean' &&
      chapters.some((c) => c.id === r.chapter && c.hero === r.hero);
    base.last = validRecord(raw.last) ? raw.last : null;
    base.history = Array.isArray(raw.history) ? raw.history.filter(validRecord).slice(-32) : [];
    if (
      !raw.deckVersion &&
      !base.pending &&
      !base.last &&
      !base.story.started &&
      !Object.values(base.upgrades).some(Boolean) &&
      base.credits === 120
    )
      base.credits = 0;
  } catch {
    /* A damaged fleet save never changes the character-story chronicle. */
  }
  base.stories[base.side] = base.story;
  return base;
}
export function saveFleet(state, storage = browserStorage()) {
  if (storage === browserStorage()) assertPlayerSession();
  state.stories[state.side] = state.story;
  state.shipHeroes[state.side] = state.hero;
  const raw = storage.getItem(fleetKey);
  let saved = null;
  if (raw !== null && raw !== undefined) {
    try {
      saved = JSON.parse(raw);
    } catch {
      throw Error('The fleet save is damaged. Your saved data has been kept.');
    }
    if (saved?.version !== 1)
      throw Error('This fleet save uses an unsupported format. Your saved data has been kept.');
  }
  if (saved?.version === 1 && (saved.revision || 0) !== state.revision)
    throw Error('The fleet changed in another tab. Reload this ship before making more changes.');
  // Merely opening the ship must not invalidate another tab's fleet revision.
  if (raw === JSON.stringify(state)) return;
  const revision = state.revision + 1;
  storage.setItem(fleetKey, JSON.stringify({ ...state, revision }));
  state.revision = revision;
  if (storage === browserStorage()) recordRevision(saved);
}
export function buyFleetUpgrade(state, id) {
  return false; // Retired; legacy save ranks are preserved without affecting combat.
}
export function launchFleetMission(state, chapter, difficulty, mode = 'freeplay') {
  const mission = getMission(
    typeof chapter === 'string' ? chapter : chapter.id,
    typeof chapter === 'object' ? chapter.routeId : undefined
  );
  chapter = mission?.id;
  if (!mission) throw Error('Choose a valid mission.');
  if (state.pending) throw Error('Return from or abandon your current deployment first.');
  if (mode === 'story') {
    if (storyFor(state)[state.story.step]?.chapter !== chapter)
      throw Error('Follow the next fleet story chapter.');
    state.story.difficulty = ['story', 'standard', 'master', 'nightmare'].includes(difficulty)
      ? difficulty
      : state.story.difficulty;
    state.story.lives = null;
    state.story.started = true;
    difficulty = state.story.difficulty;
  }
  switchFleetSide(state, sideFor(mission.hero));
  state.hero = mission.hero;
  const id = crypto.randomUUID();
  state.pending = {
    id,
    chapter,
    routeId: mission.routeId,
    hero: mission.hero,
    mode,
    step: state.story.step,
    side: state.side,
  };
  const url = new URL(freeplayURL(mission, difficulty), location.href);
  if (url.pathname.endsWith('/geonosis.html'))
    url.searchParams.set(
      'combatDifficulty',
      { story: 'easy', standard: 'medium', master: 'hard', nightmare: 'nightmare' }[difficulty] ||
        'hard'
    );
  url.searchParams.set('autodeploy', '1');
  url.searchParams.set('fleet', id);
  url.searchParams.set('hub', state.side);
  return url.pathname.split('/').pop() + url.search;
}
export function fleetMissionContext(
  params = new URLSearchParams(location.search),
  storage = browserStorage()
) {
  const state = loadFleet(storage),
    pending = state.pending;
  const chapter = params.get('practiceChapter') || params.get('freeplay');
  return pending && pending.id === params.get('fleet') && pending.chapter === chapter
    ? { state, pending }
    : null;
}
export function settleFleetMission(
  won,
  params = new URLSearchParams(location.search),
  storage = browserStorage(),
  casualties = []
) {
  const context = fleetMissionContext(params, storage);
  if (!context) return null;
  const { state, pending } = context;
  if (pending.side !== state.side) switchFleetSide(state, pending.side);
  state.hero = pending.hero;
  if (won) {
    if (pending.mode === 'story' && getMission(pending.chapter).storyField) {
      state.story.step++;
      advancePastCompleted(state.story, state.side);
      state.credits += 120;
    } else if (pending.mode === 'story' && !state.story.completedHeroes.includes(pending.hero)) {
      state.story.completedHeroes.push(pending.hero);
      advancePastCompleted(state.story, state.side);
      state.credits += 120;
    } else if (pending.mode === 'freeplay') state.credits += 35;
  }
  state.last = { ...pending, won, at: Date.now() };
  if (casualties.length) state.last.casualties = [...new Set(casualties)].slice(0, 12);
  state.history.push(state.last);
  state.history = state.history.slice(-32);
  state.pending = null;
  saveFleet(state, storage);
  return state.last;
}
export function fleetBonuses(
  params = new URLSearchParams(location.search),
  storage = browserStorage()
) {
  return { health: 1, damage: 1, cooldown: 1 };
}

export function recordCharacterReturn(chapter, hero, won, storage = browserStorage()) {
  const state = loadFleet(storage);
  const record = {
    id: crypto.randomUUID(),
    chapter,
    hero,
    won,
    mode: 'character',
    side: sideFor(hero),
    at: Date.now(),
  };
  switchFleetSide(state, record.side);
  state.hero = hero;
  state.last = record;
  state.history.push(record);
  state.history = state.history.slice(-32);
  saveFleet(state, storage);
  return record;
}

function fleetRetryState(params, storage) {
  const state = loadFleet(storage),
    last = state.last;
  if (
    state.pending ||
    !last ||
    last.won ||
    last.id !== params.get('fleet') ||
    !['story', 'freeplay'].includes(last.mode)
  )
    return null;
  if (last.side !== state.side) switchFleetSide(state, last.side);
  if (last.mode === 'story' && storyFor(state)[state.story.step]?.chapter !== last.chapter)
    return null;
  return state;
}
export function canRetryFleetMission(
  params = new URLSearchParams(location.search),
  storage = browserStorage()
) {
  return !!fleetRetryState(params, storage);
}
export function retryFleetMission(
  difficulty,
  params = new URLSearchParams(location.search),
  storage = browserStorage()
) {
  const state = fleetRetryState(params, storage);
  if (!state)
    throw Error(
      'This mission cannot be retried from this result. Return to your ship for the current campaign.'
    );
  const last = state.last;
  const mission = getMission(last.chapter, last.routeId);
  const url = launchFleetMission(state, mission, difficulty, last.mode);
  saveFleet(state, storage);
  return url;
}

export function changeFleetDifficulty(
  difficulty,
  params = new URLSearchParams(location.search),
  storage = browserStorage()
) {
  if (!['story', 'standard', 'master', 'nightmare'].includes(difficulty))
    throw Error('Choose a valid difficulty.');
  const context = fleetMissionContext(params, storage);
  if (!context || context.pending.mode !== 'story') return false;
  const { state, pending } = context;
  state.stories[pending.side].difficulty = difficulty;
  saveFleet(state, storage);
  return true;
}
