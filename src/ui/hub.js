import { renderOperation } from './ship/operation-builder.js';
import { operationsView } from './ship/operations-view.js';
import { heroAliases } from './hero-aliases.js';
import { weeklyMission, missionPace } from '../story/weekly-mission.js';
import { storyEpilogues } from '../story/story-epilogues.js';
import { renderStoryEpilogues } from './story-epilogue-panel.js';
import { applyQolDisplay, installQolDisplay } from './qol-display.js';
import { readQol, writeQol } from './qol-preferences.js';
import { node, button } from './ship/ship-dom.js';
import { renderPlayerMenu } from './ship/player-menu.js';
import { renderShipIntroduction } from './ship/ship-first-visit.js';
import { renderStationDirectory } from './ship/ship-station-directory.js';
import { arrangeStationPanel } from './station-layout.js';
import { nextAdviserMission, missionAdvisers } from './mission-advisers.js';
import { installGamepad } from '../input/gamepad-controls.js';
import { updatePauseSettings } from './pause-settings.js';
import { applyShipReturn } from './ship-return.js';
import { createVoiceAudio } from '../audio/voice-audio.js';
import { storyTrails } from '../story/story-trails.js';
import { playerSaves, completePlayerIntroduction } from '../story/player-saves.js';
import { keepGameHostAwake } from '../game/game-host.js';
import { getBattleDifficulty } from '../combat/frontlines-difficulty.js';
import { crewBriefing, crewTopics } from './crew-briefings.js';
import {
  loadFleet,
  saveFleet,
  storyFor,
  fleetStories,
  switchFleetSide,
  launchFleetMission,
  settleFleetMission,
  sideFor,
} from '../story/fleet-state.js';
import { heroes, chapters, getMission, getDifficulty } from '../story/campaign.js';
import { portraitFor } from './portraits.js';
import { chapterPresentation, freeplayURL } from '../story/frontlines-campaign.js';

try {
  playerSaves();
} catch {}
const elementById = (id) => document.getElementById(id);
const shipView = elementById('ship-view');
const shipDialog = elementById('ship-dialog');
const params = new URLSearchParams(location.search);
const state = loadFleet();
const requestedSide = params.get('side');
if (['light', 'dark'].includes(requestedSide) && requestedSide !== state.side)
  switchFleetSide(state, requestedSide);
applyShipReturn(state, params);
applyQolDisplay();
const roster = heroes.filter((h) => sideFor(h.id) === state.side);
if (!roster.some((h) => h.id === state.hero)) state.hero = state.side === 'light' ? 'yoda' : 'maul';
let world = null;
let isDragging = false;
let capturedPointerId = null;
let previousPointerX = 0;
let traveling = false;
const pressedKeys = new Set();
const voices = createVoiceAudio({ hero: state.hero, onSettings: () => pressedKeys.clear() });
addEventListener('pagehide', () => voices.dispose(), { once: true });
function persist() {
  try {
    saveFleet(state);
    elementById('storage-note').textContent = '';
    return true;
  } catch (error) {
    if (error.message.includes('another tab') || error.message.includes('different tab')) {
      notify(error.message);
      return false;
    }
    const message = error.message.includes('saved data')
      ? error.message
      : error.name === 'QuotaExceededError'
        ? 'Browser storage is full. Free space before deploying to save your progress.'
        : 'Browser storage is unavailable. Enable it before deploying so your fleet progress can be saved.';
    elementById('storage-note').textContent = message;
    if (shipDialog.open) notify(message);
    return false;
  }
}

function notify(text) {
  if (shipDialog.open) {
    document.getElementById('service-error')?.remove();
    const message = node('p', text, 'service-error');
    message.id = 'service-error';
    message.setAttribute('role', 'alert');
    elementById('dialog-content').prepend(message);
    return;
  }
  elementById('hub-error').textContent = text;
  elementById('hub-error').hidden = false;
  setTimeout(() => (elementById('hub-error').hidden = true), 4500);
}
function refreshStatus() {
  elementById('ship-name').textContent =
    state.side === 'light' ? 'Venator · Dawnwatch' : 'Separatist dreadnought · Obsidian';
  elementById('ship-faction').textContent =
    state.side === 'light' ? 'REPUBLIC / FLEET COMMAND' : 'SEPARATIST / INDEPENDENT OPERATIVES';
  const missionCount = storyFor(state).length;
  const missionNumber = Math.min(missionCount, state.story.step + 1);
  const storyLabel = state.side === 'light' ? 'story' : 'dark story';
  elementById('balance').textContent =
    `${state.credits} fleet credits · ${storyLabel} ${missionNumber} / ${missionCount}`;
  const last = state.last;
  if (last) {
    elementById('welcome').textContent = last.won
      ? 'Welcome home, Commander.'
      : 'Regroup. We’re still here.';
    elementById('return-copy').textContent =
      `${getMission(last.chapter)?.title || 'Last deployment'} · ${last.won ? 'successful extraction' : 'operation lost'}. ${last.won ? 'The crew has something to celebrate.' : 'Refit before your next attempt.'}`;
  }
}
function beginTravel() {
  traveling = true;
  for (const element of document.querySelectorAll('.ship-header, #ship-status'))
    element.inert = true;
}
function cancelDrag() {
  isDragging = false;
  pressedKeys.clear();
  if (capturedPointerId !== null && shipView.hasPointerCapture(capturedPointerId))
    shipView.releasePointerCapture(capturedPointerId);
  capturedPointerId = null;
}
function close() {
  cancelDrag();
  shipDialog.close();
  shipView.focus({ preventScroll: true });
}
elementById('close-dialog').onclick = close;
shipView.tabIndex = 0;
shipDialog.addEventListener('close', () => {
  if (elementById('dialog-label').textContent === 'CREW / DECK BRIEFING') voices.reset(state.hero);
  shipView.focus({ preventScroll: true });
});
shipDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  close();
});
function open(title, label = 'FLEET SERVICES') {
  cancelDrag();
  if (elementById('dialog-label').textContent === 'CREW / DECK BRIEFING') voices.reset(state.hero);
  pressedKeys.clear();
  elementById('dialog-heading').textContent = title;
  elementById('dialog-label').textContent = label;
  shipDialog.querySelector('.station-action-dock')?.remove();
  shipDialog.classList.remove('station-dialog');
  elementById('dialog-content').replaceChildren();
  queueMicrotask(() => arrangeStationPanel(elementById('dialog-content')));
  if (!shipDialog.open) shipDialog.showModal();
  return elementById('dialog-content');
}
function difficultySelect(value = 'story') {
  const select = node('select');
  select.setAttribute('aria-label', 'Mission difficulty');
  for (const [id, name] of [
    ['story', 'Easy'],
    ['standard', 'Medium'],
    ['master', 'Hard'],
    ['nightmare', 'Nightmare'],
  ])
    select.add(new Option(name, id));
  select.value = value;
  return select;
}
function pendingActions(container) {
  if (!state.pending) return false;
  const pending = state.pending;
  container.append(
    node('h3', 'Deployment in progress'),
    node(
      'p',
      `You left ${getMission(pending.chapter).title} before returning to this ship. Resume it or record a withdrawal before choosing another deployment.`,
      'subtle'
    )
  );
  const row = node('div', undefined, 'panel-actions');
  row.append(
    button('Resume deployment', () => {
      const url = new URL(
        pending.url ||
          freeplayURL(
            getMission(pending.chapter),
            pending.mode === 'story' ? state.story.difficulty : 'story'
          ),
        location.href
      );
      url.searchParams.set('resume', '1');
      url.searchParams.set('fleet', pending.id);
      url.searchParams.set('hub', pending.side);
      location.href = url.href;
    }),
    button('Record withdrawal', () => {
      const p = new URLSearchParams({ fleet: pending.id, practiceChapter: pending.chapter });
      const result = settleFleetMission(false, p);
      if (!result) return notify('The pending deployment could not be settled.');
      Object.assign(state, loadFleet());
      refreshStatus();
      briefing();
    })
  );
  container.append(row);
  return true;
}
function deploy(chapter, difficulty, mode, week) {
  try {
    const url = launchFleetMission(state, chapter, difficulty, mode);
    state.pending.url = url;
    state.pending.startedAt = Date.now();
    if (Number.isInteger(week)) state.pending.week = week;
    if (!persist()) return;
    close();
    beginTravel();
    elementById('ship-transition').classList.add('launch-film');
    elementById('ship-transition').querySelector('h2').textContent =
      'Departure cleared · next stop, the mission.';
    elementById('ship-transition').hidden = false;
    if (world)
      world.depart(() => {
        location.href = url;
      });
    else location.href = url;
  } catch (error) {
    notify(error.message);
  }
}
function briefing() {
  const content = open(
    state.side === 'light' ? 'Republic story' : 'Dark-side story',
    'COMMAND / STORY DEPLOYMENT'
  );
  if (pendingActions(content)) return;
  if (state.story.step >= storyFor(state).length) {
    content.append(
      node('h3', 'The fleet operation is complete.'),
      node(
        'p',
        'The crew made it home. The operation log keeps the chapters you cleared; Freeplay remains available.',
        'subtle'
      )
    );
  } else {
    const entry = storyFor(state)[state.story.step],
      chapter = getMission(entry.chapter),
      hero = heroes.find((h) => h.id === chapter.hero),
      lead = node('div', undefined, 'story-lead'),
      image = node('img');
    image.src = portraitFor(hero.id);
    image.alt = hero.name;
    const copy = node('div');
    copy.append(
      node('p', `${entry.year} / CHAPTER ${state.story.step + 1} / ${hero.name}`, 'eyebrow'),
      node('h3', entry.title),
      node('p', entry.text),
      node('p', entry.next, 'subtle'),
      node('small', missionPace(chapter, state.history, state.story.difficulty), 'chapter-pace')
    );
    lead.append(image, copy);
    content.append(lead);
    const route = node('div', undefined, 'story-route');
    route.setAttribute(
      'aria-label',
      `Fleet story chapter ${state.story.step + 1} of ${storyFor(state).length}`
    );
    storyFor(state).forEach((e, i) => {
      const item = node('span');
      item.dataset.state = state.story.completedHeroes.includes(getMission(e.chapter).hero)
        ? 'complete'
        : i === state.story.step
          ? 'active'
          : 'pending';
      item.title = e.title;
      route.append(item);
    });
    content.append(route);
    const actions = node('div', undefined, 'panel-actions'),
      difficulty = difficultySelect(state.story.difficulty);
    difficulty.disabled = false;
    const launch = button(`Deploy as ${hero.name} →`, () =>
      deploy(chapter.id, difficulty.value, 'story')
    );

    actions.append(difficulty, launch);
    const rulesNote = node('p', undefined, 'subtle');
    function describeRules() {
      copy.querySelector('.chapter-pace').textContent = missionPace(
        chapter,
        state.history,
        difficulty.value
      );
      rulesNote.textContent = `${getBattleDifficulty(difficulty.value).description}. Progress is kept after defeat. Change difficulty at any time; completed chapters stay saved.`;
    }
    difficulty.onchange = () => {
      state.story.difficulty = difficulty.value;
      persist();
      describeRules();
    };
    describeRules();
    content.append(actions, rulesNote);
  }
  content.append(
    button('Character field assignments', fieldAssignments),
    button('Operation log', showLog)
  );
}
function showLog() {
  const content = open('Fleet operation log');
  operationsView(content, state, storyFor(state)[state.story.step], { briefing, frontline, space });
  const facilities = node('details');
  facilities.append(
    node('summary', 'Ship facilities · ' + state.credits + ' fleet credits'),
    node('p', 'Each milestone lights a pair of gold deck stripes. Credits stay in your balance.')
  );
  for (const [threshold, name, action] of [
    [
      35,
      'Training · practise with your current hero',
      () => {
        location.href = 'practice.html?hero=' + encodeURIComponent(state.hero);
      },
    ],
    [120, 'Hangar · open fighter loadouts', space],
    [
      240,
      'Simulation room · repeat the last deployment',
      () => {
        const last = state.last;
        if (!last || state.pending) return freeplay();
        missionBriefing(getMission(last.chapter, last.routeId), 'standard');
      },
    ],
  ]) {
    const control = button(
      name + (state.credits < threshold ? ' · ' + threshold + ' credits' : ''),
      action
    );
    control.disabled = state.credits < threshold;
    facilities.append(control);
  }
  content.append(facilities, node('h3', 'Recent routes and outcomes'));
  if (!state.history.length)
    content.append(
      node('p', 'No deployments recorded yet. Your first chapter is waiting at the briefing table.')
    );
  for (const record of [...state.history].reverse()) {
    const card = node('article', undefined, 'service-card');
    card.append(
      node('h3', getMission(record.chapter)?.title || 'Deployment'),
      node(
        'p',
        `${record.won ? 'Completed' : 'Lost'} · ${record.mode === 'story' ? 'Fleet story' : record.mode === 'character' ? 'Character story' : 'Freeplay'} · ${heroes.find((h) => h.id === record.hero)?.name || record.hero}`
      )
    );
    const mission = getMission(record.chapter, record.routeId);
    const details = node('details');
    details.append(node('summary', mission.routeName + ' · ' + mission.location));
    if (record.won && mission.victory) details.append(node('p', mission.victory));
    if (Array.isArray(record.casualties) && record.casualties.length)
      details.append(node('p', 'Squad lost · ' + record.casualties.join(', ')));
    const visited = state.history
      .filter((r) => r.chapter === record.chapter && r.won)
      .map((r) => r.routeId);
    for (const route of mission.routes || [])
      if (visited.includes(route.id)) details.append(node('p', 'Cleared → ' + route.name));
    card.append(details);
    content.append(card);
  }
}
function freeplay() {
  const content = open('Freeplay', 'SIMULATIONS / ALL CHARACTERS');
  if (pendingActions(content)) return;
  content.append(
    node(
      'p',
      'Choose a character, mission and difficulty. Simulations never change story outcomes. Jango and Plagueis keep their pre-war and What If settings.',
      'subtle'
    )
  );
  const controls = node('div', undefined, 'mission-controls'),
    character = node('select'),
    difficulty = difficultySelect(),
    search = node('input'),
    list = node('div', undefined, 'mission-list'),
    count = node('p', undefined, 'subtle');
  character.setAttribute('aria-label', 'Freeplay character');
  character.add(new Option('All characters', 'all'));
  [...heroes]
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((h) => character.add(new Option(h.name, h.id)));
  const savedFilters = readQol().freeplayFilters?.[state.side] || {};
  character.value = [...character.options].some((o) => o.value === savedFilters.hero)
    ? savedFilters.hero
    : 'all';
  const type = node('select');
  type.setAttribute('aria-label', 'Mission type');
  for (const [id, label] of [
    ['all', 'All missions'],
    ['boss', 'Boss fights only'],
    ['field', 'Field missions'],
  ])
    type.add(new Option(label, id));
  search.placeholder = 'Search missions or planets';
  search.setAttribute('aria-label', 'Search missions');
  if ([...type.options].some((o) => o.value === savedFilters.type)) type.value = savedFilters.type;
  if ([...difficulty.options].some((o) => o.value === savedFilters.difficulty))
    difficulty.value = savedFilters.difficulty;
  search.value = typeof savedFilters.search === 'string' ? savedFilters.search.slice(0, 100) : '';
  controls.append(
    character,
    type,
    difficulty,
    search,
    button('Reset filters', () => {
      character.value = type.value = 'all';
      difficulty.value = 'story';
      search.value = '';
      render();
    })
  );
  renderOperation(content, { deploy, difficulty, notify });
  const challenge = weeklyMission(chapters);
  if (challenge) {
    const { week, chapter, difficulty } = challenge;
    const info = node('details');
    const runs = state.history.filter(
      (r) => r.week === week && r.chapter === chapter.id && r.won && r.at > r.startedAt
    );
    const best = Math.min(...runs.map((r) => Math.ceil((r.at - r.startedAt) / 1000)));
    info.append(
      node('summary', 'Weekly challenge · ' + chapter.title),
      node(
        'p',
        heroes.find((h) => h.id === chapter.hero).name +
          ' · ' +
          chapter.location +
          ' · ' +
          (difficulty === 'master' ? 'Hard' : 'Medium') +
          ' · Changes Monday UTC'
      ),
      node(
        'p',
        'Try to beat your time. Time includes pauses.' +
          (runs.length ? ' Recent best · ' + best + ' s' : '')
      ),
      button('Start weekly challenge', () => deploy(chapter.id, difficulty, 'freeplay', week))
    );
    content.append(info);
  }
  content.append(controls, count, list);
  function render() {
    list.replaceChildren();
    const query = search.value.toLowerCase();
    const heroNames = new Map(heroes.map((h) => [h.id, h.name + ' ' + heroAliases(h.id)]));
    const visible = chapters.filter(
      (c) =>
        (character.value === 'all' || c.hero === character.value) &&
        (type.value === 'all' || (type.value === 'boss') === !!c.deployment?.boss) &&
        `${c.title} ${c.location} ${heroNames.get(c.hero)}`.toLowerCase().includes(query)
    );
    writeQol({
      freeplayFilters: {
        ...(readQol().freeplayFilters || {}),
        [state.side]: {
          hero: character.value,
          type: type.value,
          difficulty: difficulty.value,
          search: search.value.slice(0, 100),
        },
      },
    });
    count.textContent = `${visible.length} missions · story progress is preserved`;
    for (const chapter of visible) {
      const mission = getMission(chapter.id),
        tile = button('', () => missionBriefing(chapter, difficulty.value));
      tile.className = 'mission-tile';
      const image = node('img');
      image.src = portraitFor(chapter.hero);
      image.alt = '';
      image.loading = 'lazy';
      const copy = node('span');
      copy.append(
        node('small', `${chapter.location} / ${chapterPresentation(mission)}`),
        node('strong', chapter.title),
        node(
          'em',
          [
            chapter.era || 'Original encounter',
            missionPace(mission, state.history, difficulty.value),
          ]
            .filter(Boolean)
            .join(' · ')
        )
      );
      tile.append(image, copy);
      list.append(tile);
    }
    if (!visible.length) list.append(node('p', 'No missions match. Try another search.', 'subtle'));
  }
  character.onchange = render;
  type.onchange = difficulty.onchange = render;
  search.oninput = render;
  render();
}
function missionBriefing(chapter, selectedDifficulty) {
  const content = open(chapter.title, 'SIMULATION / MISSION BRIEFING');
  const hero = heroes.find((h) => h.id === chapter.hero),
    lead = node('div', undefined, 'story-lead'),
    image = node('img'),
    copy = node('div');
  image.src = portraitFor(hero.id);
  image.alt = hero.name;
  const ruleDescription = node('p', undefined, 'subtle');
  const description = node('p'),
    routeLabel = node('p', undefined, 'eyebrow');
  copy.append(routeLabel, node('h3', hero.name), description);
  lead.append(image, copy);
  content.append(lead);
  const controls = node('div', undefined, 'panel-actions'),
    difficulty = difficultySelect(selectedDifficulty),
    route = node('select');
  route.setAttribute('aria-label', 'Mission route');
  for (const choice of chapter.routes || [])
    route.add(new Option(choice.name || choice.label || choice.id, choice.id));
  function describe() {
    const mission = getMission(chapter.id, route.value);
    routeLabel.textContent = `${chapter.location} / ${chapterPresentation(mission)}`;
    description.textContent = mission.briefing || chapter.briefing;
    const rules = getDifficulty(difficulty.value);
    ruleDescription.textContent = chapterPresentation(mission).startsWith('3D')
      ? getBattleDifficulty(difficulty.value).description
      : `${Math.round(rules.incoming * 100)}% incoming damage · ${Math.round(rules.enemyHealth * 100)}% enemy health · specialist timing follows this difficulty.`;
  }
  route.onchange = describe;
  difficulty.onchange = describe;
  describe();
  if (route.options.length) controls.append(route);
  controls.append(
    difficulty,
    button('Launch simulation →', () =>
      deploy(getMission(chapter.id, route.value), difficulty.value, 'freeplay')
    ),
    button('Back to simulations', freeplay)
  );
  content.append(
    controls,
    ruleDescription,
    node(
      'p',
      'A simulation has no permanent story consequences. Fleet equipment applies; a completed deployment awards 35 fleet credits.',
      'subtle'
    )
  );
}

function transfer() {
  const content = open('Transfer to the other ship', 'TRANSIT / TWO COMMAND HUBS'),
    other = state.side === 'light' ? 'dark' : 'light';
  if (pendingActions(content)) return;
  content.append(
    node('h3', other === 'dark' ? 'Separatist dreadnought · Obsidian' : 'Venator · Dawnwatch'),
    node(
      'p',
      'Switch ships to continue the other story. Republic and dark-side chapters save their progress and difficulty independently. The dark-side dossier includes clearly marked pre-war and What If prologues; its characters do not all share an allegiance or timeline.',
      'subtle'
    ),
    button('Board transfer shuttle →', () => {
      switchFleetSide(state, other);
      if (!persist()) return;
      close();
      beginTravel();
      elementById('ship-transition').classList.add('launch-film');
      elementById('ship-transition').hidden = false;
      const destination = `hub.html?side=${other}&transfer=1`;
      if (world)
        world.depart(() => {
          location.href = destination;
        });
      else location.href = destination;
    })
  );
}
function players() {
  renderPlayerMenu({
    open,
    notify,
    close,
    depart: () => {
      pressedKeys.clear();
      beginTravel();
    },
  });
}
function modeIntroduction() {
  renderShipIntroduction({
    open,
    onFinish: (guide) => {
      completePlayerIntroduction();
      if (guide) world?.trackStation('briefing');
      close();
    },
  });
}

function epilogues(hero) {
  voices.reset(state.hero);
  renderStoryEpilogues(
    open('Story epilogues', 'STORY / RECORDED DEBRIEFS'),
    storyEpilogues(state, state.side, storyFor(state)),
    hero
  );
}
function crewConversation(person) {
  if (person.epilogueHero) {
    epilogues(person.epilogueHero);
    return;
  }
  const content = open(
    person.name,
    person.archive ? 'MISSION / ARCHIVE PROJECTION' : 'CREW / DECK BRIEFING'
  );
  const controls = node('div', undefined, 'panel-actions');
  const response = node('p', undefined, 'crew-response');
  const choices = [];
  function showTopic(topic) {
    const route = storyFor(state);
    const chapter = nextAdviserMission(state, route);
    const message = crewBriefing(
      person,
      {
        side: state.side,
        missionTitle: chapter?.title,
        chapter,
        pending: !!state.pending,
        complete: state.story.step >= route.length,
        lastWon: state.last?.won,
      },
      topic
    );
    response.textContent = message?.text || 'No briefing available.';
    voices.reset(state.hero);
    if (message && !person.archive)
      voices.emit('crew', { speaker: 'crew-' + person.id, pool: state.side + '-' + message.topic });
    for (const [id, control] of choices) control.setAttribute('aria-pressed', String(id === topic));
  }
  for (const topic of crewTopics) {
    const control = button(topic.label, () => showTopic(topic.id));
    choices.push([topic.id, control]);
    controls.append(control);
  }
  content.append(node('p', person.role, 'subtle'), controls, response);
  showTopic('assignment');
  if (person.archive) content.append(button('View current fleet orders', briefing));
  if (person.id === 'satine') {
    content.append(
      node('p', 'Optional relief simulations · story progress is unchanged.', 'subtle')
    );
    for (const id of ['story-obiwan-1', 'story-obiwan-3']) {
      const chapter = getMission(id);
      if (chapter) content.append(button(chapter.title, () => missionBriefing(chapter, 'medium')));
    }
  }
}
function crewDirectory() {
  const content = open('Mission advisers', 'DECK / ARCHIVES');
  content.append(
    node(
      'p',
      'Speak with a mission adviser, or approach their hologram on the deck and press F.',
      'subtle'
    )
  );
  const contacts = node('div', undefined, 'panel-actions');
  for (const person of world?.crew || [])
    contacts.append(button(`${person.name} · ${person.role}`, () => crewConversation(person)));
  content.append(
    contacts,
    button('Story epilogues', () => epilogues())
  );
}
function stationDirectory() {
  renderStationDirectory({ open, close, world, visit: interactWithTarget });
}

function help() {
  const content = open('Your home between deployments', 'DECK / CONTROLS');
  installQolDisplay(content);
  content.append(
    node('h3', 'WASD or arrow keys · move'),
    node(
      'p',
      'Shift runs. Hold and drag on the deck to turn the camera. F opens a nearby station or crew briefing. Escape opens the menu or closes a panel. Walk to the illuminated Next mission, Freeplay, Boss Battle, Kaiju Clash, Arena stations.'
    ),
    node('h3', 'One fleet, several perspectives'),
    node(
      'p',
      'The Republic briefing table starts a linear fleet story that changes playable characters between chapters. The story chooses your leader and mission. Freeplay offers every character and mission without changing the story. Ship transfers, repeat simulations and welcome-home dances do not change established lore.'
    ),
    button('Combat practice', () => {
      location.href = 'practice.html';
    }),
    button('Hero field guide', () => {
      location.href = 'hero-guide.html';
    }),
    button('Field reference', () => {
      location.href = 'field-reference.html';
    }),
    button('Modes & first steps', modeIntroduction),
    button('Find a station', stationDirectory),
    button('Objectives & operation log', showLog),
    button('Arena setup', arena),
    button('Mission advisers', crewDirectory),
    button('Story epilogues', () => epilogues()),
    button('Players & saves', players)
  );
}
async function loadStation(title, label, load) {
  const content = open(title, label);
  const pending = node('p', 'Loading ' + title + '…', 'subtle');
  content.append(pending);
  try {
    const render = await load();
    if (!pending.isConnected || !shipDialog.open) return;
    pending.remove();
    render(content, state.side, state.hero);
    arrangeStationPanel(content);
  } catch (error) {
    if (content.contains(pending) || elementById('dialog-heading').textContent === title)
      content.replaceChildren(
        node('p', error.message),
        button('Retry', () => loadStation(title, label, load))
      );
  }
}
function space() {
  return loadStation('Starfighter Operations', 'FLIGHT DECK / RISHI BLOCKADE', () =>
    import('../modes/starfighter/space-menu.js').then((m) => m.renderSpaceMenu)
  );
}
function frontline() {
  return loadStation('Frontline Assault', 'WAR ROOM / SECTOR OPERATIONS', () =>
    import('../modes/frontline/frontline-menu.js').then((m) => m.renderFrontlineMenu)
  );
}
function fieldAssignments() {
  const content = open('Character field assignments', 'STORY / RECOVERED ARCHIVES');
  content.append(
    node(
      'p',
      'Tracking is now part of character stories. These earlier assignments also extend each side’s story route; Freeplay lets you revisit them without changing campaign progress.'
    )
  );
  for (const trail of storyTrails) {
    const card = node('article', null, 'service-card');
    card.append(
      node('h3', trail.title),
      node('p', trail.briefing),
      button('Play as ' + heroes.find((hero) => hero.id === trail.hero).name, () =>
        deploy(getMission(trail.id), state.story.difficulty, 'freeplay')
      )
    );
    content.append(card);
  }
}

function bossBattle() {
  return loadStation('Boss Battle', 'SIMULATOR / CHARACTER DUELS', () =>
    import('../modes/boss-battle/boss-battle-menu.js').then((m) => m.renderBossBattleMenu)
  );
}
function hungerGames() {
  const content = open('Hunger Games', 'SIMULATOR / STAR WARS ARENA');
  content.append(
    node(
      'p',
      'Draw familiar heroes into a live 3D arena. Watch them make alliances, take risks and fight to survive—or direct the story with your own events.'
    ),
    node(
      'p',
      'Choose a battleground and draft 2–24 tributes. Direct each event, send threats from the map or let autoplay decide the winner. Open the arena menu to save.'
    ),
    button('Enter Hunger Games →', () => {
      location.href = 'hunger-games.html';
    })
  );
}
function kaijuClash() {
  return loadStation('Kaiju Clash', 'SIMULATOR / COLOSSAL ENCOUNTERS', () =>
    import('../modes/kaiju/kaiju-menu.js').then((m) => m.renderKaijuMenu)
  );
}
function arena() {
  return loadStation('Arena', 'SIMULATOR / ENDLESS SURVIVAL', () =>
    import('../modes/arena/arena-form.js').then((m) => m.renderArenaSetup)
  );
}

const stationActions = {
  online: () => {
    location.href = 'online.html?side=' + state.side;
  },
  space,
  frontline,
  arena,
  briefing,
  freeplay,
  transfer,
  bossBattle,
  filmCreator: () => {
    location.href = 'film-creator.html';
  },
  hungerGames,
  kaijuClash,
};
elementById('ship-help').onclick = help;
elementById('player-saves').onclick = players;
async function initializeDeck() {
  elementById('deck-progress').textContent = 'Building the flight deck…';
  if (traveling) return;
  try {
    const { createHubWorld } = await import('../world/locations/hub-world.js');
    if (traveling) return;
    voices.reset(state.hero);
    voices.emit('ship');
    world = createHubWorld(
      shipView,
      state.side,
      state.hero,
      (near) => {
        elementById('interact-prompt').hidden = !near;
        elementById('interact-prompt').textContent = near ? `F · ${near.name}` : '';
      },
      missionAdvisers(
        state.side,
        nextAdviserMission(state, storyFor(state)),
        storyEpilogues(state, state.side, storyFor(state)).at(-1)
      ),
      state.credits
    );
    if (params.has('return') || params.has('shipHero')) {
      const last = readQol().lastStation?.[state.side];
      if (typeof last === 'string') world.trackStation(last);
    }
  } catch (error) {
    elementById('deck-loading').hidden = true;
    elementById('hub-error').textContent =
      `The ship renderer could not start: ${error.message}. Try reloading with hardware acceleration enabled.`;
    elementById('hub-error').hidden = false;
  }
}
const choosePlayerOnEntry = !['return', 'transfer', 'player', 'panel'].some((key) =>
  params.has(key)
);
const quickMode = params.get('panel');
if (Object.hasOwn(stationActions, quickMode) && quickMode !== 'transfer') {
  writeQol({ recentMode: quickMode });
}
if (
  params.has('lite') &&
  ['briefing', 'freeplay', 'arena', 'bossBattle', 'kaijuClash', 'frontline', 'space'].includes(
    quickMode
  ) &&
  !params.has('return') &&
  !params.has('transfer')
) {
  elementById('deck-loading').hidden = true;
  shipDialog.addEventListener(
    'close',
    () => {
      if (!traveling && !shipDialog.open) location.href = 'index.html?directory=1';
    },
    { once: true }
  );
  elementById('close-dialog').textContent = 'Modes · Esc';
  elementById('close-dialog').setAttribute('aria-label', 'Back to modes');
} else if (choosePlayerOnEntry) {
  // Player selection needs neither a WebGL context nor the deck meshes.
  shipDialog.addEventListener(
    'close',
    () => {
      if (!traveling) initializeDeck();
    },
    { once: true }
  );
} else if (params.has('return') || params.has('transfer')) {
  await initializeDeck();
} else {
  requestAnimationFrame(() => initializeDeck());
}

function interactWithTarget(target) {
  voices.sound.interact();
  if (stationActions[target.id]) {
    if (world.stations.some((s) => s.id === target.id)) {
      writeQol({
        recentMode: target.id,
        lastStation: { ...(readQol().lastStation || {}), [state.side]: target.id },
      });
      if (world.trackedStation === target.id) world.trackStation(null);
    }
    stationActions[target.id]();
  } else {
    const person = world.crew.find((member) => member.id === target.id);
    if (person) crewConversation(person);
  }
}

addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !traveling && !shipDialog.open) {
    event.preventDefault();
    help();
    return;
  }
  if (
    traveling ||
    shipDialog.open ||
    /INPUT|SELECT|TEXTAREA/.test(event.target.tagName) ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  if (
    [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyF',
      'ShiftLeft',
    ].includes(event.code)
  )
    event.preventDefault();
  pressedKeys.add(event.code);
  if (event.code === 'KeyF' && !event.repeat && world?.near) {
    interactWithTarget(world.near);
  }
});
addEventListener('keyup', (event) => pressedKeys.delete(event.code));
addEventListener('blur', cancelDrag);
document.addEventListener('visibilitychange', () => pressedKeys.clear());
shipView.addEventListener('pointerdown', (event) => {
  isDragging = true;
  capturedPointerId = event.pointerId;
  previousPointerX = event.clientX;
  shipView.setPointerCapture(event.pointerId);
});
shipView.addEventListener('pointermove', (event) => {
  if (isDragging) {
    world?.turn((previousPointerX - event.clientX) * 0.006);
    previousPointerX = event.clientX;
  }
});
shipView.addEventListener('pointerup', () => (isDragging = false));
shipView.addEventListener('pointercancel', () => (isDragging = false));
refreshStatus();
persist();

keepGameHostAwake();
let homecomingInProgress = false;
function dock(onDone) {
  homecomingInProgress = true;
  elementById('ship-transition').classList.add('launch-film');
  elementById('ship-transition').hidden = false;
  const complete = () => {
    homecomingInProgress = false;
    elementById('ship-transition').hidden = true;
    onDone?.();
    if (params.get('panel') === 'briefing') briefing();
  };
  if (world) world.arrive(complete);
  else complete();
}
if (params.has('return') && state.last) {
  let seen = false;
  try {
    seen = sessionStorage.getItem('fleet-return-seen') === state.last.id;
    sessionStorage.setItem('fleet-return-seen', state.last.id);
  } catch {}
  if (!seen) {
    elementById('ship-transition').querySelector('h2').textContent = state.last.won
      ? 'Transport docked · welcome home.'
      : 'Recovery shuttle docked · regroup.';
    dock(() => world?.celebrate(state.last));
  }
} else if (params.has('transfer')) {
  elementById('ship-transition').querySelector('h2').textContent =
    'Transfer complete · welcome aboard.';
  dock();
}
let previous = performance.now(),
  wasOpen;
function frame(now) {
  const elapsedSeconds = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  const dialogOpen = shipDialog.open;
  if (world && !document.hidden && (!dialogOpen || world.flight)) {
    world.update(
      elapsedSeconds,
      pressedKeys,
      traveling || dialogOpen || voices.settingsOpen,
      voices.speech
    );
    if (!elementById('deck-loading').hidden) {
      document.body.classList.add('deck-ready');
      setTimeout(() => document.body.classList.add('settled-deck'), 7000);
      elementById('deck-loading').hidden = true;
    }
  }
  voices.update(elapsedSeconds, {
    active: !document.hidden && !traveling,
    soundActive: !document.hidden,
    quiet: dialogOpen,
    mood: world?.flight ? 'cinematic' : 'hub',
    flight: world?.flight
      ? 0.35 + 0.6 * Math.sin(Math.PI * Math.min(1, world.flight.time / 1.6))
      : 0,
  });
  if (dialogOpen !== wasOpen) {
    updatePauseSettings(shipDialog, dialogOpen, !dialogOpen);
    wasOpen = dialogOpen;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (!homecomingInProgress && params.get('panel') === 'briefing') briefing();
if (params.get('panel') === 'freeplay') freeplay();
if (params.get('panel') === 'bossBattle') bossBattle();
if (params.get('panel') === 'filmCreator') location.replace('film-creator.html');
if (params.get('panel') === 'hungerGames') hungerGames();
if (params.get('panel') === 'kaijuClash') kaijuClash();
if (params.get('panel') === 'arena') arena();
if (['hunt', 'fieldAssignments'].includes(params.get('panel'))) fieldAssignments();
if (params.get('panel') === 'frontline') frontline();

if (choosePlayerOnEntry) players();

installGamepad(shipView);

addEventListener('mousemove', (e) => {
  if (e.gamepad && !shipDialog.open) world?.turn(-e.movementX * 0.005);
});

if (params.get('panel') === 'space') space();
