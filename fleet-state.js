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
export const lightHeroes = new Set(['anakin', 'obiwan', 'ahsoka', 'rex', 'plo', 'padme', 'yoda']);
export const sideFor = (hero) => (lightHeroes.has(hero) ? 'light' : 'dark');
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
    chapter: 'story-padme-1',
    year: '21 BBY',
    title: 'Words behind the war',
    text: 'Padmé investigates the supply trail without a lightsaber. These local operations connect an original fleet story around the established war.',
    next: 'Plo Koon leads the next rescue operation.',
  },
  {
    chapter: 'story-plo-1',
    year: '21 BBY',
    title: 'No one left behind',
    text: 'Plo Koon secures the rescue frequencies. The recovered signal names a command relay on Anaxes.',
    next: 'Rex prepares to cut the tactical command network.',
  },
  {
    chapter: 'story-rex-finale',
    year: '19 BBY',
    title: 'The final relay',
    text: 'Rex confronts the tactical commander controlling the route. Victory ends this original fleet operation; established deaths and later events remain unchanged.',
    next: 'The operation is complete. Return to your crew.',
  },
];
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
  deckVersion: 2,
  revision: 0,
  side: 'light',
  hero: 'yoda',
  credits: 0,
  upgrades: { health: 0, damage: 0, recovery: 0 },
  story: { step: 0, difficulty: 'story', lives: null, started: false },
  pending: null,
  last: null,
  history: [],
  chats: {},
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
    base.story.step = Math.max(0, Math.min(fleetStory.length, Math.trunc(raw.story?.step) || 0));
    base.story.difficulty = ['story', 'standard', 'master', 'nightmare'].includes(
      raw.story?.difficulty
    )
      ? raw.story.difficulty
      : 'story';
    base.story.started = !!raw.story?.started;
    base.story.lives =
      base.story.difficulty === 'story'
        ? null
        : Math.max(0, Math.min(3, Math.trunc(raw.story?.lives) || 0));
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
    if (raw.chats && typeof raw.chats === 'object' && !Array.isArray(raw.chats))
      for (const [id, messages] of Object.entries(raw.chats).slice(0, 12))
        if (Array.isArray(messages))
          base.chats[id] = messages
            .filter(
              (m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string'
            )
            .slice(-16)
            .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));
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
  if (!base.pending && !base.last && !base.story.started && base.side === 'light')
    base.hero = 'yoda';
  return base;
}
export function saveFleet(state, storage = browserStorage()) {
  let saved = null;
  try {
    saved = JSON.parse(storage.getItem(fleetKey));
  } catch {}
  if (saved?.version === 1 && (saved.revision || 0) !== state.revision)
    throw Error('The fleet changed in another tab. Reload this ship before making more changes.');
  const revision = state.revision + 1;
  storage.setItem(fleetKey, JSON.stringify({ ...state, revision }));
  state.revision = revision;
}
export function buyFleetUpgrade(state, id) {
  const item = fleetUpgrades.find((i) => i.id === id);
  if (!item || state.upgrades[id] >= 3) return false;
  const cost = item.cost * (state.upgrades[id] + 1);
  if (state.credits < cost) return false;
  state.credits -= cost;
  state.upgrades[id]++;
  return true;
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
    if (fleetStory[state.story.step]?.chapter !== chapter)
      throw Error('Follow the next fleet story chapter.');
    if (state.story.started && state.story.lives === 0)
      throw Error('This fleet campaign has ended. Start a new operation at the briefing table.');
    if (!state.story.started) {
      state.story.difficulty = difficulty;
      state.story.lives = { story: null, standard: 3, master: 2, nightmare: 1 }[difficulty] ?? null;
      state.story.started = true;
    }
    difficulty = state.story.difficulty;
  }
  state.hero = mission.hero;
  state.side = sideFor(mission.hero);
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
  storage = browserStorage()
) {
  const context = fleetMissionContext(params, storage);
  if (!context) return null;
  const { state, pending } = context;
  if (won) {
    if (pending.mode === 'story' && pending.step === state.story.step) {
      state.story.step++;
      state.credits += 120;
    } else if (pending.mode === 'freeplay') state.credits += 35;
  } else if (pending.mode === 'story' && state.story.lives !== null)
    state.story.lives = Math.max(0, state.story.lives - 1);
  state.last = { ...pending, won, at: Date.now() };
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
  const context = fleetMissionContext(params, storage),
    r = context?.state.upgrades;
  return r
    ? { health: 1 + r.health * 0.12, damage: 1 + r.damage * 0.08, cooldown: 1 - r.recovery * 0.08 }
    : { health: 1, damage: 1, cooldown: 1 };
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
  state.hero = hero;
  state.side = record.side;
  state.last = record;
  state.history.push(record);
  state.history = state.history.slice(-32);
  saveFleet(state, storage);
  return record;
}
