import { favourites, toggle, select, stats } from './fleet-quality.js';
import {
  playerSaves,
  savePlayer,
  loadPlayer,
  createPlayer,
  removePlayer,
  renamePlayer,
} from './player-saves.js';
import { readFavorites, toggleFavorite, selectFreeplayMissions, deploymentSummary, filterDeployments } from './fleet-quality.js';
import { keepGameHostAwake } from './game-host.js';
import { getBattleDifficulty } from './frontlines-difficulty.js';
import { createHubWorld } from './hub-world.js';
import {
  loadFleet,
  saveFleet,
  storyFor,
  fleetStories,
  switchFleetSide,
  fleetUpgrades,
  buyFleetUpgrade,
  launchFleetMission,
  settleFleetMission,
  sideFor,
} from './fleet-state.js';
import { heroes, chapters, getMission, getDifficulty } from './campaign.js';
import { portraitFor } from './portraits.js';
import { chapterPresentation, freeplayURL } from './frontlines-campaign.js';

try {
  playerSaves();
} catch {}
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  state = loadFleet();
const requestedSide = params.get('side');
if (['light', 'dark'].includes(requestedSide) && requestedSide !== state.side)
  switchFleetSide(state, requestedSide);
const roster = heroes.filter((h) => sideFor(h.id) === state.side);
if (!roster.some((h) => h.id === state.hero)) state.hero = state.side === 'light' ? 'yoda' : 'maul';
let world = null,
  drag = false,
  lastX = 0,
  traveling = false;
const keys = new Set();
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
function close() {
  keys.clear();
  $('ship-dialog').close();
  $('ship-view').focus({ preventScroll: true });
}
$('close-dialog').onclick = close;
$('ship-view').tabIndex = 0;
$('ship-dialog').addEventListener('close', () => {
  $('ship-view').focus({ preventScroll: true });
});
$('ship-dialog').addEventListener('cancel', (event) => {
  event.preventDefault();
  close();
});
function open(title, label = 'FLEET SERVICES') {
  keys.clear();
  $('dialog-heading').textContent = title;
  $('dialog-label').textContent = label;
  $('dialog-content').replaceChildren();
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
    difficulty.disabled = state.story.started;
    const launch = button(`Deploy as ${hero.name} →`, () =>
      deploy(chapter.id, difficulty.value, 'story')
    );
    launch.disabled = state.story.started && state.story.lives === 0;
    actions.append(difficulty, launch);
    const rulesNote = node('p', undefined, 'subtle');
    function describeRules() {
      const lives = state.story.started ? state.story.lives : getDifficulty(difficulty.value).lives;
      rulesNote.textContent = `${getBattleDifficulty(difficulty.value).description}. ${state.story.started ? 'Difficulty locked for this operation. ' : ''}${lives === null ? 'Unlimited story lives.' : `${lives} fleet lives remaining.`} Progress follows the fleet, switching characters between chapters. `;
    }
    difficulty.onchange = describeRules;
    describeRules();
    content.append(actions, rulesNote);
  }
  content.append(button('Operation log', showLog));
  if (state.story.started) {
    const reset = button('Start a new fleet operation…', () => {
      const confirm = node('div', undefined, 'reset-confirm');
      confirm.append(
        node(
          'p',
          'Replace this connected fleet story? Its chapter progress and lives will reset. Equipment, credits, individual character stories stay saved.'
        ),
        button('Replace fleet story', () => {
          state.story = {
            step: 0,
            difficulty: 'story',
            lives: null,
            started: false,
            completedHeroes: [],
          };
          if (persist()) {
            refreshStatus();
            briefing();
          }
        }),
        button('Keep current story', () => confirm.remove())
      );
      reset.disabled = true;
      content.append(confirm);
    });
    content.append(reset);
  }
}
function showLog() {
  const content = open('Fleet operation log', 'COMMAND / DEPLOYMENT RECORDS');
  const stats = deploymentSummary(state.history);
  const summary = node('div', undefined, 'log-stats');
  for (const [label, value] of [
    ['Deployments', stats.deployments],
    ['Victories', stats.victories],
    ['Success rate', stats.successRate + '%'],
    ['Unique missions', stats.distinctMissions],
  ]) {
    const card = node('div', undefined, 'log-stat');
    card.append(node('strong', String(value)), node('small', label));
    summary.append(card);
  }
  content.append(summary);
  const controls = node('div', undefined, 'mission-controls');
  const mode = node('select'), result = node('select');
  mode.setAttribute('aria-label', 'Filter deployment mode');
  result.setAttribute('aria-label', 'Filter deployment result');
  for (const [value, label] of [['all', 'All modes'], ['story', 'Fleet story'], ['freeplay', 'Freeplay'], ['character', 'Character story']])
    mode.add(new Option(label, value));
  for (const [value, label] of [['all', 'All outcomes'], ['won', 'Victories'], ['lost', 'Defeats']])
    result.add(new Option(label, value));
  controls.append(mode, result);
  const records = node('div', undefined, 'log-records');
  content.append(controls, records);
  function render() {
    records.replaceChildren();
    const selected = filterDeployments(state.history, mode.value, result.value);
    if (!selected.length) {
      records.append(node('p', state.history.length ? 'No deployments match these filters.' : 'No deployments recorded yet. Your first chapter is waiting at the briefing table.', 'subtle'));
      return;
    }
    for (const record of selected) {
      const card = node('article', undefined, 'service-card');
      card.append(
        node('h3', getMission(record.chapter)?.title || 'Deployment'),
        node('p', `${record.won ? 'Completed' : 'Lost'} · ${record.mode === 'story' ? 'Fleet story' : record.mode === 'character' ? 'Character story' : 'Freeplay'} · ${heroes.find((h) => h.id === record.hero)?.name || record.hero}`),
        node('small', Number.isFinite(record.at) ? new Date(record.at).toLocaleString() : 'Date unavailable')
      );
      records.append(card);
    }
  }
  mode.onchange = result.onchange = render;
  render();
}
function armoury() {
  const content = open('Armoury & training', 'EQUIPMENT / PERSISTENT UPGRADES');
  content.append(
    node(
      'p',
      `${state.credits} fleet credits. Fleet story victories award 120; Freeplay victories award 35. Each upgrade has three ranks and applies to missions launched from this ship.`,
      'subtle'
    )
  );
  const grid = node('div', undefined, 'service-grid');
  for (const item of fleetUpgrades) {
    const rank = state.upgrades[item.id],
      cost = item.cost * (rank + 1),
      card = node('article', undefined, 'service-card'),
      buy = button(rank === 3 ? 'Fully trained' : `Buy rank ${rank + 1} · ${cost} credits`, () => {
        if (buyFleetUpgrade(state, item.id) && persist()) {
          refreshStatus();
          armoury();
        }
      });
    buy.disabled = rank === 3 || cost > state.credits || !!state.pending;
    card.append(
      node('p', `RANK ${rank} / 3`, 'eyebrow'),
      node('h3', item.name),
      node('p', item.detail),
      buy
    );
    grid.append(card);
  }
  content.append(grid);
}
function freeplay() {
  const content = open('Freeplay', 'SIMULATIONS / ALL CHARACTERS');
  if (pendingActions(content)) return;
  content.append(node('p', 'Choose a character, mission and difficulty. Star missions to save them for later. Simulations never change story outcomes.', 'subtle'));
  const controls = node('div', undefined, 'mission-controls');
  const character = node('select'), difficulty = difficultySelect(), search = node('input');
  const type = node('select'), sort = node('select'), favoritesOnly = node('input');
  const list = node('div', undefined, 'mission-list'), count = node('p', undefined, 'subtle');
  character.setAttribute('aria-label', 'Freeplay character');
  character.add(new Option('All characters', 'all'));
  heroes.forEach((h) => character.add(new Option(h.name, h.id)));
  type.setAttribute('aria-label', 'Mission type');
  for (const [id, label] of [['all', 'All missions'], ['boss', 'Boss fights only'], ['field', 'Field missions']])
    type.add(new Option(label, id));
  sort.setAttribute('aria-label', 'Sort missions');
  for (const [id, label] of [['default', 'Story order'], ['recent', 'Recently played'], ['title', 'Mission title'], ['planet', 'Planet']])
    sort.add(new Option(label, id));
  search.placeholder = 'Search missions or planets';
  search.setAttribute('aria-label', 'Search missions');
  favoritesOnly.type = 'checkbox';
  favoritesOnly.setAttribute('aria-label', 'Show favourites only');
  const favoriteLabel = node('label', undefined, 'favorite-filter');
  favoriteLabel.append(favoritesOnly, document.createTextNode('Favourites only'));
  controls.append(character, type, sort, difficulty, search, favoriteLabel);
  content.append(controls, count, list);
  let favorites = readFavorites();
  function render() {
    list.replaceChildren();
    const visible = selectFreeplayMissions(chapters, {
      character: character.value, type: type.value, sort: sort.value,
      query: search.value, favoritesOnly: favoritesOnly.checked,
    }, favorites, state.history);
    count.textContent = `${visible.length} missions · ${favorites.size} favourites · story progress preserved`;
    for (const chapter of visible) {
      const mission = getMission(chapter.id);
      const wrapper = node('div', undefined, 'mission-entry');
      const tile = button('', () => missionBriefing(chapter, difficulty.value));
      tile.className = 'mission-tile';
      const image = node('img');
      image.src = portraitFor(chapter.hero);
      image.alt = '';
      image.loading = 'lazy';
      const copy = node('span');
      copy.append(node('small', `${chapter.location} / ${chapterPresentation(mission)}`),
        node('strong', chapter.title), node('em', chapter.era || 'Original encounter'));
      tile.append(image, copy);
      const star = button(favorites.has(chapter.id) ? '★' : '☆', () => {
        try {
          favorites = toggleFavorite(chapter.id);
          render();
        } catch (error) { notify('Could not save favourite: ' + error.message); }
      });
      star.className = 'favorite-button';
      star.setAttribute('aria-label', `${favorites.has(chapter.id) ? 'Remove' : 'Add'} ${chapter.title} ${favorites.has(chapter.id) ? 'from' : 'to'} favourites`);
      star.setAttribute('aria-pressed', String(favorites.has(chapter.id)));
      wrapper.append(tile, star);
      list.append(wrapper);
    }
    if (!visible.length) list.append(node('p', 'No missions match. Change your filters or search.', 'subtle'));
  }
  character.onchange = type.onchange = sort.onchange = favoritesOnly.onchange = render;
  search.oninput = render;
  sort.onchange=render; only.onchange=render;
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
    button(favourites().has(chapter.id)?'★ Remove favourite':'☆ Save favourite',()=>{try{toggle(chapter.id);missionBriefing(chapter,difficulty.value)}catch(error){notify(error.message)}}),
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
      'Choose your player or start fresh. Each slot keeps both stories, upgrades, checkpoints. Progress autosaves in this browser on this website; other players will not overwrite your slot.',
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
function help() {
  const content = open('Your home between deployments', 'DECK / CONTROLS');
  content.append(
    node('h3', 'WASD or arrow keys · move'),
    node(
      'p',
      'Shift runs. Hold and drag on the deck to turn the camera. F opens a nearby station. Escape closes a panel. Walk to the illuminated Next mission, Freeplay and Upgrade stations.'
    ),
    node('h3', 'One fleet, several perspectives'),
    node(
      'p',
      'The Republic briefing table starts a linear fleet story that changes playable characters between chapters. The story chooses your leader and mission. Freeplay offers every character and mission without changing the story. Ship transfers, repeat simulations and welcome-home dances do not change established lore.'
    )
  );
}
const services = { briefing, armoury, freeplay, transfer };
$('ship-help').onclick = help;
$('player-saves').onclick = players;
try {
  world = createHubWorld($('ship-view'), state.side, state.hero, (near) => {
    $('interact-prompt').hidden = !near;
    $('interact-prompt').textContent = near ? `F · ${near.name}` : '';
  });
} catch (error) {
  $('hub-error').textContent =
    `The ship renderer could not start: ${error.message}. Try reloading with hardware acceleration enabled.`;
  $('hub-error').hidden = false;
}
addEventListener('keydown', (event) => {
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
    if (services[near.id]) services[near.id]();
  }
});
addEventListener('keyup', (event) => keys.delete(event.code));
addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => keys.clear());
$('ship-view').addEventListener('pointerdown', (event) => {
  drag = true;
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
  if (!document.hidden) world?.update(dt, keys, traveling || $('ship-dialog').open);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (!homecomingInProgress && params.get('panel') === 'briefing') briefing();
if (params.get('panel') === 'freeplay') freeplay();

if (
  !params.has('return') &&
  !params.has('transfer') &&
  !params.has('player') &&
  !params.has('panel')
)
  players();
