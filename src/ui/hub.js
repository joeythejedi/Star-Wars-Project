import { storyEpilogues } from '../story/story-epilogues.js';
import { renderStoryEpilogues } from './story-epilogue-panel.js';
import { applyQolDisplay, installQolDisplay } from './qol-display.js';
import { readQol, writeQol } from './qol-preferences.js';
import { shipDirectory } from './ship-navigation.js';
import { arrangeStationPanel } from './station-layout.js';
import { renderArenaSetup } from '../modes/arena/arena-form.js';
import { nextAdviserMission, missionAdvisers } from './mission-advisers.js';
import { renderSpaceMenu } from '../modes/starfighter/space-menu.js';
import { installGamepad } from '../input/gamepad-controls.js';
import { updatePauseSettings } from './pause-settings.js';
import { applyShipReturn } from './ship-return.js';
import { createVoiceAudio } from '../audio/voice-audio.js';
import { renderFrontlineMenu } from '../modes/frontline/frontline-menu.js';
import { storyTrails } from '../story/story-trails.js';
import { renderKaijuMenu } from '../modes/kaiju/kaiju-menu.js';
import { renderBossBattleMenu } from '../modes/boss-battle/boss-battle-menu.js';
import {
  playerSaves,
  savePlayer,
  loadPlayer,
  createPlayer,
  removePlayer,
  renamePlayer,
} from '../story/player-saves.js';
import { keepGameHostAwake } from '../game/game-host.js';
import { getBattleDifficulty } from '../combat/frontlines-difficulty.js';
import { createHubWorld } from '../world/locations/hub-world.js';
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
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  state = loadFleet();
const requestedSide = params.get('side');
if (['light', 'dark'].includes(requestedSide) && requestedSide !== state.side)
  switchFleetSide(state, requestedSide);
applyShipReturn(state, params);
applyQolDisplay();
const roster = heroes.filter((h) => sideFor(h.id) === state.side);
if (!roster.some((h) => h.id === state.hero)) state.hero = state.side === 'light' ? 'yoda' : 'maul';
let world = null,
  drag = false,
  dragPointer = null,
  lastX = 0,
  traveling = false;
const keys = new Set();
const voices = createVoiceAudio({ hero: state.hero, onSettings: () => keys.clear() });
voices.emit('ship');
addEventListener('pagehide', () => voices.dispose(), { once: true });
function persist() {
  try {
    saveFleet(state);
    $('storage-note').textContent = '';
    return true;
  } catch (error) {
    if (error.message.includes('another tab') || error.message.includes('different tab')) {
      notify(error.message);
      return false;
    }
    $('storage-note').textContent =
      'Browser storage is unavailable. Enable it before deploying so your fleet progress can be saved.';
    return false;
  }
}
function node(tag, text, className) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (className) e.className = className;
  return e;
}
function button(text, action) {
  const b = node('button', text);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function notify(text) {
  if ($('ship-dialog').open) {
    document.getElementById('service-error')?.remove();
    const message = node('p', text, 'service-error');
    message.id = 'service-error';
    message.setAttribute('role', 'alert');
    $('dialog-content').prepend(message);
    return;
  }
  $('hub-error').textContent = text;
  $('hub-error').hidden = false;
  setTimeout(() => ($('hub-error').hidden = true), 4500);
}
function refreshStatus() {
  $('ship-name').textContent =
    state.side === 'light' ? 'Venator · Dawnwatch' : 'Separatist dreadnought · Obsidian';
  $('ship-faction').textContent =
    state.side === 'light' ? 'REPUBLIC / FLEET COMMAND' : 'SEPARATIST / INDEPENDENT OPERATIVES';
  $('balance').textContent =
    `${state.credits} fleet credits · ${state.side === 'light' ? `story ${Math.min(storyFor(state).length, state.story.step + 1)} / ${storyFor(state).length}` : `dark story ${Math.min(storyFor(state).length, state.story.step + 1)} / ${storyFor(state).length}`}`;
  const last = state.last;
  if (last) {
    $('welcome').textContent = last.won ? 'Welcome home, Commander.' : 'Regroup. We’re still here.';
    $('return-copy').textContent =
      `${getMission(last.chapter)?.title || 'Last deployment'} · ${last.won ? 'successful extraction' : 'operation lost'}. ${last.won ? 'The crew has something to celebrate.' : 'Refit before your next attempt.'}`;
  }
}
function beginTravel() {
  traveling = true;
  for (const element of document.querySelectorAll('.ship-header, #ship-status'))
    element.inert = true;
}
function cancelDrag() {
  drag = false;
  keys.clear();
  if (dragPointer !== null && $('ship-view').hasPointerCapture(dragPointer))
    $('ship-view').releasePointerCapture(dragPointer);
  dragPointer = null;
}
function close() {
  cancelDrag();
  $('ship-dialog').close();
  $('ship-view').focus({ preventScroll: true });
}
$('close-dialog').onclick = close;
$('ship-view').tabIndex = 0;
$('ship-dialog').addEventListener('close', () => {
  if ($('dialog-label').textContent === 'CREW / DECK BRIEFING') voices.reset(state.hero);
  $('ship-view').focus({ preventScroll: true });
});
$('ship-dialog').addEventListener('cancel', (event) => {
  event.preventDefault();
  close();
});
function open(title, label = 'FLEET SERVICES') {
  cancelDrag();
  if ($('dialog-label').textContent === 'CREW / DECK BRIEFING') voices.reset(state.hero);
  keys.clear();
  $('dialog-heading').textContent = title;
  $('dialog-label').textContent = label;
  $('ship-dialog').querySelector('.station-action-dock')?.remove();
  $('ship-dialog').classList.remove('station-dialog');
  $('dialog-content').replaceChildren();
  queueMicrotask(() => arrangeStationPanel($('dialog-content')));
  if (!$('ship-dialog').open) $('ship-dialog').showModal();
  return $('dialog-content');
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
function deploy(chapter, difficulty, mode) {
  try {
    const url = launchFleetMission(state, chapter, difficulty, mode);
    state.pending.url = url;
    if (!persist()) return;
    close();
    beginTravel();
    $('ship-transition').classList.add('launch-film');
    $('ship-transition').querySelector('h2').textContent =
      'Departure cleared · next stop, the mission.';
    $('ship-transition').hidden = false;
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
      node('p', entry.next, 'subtle')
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
  content.append(controls, count, list);
  function render() {
    list.replaceChildren();
    const query = search.value.toLowerCase();
    const visible = chapters.filter(
      (c) =>
        (character.value === 'all' || c.hero === character.value) &&
        (type.value === 'all' || (type.value === 'boss') === !!c.deployment?.boss) &&
        `${c.title} ${c.location}`.toLowerCase().includes(query)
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
        node('em', chapter.era || 'Original encounter')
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
      $('ship-transition').classList.add('launch-film');
      $('ship-transition').hidden = false;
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
  const content = open('Players & saves', 'LOCAL SAVE SLOTS');
  let registry;
  try {
    if (!persist()) return;
    registry = savePlayer();
  } catch (error) {
    notify(error.message);
    return;
  }
  content.append(
    node(
      'p',
      'Choose your player or start fresh. Each slot keeps your stories and checkpoints. Progress autosaves in this browser on this website; other players will not overwrite your slot.',
      'subtle'
    )
  );
  const grid = node('div', undefined, 'service-grid');
  function switchPlayer(id) {
    try {
      loadPlayer(id);
      traveling = true;
      keys.clear();
      location.href = 'index.html?player=loaded';
    } catch (error) {
      notify(error.message);
    }
  }
  for (const slot of registry.slots) {
    const card = node('article', undefined, 'service-card');
    let fleet = {};
    try {
      fleet = JSON.parse(slot.data['outer-rim-fleet-v1'] || '{}');
    } catch {}
    const light = fleet.stories?.light?.step ?? fleet.story?.step ?? 0;
    const dark = fleet.stories?.dark?.step ?? 0;
    const current = slot.id === registry.active;
    card.append(
      node('p', current ? 'CURRENT PLAYER · AUTOSAVED' : 'SAVED PLAYER', 'eyebrow'),
      node('h3', slot.name),
      node(
        'p',
        `Republic: ${Math.min(light, fleetStories.light.length)}/${fleetStories.light.length} · Dark: ${Math.min(dark, fleetStories.dark.length)}/${fleetStories.dark.length} chapters complete`
      ),
      node('small', new Date(slot.updated).toLocaleString()),
      button(current ? `Continue as ${slot.name}` : `Load ${slot.name}`, () =>
        current ? close() : switchPlayer(slot.id)
      )
    );
    if (!current)
      card.append(
        button('Remove this save…', () => {
          const confirm = node('div');
          confirm.append(
            node('p', `Permanently remove ${slot.name} from this browser?`),
            button('Remove save', () => {
              try {
                removePlayer(slot.id);
                players();
              } catch (error) {
                notify(error.message);
              }
            }),
            button('Keep save', () => confirm.remove())
          );
          card.append(confirm);
        })
      );
    grid.append(card);
  }
  content.append(grid);
  const create = node('form', undefined, 'player-form'),
    name = node('input'),
    add = node('button', 'Start a new player');
  name.placeholder = 'New player name';
  name.maxLength = 24;
  name.required = true;
  name.setAttribute('aria-label', 'New player name');
  add.type = 'submit';
  create.append(name, add);
  create.onsubmit = (event) => {
    event.preventDefault();
    try {
      createPlayer(name.value);
      traveling = true;
      keys.clear();
      location.href = 'index.html?player=new';
    } catch (error) {
      notify(error.message);
    }
  };
  content.append(node('h3', 'Someone else playing?'), create);
  const actions = node('div', undefined, 'panel-actions');
  actions.append(
    button('Save current progress', () => {
      try {
        savePlayer();
        notify('Progress saved in this browser.');
      } catch (error) {
        notify(error.message);
      }
    }),
    button('Rename current player…', () => {
      const form = node('form', undefined, 'player-form'),
        input = node('input'),
        submit = node('button', 'Save name');
      input.value = registry.slots.find((s) => s.id === registry.active).name;
      input.maxLength = 24;
      input.required = true;
      input.setAttribute('aria-label', 'Player name');
      submit.type = 'submit';
      form.append(input, submit);
      content.append(form);
      form.onsubmit = (event) => {
        event.preventDefault();
        try {
          renamePlayer(input.value);
          players();
        } catch (error) {
          notify(error.message);
        }
      };
      input.focus();
    })
  );
  content.append(actions);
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
  const content = open('Find a station', 'SHIP DIRECTORY');
  content.append(node('p', 'Choose a station for a walking guide.'));
  const purposes = {
    briefing: 'Continue the story',
    freeplay: 'Pick a hero and mission',
    bossBattle: 'Duel an AI hero',
    kaijuClash: 'Team up against a giant',
    arena: 'Survive waves and choose upgrades',
    frontline: 'Capture posts and escort supplies',
    space: 'Fly a fighter and break a blockade',
    online: 'Join a friend online · team survival or 1v1',
    transfer: 'Visit the other ship',
  };
  const wrap = node('div');
  wrap.className = 'qol-directory';
  const search = node('input');
  search.type = 'search';
  search.placeholder = 'Find a station';
  search.setAttribute('aria-label', 'Search stations');
  const list = node('div'),
    empty = node('p', 'No stations match. Try another name.');
  const render = () => {
    list.replaceChildren();
    const rows = shipDirectory(
      (world?.stations || []).map((s) => ({ ...s, purpose: purposes[s.id] })),
      world?.actor.root.position || { x: 0, z: 10 },
      search.value
    );
    empty.hidden = rows.length > 0;
    for (const station of rows) {
      const row = node('article', null, 'service-card');
      const tracked = world.trackedStation === station.id;
      row.classList.toggle('tracked', tracked);
      row.append(
        node('h3', station.name),
        node(
          'small',
          `${Math.ceil(station.distance)}m away${tracked ? ' · Currently guided' : ''}`
        ),
        node('p', station.purpose),
        button(tracked ? 'Continue guide' : 'Guide me', () => {
          world.trackStation(station.id);
          close();
        })
      );
      list.append(row);
    }
  };
  search.oninput = render;
  wrap.append(search, list, empty);
  content.append(wrap);
  render();
  search.focus();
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
    button('Find a station', stationDirectory),
    button('Arena setup', arena),
    button('Mission advisers', crewDirectory),
    button('Story epilogues', () => epilogues()),
    button('Players & saves', players)
  );
}
function space() {
  renderSpaceMenu(
    open('Starfighter Operations', 'FLIGHT DECK / RISHI BLOCKADE'),
    state.side,
    state.hero
  );
}
function frontline() {
  renderFrontlineMenu(open('Frontline Assault', 'WAR ROOM / SECTOR OPERATIONS'), state.side);
}
function fieldAssignments() {
  const content = open('Character field assignments', 'STORY / RECOVERED ARCHIVES');
  content.append(
    node(
      'p',
      'Tracking is now part of character stories. These earlier assignments also extend each side’s story route; Freeplay lets you revisit them without changing campaign progress.'
    )
  );
  for (const t of storyTrails) {
    const card = node('article', null, 'service-card');
    card.append(
      node('h3', t.title),
      node('p', t.briefing),
      button('Play as ' + heroes.find((h) => h.id === t.hero).name, () =>
        deploy(getMission(t.id), state.story.difficulty, 'freeplay')
      )
    );
    content.append(card);
  }
}

function bossBattle() {
  renderBossBattleMenu(open('Boss Battle', 'SIMULATOR / CHARACTER DUELS'), state.side);
}
function kaijuClash() {
  renderKaijuMenu(open('Kaiju Clash', 'SIMULATOR / COLOSSAL ENCOUNTERS'), state.side);
}
function arena() {
  renderArenaSetup(open('Arena', 'SIMULATOR / ENDLESS SURVIVAL'), state.side);
}

const services = {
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
  kaijuClash,
};
$('ship-help').onclick = help;
$('player-saves').onclick = players;
try {
  voices.reset(state.hero);
  voices.emit('ship');
  world = createHubWorld(
    $('ship-view'),
    state.side,
    state.hero,
    (near) => {
      $('interact-prompt').hidden = !near;
      $('interact-prompt').textContent = near ? `F · ${near.name}` : '';
    },
    missionAdvisers(
      state.side,
      nextAdviserMission(state, storyFor(state)),
      storyEpilogues(state, state.side, storyFor(state)).at(-1)
    )
  );
  if (params.has('return') || params.has('shipHero')) {
    const last = readQol().lastStation?.[state.side];
    if (typeof last === 'string') world.trackStation(last);
  }
} catch (error) {
  $('hub-error').textContent =
    `The ship renderer could not start: ${error.message}. Try reloading with hardware acceleration enabled.`;
  $('hub-error').hidden = false;
}
addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !traveling && !$('ship-dialog').open) {
    event.preventDefault();
    help();
    return;
  }
  if (
    traveling ||
    $('ship-dialog').open ||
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
  keys.add(event.code);
  if (event.code === 'KeyF' && !event.repeat && world?.near) {
    const near = world.near;
    voices.sound.interact();
    if (services[near.id]) {
      if (world.stations.some((s) => s.id === near.id)) {
        writeQol({ lastStation: { ...(readQol().lastStation || {}), [state.side]: near.id } });
        if (world.trackedStation === near.id) world.trackStation(null);
      }
      services[near.id]();
    } else {
      const person = world.crew.find((member) => member.id === near.id);
      if (person) crewConversation(person);
    }
  }
});
addEventListener('keyup', (event) => keys.delete(event.code));
addEventListener('blur', cancelDrag);
document.addEventListener('visibilitychange', () => keys.clear());
$('ship-view').addEventListener('pointerdown', (event) => {
  drag = true;
  dragPointer = event.pointerId;
  lastX = event.clientX;
  $('ship-view').setPointerCapture(event.pointerId);
});
$('ship-view').addEventListener('pointermove', (event) => {
  if (drag) {
    world?.turn((lastX - event.clientX) * 0.006);
    lastX = event.clientX;
  }
});
$('ship-view').addEventListener('pointerup', () => (drag = false));
$('ship-view').addEventListener('pointercancel', () => (drag = false));
refreshStatus();
persist();
setTimeout(() => document.body.classList.add('settled-deck'), 7000);
keepGameHostAwake();
let homecomingInProgress = false;
function dock(onDone) {
  homecomingInProgress = true;
  $('ship-transition').classList.add('launch-film');
  $('ship-transition').hidden = false;
  const complete = () => {
    homecomingInProgress = false;
    $('ship-transition').hidden = true;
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
    $('ship-transition').querySelector('h2').textContent = state.last.won
      ? 'Transport docked · welcome home.'
      : 'Recovery shuttle docked · regroup.';
    dock(() => world?.celebrate(state.last));
  }
} else if (params.has('transfer')) {
  $('ship-transition').querySelector('h2').textContent = 'Transfer complete · welcome aboard.';
  dock();
}
let previous = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  updatePauseSettings($('ship-dialog'), $('ship-dialog').open, !$('ship-dialog').open);
  if (!document.hidden)
    world?.update(
      dt,
      keys,
      traveling || $('ship-dialog').open || voices.settingsOpen,
      voices.speech
    );
  voices.update(dt, {
    active: !document.hidden && !traveling,
    soundActive: !document.hidden,
    quiet: $('ship-dialog').open,
    mood: world?.flight ? 'cinematic' : 'hub',
    flight: world?.flight
      ? 0.35 + 0.6 * Math.sin(Math.PI * Math.min(1, world.flight.time / 1.6))
      : 0,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (!homecomingInProgress && params.get('panel') === 'briefing') briefing();
if (params.get('panel') === 'freeplay') freeplay();
if (params.get('panel') === 'bossBattle') bossBattle();
if (params.get('panel') === 'kaijuClash') kaijuClash();
if (params.get('panel') === 'arena') arena();
if (['hunt', 'fieldAssignments'].includes(params.get('panel'))) fieldAssignments();
if (params.get('panel') === 'frontline') frontline();

if (
  !params.has('return') &&
  !params.has('transfer') &&
  !params.has('player') &&
  !params.has('panel')
)
  players();

installGamepad(document.getElementById('ship-view'));

addEventListener('mousemove', (e) => {
  if (e.gamepad && !$('ship-dialog').open) world?.turn(-e.movementX * 0.005);
});

if (params.get('panel') === 'space') space();
