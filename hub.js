import { mountShipTraining } from './ship-training.js';
import { getBattleDifficulty } from './frontlines-difficulty.js';
import { createHubWorld, hubStations } from './hub-world.js';
import { crewRoster, localCrewReply } from './crew-personalities.js';
import {
  loadFleet,
  saveFleet,
  fleetStory,
  fleetUpgrades,
  buyFleetUpgrade,
  launchFleetMission,
  settleFleetMission,
  sideFor,
} from './fleet-state.js';
import { heroes, chapters, getMission, getDifficulty } from './campaign.js';
import { portraitFor } from './portraits.js';
import { chapterPresentation, freeplayURL } from './frontlines-campaign.js';

const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  state = loadFleet();
state.side =
  params.get('side') === 'dark' ? 'dark' : params.get('side') === 'light' ? 'light' : state.side;
const roster = heroes.filter((h) => sideFor(h.id) === state.side);
if (!roster.some((h) => h.id === state.hero))
  state.hero = state.side === 'light' ? 'anakin' : 'maul';
let currentChat = null,
  request = null,
  aiEnabled = false,
  aiProtected = false,
  crewCode = '',
  world = null,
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
    if (error.message.includes('another tab')) {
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
function link(text, href) {
  const a = node('a', text);
  a.href = href;
  return a;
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
    state.side === 'light' ? 'Venator · Dawnwatch' : 'Separatist cruiser · Obsidian';
  $('ship-faction').textContent =
    state.side === 'light' ? 'REPUBLIC / FLEET COMMAND' : 'SEPARATIST / INDEPENDENT OPERATIVES';
  $('balance').textContent =
    `${state.credits} fleet credits · ${state.side === 'light' ? `story ${Math.min(fleetStory.length, state.story.step + 1)} / ${fleetStory.length}` : 'Separatist & independent operations'}`;
  const last = state.last;
  if (last) {
    $('welcome').textContent = last.won ? 'Welcome home, Commander.' : 'Regroup. We’re still here.';
    $('return-copy').textContent =
      `${getMission(last.chapter)?.title || 'Last deployment'} · ${last.won ? 'successful extraction' : 'operation lost'}. ${last.won ? 'The crew has something to celebrate.' : 'Refit before your next attempt.'}`;
  }
}
function beginTravel() {
  traveling = true;
  for (const element of document.querySelectorAll('.ship-header, #ship-status, #deck-directory'))
    element.inert = true;
}
function close() {
  request?.abort();
  request = null;
  currentChat = null;
  keys.clear();
  $('ship-dialog').close();
}
$('close-dialog').onclick = close;
$('ship-dialog').addEventListener('cancel', () => {
  request?.abort();
  currentChat = null;
  keys.clear();
});
function open(title, label = 'FLEET SERVICES') {
  request?.abort();
  request = null;
  currentChat = null;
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
  const content = open('The next operation', 'COMMAND / STORY DEPLOYMENT');
  if (pendingActions(content)) return;
  if (state.side === 'dark') {
    content.append(
      node('h3', 'Choose an operative’s story'),
      node(
        'p',
        'The connected fleet story follows the Republic crew. This cruiser offers the separate Sith, Separatist and bounty-hunter stories. Plagueis remains a What If continuity and Jango’s contracts remain pre-war.',
        'subtle'
      ),
      link('Choose character and story difficulty →', `index.html?mode=story&side=dark&hub=dark`)
    );
  } else if (state.story.step >= fleetStory.length) {
    content.append(
      node('h3', 'The fleet operation is complete.'),
      node(
        'p',
        'The crew made it home. The operation log keeps the chapters you cleared; individual character stories and Freeplay remain available.',
        'subtle'
      )
    );
  } else {
    const entry = fleetStory[state.story.step],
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
      `Fleet story chapter ${state.story.step + 1} of ${fleetStory.length}`
    );
    fleetStory.forEach((e, i) => {
      const item = node('span');
      item.dataset.state =
        i < state.story.step ? 'complete' : i === state.story.step ? 'active' : 'pending';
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
      rulesNote.textContent = `${getBattleDifficulty(difficulty.value).description}. ${state.story.started ? 'Difficulty locked for this operation. ' : ''}${lives === null ? 'Unlimited story lives.' : `${lives} fleet lives remaining.`} Progress follows the fleet, switching characters between chapters. Character-story saves stay separate.`;
    }
    difficulty.onchange = describeRules;
    describeRules();
    content.append(actions, rulesNote);
  }
  const other = node('div', undefined, 'panel-actions');
  other.append(
    link(
      'Individual character stories →',
      `index.html?mode=story&side=${state.side}&hub=${state.side}`
    ),
    button('Operation log', showLog)
  );
  content.append(other);
  if (state.story.started) {
    const reset = button('Start a new fleet operation…', () => {
      const confirm = node('div', undefined, 'reset-confirm');
      confirm.append(
        node(
          'p',
          'Replace this connected fleet story? Its chapter progress and lives will reset. Equipment, credits, crew conversations and individual character stories stay saved.'
        ),
        button('Replace fleet story', () => {
          state.story = { step: 0, difficulty: 'story', lives: null, started: false };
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
  const training = node('section');
  content.append(training);
  mountShipTraining(training, state.side, notify);
}
function freeplay() {
  const content = open('Simulation deck', 'FREEPLAY / FACTION ROSTER');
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
  roster.forEach((h) => character.add(new Option(h.name, h.id)));
  character.value = state.hero;
  search.placeholder = 'Search missions or planets';
  search.setAttribute('aria-label', 'Search missions');
  controls.append(character, difficulty, search);
  content.append(controls, count, list);
  function render() {
    list.replaceChildren();
    const query = search.value.toLowerCase();
    const visible = chapters.filter(
      (c) => c.hero === character.value && `${c.title} ${c.location}`.toLowerCase().includes(query)
    );
    count.textContent = `${visible.length} missions · ${state.side === 'light' ? 'Republic' : 'Separatist and independent'} roster`;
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
  content.append(
    node('h3', other === 'dark' ? 'Separatist cruiser · Obsidian' : 'Venator · Dawnwatch'),
    node(
      'p',
      'The other ship has its own crew and faction roster. This transfer is a Freeplay convenience, not a claim that these characters cooperate in the story. Fleet progress and equipment stay saved.',
      'subtle'
    ),
    button('Board transfer shuttle →', () => {
      state.side = other;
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
function crewMenu() {
  const content = open('The people aboard', 'CREW / CONVERSATIONS'),
    grid = node('div', undefined, 'service-grid');
  for (const person of crewRoster[state.side]) {
    const card = node('article', undefined, 'service-card');
    card.append(
      node('p', person.role, 'eyebrow'),
      node('h3', person.name),
      node('p', person.greeting),
      button('Talk →', () => talk(person))
    );
    grid.append(card);
  }
  content.append(grid);
}
function context() {
  return { last: state.last, next: fleetStory[state.story.step] };
}
function talk(person) {
  const content = open(person.name, 'CREW / SHIPBOARD DIALOGUE');
  currentChat = person.id;
  const grid = node('div', undefined, 'crew-chat'),
    profile = node('aside', undefined, 'crew-profile'),
    chat = node('div'),
    log = node('div', undefined, 'chat-log'),
    form = node('form', undefined, 'chat-form'),
    input = node('input'),
    send = node('button', 'Send'),
    status = node('p', undefined, 'chat-status'),
    suggestions = node('div', undefined, 'chat-suggestions');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', `Conversation with ${person.name}`);
  log.setAttribute('aria-live', 'polite');
  input.maxLength = 500;
  input.placeholder = 'Type to the crew…';
  input.setAttribute('aria-label', `Message ${person.name}`);
  send.type = 'submit';
  profile.append(
    node('p', person.role, 'eyebrow'),
    node('h3', person.name),
    node(
      'p',
      aiEnabled
        ? 'AI dialogue is available. Replies are fictional and cannot change your game.'
        : 'Offline personality: written, topic-based dialogue. Hosted AI is optional; this is not unrestricted AI chat.'
    )
  );
  if (aiEnabled && aiProtected) {
    const access = node('form', undefined, 'crew-access');
    const code = node('input');
    code.type = 'password';
    code.maxLength = 256;
    code.autocomplete = 'current-password';
    code.placeholder = 'Crew access code';
    code.setAttribute('aria-label', 'Crew access code');
    const unlock = node('button', 'Use crew code');
    unlock.type = 'submit';
    access.append(
      node(
        'p',
        'Enter the crew password you chose in hosting settings. Never enter your Google API key here.'
      ),
      code,
      unlock
    );
    access.onsubmit = (event) => {
      event.preventDefault();
      crewCode = code.value.trim();
      code.value = '';
      try {
        sessionStorage.setItem('outer-rim-crew-code', crewCode);
      } catch {}
      status.textContent = 'Crew code saved for this tab. Send a message to connect.';
    };
    profile.append(access);
  }
  const history = (state.chats[person.id] ||= []);
  function append(message) {
    const bubble = node('div', message.content, 'chat-message');
    bubble.dataset.role = message.role;
    log.append(bubble);
    log.scrollTop = log.scrollHeight;
  }
  if (history.length) history.forEach(append);
  else append({ role: 'assistant', content: person.greeting });
  for (const text of [
    'What is our next mission?',
    'How do upgrades work?',
    'Tell me about the Temple.',
    'How did the last mission go?',
  ])
    suggestions.append(
      button(text, () => {
        input.value = text;
        form.requestSubmit();
      })
    );
  form.append(input, send);
  chat.append(log, suggestions, form, status);
  grid.append(profile, chat);
  content.append(grid);
  form.onsubmit = async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || send.disabled) return;
    input.value = '';
    send.disabled = true;
    suggestions.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const recent = history.slice(-8);
    history.push({ role: 'user', content: message });
    append(history.at(-1));
    persist();
    status.textContent = aiEnabled ? 'Receiving a reply…' : 'Consulting the shipboard briefing…';
    const fallback = localCrewReply(person, message, context(), history);
    let reply = fallback,
      hosted = false;
    const controller = new AbortController();
    request = controller;
    if (aiEnabled)
      try {
        const response = await fetch('/api/crew', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(crewCode ? { 'x-crew-code': crewCode } : {}),
          },
          signal: controller.signal,
          body: JSON.stringify({
            crew: person.id,
            message,
            history: recent,
            context: JSON.stringify(context()),
          }),
        });
        if (response.status === 401) {
          crewCode = '';
          try {
            sessionStorage.removeItem('outer-rim-crew-code');
          } catch {}
          throw Error('Crew code required');
        }
        if (!response.ok) throw Error('Unavailable');
        const result = await response.json();
        if (typeof result.reply !== 'string') throw Error('Invalid reply');
        reply = result.reply;
        hosted = true;
      } catch {
        if (controller.signal.aborted) return;
      }
    else await new Promise((resolve) => setTimeout(resolve, 220));
    if (currentChat !== person.id || controller.signal.aborted) return;
    history.push({ role: 'assistant', content: reply });
    state.chats[person.id] = history.slice(-16);
    persist();
    append(history.at(-1));
    status.textContent = hosted
      ? 'AI roleplay · no game actions performed'
      : aiEnabled
        ? aiProtected && !crewCode
          ? 'Crew access code needed · offline shipboard reply'
          : 'AI unavailable · offline shipboard reply'
        : 'Offline shipboard reply';
    send.disabled = false;
    suggestions.querySelectorAll('button').forEach((b) => (b.disabled = false));
    input.focus();
    request = null;
  };
  input.focus();
}
function help() {
  const content = open('Your home between deployments', 'DECK / CONTROLS');
  content.append(
    node('h3', 'WASD or arrow keys · move'),
    node(
      'p',
      'Shift runs. Hold and drag on the deck to turn the camera. F talks to nearby crew or opens a station. Escape closes a panel. The deck directory gives direct access to every service, so you never have to hunt for a terminal.'
    ),
    node('h3', 'One fleet, several perspectives'),
    node(
      'p',
      'The Republic briefing table starts a linear fleet story that changes playable characters between chapters. Individual character campaigns stay available separately. The simulation deck offers missions from this ship’s faction roster. Ship transfers, repeat simulations and welcome-home dances do not change established lore.'
    ),
    node('h3', 'Crew conversations'),
    node(
      'p',
      'Every crew member accepts typed messages and has a written personality. Offline replies cover missions, controls, upgrades and recent outcomes. A hosted AI service can be configured by the server owner for open-ended roleplay; the public static game works without it.'
    )
  );
}
const services = { briefing, armoury, freeplay, transfer, crew: crewMenu };
for (const station of [
  ...hubStations,
  { id: 'crew', name: 'Crew quarters', detail: 'Talk to the crew', color: '#a9c4d7' },
]) {
  const b = button(station.name, () => {
    world?.focus(station.id);
    services[station.id]();
  });
  b.style.setProperty('--station-color', station.color);
  b.append(node('small', station.detail));
  $('deck-directory').append(b);
}
for (const hero of roster) $('avatar').add(new Option(hero.name, hero.id));
$('avatar').value = state.hero;
$('avatar').onchange = () => {
  state.hero = $('avatar').value;
  if (persist()) location.href = `hub.html?side=${state.side}`;
};
$('ship-help').onclick = help;
try {
  world = createHubWorld($('ship-view'), state.side, state.hero, (near) => {
    $('interact-prompt').hidden = !near;
    $('interact-prompt').textContent = near ? `F · ${near.role ? 'Talk to ' : ''}${near.name}` : '';
  });
} catch (error) {
  $('hub-error').textContent =
    `The ship renderer could not start: ${error.message}. The deck directory still provides all ship services.`;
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
    else talk(near);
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
try {
  crewCode = sessionStorage.getItem('outer-rim-crew-code') || '';
} catch {}
fetch('/api/crew')
  .then((r) => (r.ok ? r.json() : null))
  .then((data) => {
    aiEnabled = !!data?.enabled;
    aiProtected = !!data?.protected;
  })
  .catch(() => {});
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

if (params.get('panel') === 'briefing' && !homecomingInProgress) briefing();
