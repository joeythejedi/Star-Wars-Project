import { storyTerminalChallenges } from './field-challenge-content.js';
import { cloneRosterFor } from '../characters/models/frontlines-clones.js';
import {
  chapters,
  getMission,
  cleanProgress,
  canEnter,
  recordVictory,
  recordDefeat,
  getDifficulty,
} from './campaign.js';
import { loadChronicle, storeChronicle } from './save-store.js';

// Only these authored chapters use 3D. Other routes retain their original mechanics.
const deployments = {
  'grievous-geonosis': {
    planet: 'geonosis',
    mode: 'sabotage',
    label: 'Reclaim the foundry links',
    foes: cloneRosterFor('geonosis'),
    enemyFaction: 'republic',
  },
  'grievous-naboo': {
    planet: 'naboo',
    mode: 'sabotage',
    label: 'Sever the garden relays',
    foes: cloneRosterFor('naboo'),
    enemyFaction: 'republic',
  },
  'grievous-kamino': {
    planet: 'kamino',
    mode: 'sabotage',
    label: 'Disable peripheral defense stations',
    foes: cloneRosterFor('kamino'),
    enemyFaction: 'republic',
  },
  'grievous-malastare': {
    planet: 'malastare',
    mode: 'recovery',
    label: 'Recover the fuel records',
    foes: cloneRosterFor('malastare'),
    enemyFaction: 'republic',
  },
  'grievous-kashyyyk': {
    planet: 'kashyyyk',
    mode: 'sabotage',
    label: 'Cut the canopy relays',
    foes: cloneRosterFor('kashyyyk'),
    enemyFaction: 'republic',
  },
  'grievous-utapau': {
    planet: 'utapau',
    mode: 'elimination',
    count: 10,
    label: 'Clear the evacuation gantry',
    foes: cloneRosterFor('utapau'),
    enemyFaction: 'republic',
  },

  'plo-rishi': {
    planet: 'rodia',
    mode: 'sabotage',
    label: 'Open the rescue frequencies',
    foes: ['assassin', 'droid', 'commander'],
    deadline: 180,
  },
  'plo-ilum': {
    planet: 'ilum',
    mode: 'sabotage',
    label: 'Disable intruder scanners',
    foes: ['security', 'probe'],
    deadline: 180,
  },
  'plo-felucia': {
    planet: 'felucia',
    mode: 'defence',
    duration: 50,
    label: 'Protect the medical evacuation beacon',
    foes: ['repair', 'heavy', 'crab'],
  },
  'plo-anaxes': {
    planet: 'anaxes',
    mode: 'defence',
    duration: 50,
    label: 'Hold the recovery loading line',
    foes: ['repair', 'commander', 'heavy'],
  },
  'plo-kamino': {
    planet: 'kamino',
    mode: 'recovery',
    label: 'Recover isolated transfer records',
    foes: ['assassin', 'sniper-droideka', 'droid'],
  },
  'obiwan-mustafar': {
    planet: 'mustafar',
    mode: 'elimination',
    count: 1,
    label: 'Win the duel phase',
    foes: ['fallen-anakin'],
  },
  geonosis: {
    planet: 'geonosis',
    mode: 'elimination',
    count: 8,
    label: 'Clear the gunship approach',
    foes: ['droid', 'geonosian', 'commander', 'heavy'],
  },
  christophsis: {
    planet: 'christophsis',
    mode: 'sabotage',
    label: 'Disable shield feeds',
    foes: ['droideka', 'repair', 'sniper-droideka', 'droid'],
    deadline: 150,
  },
  teth: {
    planet: 'teth',
    mode: 'defence',
    duration: 45,
    label: 'Hold the monastery extraction beacon',
    foes: ['droid', 'rocket', 'stap', 'commander'],
  },
  'anakin-felucia': {
    planet: 'felucia',
    mode: 'defence',
    duration: 50,
    label: 'Keep the relief beacon transmitting',
    foes: ['heavy', 'crab', 'repair', 'commando'],
  },
  umbara: {
    planet: 'umbara',
    mode: 'capture',
    label: 'Capture the ridge relays',
    foes: ['umbaran'],
    seconds: 6,
  },
  'obiwan-geonosis': {
    planet: 'geonosis',
    mode: 'defence',
    duration: 45,
    label: 'Protect the damaged extraction beacon',
    foes: ['geonosian', 'commander', 'heavy', 'rocket'],
  },
  'obiwan-mandalore': {
    planet: 'mandalore',
    mode: 'sabotage',
    label: 'Open the Sundari escape passage',
    foes: ['mandalorian'],
    deadline: 160,
  },
  'ahsoka-ilum': {
    planet: 'ilum',
    mode: 'sabotage',
    label: 'Disable the intruder scanners',
    foes: ['security', 'probe'],
    deadline: 150,
  },
  'ahsoka-sundari': {
    planet: 'mandalore',
    mode: 'defence',
    duration: 50,
    label: 'Hold the civilian evacuation gate',
    foes: ['mandalorian'],
    routes: ['defend'],
  },
  dathomir: {
    planet: 'dathomir',
    mode: 'elimination',
    count: 7,
    label: 'Clear the probe cordon',
    foes: ['probe', 'droid'],
  },
  'dathomir-fall': {
    planet: 'dathomir',
    mode: 'defence',
    duration: 50,
    label: 'Hold the loyalist withdrawal route',
    foes: ['heavy', 'commando', 'droid'],
  },
  'ventress-dathomir': {
    planet: 'dathomir',
    mode: 'defence',
    duration: 45,
    label: 'Keep the refuge beacon alive',
    foes: ['droid', 'repair', 'crab', 'spider'],
  },
  'dooku-serenno': {
    planet: 'serenno',
    mode: 'sabotage',
    label: 'Isolate compromised archive nodes',
    enemyFaction: 'republic',
    foes: cloneRosterFor('serenno'),
    deadline: 140,
  },
  'plagueis-vault': {
    planet: 'muunilinst',
    mode: 'recovery',
    label: 'Recover the hidden accounts',
    foes: ['security', 'probe'],
    routes: ['reclaim'],
  },
  'plagueis-geonosis': {
    planet: 'geonosis',
    mode: 'sabotage',
    label: 'Destroy the covert foundry controls',
    foes: ['security', 'heavy'],
    routes: ['sabotage'],
    deadline: 150,
  },
  'padme-cato': {
    planet: 'cato-neimoidia',
    mode: 'recovery',
    label: 'Recover Clovis’s transaction records',
    foes: ['security'],
    routes: ['blaster'],
  },
  'rex-christophsis': {
    planet: 'christophsis',
    mode: 'elimination',
    count: 10,
    label: 'Clear the 501st supply corridor',
    foes: ['droid', 'repair', 'sniper-droideka', 'heavy'],
  },
  'rex-umbara': {
    planet: 'umbara',
    mode: 'capture',
    label: 'Secure squad identification relays',
    foes: ['umbaran'],
    seconds: 6,
  },
  'rex-anaxes': {
    planet: 'anaxes',
    mode: 'elimination',
    count: 12,
    label: 'Clear Echo’s recovery corridor',
    foes: ['heavy', 'repair', 'commander', 'droideka'],
  },
};
export function campaignDeployment(chapter) {
  const config = chapter.deployment
    ? {
        ...chapter.deployment,
        foes:
          chapter.deployment.foes ||
          (chapter.deployment.enemyFaction === 'republic'
            ? cloneRosterFor(chapter.deployment.planet)
            : chapter.hero === 'ventress' && chapter.deployment.planet === 'dathomir'
              ? ['droid', 'repair', 'crab']
              : ['droid', 'heavy', 'commando']),
      }
    : deployments[chapter.id];
  if (!config || (config.routes && !config.routes.includes(chapter.routeId))) return null;
  return {
    ...config,
    challenge: storyTerminalChallenges[chapter.id] ?? config.challenge,
    title: chapter.title,
    verb: config.label,
    seconds: config.seconds || 2.5,
    waves: config.waves ?? 3,
    deadline: config.deadline || 0,
    chapterId: chapter.id,
    hero: chapter.hero,
  };
}
export function chapterPresentation(chapter) {
  return campaignDeployment(chapter)
    ? '3D STORY MISSION'
    : chapter.mode === 'flight'
      ? 'STARFIGHTER'
      : chapter.mode === 'minigame' || chapter.mode === 'special' || chapter.mode === 'decrypt'
        ? 'SPECIALIST MISSION'
        : '2D STORY MISSION';
}
export function campaignURL(chapter) {
  const config = campaignDeployment(chapter);
  return config
    ? `geonosis.html?${new URLSearchParams({ chapter: chapter.id, route: chapter.routeId, hero: chapter.hero, planet: config.planet })}`
    : null;
}
export function freeplayURL(
  chapter,
  difficulty = 'story',
  seed = Math.floor(Math.random() * 2147483646) + 1
) {
  const config = campaignDeployment(chapter);
  if (['flight', 'frontline'].includes(config?.field?.kind))
    return `story-deployment.html?${new URLSearchParams({ practiceChapter: chapter.id, difficulty, seed })}`;
  return config
    ? `geonosis.html?${new URLSearchParams({
        practiceChapter: chapter.id,
        difficulty,
        seed,
        route: chapter.routeId,
        hero: chapter.hero,
        planet: config.planet,
      })}`
    : `classic.html?${new URLSearchParams({ freeplay: chapter.id, difficulty, seed, route: chapter.routeId })}`;
}
const params = new URLSearchParams(location.search),
  requested = params.get('chapter') || params.get('practiceChapter');
export const isFreeplayRequest = !params.has('chapter') && params.has('practiceChapter');
export const storyChapter =
  requested && chapters.some((c) => c.id === requested)
    ? getMission(requested, params.get('route'))
    : null;
export const storyDeployment = storyChapter ? campaignDeployment(storyChapter) : null;
export const isStoryRequest = params.has('chapter');
const leaseKey = 'outer-rim-3d-story-lease';
let lease = null;
export function loadStory() {
  const stored = loadChronicle(localStorage).value;
  let progress = cleanProgress(stored),
    interrupted = false;
  if (stored && !stored.campaignId) storeChronicle(localStorage, progress);
  if (isStoryRequest && progress.pendingRun) {
    progress = recordDefeat(progress, {
      ...progress.pendingRun,
      status: 'lost',
      failureReason: 'withdrawal',
    });
    storeChronicle(localStorage, progress);
    localStorage.removeItem(leaseKey);
    interrupted = true;
  }
  return {
    progress,
    interrupted,
    available: !!storyDeployment && canEnter(progress, storyChapter.id),
  };
}
export function beginStory() {
  const progress = cleanProgress(loadChronicle(localStorage).value);
  if (!storyDeployment || !canEnter(progress, storyChapter.id) || progress.pendingRun)
    throw new Error(
      'This chapter is cleared, locked, or another deployment is active. Return to the story campaign.'
    );
  lease = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const next = {
    ...progress,
    hero: storyChapter.hero,
    pendingRun: { heroId: storyChapter.hero, chapterId: storyChapter.id },
  };
  try {
    localStorage.setItem(leaseKey, lease);
    storeChronicle(localStorage, next);
  } catch (error) {
    lease = null;
    try {
      storeChronicle(localStorage, progress);
      localStorage.removeItem(leaseKey);
    } catch {}
    throw new Error(
      'The campaign save could not be written. Return to the campaign and export a backup before deploying.'
    );
  }
  return {
    difficulty: getDifficulty(progress.difficulty),
    level: progress.levels[storyChapter.hero] || 0,
  };
}
export function finishStory(won, stats, reason) {
  const progress = cleanProgress(loadChronicle(localStorage).value);
  if (
    !lease ||
    localStorage.getItem(leaseKey) !== lease ||
    progress.pendingRun?.chapterId !== storyChapter.id ||
    progress.pendingRun?.heroId !== storyChapter.hero
  )
    throw new Error(
      'The campaign changed in another tab. This result was not applied; return to your current chronicle.'
    );
  const battle = {
    ...stats,
    heroId: storyChapter.hero,
    chapterId: storyChapter.id,
    routeId: storyChapter.routeId,
    difficultyId: progress.difficulty,
    status: won ? 'won' : 'lost',
    failureReason: reason || 'vitality',
    maxHp: stats.maxHp || 100,
  };
  const next = won ? recordVictory(progress, battle) : recordDefeat(progress, battle);
  storeChronicle(localStorage, next);
  localStorage.removeItem(leaseKey);
  lease = null;
  return {
    progress: next,
    canRetry: canEnter(next, storyChapter.id),
    narrative: won
      ? [storyChapter.routeOutcome, storyChapter.victory].filter(Boolean).join(' ')
      : 'This attempt is recorded. Completed chapters and permanent story consequences remain. Retry or change difficulty whenever you like.',
  };
}

export function changeStoryDifficulty(difficulty) {
  const progress = cleanProgress(loadChronicle(localStorage).value);
  if (
    !lease ||
    localStorage.getItem(leaseKey) !== lease ||
    progress.pendingRun?.chapterId !== storyChapter?.id
  )
    throw Error('This story deployment is no longer active.');
  storeChronicle(localStorage, cleanProgress({ ...progress, difficulty }));
}
