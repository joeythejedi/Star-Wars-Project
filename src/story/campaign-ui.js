import {
  readCombatSoundSettings,
  saveCombatSoundSettings,
  observeCombatSoundSettings,
} from '../audio/combat-sound-settings.js';
import { shipReturnURL } from '../ui/ship-return.js';
import { createVoiceAudio } from '../audio/voice-audio.js';
import { createVoiceObserver } from '../audio/voice-observer.js';
import { assertPlayerSession } from './player-saves.js';
import { keepGameHostAwake } from '../game/game-host.js';
keepGameHostAwake();
import {
  fleetBonuses,
  canRetryFleetMission,
  retryFleetMission,
  sideFor,
  settleFleetMission,
  recordCharacterReturn,
  fleetMissionContext,
} from './fleet-state.js';
import { playLegacyDeparture } from '../legacy/legacy-mission-cinema.js';
import { campaignURL, freeplayURL, chapterPresentation } from './frontlines-campaign.js';
import { campaignShell } from './campaign-shell.js';
import { renderEnemyReferences } from '../ui/enemy-reference.js';
import { fieldReport, applyFieldReport, nextFieldReport } from './campaign-memory.js';
import { signatureFor } from '../legacy/characters/hero-abilities.js';
import { hasUnlimitedLives, difficultyLifeLabel, campaignLifeLabel } from './campaign.js';
import {
  missionThumb,
  heroThumb,
  opponentDossier,
  setDialogArt,
  bossGallery,
  epiloguePortraits,
} from '../ui/image-ui.js';
import { locationFor } from '../ui/location-art.js';
import { portraitFor } from '../ui/portraits.js';
import { checkpointStage, restoreFieldCheckpoint, showcaseStatus } from '../legacy/showcase.js';
import { heroStatus, heroSpecialCost } from '../legacy/characters/hero-combat.js';
import { installChronicleTools } from './chronicle-tools.js';
import { fieldStatus, resolveConversation } from '../legacy/world/living-world.js';
import {
  createSpecial,
  stepSpecial,
  specialObjective,
  specialControls,
} from './special-operations.js';
import { renderStrategy } from './strategy-ui.js';
import { applyDeployment, consumeEquipment, deploymentDeadline } from './strategy.js';
import { loadChronicle, storeChronicle } from './save-store.js';
import { enemyGuide, reportText, battleReport } from '../ui/field-guide.js';
import {
  bindingNames,
  normalizeKey,
  defaultBindings,
  cleanBindings,
  bindingOptions,
  keyLabel,
} from '../input/bindings.js';
import { drills, createTraining, stepTraining } from '../modes/training/training.js';
import { techniques, techniqueFor } from '../combat/techniques.js';
import { CombatAudio } from '../audio/combat-audio.js';
import { operations, operationMission, operationStages } from './operations-content.js';
import { stageCheckpoint, chooseOperation, supportFromOperations } from './operation-progress.js';
import { commendations, missionChallenges } from './commendations.js';
import {
  createMinigame,
  stepMinigame,
  minigameObjective,
  gameControls,
} from '../legacy/minigames.js';
import { disciplines, getDiscipline, missionComms, deploymentIntel } from './mastery.js';
import {
  heroes,
  chapters,
  heroChapters,
  trainingCost,
  cleanProgress,
  canEnter,
  recordVictory,
  recordDefeat,
  trainHero,
  storyConsequences,
  getMission,
  isStoryComplete,
  difficulties,
  getDifficulty,
  missionDeadline,
} from './campaign.js';
import { createArena, objectiveText, stepArena } from '../legacy/arena.js';
import { createFlight, stepFlight, flightObjective } from '../legacy/flight.js';
import { ArenaView } from '../legacy/arena-view.js';
const $ = (id) => document.getElementById(id),
  key = 'outer-rim-campaign-v2';
let operationContext = null,
  practiceRequest = null,
  retryRequest = null,
  newCampaignWasPaused = null;
let progress = cleanProgress(null),
  persistence = true,
  view = null,
  selectedChapter,
  selectedRouteId;
const voices = createVoiceAudio({ onSettings: () => view?.setPaused(true) });
const voiceObserver = createVoiceObserver(voices);
let voiceTime = performance.now();
function voiceFrame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - voiceTime) / 1000));
  voiceTime = now;
  voices.update(dt, {
    active: !!view && !view.paused && !document.hidden,
    mood:
      view?.introRemaining > 0 || view?.state.kind === 'flight'
        ? 'cinematic'
        : view?.state.enemies?.some((e) => !e.dead)
          ? 'combat'
          : 'explore',
    flight: view?.introRemaining > 0 || view?.state.kind === 'flight' ? 0.6 : 0,
    interacting:
      !!view?.keys?.has('f') &&
      !!view?.state.relays?.some(
        (r) => Math.hypot(r.x - view.state.x, r.y - view.state.y) < 100 && r.progress < 1
      ),
    chatter: view?.state.status === 'active',
    quiet: view?.keys?.has('f'),
  });
  requestAnimationFrame(voiceFrame);
}
requestAnimationFrame(voiceFrame);
addEventListener('keydown', (event) => {
  if (
    normalizeKey(event.key.toLowerCase(), preferences.bindings) !== 'e' ||
    !view ||
    view.paused ||
    view.state.status !== 'active' ||
    view.keys.has('f')
  )
    return;
  const s = view.state;
  const cost = heroSpecialCost(s, getDiscipline(s.heroId, s.disciplineId) || {});
  if (s.force < cost) voices.emit('energy');
});
addEventListener('pagehide', () => voices.dispose(), { once: true });
const freeplayParams = new URLSearchParams(location.search);
const hubSide = ['light', 'dark'].includes(freeplayParams.get('hub'))
  ? freeplayParams.get('hub')
  : null;
const shipBonuses = fleetBonuses();
const freeplayChapter = chapters.find((c) => c.id === freeplayParams.get('freeplay'));
const freeplayMode = !!freeplayChapter;
// Freeplay uses a disposable in-memory chronicle, including multi-stage operations.
const freeplayPath = freeplayChapter ? heroChapters(freeplayChapter.hero) : [];
const loadedChronicle = freeplayMode
  ? {
      value: {
        hero: freeplayChapter.hero,
        difficulty: getDifficulty(freeplayParams.get('difficulty') || 'story').id,
        completed: freeplayPath.slice(0, freeplayPath.indexOf(freeplayChapter)).map((c) => c.id),
      },
    }
  : loadChronicle(localStorage);
progress = cleanProgress(loadedChronicle.value);
let interrupted = false;
if (progress.pendingRun) {
  progress = recordDefeat(progress, {
    ...progress.pendingRun,
    status: 'lost',
    failureReason: 'withdrawal',
  });
  interrupted = true;
  try {
    storeChronicle(localStorage, progress);
  } catch {
    persistence = false;
  }
}
const root = $('campaign-view');
let preferences = {
  effects: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  comms: true,
  sound: false,
  contrast: false,
  volume: 0.6,
  shake: 1,
  music: false,
  assistSpeed: 1,
  toggleGuard: false,
  aimAssist: false,
  bindings: { ...defaultBindings },
};
try {
  const p = JSON.parse(localStorage.getItem('outer-rim-preferences-v1'));
  if (p && typeof p === 'object')
    for (const key of ['effects', 'comms', 'sound', 'contrast', 'music'])
      if (typeof p[key] === 'boolean') preferences[key] = p[key];
} catch {}
try {
  const p = JSON.parse(localStorage.getItem('outer-rim-preferences-v1'));
  if (p) {
    if (Number.isFinite(p.volume)) preferences.volume = Math.max(0, Math.min(1, p.volume));
    if (Number.isFinite(p.shake)) preferences.shake = Math.max(0, Math.min(1, p.shake));
    preferences.bindings = cleanBindings(p.bindings);
    if ([0.6, 0.8, 1].includes(p.assistSpeed)) preferences.assistSpeed = p.assistSpeed;
    preferences.toggleGuard = p.toggleGuard === true;
    preferences.aimAssist = p.aimAssist === true;
  }
} catch {}
function savePreferences() {
  try {
    localStorage.setItem('outer-rim-preferences-v1', JSON.stringify(preferences));
  } catch {}
}
const nextChapter = () => {
  const path = heroChapters(progress.hero);
  return (
    path.find((c) => !c.optional && canEnter(progress, c.id)) ||
    path.find((c) => canEnter(progress, c.id))
  );
};
selectedChapter = freeplayChapter || nextChapter();
if (freeplayMode)
  selectedRouteId = getMission(freeplayChapter.id, freeplayParams.get('route')).routeId;
root.innerHTML = campaignShell();
if (!freeplayMode) {
  const intro = document.createElement('section');
  intro.className = 'linear-story-intro';
  intro.innerHTML =
    '<p class="eyebrow">STORY MODE / YOUR NEXT CHAPTER</p><h1>Continue your story.</h1><p id="story-summary"></p><a href="index.html?mode=story">Choose character / new story</a><button id="toggle-campaign-tools" class="text-button" aria-expanded="false">Campaign tools &amp; chapter archive</button>';
  $('campaign-lobby').prepend(intro);
  $('toggle-campaign-tools').onclick = (event) => {
    const open = document.body.classList.toggle('campaign-tools-open');
    event.currentTarget.setAttribute('aria-expanded', String(open));
  };
}

// Global reset remains visible from the Journal and Holocron tabs too.
document.body.append($('new-campaign-dialog'));
let soundOn = preferences.sound;
let commsState = { seen: new Set(), queue: [], current: null, until: 0 };
const setText = (id, value) => {
  const element = $(id),
    text = String(value);
  if (element.textContent !== text) element.textContent = text;
};
function updateComms(state, mission) {
  for (const line of missionComms(state, mission))
    if (!commsState.seen.has(line.id)) {
      commsState.seen.add(line.id);
      commsState.queue.push(line);
    }
  commsState.queue.sort((a, b) => b.priority - a.priority);
  if (
    !commsState.current ||
    state.time >= commsState.until ||
    (commsState.queue[0]?.priority || 0) > commsState.current.priority
  ) {
    const next = commsState.queue.shift();
    if (next) {
      commsState.current = next;
      commsState.until = state.time + 4.5;
      setText('comms-line', next.text);
    }
  }
  $('mission-comms').hidden =
    !preferences.comms ||
    !commsState.current ||
    state.time >= commsState.until ||
    !!view?.paused ||
    mission.mode === 'duel';
}
const combatAudio = new CombatAudio();
addEventListener('pagehide', () => combatAudio.dispose(), { once: true });
const syncCombatSound = () => {
  const settings = readCombatSoundSettings();
  soundOn = preferences.sound = settings.enabled;
  combatAudio.volume = preferences.volume = settings.volume;
  if ($('sound-toggle')) {
    $('sound-toggle').textContent = `Combat FX: ${soundOn ? 'on' : 'off'}`;
    $('sound-toggle').setAttribute('aria-pressed', String(soundOn));
  }
  if ($('volume-preference')) $('volume-preference').value = settings.volume;
};
syncCombatSound();
const stopCombatSoundSettings = observeCombatSoundSettings(syncCombatSound);
addEventListener('pagehide', stopCombatSoundSettings, { once: true });
document.body.classList.toggle('high-contrast', preferences.contrast);
function sound(type) {
  if (soundOn) combatAudio.play(type);
}
function save() {
  if (freeplayMode) {
    progress.resolve = getDifficulty(progress.difficulty).lives || 1;
    $('save-status').textContent =
      'Freeplay · campaign save unchanged. Choose any mission from the Freeplay library.';
    return;
  }
  document.dispatchEvent(new CustomEvent('outer-rim-progress', { detail: progress }));
  try {
    storeChronicle(localStorage, progress);
    persistence = true;
  } catch {
    persistence = false;
  }
  $('save-status').textContent = persistence
    ? hasUnlimitedLives(progress.difficulty)
      ? 'Story saved. Failed or abandoned missions keep completed progress.'
      : 'Story saved. Completed progress is kept after interrupted attempts.'
    : 'Browser storage unavailable. Export your save before closing this page.';
}
function renderLobby() {
  if (!freeplayMode) {
    document.body.classList.add('linear-story');
    const summary = $('story-summary');
    if (summary) {
      const hero = heroes.find((h) => h.id === progress.hero);
      summary.textContent = `${hero.name} · ${getDifficulty(progress.difficulty).name} · ${heroChapters(hero.id).filter((c) => !c.optional && progress.completed.includes(c.id)).length} main chapters completed`;
    }
  }
  const difficulty = getDifficulty(progress.difficulty);
  const hero = heroes.find((h) => h.id === progress.hero),
    level = progress.levels[hero.id],
    path = heroChapters(hero.id);
  if (
    !selectedChapter ||
    selectedChapter.hero !== hero.id ||
    (!freeplayMode && !canEnter(progress, selectedChapter.id))
  )
    selectedChapter = nextChapter();
  root.style.setProperty('--hero-color', hero.color);
  root.dataset.difficulty = difficulty.id;
  $('campaign-progress').textContent = freeplayMode
    ? 'FREEPLAY / CAMPAIGN UNCHANGED'
    : `${path.filter((c) => !c.optional && progress.completed.includes(c.id)).length} / ${path.filter((c) => !c.optional).length} MAIN STORY CHAPTERS CLEARED`;
  $('resolve-display').textContent = 'STORY PROGRESS SAVED';
  $('resolve-display').classList.remove('critical');
  $('difficulty-select').value = difficulty.id;
  const rulesLocked = false;
  $('difficulty-select').disabled = rulesLocked;
  $('difficulty-description').textContent = difficulty.description;
  $('difficulty-options').innerHTML = difficulties
    .map(
      (d) =>
        `<button data-difficulty="${d.id}" aria-pressed="${difficulty.id === d.id}" ${rulesLocked ? 'disabled' : ''}><strong>${d.name}</strong><span>${difficultyLifeLabel(d.id)} · ${Math.round(d.incoming * 100)}% incoming damage</span><small>${d.responseWindow}s responses · ${Math.round(d.containmentWidth * 200)}% containment band</small></button>`
    )
    .join('');
  $('difficulty-options')
    .querySelectorAll('button')
    .forEach(
      (button) =>
        (button.onclick = () => {
          if (rulesLocked) return;
          progress = cleanProgress({ ...progress, difficulty: button.dataset.difficulty });
          save();
          renderLobby();
        })
    );

  $('difficulty-lock-note').textContent =
    'Change difficulty whenever you like. Completed chapters stay saved.';
  const cleared = path.filter((c) => progress.completed.includes(c.id)).length;
  $('start-guide').querySelector('h2').textContent = progress.completed.length
    ? 'Continue your campaign.'
    : 'Your first mission starts here.';
  $('review-next-mission').disabled = !selectedChapter;
  $('review-next-mission').textContent = selectedChapter
    ? 'Review ' + selectedChapter.title + ' →'
    : 'Choose another character';
  $('chapter-tally').textContent =
    `${cleared} / ${path.length} · ${Math.round((cleared / path.length) * 100)}% complete`;
  $('hero-roster').innerHTML = heroes
    .map(
      (h) =>
        `<button class="hero-card ${h.id === hero.id ? 'selected' : ''}" title="${h.name} · ${h.faction}" data-hero="${h.id}" aria-pressed="${h.id === hero.id}" style="--card-color:${h.color}"><img src="${portraitFor(h.id)}" alt=""><span class="hero-card-copy"><small>${h.title}</small><strong>${h.name}</strong><span>${h.faction}</span><span class="hero-rank">${progress.levels[h.id] ? `RANK ${['', 'I', 'II', 'III'][progress.levels[h.id]]}` : 'UNTRAINED'} <b>${h.id === hero.id ? 'SELECTED' : 'SELECT'}</b></span></span></button>`
    )
    .join('');
  $('hero-roster')
    .querySelectorAll('button')
    .forEach(
      (button) =>
        (button.onclick = () => {
          progress.hero = button.dataset.hero;
          selectedRouteId = undefined;
          selectedChapter = nextChapter();
          save();
          renderLobby();
          $('hero-roster')
            .querySelector(`[data-hero="${progress.hero}"]`)
            .focus({ preventScroll: true });
        })
    );
  const choices = disciplines[hero.id] || [];
  $('discipline-picker').innerHTML =
    '<p class="eyebrow">GROUND DISCIPLINE / ' +
    (level >= 1 ? 'CHOOSE YOUR STYLE' : 'UNLOCKS AT RANK I') +
    '</p>' +
    choices
      .map(
        (choice) =>
          `<button data-discipline="${choice.id}" aria-pressed="${progress.disciplines[hero.id] === choice.id}" ${level < 1 || !progress.resolve ? 'disabled' : ''}><strong>${choice.name}</strong><span>${choice.description}</span></button>`
      )
      .join('');
  $('discipline-picker')
    .querySelectorAll('button')
    .forEach(
      (button) =>
        (button.onclick = () => {
          if (level < 1 || !progress.resolve) return;
          progress = {
            ...progress,
            disciplines: { ...progress.disciplines, [hero.id]: button.dataset.discipline },
          };
          save();
          renderLobby();
          $('discipline-picker')
            .querySelector(`[data-discipline="${button.dataset.discipline}"]`)
            .focus({ preventScroll: true });
        })
    );
  $('technique-picker').innerHTML =
    '<p class="eyebrow">ADVANCED TECHNIQUE / RANK II</p>' +
    Object.entries(techniques)
      .filter(([id, t]) => t.heroes.includes(hero.id))
      .map(
        ([id, t]) =>
          `<button data-technique="${id}" aria-pressed="${progress.techniques[hero.id] === id}" ${level < 2 || !progress.resolve ? 'disabled' : ''}><strong>${t.name}</strong><span>${t.description}</span></button>`
      )
      .join('');
  $('technique-picker')
    .querySelectorAll('button')
    .forEach(
      (b) =>
        (b.onclick = () => {
          progress.techniques[hero.id] = b.dataset.technique;
          save();
          renderLobby();
        })
    );
  $('resume-adventures').innerHTML = Object.entries(progress.operations)
    .filter(([id, r]) => !r.finished && canEnter(progress, id))
    .map(
      ([id, r]) =>
        `<button class="secondary" data-resume="${id}">${heroThumb(getMission(id).hero, 'resume-image')}Resume ${getMission(id).title} · Stage ${r.stage + 1}</button>`
    )
    .join('');
  $('resume-adventures')
    .querySelectorAll('button')
    .forEach(
      (b) =>
        (b.onclick = () => {
          selectedChapter = chapters.find((c) => c.id === b.dataset.resume);
          progress.hero = selectedChapter.hero;
          save();
          renderLobby();
          startBattle();
        })
    );
  $('training-title').textContent = `${hero.name} · Rank ${['0', 'I', 'II', 'III'][level]}`;
  $('training-copy').textContent = hero.lore;
  $('training-points').textContent = progress.points;
  $('train-hero').textContent = level >= 3 ? 'Fully trained' : `Train · ${trainingCost(level)} AP`;
  $('train-hero').disabled =
    progress.resolve === 0 || level >= 3 || progress.points < trainingCost(level);
  $('chapter-track').innerHTML = path
    .map((chapter, index) => {
      const done = progress.completed.includes(chapter.id),
        available = canEnter(progress, chapter.id);
      return `<button class="chapter-node ${chapter === selectedChapter ? 'selected' : ''} ${done ? 'cleared' : ''}" ${available ? '' : 'disabled'} data-chapter="${chapter.id}" aria-label="${index + 1}. ${chapter.location}: ${chapter.title}, ${done ? 'completed, permanently cleared' : available ? 'available' : 'locked'}">${missionThumb(chapter, 'chapter-image')}<span class="chapter-number">${done ? '✓' : String(index + 1).padStart(2, '0')}</span><strong class="chapter-title">${chapter.title}</strong><small>${chapter.location} · ${chapterPresentation(getMission(chapter.id))} · ${chapter.optional ? 'OPTIONAL' : 'MAIN STORY'}</small><b>${done ? 'CLEARED' : progress.operations?.[chapter.id]?.failed ? 'FAILED' : chapter === selectedChapter ? 'SELECTED' : available ? 'PLAYABLE' : 'FINISH EARLIER STORY'}</b></button>`;
    })
    .join('');
  applyChapterFilter();
  $('chapter-track')
    .querySelectorAll('button:not(:disabled)')
    .forEach(
      (button) =>
        (button.onclick = () => {
          selectedChapter = chapters.find((c) => c.id === button.dataset.chapter);
          selectedRouteId = undefined;
          renderLobby();
        })
    );
  if (selectedChapter) {
    const chapter = getMission(selectedChapter.id, selectedRouteId);
    selectedRouteId = chapter.routeId;
    $('chapter-briefing').innerHTML =
      `<div class="briefing-landscape ${chapter.backdrop}${locationFor(chapter) ? ' has-location-photo' : ''}" ${locationFor(chapter) ? `style="--location-image:url('${new URL(locationFor(chapter).file, document.baseURI).href}')"` : ''} aria-hidden="true"><span>ACT ${chapter.act}</span><div class="briefing-moon"></div><div class="briefing-terrain"></div><div class="briefing-caption"><small>THEATER OF OPERATIONS</small><strong>${chapter.location}</strong><span>${hero.name} / ACT ${chapter.act}</span></div></div><div class="briefing-copy"><p class="eyebrow">${chapter.location} / ${chapterPresentation(chapter)}</p><h2>${chapter.title}</h2><p class="chapter-era">${chapter.era}</p>${opponentDossier(chapter)}${fieldReport(progress, chapter) ? `<details class="field-report"><summary>Previous field report</summary><p>${fieldReport(progress, chapter).text}</p></details>` : ''}<p>${chapter.briefing}</p>${chapter.source ? `<button class="episode-source" id="episode-context">${chapter.source} <span>Read context →</span></button>` : ''}${chapter.routes ? `<div class="approach-picker"><p class="eyebrow">YOUR APPROACH CHANGES THE GAMEPLAY</p>${chapter.routes.map((route) => `<button class="approach-option ${route.id === chapter.routeId ? 'selected' : ''}" data-route="${route.id}" aria-pressed="${route.id === chapter.routeId}">${heroThumb(hero.id, 'route-image')}<strong>${route.name}</strong><small>${chapterPresentation(getMission(chapter.id, route.id))}</small><span>${route.description}</span></button>`).join('')}</div>` : ''}${chapter.mode === 'operation' ? operationBriefing(chapter) : ''}<div class="deployment-intel"><p class="eyebrow">FIELD INTELLIGENCE</p><p><strong>TACTICS</strong>${chapter.mode === 'special' ? specialControls[chapter.game] : deploymentIntel(hero, chapter).equipment}</p><p><strong>ORDERS</strong>${chapter.mode === 'special' ? chapter.objective : deploymentIntel(hero, chapter).orders}</p></div><details class="field-challenges"><summary>OPTIONAL COMMENDATIONS · ${missionChallenges(chapter).length} challenges</summary><p>Cosmetic mission distinctions. Earned once, preserved in the War Journal.</p>${missionChallenges(
        chapter
      )
        .map(
          (id) =>
            `<div><strong>◇ ${commendations[id].name}</strong><span>${commendations[id].description}</span></div>`
        )
        .join(
          ''
        )}</details>${chapter.turretPoints?.length ? '<p class="turret-briefing">HEAVY TURRET AVAILABLE · Tap F nearby to mount. Aim and fire; release fire to cool. Q dismounts. You cannot move, guard, or use abilities while mounted.</p>' : ''}<div class="mission-objective"><small>YOUR OBJECTIVE</small><strong>${chapter.objective}</strong></div><div class="briefing-facts"><span>OPPOSITION<strong>${chapter.enemy}</strong></span><span>FIRST VICTORY<strong>+${chapter.reward} ability points</strong></span></div><button class="primary" id="enter-battle">Prepare mission →</button><p class="champion-ready">${hero.name} · ${chapter.mode === 'special' ? { fleet: 230, holotactics: 9 }[chapter.game] || 100 : chapter.mode === 'minigame' ? 100 : chapter.mode === 'flight' ? 180 + level * 25 : (getDiscipline(hero.id, progress.disciplines[hero.id])?.healthBonus || 0) + Math.round((hero.health * 1.6 + level * 20) * (chapter.vitalityScale || 1))} vitality · ${chapter.mode === 'operation' ? 'Per-stage deadlines · saved checkpoints' : missionDeadline(chapter, progress.difficulty) + 's deadline'} · ${['special', 'minigame'].includes(chapter.mode) ? 'Special operation controls' : chapter.mode === 'flight' ? 'Starfighter equipped' : hero.id === 'rex' ? 'Dual DC-17 pistols + squad support' : hero.id === 'padme' ? 'Blaster + gadgets' : hero.id === 'plagueis' ? 'Dark-side sorcery' : chapter.forceOnly ? 'Force-only escape' : chapter.doubleBlade ? 'Double-bladed saber equipped' : 'Lightsaber equipped'}</p></div>`;
    $('enter-battle').onclick = startBattle;
    if ($('episode-context'))
      $('episode-context').onclick = () => {
        setDialogArt($('episode-dialog'), getMission(selectedChapter.id, selectedRouteId));
        $('episode-title').textContent = selectedChapter.source;
        $('episode-copy').textContent = selectedChapter.context;
        $('episode-dialog').showModal();
      };
    $('chapter-briefing')
      .querySelectorAll('[data-route]')
      .forEach(
        (button) =>
          (button.onclick = () => {
            selectedRouteId = button.dataset.route;
            renderLobby();
            $('chapter-briefing')
              .querySelector(`[data-route="${selectedRouteId}"]`)
              .focus({ preventScroll: true });
          })
      );
  } else
    $('chapter-briefing').innerHTML =
      progress.resolve === 0
        ? '<div class="path-complete"><p class="eyebrow">DEPLOYMENT LOCKED</p><h2>This campaign is over.</h2><p>Your chronicle remains in the War Journal. Start a separate new chronicle to play again.</p></div>'
        : `<div class="path-complete"><p class="eyebrow">PATH COMPLETE</p><h2>${hero.name}’s chronicle is sealed.</h2><p>No mission repeats. Choose the other character to follow the remaining path${progress.completed.length === chapters.length ? ', or read the final chronicle below' : ''}.</p></div>`;
  renderStrategy(
    $('strategy-hub'),
    progress,
    selectedChapter ? getMission(selectedChapter.id, selectedRouteId) : null,
    chapters,
    () => {
      save();
      renderLobby();
    }
  );
  const facts = storyConsequences(progress).filter(
    (fact) => (fact.universe || 'canon') === hero.universe
  );
  $('consequence-list').replaceChildren();
  if (!facts.length) {
    const p = document.createElement('p');
    p.textContent =
      'Your record is still unwritten. Major events and permanent losses will appear here as the story unfolds.';
    $('consequence-list').append(p);
  }
  for (const fact of facts) {
    const article = document.createElement('article');
    article.innerHTML = '<div><strong></strong><span></span></div><p></p>';
    article.querySelector('strong').textContent = fact.name;
    article.querySelector('span').textContent = fact.status;
    article.querySelector('p').textContent = fact.detail;
    $('consequence-list').append(article);
  }
  $('epilogue-panel').hidden =
    !isStoryComplete(progress) ||
    progress.epilogue ||
    progress.resolve === 0 ||
    hero.universe !== 'canon';
  document.dispatchEvent(new CustomEvent('outer-rim-progress', { detail: progress }));
}
document.querySelectorAll('[data-start-step]').forEach(
  (button) =>
    (button.onclick = () => {
      const target = $(button.dataset.startStep),
        focus = target.matches('select')
          ? target
          : target.querySelector('.chapter-node.selected') ||
            target.querySelector('button:not(:disabled)');
      (focus || target).scrollIntoView({ block: 'center' });
      focus?.focus({ preventScroll: true });
    })
);
$('optional-tutorial').onclick = () => {
  practiceRequest = { hero: progress.hero, lesson: 'basics' };
  startBattle();
};
$('review-next-mission').onclick = () => {
  $('chapter-briefing').scrollIntoView({ block: 'start' });
  $('enter-battle')?.focus({ preventScroll: true });
};
$('difficulty-select').onchange = () => {
  progress = cleanProgress({ ...progress, difficulty: $('difficulty-select').value });
  save();
  renderLobby();
};
$('train-hero').onclick = () => {
  progress = trainHero(progress, progress.hero);
  save();
  renderLobby();
};
$('campaign-guide-button').onclick = () => $('campaign-guide').showModal();
$('sound-toggle').textContent = `Combat FX: ${soundOn ? 'on' : 'off'}`;
$('sound-toggle').setAttribute('aria-pressed', String(soundOn));
$('presentation-settings').onclick = () => {
  for (const key of ['effects', 'comms', 'sound', 'contrast', 'music'])
    $(`${key}-preference`).checked =
      key === 'music' ? voices.sound.musicVolume > 0 : preferences[key];
  $('volume-preference').value = preferences.volume;
  $('shake-preference').value = preferences.shake;
  renderBindings();
  $('assist-speed').value = preferences.assistSpeed;
  $('toggle-guard').checked = preferences.toggleGuard;
  $('aim-assist').checked = preferences.aimAssist;
  $('presentation-dialog').showModal();
};
for (const key of ['effects', 'comms', 'sound', 'contrast', 'music'])
  $(`${key}-preference`).onchange = () => {
    preferences[key] = $(`${key}-preference`).checked;
    if (key === 'music') voices.sound.setVolume('music', preferences.music ? 0.35 : 0);
    soundOn = preferences.sound;
    savePreferences();
    document.body.classList.toggle('high-contrast', preferences.contrast);
    if (view) {
      view.effectsEnabled = preferences.effects;
      view.contrast = preferences.contrast;
    }
    $('sound-toggle').textContent = `Combat FX: ${soundOn ? 'on' : 'off'}`;
    $('sound-toggle').setAttribute('aria-pressed', String(soundOn));
  };
$('sound-toggle').onclick = () => {
  soundOn = !soundOn;
  preferences.sound = soundOn;
  saveCombatSoundSettings({ enabled: soundOn });
  savePreferences();
  $('sound-toggle').textContent = `Combat FX: ${soundOn ? 'on' : 'off'}`;
  $('sound-toggle').setAttribute('aria-pressed', String(soundOn));
  if (soundOn) sound('parry');
};
let lastAnnouncement = '',
  pausedBeforeLeave = false,
  deployed = false;
function startBattle() {
  if (
    !practiceRequest &&
    (!selectedChapter || (!freeplayMode && !canEnter(progress, selectedChapter.id)))
  )
    return;
  const parent = practiceRequest
    ? getMission(`training-${practiceRequest.hero}-${practiceRequest.lesson}`)
    : getMission(selectedChapter.id, selectedRouteId);
  const threeD =
    !practiceRequest &&
    (freeplayMode
      ? campaignURL(parent) && freeplayURL(parent, progress.difficulty, freeplayParams.get('seed'))
      : campaignURL(parent));
  if (threeD) {
    const url = new URL(threeD, location.href);
    if (hubSide) url.searchParams.set('hub', hubSide);
    if (freeplayParams.has('fleet')) url.searchParams.set('fleet', freeplayParams.get('fleet'));
    location.href = url.href;
    return;
  }
  operationContext =
    parent.mode === 'operation'
      ? { id: parent.id, stage: progress.operations?.[parent.id]?.stage || 0 }
      : null;
  if (operationContext && !operationMission(parent, progress.operations?.[parent.id])) {
    showOperationTransition(parent);
    return;
  }
  const chapter = operationContext
      ? getMission(operationMission(parent, progress.operations?.[parent.id]))
      : parent,
    hero = heroes.find((h) => h.id === (practiceRequest?.hero || progress.hero)),
    flight = chapter.mode === 'flight',
    mini = chapter.mode === 'minigame',
    special = chapter.mode === 'special';
  const state = practiceRequest
    ? createTraining(practiceRequest.hero, practiceRequest.lesson)
    : (special ? createSpecial : mini ? createMinigame : flight ? createFlight : createArena)(
        progress.hero,
        chapter.id,
        progress.levels[progress.hero],
        chapter.routeId,
        progress.difficulty,
        progress.disciplines[progress.hero]
      );
  if (shipBonuses.health !== 1) {
    state.maxHp = Math.round(state.maxHp * shipBonuses.health);
    state.hp = state.maxHp;
  }
  state.fleetDamage = shipBonuses.damage;
  state.fleetCooldown = shipBonuses.cooldown;
  if (state.intelCaches && progress.fieldIntel.includes(state.chapterId))
    for (const c of state.intelCaches) c.collected = true;
  state.techniqueId =
    state.level >= 2 && techniqueFor(hero.id, progress.techniques[hero.id])
      ? progress.techniques[hero.id]
      : null;
  const support = state.practice ? null : supportFromOperations(progress, progress.hero);
  if (support && state.kind !== 'minigame') {
    state.campaignSupport = support;
    if (support.kind === 'intel') {
      if (progress.hero === 'padme') {
        state.force = 100;
        state.equipmentRegen = 4;
      } else state.reinforcementScale = 1.35;
    } else if (progress.hero === 'maul') {
      state.maxHp += 25;
      state.hp += 25;
    } else if (progress.hero === 'rex' && state.kind === 'flight' && state.convoy) {
      state.convoy.hp += 30 * support.count;
      state.convoy.maxHp += 30 * support.count;
      state.campaignSupport = {
        ...support,
        text: 'Rescued fire team reinforces the transport hull.',
      };
    } else if (progress.hero === 'rex') {
      state.veteranSupport = true;
      state.supportNames = progress.operations?.['rex-ember']?.survivors || [];
    } else if (progress.hero === 'padme') state.pickups?.push({ x: 450, y: 380 });
  }
  if (operationContext && progress.operations?.[operationContext.id]?.alarm && !chapter.stealth) {
    state.reinforcementScale = (state.reinforcementScale || 1) * 0.8;
    state.campaignAlarm = true;
  }
  if (chapter.allyNames)
    for (const ally of state.allies) {
      ally.name = chapter.allyNames[ally.id];
      if (progress.operations?.[operationContext?.id]?.casualties?.includes(ally.name)) ally.hp = 0;
    }
  restoreFieldCheckpoint(state, progress.fieldCheckpoints[chapter.id]);
  applyDeployment(progress, state, chapter, chapters);
  if (!state.practice) applyFieldReport(state, fieldReport(progress, chapter));
  state.assisted = preferences.assistSpeed < 1 || preferences.toggleGuard || preferences.aimAssist;
  deployed = false;
  commsState = { seen: new Set(), queue: [], current: null, until: 0 };
  document.body.classList.add('in-battle');
  setDialogArt($('pause-overlay'), chapter, 'pause-scene');
  let prep = $('pause-overlay').querySelector('.prep-portrait');
  if (!prep) {
    prep = document.createElement('img');
    prep.className = 'prep-portrait';
    $('pause-overlay').querySelector('h2').before(prep);
  }
  prep.src = portraitFor(hero.id);
  prep.alt = hero.name;
  $('comms-portrait').src = portraitFor(hero.id);
  $('comms-speaker').textContent = 'FIELD TRANSMISSION / ' + hero.name.toUpperCase();
  $('campaign-lobby').hidden = true;
  $('battle-view').hidden = false;
  $('battle-location').textContent =
    `${chapter.universe === 'canon' ? 'CANON-INSPIRED' : 'WHAT IF?'} / ${chapter.location} / ${chapter.routeName} / ${getDifficulty(progress.difficulty).name.toUpperCase()}`;
  $('battle-title').textContent =
    chapter.title +
    (operationContext ? ` · Stage ${operationContext.stage + 1}/${parent.stages.length}` : '');
  $('attack-label').textContent = flight
    ? 'CANNONS'
    : hero.id === 'rex'
      ? 'DUAL DC-17'
      : hero.id === 'padme'
        ? 'BLASTER'
        : hero.id === 'plagueis'
          ? 'LIGHTNING'
          : chapter.forceOnly
            ? 'DEBRIS'
            : ['ahsoka', 'ventress'].includes(hero.id)
              ? 'DUAL SABERS'
              : 'SABER';
  $('attack-label').dataset.base = $('attack-label').textContent;
  $('vitality-label').textContent = flight ? 'HULL' : 'VITALITY';
  $('energy-label').textContent = flight || hero.combatStyle === 'blaster' ? 'ENERGY' : 'FORCE';
  $('block-label').textContent = flight
    ? 'SHIELD'
    : hero.combatStyle === 'blaster'
      ? 'TAKE COVER'
      : 'BLOCK';
  $('dash-label').textContent = flight
    ? 'ROLL'
    : signatureFor(hero.id, chapter, state.disciplineId).name.toUpperCase();
  $('dash-hint').textContent =
    `Q · ${flight ? 1.8 : signatureFor(hero.id, chapter, state.disciplineId).cooldown}s COOLDOWN`;
  $('dash-label').dataset.base = $('dash-label').textContent;
  $('dash-hint').dataset.base = $('dash-hint').textContent;
  $('special-label').textContent = flight
    ? 'MISSILE'
    : {
        anakin: 'FORCE PULL',
        maul: chapter.forceOnly ? 'FORCE' : 'SABER THROW',
        ahsoka: chapter.forceOnly ? 'REPULSE' : 'CROSSCUT',
        plagueis: 'SIPHON',
        padme: 'STUN GRENADE',
        rex: 'SQUAD COVER',
        obiwan: 'FORCE WAVE',
        dooku: 'LIGHTNING',
        ventress: 'PREDATOR STRIKE',
      }[hero.id];
  $('special-hint').textContent = flight
    ? 'E · 35 ENERGY'
    : `E · ${getDiscipline(hero.id, state.disciplineId)?.specialCost || (hero.combatStyle === 'blaster' ? 45 : 55)} ${hero.combatStyle === 'blaster' ? 'ENERGY' : 'FORCE'}`;
  $('use-label').textContent = ['decrypt', 'pursuit'].includes(chapter.mode)
    ? 'TAP USE'
    : chapter.mode === 'control'
      ? 'CAPTURE'
      : chapter.mode === 'escort'
        ? 'FOLLOW / WAIT'
        : chapter.protectObjective || flight
          ? 'REPAIR'
          : 'USE';
  $('use-hint').textContent =
    chapter.mode === 'decrypt'
      ? 'TAP F · BLUE WINDOW'
      : chapter.mode === 'pursuit'
        ? 'TAP F · NEAR COURIER'
        : chapter.mode === 'control'
          ? 'HOLD F · CLEAR NODE'
          : chapter.mode === 'escort'
            ? 'TAP F · NEAR ALLIES'
            : chapter.protectObjective || flight
              ? 'HOLD F · NEAR TARGET'
              : 'HOLD F · AT CONTROL';
  $('utility-control').hidden = flight;
  $('utility-label').textContent =
    hero.id === 'rex' ? 'FIELD MEDKIT' : hero.id === 'padme' ? 'HOLODECOY' : 'GRAB / THROW';
  $('utility-hint').textContent =
    hero.id === 'rex'
      ? 'R · 30 ENERGY / 12s'
      : hero.id === 'padme'
        ? 'R · 20 ENERGY / 8s'
        : 'R · PICK UP / THROW';
  $('live-health').setAttribute(
    'aria-label',
    flight ? 'Starfighter hull integrity' : 'Champion vitality'
  );
  $('live-energy').setAttribute(
    'aria-label',
    flight
      ? 'Starfighter energy'
      : hero.combatStyle === 'blaster'
        ? 'Equipment energy'
        : 'Force energy'
  );
  $('battle-help').textContent = flight
    ? 'WASD / arrows to fly · Mouse / drag to aim · Hold fire, but watch cannon heat · Q rolls · E missiles · Shift shield · F repairs nearby transport · P pauses'
    : hero.id === 'rex'
      ? 'WASD / arrows to move · Mouse / drag aims dual pistols · Shift cover · E calls squad fire support · R field medkit (30 energy) · Q roll · F controls / escort'
      : hero.id === 'padme'
        ? 'WASD / arrows to move · Mouse / drag to aim your blaster · Shift reduces incoming damage · E stun grenade · R holodecoy · Q roll · F controls / escort commands'
        : 'WASD / arrows to move · Mouse / drag to aim reflected bolts · E character ability · R grab a power cell, then press again to throw · Explosions can hurt you and allies · P pauses';
  document
    .querySelectorAll('.action-pad button')
    .forEach((button) => (button.hidden = mini && ![' ', 'f'].includes(button.dataset.control)));
  $('field-tools').hidden = mini || flight;
  $('flight-tools').hidden = !flight;
  $('stamina-panel').hidden = mini || flight;
  $('utility-control').hidden = mini || flight;
  $('squad-orders').hidden = mini || flight || hero.id !== 'rex';
  if (mini) {
    $('attack-label').textContent =
      chapter.game === 'diplomacy'
        ? 'CONFIRM'
        : chapter.game === 'splice'
          ? 'ROTATE'
          : chapter.game === 'containment'
            ? 'TRACK'
            : 'JUMP';
    document.querySelector('[data-control="f"]').hidden = !['diplomacy', 'splice'].includes(
      chapter.game
    );
    document.querySelector('[data-control=" "]').hidden = chapter.game === 'containment';
    document.querySelector('[data-control="e"]').hidden = chapter.game !== 'diplomacy';
    if (chapter.game === 'diplomacy') $('special-label').textContent = 'REVIEW EVIDENCE';
    $('use-label').textContent = chapter.game === 'splice' ? 'RUN SPLICE' : 'CONFIRM';
    $('use-hint').textContent =
      chapter.game === 'splice' ? 'F · CHECK CIRCUIT' : 'F · SELECTED RESPONSE';
    $('vitality-label').textContent = chapter.game === 'diplomacy' ? 'CONFIDENCE' : 'INTEGRITY';
    $('energy-label').textContent =
      chapter.game === 'containment'
        ? 'TRACKING'
        : chapter.game === 'splice'
          ? 'ACCESS'
          : 'READINESS';
    $('battle-help').textContent = gameControls[chapter.game];
    $('mission-comms').hidden = true;
  }
  if (special) {
    const keys = {
      lander: [' ', 'e'],
      fleet: [' ', 'f', 'r', 'e', 'q'],
      overwatch: [' ', 'r', 'shift'],
      recon: [' ', 'f', 'e'],
      holotactics: [' ', 'f', 'e'],
    }[state.game];
    document
      .querySelectorAll('.action-pad button')
      .forEach((b) => (b.hidden = !keys.includes(b.dataset.control)));
    $('field-tools').hidden = true;
    $('flight-tools').hidden = true;
    $('stamina-panel').hidden = true;
    $('squad-orders').hidden = true;
    if (state.game === 'fleet') {
      $('dash-label').textContent = 'SELECT ALL';
      $('dash-hint').textContent = 'Q · GROUP COMMAND';
    }
    $('utility-control').hidden = !keys.includes('r');
    $('energy-label').textContent = {
      lander: 'FUEL',
      fleet: 'REPAIR ENERGY',
      overwatch: 'FOCUS',
      recon: 'COOLING',
      holotactics: 'REPAIRS',
    }[state.game];
    $('vitality-label').textContent = {
      lander: 'HULL',
      fleet: 'TRANSPORT',
      overwatch: 'CONVOY',
      recon: 'SIGNAL SECURITY',
      holotactics: 'PIECE VITALITY',
    }[state.game];
    $('attack-label').textContent = {
      lander: 'BRAKE',
      fleet: 'SELECT SHIP',
      overwatch: 'FIRE',
      recon: 'SCAN',
      holotactics: 'SELECT PIECE',
    }[state.game];
    $('special-label').textContent = {
      lander: 'GEAR',
      fleet: 'REPAIR',
      overwatch: '—',
      recon: 'PULSE',
      holotactics: 'REPAIR',
    }[state.game];
    $('use-label').textContent = {
      lander: '—',
      fleet: 'MOVE ORDER',
      overwatch: '—',
      recon: 'UPLOAD',
      holotactics: 'MOVE / ATTACK',
    }[state.game];
    $('utility-label').textContent = state.game === 'overwatch' ? 'RELOAD' : 'FOCUS FIRE';
    $('block-label').textContent = state.game === 'overwatch' ? 'STEADY' : '—';
    $('battle-help').textContent = specialControls[state.game];
    $('special-hint').textContent = 'E';
    $('use-hint').textContent = 'F';
    $('utility-hint').textContent = 'R';
    $('mission-comms').hidden = true;
  }
  if (!mini && !special)
    $('battle-help').textContent += ' · Holding F / USE locks movement and guard';
  $('binding-legend').textContent = Object.entries(bindingNames)
    .filter(([k]) => preferences.bindings[k] !== k)
    .map(([k, name]) => name + ': ' + keyLabel(preferences.bindings[k]))
    .join(' · ');
  $('arena-canvas').setAttribute(
    'aria-label',
    mini ? gameControls[chapter.game] : $('battle-help').textContent
  );
  $('live-health').max = state.maxHp;
  lastAnnouncement = '';
  voices.reset(state.heroId);
  voiceObserver.reset();
  voices.emit('arrival');
  view = new ArenaView($('arena-canvas'), state, {
    assistSpeed: preferences.assistSpeed,
    toggleGuard: preferences.toggleGuard,
    aimAssist: preferences.aimAssist,
    bindings: preferences.bindings,
    contrast: preferences.contrast,
    shakeScale: preferences.shake,
    effectsEnabled: preferences.effects,
    simulate: state.practice
      ? stepTraining
      : special
        ? stepSpecial
        : mini
          ? stepMinigame
          : flight
            ? stepFlight
            : stepArena,
    update: updateBattle,
    finish: finishBattle,
    pause: (paused) => {
      if (!paused && !state.introPlayed) {
        state.introPlayed = true;
        $('sting-location').textContent = chapter.location;
        $('sting-title').textContent = chapter.title;
        if (preferences.effects) {
          $('deploy-sting').classList.remove('play');
          void $('deploy-sting').offsetWidth;
          $('deploy-sting').classList.add('play');
        }
      }
      if (!paused && !deployed && !state.practice) {
        deployed = true;
        consumeEquipment(progress, state);
        progress = {
          ...progress,
          pendingRun: { heroId: state.heroId, chapterId: operationContext?.id || state.chapterId },
        };
        save();
      }
      $('pause-overlay').hidden = !paused;
      $('mission-comms').hidden = paused || !preferences.comms;
      $('pause-battle').textContent = paused ? 'Resume [P]' : 'Pause [P]';
    },
  });
  $('pause-title').textContent = 'Ready to deploy?';
  $('pause-copy').textContent =
    (special ? specialControls[chapter.game] + '. ' : '') +
    chapter.objective +
    ' ' +
    (special
      ? specialControls[chapter.game]
      : mini
        ? gameControls[chapter.game]
        : deploymentIntel(hero, chapter).equipment) +
    (state.practice
      ? ' SAFE PRACTICE: no lives or story changes.'
      : hasUnlimitedLives(progress.difficulty)
        ? ' STORY MODE: completed progress stays saved. A failed or abandoned mission can be retried. Story choices and named casualties still persist.'
        : ' Failure, abandonment, or closing this deployment keeps completed progress. Read the controls below.');
  if (state.equipmentNote) $('pause-copy').textContent += ' ' + state.equipmentNote;
  if (!state.kind)
    $('pause-copy').textContent +=
      ' Q · ' + signatureFor(hero.id, chapter, state.disciplineId).description;
  $('resume-battle').textContent = 'Deploy →';
  view.setPaused(true);
  $('battle-view').scrollIntoView({ block: 'start', behavior: 'instant' });
  $('resume-battle').focus({ preventScroll: true });
}
function updateBattle(state) {
  voiceObserver.observe({
    hero: state.heroId,
    hp: state.hp,
    maxHp: state.maxHp,
    kills: state.kills || 0,
    completed: state.relays.filter((r) => r.progress >= 1).length,
    cooldown: state.specialCooldown || 0,
  });
  if (state.events.includes('swing')) voices.emit('attack');
  if (state.events.includes('decode')) voices.emit('objective');
  if (!state.practice && state.setpiece?.ordered) {
    const stage = checkpointStage(state),
      old = progress.fieldCheckpoints[state.chapterId];
    if (stage > (old?.routeId === state.routeId ? old.stage : 0)) {
      progress.fieldCheckpoints[state.chapterId] = { routeId: state.routeId, stage };
      save();
    }
  }

  const fill = (key, value) =>
    document
      .querySelector(`[data-control="${key}"]`)
      ?.style.setProperty('--ready-fill', String(Math.max(0, Math.min(1, value))));
  state.dashPeak = Math.max(state.dashPeak || 1.2, state.dashCooldown || 0);
  state.specialPeak = Math.max(
    state.specialPeak || 1,
    state.specialCooldown || state.missileCooldown || 0
  );
  fill('q', 1 - (state.dashCooldown || 0) / state.dashPeak);
  fill('e', 1 - (state.specialCooldown || state.missileCooldown || 0) / state.specialPeak);
  if (Number.isFinite(state.stamina)) fill('g', state.stamina / 30);

  if (
    state.status === 'active' &&
    !state.kind &&
    state.conversation?.requested &&
    !state.conversation.resolved
  )
    showFieldConversation(state);
  if (!state.practice) {
    const found = state.enemies
      .map((e) => e.kind)
      .filter((id) => Object.hasOwn(enemyGuide, id) && !progress.discovered.includes(id));
    const intel = state.intelFound > 0 && !progress.fieldIntel.includes(state.chapterId);
    if (found.length || intel) {
      progress.discovered = [...new Set([...progress.discovered, ...found])];
      if (intel) progress.fieldIntel.push(state.chapterId);
      save();
    }
  }

  if (state.stamina !== undefined) {
    setText('live-stamina', Math.round(state.stamina));
    $('stamina-meter').value = state.stamina;
  }
  if (!state.kind) {
    setText('hero-style-status', heroStatus(state));
    if (state.heroId === 'padme') {
      setText('special-label', state.gadget.toUpperCase());
    }
    $('hero-style-button').disabled =
      state.heroId === 'maul' &&
      (!!getMission(state.chapterId, state.routeId).forceOnly || !!state.saber);
  }
  if (!state.kind)
    setText(
      'field-tools-status',
      `${state.mapName || ''}${state.crouching ? ' · CROUCHED' : ''}${getMission(state.chapterId).stealth ? ' · SUSPICION ' + Math.round(state.suspicion * 100) + '%' : ''}`
    );
  if (
    state.heroId === 'rex' &&
    state.squad?.some((u) => u.hp <= 0 && ['Ivo', 'Kest', 'Venn'].includes(u.name))
  ) {
    const r = progress.operations?.['rex-ember'];
    if (r) {
      const casualties = [
        ...new Set([
          ...(r.casualties || []),
          ...state.squad
            .filter((u) => u.hp <= 0 && ['Ivo', 'Kest', 'Venn'].includes(u.name))
            .map((u) => u.name),
        ]),
      ];
      if (casualties.length !== (r.casualties || []).length) {
        progress = {
          ...progress,
          operations: {
            ...progress.operations,
            'rex-ember': {
              ...r,
              casualties,
              survivors: r.survivors.filter((n) => !casualties.includes(n)),
            },
          },
        };
        save();
      }
    }
  }

  if (operationContext && state.allies?.some((a) => a.name && a.hp <= 0)) {
    const r = progress.operations?.[operationContext.id] || {
      stage: operationContext.stage,
      choice: null,
      survivors: [],
      alarm: false,
    };
    const deaths = [
      ...new Set([
        ...(r.casualties || []),
        ...state.allies.filter((a) => a.name && a.hp <= 0).map((a) => a.name),
      ]),
    ];
    if (deaths.length !== (r.casualties || []).length) {
      progress = {
        ...progress,
        operations: { ...progress.operations, [operationContext.id]: { ...r, casualties: deaths } },
      };
      save();
    }
  }

  setText('live-hp', `${Math.ceil(state.hp)}/${state.maxHp}`);
  $('live-health').max = state.maxHp;
  $('live-health').value = state.hp;
  setText('live-force', Math.floor(state.force));
  $('live-energy').value = state.force;
  const currentMission = getMission(state.chapterId, state.routeId),
    deadline = deploymentDeadline(
      missionDeadline(currentMission, state.difficultyId),
      currentMission,
      state.deadlineScale || 1
    ),
    remaining = Math.max(0, Math.ceil(deadline - state.time));
  setText(
    'live-time',
    state.practice
      ? 'PRACTICE'
      : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
  );
  $('live-time').classList.toggle('critical', remaining <= 20);
  $('live-time').setAttribute('aria-label', `${remaining} seconds until mission failure`);
  if (state.heroId === 'rex' && state.kind !== 'minigame') {
    for (const [i, button] of [...$('squad-orders').querySelectorAll('button')].entries()) {
      const selected =
        ['advance', 'defend', 'focus', 'suppress'][i] === (state.squadOrder || 'advance');
      button.setAttribute('aria-pressed', String(selected));
    }
  }
  if (state.heroId === 'rex' && state.kind !== 'minigame')
    setText(
      'squad-order-status',
      `${(state.squadOrder || 'advance').toUpperCase()} · ${(state.squad || []).filter((u) => u.hp > 0).length} TROOPERS ACTIVE`
    );
  if (state.kind === 'flight')
    setText(
      'flight-tools-status',
      `BOOST ${Math.round(state.boostFuel)}% · LOCK ${Math.round(state.lockProgress * 100)}% · FLARES ${state.flareCooldown > 0 ? Math.ceil(state.flareCooldown) + 's' : 'READY'}`
    );
  const warnings = [];
  if (state.setpiece) warnings.push(showcaseStatus(state));
  if (state.restoredStage) warnings.push('CONTROL CHECKPOINT ' + state.restoredStage + ' RESTORED');
  if (!state.kind) {
    const action = state.interactionTarget;
    const names = {
      turret: 'MOUNT',
      door: 'OPEN DOOR',
      medical: 'HEAL',
      intel: 'RECOVER',
      lights: 'LIGHTS',
      bomb: 'DISARM',
      relay: 'CONTROL',
      casualty: state.casualty?.carried ? 'PUT DOWN' : 'CARRY',
      fragment: 'COLLECT',
      contact: 'TALK',
      surrender: 'SECURE',
      courier: 'CAPTURE',
      console: 'DECRYPT',
      beacon: 'REPAIR',
      escort: state.follow ? 'WAIT' : 'FOLLOW',
      boss: 'ACTIVATE',
    };
    setText('use-label', action ? names[action.type] || 'USE' : 'USE');
    setText('use-hint', action ? action.label : 'F · NEAREST CONTEXT ACTION');
    document
      .querySelector('[data-control="f"]')
      .setAttribute('aria-label', action?.label || 'Use nearest object');
    if (action) warnings.push(action.label);
  }
  if (!state.kind && fieldStatus(state)) warnings.push(fieldStatus(state));
  if (state.enemyMissiles?.length) warnings.push('MISSILE LOCK · H FLARES / Q ROLL / B BOOST');
  if (state.assisted) warnings.push('ACCESSIBILITY ASSISTS ACTIVE');
  if (state.equipmentId && state.equipmentId !== 'none')
    warnings.push(
      'EQUIPMENT: ' + state.equipmentId.toUpperCase() + (state.patchUsed ? ' · PATCH USED' : '')
    );
  if (state.contract && state.contract !== 'none')
    warnings.push('CONTRACT: ' + state.contract.toUpperCase());
  if (state.modifier && state.modifier !== 'none')
    warnings.push('MODIFIER: ' + state.modifier.toUpperCase());
  if (state.stamina < 25) warnings.push('LOW STAMINA · PAUSE ATTACKS TO RECOVER');
  if (state.heavy > 0) warnings.push('HEAVY ATTACK COMMITTED');
  if (state.sideJobReward) warnings.push('OPTIONAL BOMBS DISARMED · SUPPLIES SECURED');
  if (state.campaignAlarm) warnings.push('OUTPOST ALARM PERSISTS · REINFORCEMENTS ACCELERATED');
  if (state.enemies.some((e) => e.kind === 'commander'))
    warnings.push('COMMAND UNIT · ACCELERATED REINFORCEMENTS');
  if (state.campaignSupport) warnings.push(state.campaignSupport.text);
  if (operationContext)
    warnings.push(
      `OPERATION STAGE ${operationContext.stage + 1} · CHECKPOINT SAVED BEFORE THIS STAGE`
    );
  if (state.jammed > 0)
    warnings.push(`ION DISRUPTION · ABILITIES LOCKED ${state.jammed.toFixed(1)}s`);
  const turret =
    !state.kind && state.mountedTurret !== null ? state.turrets[state.mountedTurret] : null;
  if (!['minigame', 'special'].includes(state.kind))
    setText('attack-label', turret ? 'HEAVY CANNON' : $('attack-label').dataset.base);
  if (!['minigame', 'special'].includes(state.kind)) {
    setText('dash-label', turret ? 'DISMOUNT' : $('dash-label').dataset.base);
    const signature = !state.kind
      ? signatureFor(state.heroId, getMission(state.chapterId, state.routeId), state.disciplineId)
      : null;
    setText(
      'dash-hint',
      turret
        ? 'Q · LEAVE TURRET'
        : state.dashCooldown > 0
          ? `READY IN ${state.dashCooldown.toFixed(1)}s`
          : signature && state.force < signature.energy
            ? `NEEDS ${signature.energy} ENERGY`
            : $('dash-hint').dataset.base
    );
    document.querySelector('[data-control="q"]').dataset.ready = String(
      !state.dashCooldown && (!signature || state.force >= signature.energy) && !state.interacting
    );
  }
  if (turret)
    warnings.push(
      turret.overheated
        ? 'CANNON OVERHEATED · RELEASE FIRE'
        : `CANNON HEAT ${Math.round(turret.heat)}% · AIM + FIRE · Q DISMOUNTS`
    );
  if (state.turrets?.length && !turret) warnings.push('HEAVY TURRET · TAP F NEARBY TO MOUNT');
  if (state.interacting && state.kind !== 'minigame')
    warnings.push('USE HELD · MOVEMENT + GUARD LOCKED');
  if (state.kind === 'special') {
    setText('live-situation', specialControls[state.game]);
    setText('live-objective', specialObjective(state));
    $('mission-comms').hidden = true;
    for (const event of state.events)
      if (['swing', 'hit', 'decode', 'enemy-shot', 'enemy-down'].includes(event))
        sound(event === 'swing' ? 'blaster' : event);
    return;
  }
  if (state.kind === 'minigame') {
    setText('live-situation', gameControls[state.game]);
    setText('live-objective', minigameObjective(state));
    $('mission-comms').hidden = true;
    if (state.game === 'diplomacy')
      setText('special-hint', `E · ${state.evidence} EVIDENCE REVIEWS`);
    if (state.events.includes('decode') || state.events.includes('parry')) sound('decode');
    if (state.events.includes('alarm')) sound('hit');
    return;
  }
  if (state.kind === 'flight') {
    warnings.push(
      state.overheated
        ? 'CANNONS OVERHEATED · LET THEM COOL'
        : `CANNON HEAT ${Math.floor(state.heat)}%`
    );
    warnings.push(
      currentMission.flightGoal === 'escort'
        ? `TRANSPORT INTEGRITY ${state.convoy.hp}/${state.convoy.maxHp}`
        : `BATTERIES REMAINING ${state.targets.filter((t) => !t.dead).length}`
    );
    if (state.ionActive) warnings.push('ION DISCHARGE · KEEP CLEAR OF THE BAND');
  } else {
    if (state.console)
      warnings.push(
        state.console.feedback > 0
          ? state.console.accepted
            ? 'INPUT ACCEPTED'
            : 'INPUT REJECTED · TIME LOST'
          : `DECRYPTION INPUTS ${state.console.segments}/3`
      );
    if (state.courier)
      warnings.push(
        state.courier.slow > 0 ? 'COURIER SLOWED' : 'COURIER MOVING · CUT OFF THE ROUTE'
      );
    if (state.beacon) warnings.push(`BEACON INTEGRITY ${state.beacon.hp}/${state.beacon.maxHp}`);
    if (currentMission.mode === 'escort')
      warnings.push(
        `${state.allies.filter((a) => a.hp > 0 && !a.safe).length} ALLIES IN THE FIELD`
      );
    if (currentMission.hazard === 'security-sweep')
      warnings.push(
        state.sweepActive ? 'SECURITY BEAM ACTIVE · DASH ACROSS' : 'SECURITY SWEEP RECHARGING'
      );
    if (state.riposte > 0) warnings.push('RIPOSTE READY · RELEASE GUARD AND STRIKE');
    if (state.saber) warnings.push('SABER IN FLIGHT · GUARD UNAVAILABLE');
    if (state.decoys.length) warnings.push('HOLODECOY ACTIVE · DRAW THEIR ATTENTION');
    if (state.heldBarrel) warnings.push('POWER CELL HELD · R TO THROW');
    if (currentMission.stealth)
      warnings.push(
        state.alarm ? 'ALARM RAISED · GARRISON ACTIVE' : 'UNDETECTED · AVOID PATROL CONES'
      );
    if (currentMission.hazard === 'breach')
      warnings.push(
        state.breachActive ? 'HULL BREACH · MOVE AGAINST THE PULL' : 'BULKHEAD PRESSURE STABLE'
      );
    if (currentMission.hazard === 'artillery')
      warnings.push(
        state.relays.length && state.relays.every((r) => r.progress >= 1)
          ? 'ARTILLERY SILENCED'
          : 'ARTILLERY ACTIVE · WATCH RED IMPACT ZONES'
      );
    if (!turret) {
      if (!['padme', 'rex'].includes(state.heroId))
        warnings.push(
          `${state.deflections} BOLTS RETURNED · ${state.manualAim ? 'MANUAL AIM SET' : 'SET AIM TO RETURN FIRE'}`
        );
      else if (state.heroId === 'rex')
        warnings.push(
          `DUAL PISTOLS · ${state.squadTime > 0 ? 'SQUAD COVER ' + Math.ceil(state.squadTime) + 's' : 'E CALLS COVER FIRE'} · MEDKIT ${state.medkitCooldown > 0 ? Math.ceil(state.medkitCooldown) + 's' : state.hp >= state.maxHp ? 'FULL HEALTH' : state.force < 30 ? 'NEEDS 30 ENERGY' : 'READY'}`
        );
      else
        warnings.push(
          `BLASTER ${state.manualAim ? 'AIM SET' : 'AIM WITH MOUSE / DRAG'} · STUN + DECOY GADGETS`
        );
    }
  }
  setText('live-situation', warnings.join(' / '));
  updateComms(state, currentMission);
  const cost =
      state.kind === 'flight'
        ? 35
        : heroSpecialCost(state, getDiscipline(state.heroId, state.disciplineId) || {}),
    cooldown = state.kind === 'flight' ? state.missileCooldown : state.specialCooldown;
  const ready =
    (state.kind !== 'flight' || state.lockProgress >= 1) &&
    !state.jammed &&
    !turret &&
    state.force >= cost &&
    !cooldown &&
    !state.saber;
  document.querySelector('[data-control="e"]').dataset.ready = String(ready);
  setText(
    'special-hint',
    state.kind === 'flight' && state.lockProgress < 1
      ? 'AIM OVER TARGET TO LOCK'
      : state.jammed
        ? 'ION DISRUPTION'
        : turret
          ? 'DISMOUNT TO USE'
          : ready
            ? `E · ${cost} ${state.kind === 'flight' || ['padme', 'rex'].includes(state.heroId) ? 'ENERGY' : 'FORCE'}`
            : state.saber
              ? 'WAIT FOR SABER'
              : cooldown > 0
                ? `READY IN ${cooldown.toFixed(1)}s`
                : `NEEDS ${Math.ceil(cost - state.force)} ENERGY`
  );
  const text = state.practice
    ? state.trainingHint || getMission(state.chapterId).objective
    : state.kind === 'flight'
      ? flightObjective(state)
      : objectiveText(state);
  if ($('live-objective').textContent !== text) $('live-objective').textContent = text;
  const announcement = `${Math.ceil(state.hp / 25)}:${state.kills}:${state.relays.filter((r) => r.progress >= 1).length}`;
  if (announcement !== lastAnnouncement) {
    $('battle-announcement').textContent = `Vitality ${state.hp} of ${state.maxHp}. ${text}`;
    lastAnnouncement = announcement;
  }
  for (const event of ['explosion', 'hit', 'parry', 'enemy-hit', 'dash', 'decode', 'enemy-shot'])
    if (state.events.includes(event)) sound(event);
  if (state.events.includes('enemy-lightning')) sound('lightning');
  if (state.events.includes('enemy-saber')) sound('saber');
  if (state.events.includes('squad-order')) sound('order');
  if (state.events.includes('force')) sound(state.heroId === 'dooku' ? 'lightning' : 'force');
  if (state.events.includes('swing'))
    sound(
      state.mountedTurret !== null ||
        state.kind === 'flight' ||
        ['rex', 'padme'].includes(state.heroId)
        ? 'blaster'
        : state.heroId === 'plagueis'
          ? 'lightning'
          : getMission(state.chapterId, state.routeId).forceOnly
            ? 'force'
            : 'saber'
    );
}
$('resume-battle').onclick = () => {
  if (view) {
    $('pause-title').textContent = 'Battle paused';
    $('resume-battle').textContent = 'Resume →';
    view.setPaused(false);
    $('arena-canvas').focus({ preventScroll: true });
  }
};
$('pause-battle').onclick = () => {
  if (view) {
    $('pause-title').textContent = 'Battle paused';
    $('pause-copy').textContent = 'Take a breath. The battlefield will wait.';
    $('resume-battle').textContent = 'Resume →';
    view.setPaused(!view.paused);
  }
};
function finishBattle(state) {
  voices.emit(state.status === 'won' ? 'win' : 'fail');
  try {
    assertPlayerSession();
  } catch (error) {
    view?.setPaused(true);
    $('pause-copy').textContent = error.message;
    $('resume-battle').disabled = true;
    return;
  }
  view.destroy();
  setDialogArt($('campaign-outcome'), getMission(state.chapterId, state.routeId), 'outcome-scene');
  $('retry-battle').hidden = true;
  if (state.practice) {
    $('outcome-symbol').textContent = '◇';
    $('outcome-label').textContent = 'TRAINING COMPLETE';
    $('outcome-title').textContent = 'Ready for the field.';
    $('outcome-copy').textContent = drills[state.trainingLesson].copy;
    $('outcome-reward').textContent = 'NO LIVES SPENT · NO CAMPAIGN REWARDS';
    if (document.fullscreenElement)
      document
        .exitFullscreen()
        .catch(() => {})
        .finally(() => $('campaign-outcome').showModal());
    else $('campaign-outcome').showModal();
    return;
  }
  const context = operationContext,
    stageMission = getMission(state.chapterId, state.routeId),
    chapter = getMission(context?.id || state.chapterId, context ? undefined : state.routeId),
    won = state.status === 'won';
  if (
    context &&
    !won &&
    stageMission.mode === 'escort' &&
    state.allies.filter((a) => a.hp > 0).length < 2
  ) {
    progress = stageCheckpoint(progress, context.id, state);
  }
  const result = context ? { ...state, chapterId: context.id, routeId: 'standard' } : state;
  if (context && won) {
    progress = stageCheckpoint(progress, context.id, state);
    result.reportOverride = progress.operations[context.id].metrics;
    save();
    deployed = false;
    if (context.stage < chapter.stages.length - 1) {
      showOperationTransition(chapter);
      return;
    }
  }
  progress = won ? recordVictory(progress, result) : recordDefeat(progress, result);
  save();
  if (context && !won)
    $('save-status').textContent = progress.operations[context.id]?.failed
      ? 'The optional rescue operation is permanently lost. Named casualties remain recorded. Other campaign paths are still available.'
      : hasUnlimitedLives(progress.difficulty)
        ? 'Stage failed. Earlier checkpoints and your irreversible choice are retained.'
        : 'Stage failed. Your completed progress is saved. Earlier checkpoints and your irreversible choice are retained.';

  $('outcome-symbol').textContent = won ? '✦' : '↶';
  $('outcome-label').textContent = won
    ? 'CHAPTER SEALED'
    : progress.resolve === 0
      ? 'MISSION FAILED'
      : 'MISSION FAILED';
  $('outcome-title').textContent = won
    ? 'The story moves forward.'
    : progress.resolve === 0
      ? 'Your completed progress is saved.'
      : state.failureReason === 'deadline'
        ? 'The window has closed.'
        : 'The war takes its toll.';
  $('outcome-report')?.remove();
  const metrics = document.createElement('p');
  metrics.id = 'outcome-report';
  metrics.className = 'mission-metrics';
  metrics.textContent = reportText(result.reportOverride || battleReport(state));
  $('outcome-copy').after(metrics);
  $('outcome-copy').textContent = won
    ? [
        chapter.routeOutcome,
        chapter.stealth
          ? state.alarm
            ? 'The alarm was raised during the operation.'
            : 'You escaped without raising the alarm.'
          : '',
        chapter.victory,
      ]
        .filter(Boolean)
        .join(' ')
    : (state.failureReason === 'deadline'
        ? 'The mission deadline expired. Reinforcements sealed the route and the operation failed. '
        : state.failureReason === 'objective'
          ? 'The protected objective was lost before the operation could be completed. '
          : state.failureReason === 'withdrawal'
            ? 'You abandoned the deployed operation. The objective was lost. '
            : '') +
      (context
        ? progress.operations[context.id]?.failed
          ? 'This optional rescue is permanently failed because too few named survivors remain. Continue another path; there is no unwinnable retry. '
          : 'Retrying resumes this stage checkpoint. Earlier stages and your route choice are retained. '
        : '') +
      (hasUnlimitedLives(progress.difficulty)
        ? 'Completed progress stays saved after defeat. Retry this mission or choose another available chapter. Completed chapters, choices and permanent casualties are retained.'
        : 'The encounter is not yet complete. Adapt your approach, protect vulnerable allies, use your character’s tools, and keep clear of incoming attacks. You can train your champion before retrying. Completed chapters and story consequences remain, but completed progress is saved.');
  if (won && nextFieldReport(state)) $('outcome-copy').textContent += ' ' + nextFieldReport(state);
  const medals = progress.approaches[context?.id || state.chapterId]?.commendations || [];
  const retryId = context?.id || state.chapterId;
  $('retry-battle').textContent = 'Retry level';
  $('retry-battle').hidden = won || (!freeplayMode && !canEnter(progress, retryId));
  $('retry-battle').onclick = () => {
    retryRequest = { chapterId: retryId, routeId: context ? undefined : state.routeId };
    $('campaign-outcome').close();
  };
  $('outcome-continue').textContent = freeplayMode
    ? 'Back to mission'
    : won
      ? 'Next story chapter →'
      : 'Back to briefing';
  $('outcome-reward').textContent = won
    ? `${medals.length ? 'COMMENDATIONS: ' + medals.map((id) => commendations[id].name).join(' · ') + ' / ' : ''}+${chapter.reward} ABILITY POINTS · +${result.suppliesAward || 25} SUPPLIES · THIS MISSION WILL NOT REPEAT`
    : `${campaignLifeLabel(progress).toUpperCase()}${progress.resolve === 0 ? ' · PROGRESS SAVED' : ' · TRAIN BEFORE RETRYING'}`;
  if (freeplayMode) {
    $('outcome-reward').textContent = 'FREEPLAY · NO CAMPAIGN CHANGES · REPLAY ANY MISSION';
    if (!won)
      $('outcome-copy').textContent =
        'This attempt ended. Retry at the selected difficulty, or return to Freeplay to choose any character and mission. Your campaign is untouched.';
  }
  if (hubSide) {
    try {
      if (freeplayParams.has('fleet')) settleFleetMission(won);
      else recordCharacterReturn(state.chapterId, state.heroId, won);
    } catch {
      $('outcome-copy').textContent += ' Fleet result could not be saved.';
    }
    $('outcome-continue').textContent = 'Back to ship';
    if (freeplayParams.has('fleet')) {
      $('retry-battle').hidden = won || !canRetryFleetMission();
      $('retry-battle').onclick = () => {
        try {
          location.href = retryFleetMission(progress.difficulty);
        } catch (error) {
          $('outcome-copy').textContent = error.message;
          $('retry-battle').hidden = !canRetryFleetMission();
        }
      };
    }
  }
  $('campaign-outcome').dataset.won = String(won);
  if (!won) $('outcome-continue').textContent = 'Back to ship';
  const reveal = () => {
    if (document.fullscreenElement)
      document
        .exitFullscreen()
        .catch(() => {})
        .finally(() => $('campaign-outcome').showModal());
    else $('campaign-outcome').showModal();
  };
  if (won) {
    const depart = () => playLegacyDeparture(chapter, state.kind, reveal);
    if (document.fullscreenElement)
      document
        .exitFullscreen()
        .catch(() => {})
        .finally(depart);
    else depart();
  } else reveal();
}
$('fullscreen-battle').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('battle-view').requestFullscreen();
  } catch {
    $('battle-announcement').textContent =
      'Fullscreen is unavailable in this browser. You can continue in the normal view.';
  }
};
function returnToLobby() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.body.classList.remove('in-battle');
  if (view) view.destroy();
  view = null;
  $('battle-view').hidden = true;
  $('campaign-lobby').hidden = false;
  operationContext = null;
  practiceRequest = null;
  selectedChapter = nextChapter();
  renderLobby();
  $('campaign-tab').focus({ preventScroll: true });
}
$('outcome-continue').onclick = () => {
  if (hubSide || $('campaign-outcome').dataset.won === 'false') {
    location.href = shipReturnURL(
      `hub.html?side=${hubSide || sideFor(state.heroId)}&return=1`,
      state.heroId
    );
    return;
  }
  if (freeplayMode) {
    location.href = 'freeplay.html';
    return;
  }
  $('campaign-outcome').close();
};
$('campaign-outcome').addEventListener('close', () => {
  const retry = retryRequest;
  retryRequest = null;
  returnToLobby();
  if (retry) {
    selectedChapter = chapters.find((c) => c.id === retry.chapterId);
    selectedRouteId = retry.routeId;
    startBattle();
  }
});
$('leave-battle').onclick = async () => {
  if (document.fullscreenElement)
    try {
      await document.exitFullscreen();
    } catch {}
  if (view) {
    pausedBeforeLeave = view.paused;
    view.setPaused(true);
  }
  $('leave-confirm').querySelector('.dialog-copy').textContent = freeplayMode
    ? 'Leave this Freeplay attempt? Your story campaign will stay unchanged.'
    : hasUnlimitedLives(progress.difficulty)
      ? 'Completed progress stays saved after defeat. Leaving ends this attempt; you can retry. Saved choices and named casualties remain. If you have not deployed yet, no mission loss is recorded.'
      : 'Leaving ends this attempt and keeps completed story progress. If you have not pressed Deploy yet, leaving costs nothing. Pausing is safe while the page remains open.';
  $('leave-confirm').showModal();
};
$('stay-battle').onclick = () => $('leave-confirm').close();
$('leave-confirm').addEventListener('close', () => {
  if (view && !view.stopped) view.setPaused(pausedBeforeLeave);
});
$('confirm-leave').onclick = () => {
  if (deployed && view && view.state.status === 'active') {
    const state = view.state;
    state.status = 'lost';
    state.failureReason = 'withdrawal';
    view.destroy();
    $('leave-confirm').close();
    finishBattle(state);
  } else {
    returnToLobby();
    $('leave-confirm').close();
  }
};
function openNewCampaign() {
  if (!freeplayMode) {
    location.href = 'index.html?mode=story&new=1';
    return;
  }
  newCampaignWasPaused = view && !view.stopped ? view.paused : null;
  if (view && !view.stopped) view.setPaused(true);
  $('new-difficulty').value = progress.difficulty;
  $('new-campaign-dialog').showModal();
}
for (const id of ['new-campaign', 'new-campaign-top', 'new-campaign-battle'])
  $(id).onclick = openNewCampaign;
$('new-campaign-dialog').addEventListener('close', () => {
  const paused = newCampaignWasPaused;
  newCampaignWasPaused = null;
  if (view && !view.stopped && paused !== null) view.setPaused(paused);
});
$('cancel-new').onclick = () => $('new-campaign-dialog').close();
$('confirm-new').onclick = () => {
  newCampaignWasPaused = null;
  if (view) view.destroy();
  view = null;
  deployed = false;
  practiceRequest = null;
  operationContext = null;
  retryRequest = null;
  selectedRouteId = undefined;
  progress = cleanProgress({ difficulty: $('new-difficulty').value });
  selectedChapter = nextChapter();
  save();
  for (const dialog of document.querySelectorAll('dialog[open]'))
    if (dialog.id !== 'new-campaign-dialog') dialog.close();
  returnToLobby();
  $('new-campaign-dialog').close();
  $('campaign-tab').click();
  $('difficulty-select').focus();
};
$('read-epilogue').onclick = () => {
  if (!$('epilogue-dialog').querySelector('.epilogue-portraits'))
    $('epilogue-title').insertAdjacentHTML('afterend', epiloguePortraits());
  $('epilogue-dialog').showModal();
};
$('finish-epilogue').onclick = () => {
  if (isStoryComplete(progress)) {
    progress.epilogue = true;
    save();
    renderLobby();
  }
  $('epilogue-dialog').close();
};
$('export-save').onclick = () => {
  const blob = new Blob([JSON.stringify({ version: 2, progress }, null, 2)], {
      type: 'application/json',
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = 'outer-rim-story-save.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('save-status').textContent =
    'Save exported. Keep this file to continue your story on another device.';
};
$('import-save').onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2000000) throw new Error();
    const data = JSON.parse(await file.text());
    if (
      data.version !== 2 ||
      !data.progress ||
      !Array.isArray(data.progress.completed) ||
      !data.progress.levels
    )
      throw new Error();
    progress = cleanProgress(data.progress);
    selectedChapter = nextChapter();
    save();
    renderLobby();
    $('save-status').textContent = persistence
      ? 'Story save imported. Your cleared chapters and consequences are restored.'
      : 'Imported for this session. Browser storage unavailable; keep your exported save.';
  } catch {
    $('save-status').textContent =
      'Could not import this file. Choose a version 2 Outer Rim story save. Your progress is unchanged.';
  }
  event.target.value = '';
};
renderLobby();

if (interrupted)
  $('save-status').textContent = hasUnlimitedLives(progress.difficulty)
    ? 'The previous deployment was interrupted. Your completed progress is saved; retry whenever you like.'
    : `The previous deployed mission was interrupted. One campaign life was lost. ${campaignLifeLabel(progress)}.`;

function operationBriefing(operation) {
  const r = progress.operations?.[operation.id] || { stage: 0 };
  return `<div class="operation-plan"><p class="eyebrow">MULTI-STAGE ADVENTURE / CHECKPOINT ${r.stage + 1}</p>${operation.stages.map((entry, i) => `<p class="${i < r.stage ? 'stage-done' : i === r.stage ? 'stage-current' : ''}"><b>${i < r.stage ? '✓' : i + 1}</b> ${entry.mission ? missionThumb(getMission(entry.mission), 'stage-image') : heroThumb(operation.hero, 'stage-image')} ${entry.mission ? getMission(entry.mission).title : 'IRREVERSIBLE CHOICE: people or intelligence'}</p>`).join('')}<small>${hasUnlimitedLives(progress.difficulty) ? 'Defeat retries the current stage; completed progress stays saved.' : 'Defeat retries the current stage; completed progress stays saved.'} Between-stage checkpoints are safe to leave. Choices cannot be changed after confirmation.</small>${r.choice ? `<p>COMMITTED ROUTE: ${operation.choices[r.choice].name}</p>` : ''}</div>`;
}
function showOperationTransition(operation) {
  setDialogArt($('operation-dialog'), operation);
  deployed = false;
  $('operation-label').textContent = 'CHECKPOINT SAVED / ' + operation.title;
  const r = progress.operations?.[operation.id] || { stage: 0 };
  const choosing = r.stage === operation.choiceAfter + 1 && !r.choice;
  $('operation-title').textContent = choosing ? 'One route. Real consequences.' : 'Stage secured.';
  $('operation-copy').textContent = choosing
    ? operation.choicePrompt
    : 'Your checkpoint is saved. Continuing starts a new deployment at the next stage; leaving here costs no life.';
  $('operation-choices').innerHTML = choosing
    ? Object.entries(operation.choices)
        .map(
          ([id, c]) =>
            `<button class="operation-choice" data-operation-choice="${id}"><strong>${c.name}</strong><span>${c.description}</span><small>Confirm this permanent choice →</small></button>`
        )
        .join('')
    : '';
  $('operation-next').hidden = choosing;
  $('operation-next').onclick = () => {
    $('operation-dialog').close();
    selectedChapter = chapters.find((c) => c.id === operation.id);
    startBattle();
  };
  $('operation-choices')
    .querySelectorAll('button')
    .forEach(
      (button) =>
        (button.onclick = () => {
          progress = chooseOperation(progress, operation.id, button.dataset.operationChoice);
          save();
          showOperationTransition(operation);
        })
    );
  $('operation-lobby').onclick = () => {
    $('operation-dialog').close();
    returnToLobby();
  };
  if (!$('operation-dialog').open) {
    if (document.fullscreenElement)
      document
        .exitFullscreen()
        .catch(() => {})
        .finally(() => $('operation-dialog').showModal());
    else $('operation-dialog').showModal();
  }
}

$('operation-dialog').addEventListener('cancel', (event) => {
  event.preventDefault();
  $('operation-dialog').close();
  returnToLobby();
});

$('training-hub-button').onclick = () => {
  $('training-drills').innerHTML = Object.entries(drills)
    .map(
      ([id, d]) =>
        `<button class="operation-choice" data-drill="${id}">${heroThumb(id === 'squad' ? 'rex' : id === 'reflect' && ['rex', 'padme'].includes(progress.hero) ? 'anakin' : progress.hero, 'drill-image')}<strong>${d.name}</strong><span>${d.copy}</span></button>`
    )
    .join('');
  $('training-drills')
    .querySelectorAll('button')
    .forEach(
      (button) =>
        (button.onclick = () => {
          let hero = progress.hero;
          const lesson = button.dataset.drill;
          if (lesson === 'squad') hero = 'rex';
          if (lesson === 'reflect' && ['rex', 'padme'].includes(hero)) hero = 'anakin';
          practiceRequest = { hero, lesson };
          $('training-hub').close();
          startBattle();
        })
    );
  $('training-hub').showModal();
};

function applyChapterFilter() {
  const query = $('chapter-search').value.toLowerCase().trim();
  for (const button of $('chapter-track').querySelectorAll('button')) {
    const m = getMission(button.dataset.chapter);
    button.hidden =
      !!(query && !`${m.title} ${m.location}`.toLowerCase().includes(query)) ||
      ($('hide-cleared').checked && progress.completed.includes(m.id));
  }
}
$('chapter-search').oninput = applyChapterFilter;
$('hide-cleared').onchange = applyChapterFilter;
$('field-guide-button').onclick = () => {
  $('enemy-guide-entries').innerHTML = Object.entries(enemyGuide)
    .map(
      ([id, e]) =>
        `<article class="guide-entry" data-enemy-reference="${id}"><h3>${progress.discovered.includes(id) ? e.name : 'Unidentified opposition'}</h3><p>${progress.discovered.includes(id) ? e.counter : 'Encounter this unit in the field to record its tactics.'}</p></article>`
    )
    .join('');
  renderEnemyReferences($('enemy-guide-entries'), progress.discovered);
  $('enemy-guide-entries').insertAdjacentHTML('beforeend', bossGallery());
  $('enemy-field-guide').showModal();
};
function renderBindings() {
  $('keybinding-editor').innerHTML = Object.entries(bindingNames)
    .map(
      ([key, name]) =>
        `<label>${name}<select data-bind="${key}">${bindingOptions.map((value) => `<option value="${value}" ${preferences.bindings[key] === value ? 'selected' : ''}>${keyLabel(value)}</option>`).join('')}</select></label>`
    )
    .join('');
  $('keybinding-editor')
    .querySelectorAll('select')
    .forEach(
      (select) =>
        (select.onchange = () => {
          const values = { ...preferences.bindings, [select.dataset.bind]: select.value };
          if (new Set(Object.values(values)).size !== Object.values(values).length) {
            $('binding-status').textContent =
              'That key is assigned to another action. Change its existing assignment first.';
            renderBindings();
            return;
          }
          preferences.bindings = values;
          if (view) {
            view.bindings = values;
            view.keys.clear();
            view.taps.clear();
          }
          savePreferences();
          $('binding-status').textContent = 'Bindings saved.';
        })
    );
}
$('reset-bindings').onclick = () => {
  preferences.bindings = { ...defaultBindings };
  if (view) view.bindings = preferences.bindings;
  savePreferences();
  renderBindings();
};
$('volume-preference').oninput = () => {
  preferences.volume = Number($('volume-preference').value);
  combatAudio.volume = preferences.volume;
  saveCombatSoundSettings({ volume: preferences.volume });
  savePreferences();
};
$('shake-preference').oninput = () => {
  preferences.shake = Number($('shake-preference').value);
  if (view) view.shakeScale = preferences.shake;
  savePreferences();
};
if (loadedChronicle.recovered)
  $('save-status').textContent =
    'Recovered the latest valid chronicle from its automatic backup. ' +
    (hasUnlimitedLives(progress.difficulty)
      ? 'Completed progress stays saved after defeat.'
      : 'Interrupted deployments keep completed progress.');

function showFieldConversation(state) {
  if ($('field-conversation').open) return;
  setDialogArt($('field-conversation'), getMission(state.chapterId, state.routeId));
  $('field-conversation').querySelector('h2').textContent = 'A minute before the next wave.';
  $('field-conversation').querySelector('p:not(.eyebrow)').textContent =
    'The local caretaker can lead you to a treatment shelter, or share a service route that delays the next patrol. This affects this deployment only.';
  $('field-conversation').querySelector('[data-talk="route"]').textContent =
    'Use the service route · +35 energy, scan, delay reinforcements';
  $('field-conversation').querySelector('[data-talk="shelter"]').textContent =
    'Find shelter · heal 30 vitality';
  if (state.setpiece?.type === 'evac') {
    $('field-conversation').querySelector('h2').textContent = 'Twelve seconds without gunfire.';
    $('field-conversation').querySelector('p:not(.eyebrow)').textContent =
      'A local security officer offers a twelve-second ceasefire in return for the seized cargo manifest. Attacking breaks the agreement. Or retain the manifest and take medical supplies.';
    $('field-conversation').querySelector('[data-talk="route"]').textContent =
      'Surrender the manifest · twelve-second ceasefire';
    $('field-conversation').querySelector('[data-talk="shelter"]').textContent =
      'Keep the manifest · heal 30 vitality';
  }
  view.setPaused(true);
  $('field-conversation')
    .querySelectorAll('[data-talk]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          resolveConversation(state, b.dataset.talk);
          $('field-conversation').close();
          view.setPaused(false);
        })
    );
  $('field-conversation').showModal();
}
$('field-conversation').addEventListener('cancel', (e) => {
  e.preventDefault();
  if (view) {
    view.state.conversation.requested = false;
    $('field-conversation').close();
  }
});

const chronicleTools = installChronicleTools({ getProgress: () => progress, getView: () => view });
$('chronicle-tools-button').onclick = chronicleTools.openArchive;
$('photo-mode-button').onclick = chronicleTools.openPhoto;
for (const [id, key] of [
  ['assist-speed', 'assistSpeed'],
  ['toggle-guard', 'toggleGuard'],
  ['aim-assist', 'aimAssist'],
])
  $(id).onchange = () => {
    preferences[key] = key === 'assistSpeed' ? Number($(id).value) : $(id).checked;
    if (view) {
      view[key] = preferences[key];
      view.guardLatched = false;
      view.state.assisted = true;
    }
    savePreferences();
  };

if (freeplayMode) {
  document.body.classList.add('freeplay-session');
  const banner = document.createElement('section');
  banner.className = 'geonosis-launch';
  banner.id = 'freeplay-session-intro';
  banner.innerHTML =
    '<div><p class="eyebrow">FREEPLAY / DISPOSABLE SESSION</p><h2>Play your own way.</h2><p>Your selected difficulty changes the combat. Replay freely; campaign saves and permanent consequences are untouched.</p></div><a href="freeplay.html">Choose another mission →</a>';
  banner.querySelector('h2').textContent = `Freeplay · ${getDifficulty(progress.difficulty).name}`;
  $('campaign-lobby').prepend(banner);
  for (const id of [
    'new-campaign-top',
    'new-campaign',
    'new-campaign-battle',
    'export-save',
    'chronicle-tools-button',
  ]) {
    const element = $(id);
    if (element) element.hidden = true;
  }
  document.querySelector('label.import-save')?.setAttribute('hidden', '');
  save();
}

if (hubSide) {
  const home = document.createElement('a');
  home.href = shipReturnURL(`hub.html?side=${hubSide}`, state.heroId);
  home.addEventListener('click', () => {
    home.href = shipReturnURL(`hub.html?side=${hubSide}`, state.heroId);
  });
  home.className = 'text-button';
  home.textContent = '← Return to ship';
  document.querySelector('header nav')?.prepend(home);
}

if (freeplayMode && freeplayParams.get('autodeploy') === '1' && fleetMissionContext()) {
  startBattle();
  view?.setPaused(false);
}
