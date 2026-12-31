import { createMenuImage } from './menu-art.js';
import { applyQolDisplay } from './qol-display.js';
applyQolDisplay();
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const screens = {
  home: {
    name: 'Play',
    cards: [
      ['Random game', 'random', 'random', 'Start a match with a random mode, character and map.'],
      ['Story', 'story', '?screen=story', 'Continue a campaign or start a new story.'],
      [
        'Free play',
        'freeplay',
        'hub.html?panel=freeplay',
        'Replay a mission without changing your story progress.',
      ],
    ],
  },
  directory: {
    name: 'All modes',
    back: 'index.html',
    cards: [
      ['Online', 'online', 'online.html', 'Play with a friend.'],
      ['Simulation', 'simulation', '?screen=simulation', 'Direct a film or run the Hunger Games.'],
      ['More modes', 'more', '?screen=more', 'Choose a battle on the ground or in space.'],
    ],
  },
  more: {
    name: 'More modes',
    back: '?directory=1',
    cards: [
      ['Arenas', 'arena', 'hub.html?panel=arena', 'Survive waves of enemies and earn perks.'],
      ['Kaiju Clash', 'kaiju', 'hub.html?panel=kaijuClash', 'Take on a giant creature.'],
      ['Boss Battle', 'duel', 'hub.html?panel=bossBattle', 'Choose your opponent for a duel.'],
      [
        'Frontline Assault',
        'frontline',
        'hub.html?panel=frontline',
        'Lead a squad through a ground battle.',
      ],
      ['Starfighters', 'space', 'hub.html?panel=space', 'Fly a combat mission.'],
    ],
  },
  simulation: {
    name: 'Simulation',
    back: '?directory=1',
    cards: [
      ['Film Creator', 'film', 'film-creator.html', 'Turn a story or screenplay into a film.'],
      [
        'Hunger Games',
        'survival',
        'hunger-games.html',
        'Choose tributes and direct a survival match.',
      ],
    ],
  },
  story: {
    name: 'Story',
    back: 'index.html',
    cards: [
      ['Light side', 'light', 'light', 'Fight for the Republic.'],
      ['Dark side', 'dark', 'dark', 'Fight for the Separatists.'],
    ],
  },
};
// Pick two distinct shortcuts per home visit. Keep their positions stable while browsing.
function rotateModes() {
  let pool = [...screens.more.cards, ...screens.simulation.cards, screens.directory.cards[0]];
  const storageKey = 'battlefront-home-modes';
  try {
    const last = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(last) && last.length === 2)
      pool = pool.filter(([, mode]) => !last.includes(mode));
  } catch {
    // The selection still works in a browser with storage disabled.
  }
  const draw = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const pair = [draw(), draw()];
  screens.home.cards.splice(1, 0, ...pair);
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(pair.map(([, mode]) => mode)));
  } catch {}
}
const requested = params.has('directory')
  ? 'directory'
  : params.get('screen') || params.get('mode');
const key = Object.hasOwn(screens, requested) ? requested : 'home';
const screen = screens[key];
if (key === 'home') rotateModes();
if (params.has('panel') || params.has('fleet')) location.replace('hub.html' + location.search);
$(key === 'home' || key === 'story' ? 'home-link' : 'modes-link').setAttribute(
  'aria-current',
  'page'
);
$('heading').textContent = screen.name;
document.title = key === 'home' ? 'Battlefront 3' : screen.name + ' · Battlefront 3';
if (screen.back) {
  $('parent').hidden = false;
  $('parent').href = screen.back;
}
$('tiles').className = key;
const guide = $('selection-guide');
const tiles = $('tiles');
function highlight(tile) {
  for (const other of tiles.children) other.classList.toggle('highlighted', other === tile);
  guide.textContent = tile.dataset.hint;
}
for (const [name, art, to, hint] of screen.cards) {
  const action = key === 'story' || to === 'random';
  const tile = document.createElement(action ? 'button' : 'a');
  const image = createMenuImage(art);
  const text = document.createElement('span');
  text.textContent = name;
  tile.dataset.hint = hint;
  tile.dataset.mode = art;
  tile.onpointerenter = () => {
    if (!tiles.contains(document.activeElement)) highlight(tile);
  };
  tile.onfocus = () => highlight(tile);
  tile.append(image, text);
  if (!action) tile.href = to;
  else if (to === 'random') tile.onclick = () => randomPlay(tile);
  else {
    tile.type = 'submit';
    tile.setAttribute('form', 'story-name');
    tile.value = to;
  }
  $('tiles').append(tile);
}
highlight(tiles.firstElementChild);
// Follow the visual rows and columns, including the two stacked home tiles.
addEventListener('keydown', (event) => {
  if (
    event.key === 'Enter' &&
    event.target === document.body &&
    !document.querySelector('dialog[open]') &&
    !event.repeat
  ) {
    tiles.querySelector('.highlighted')?.click();
    return;
  }
  const direction = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
    event.key
  ];
  if (
    !direction ||
    document.querySelector('dialog[open]') ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (event.target !== document.body && !tiles.contains(event.target))
  )
    return;
  const current = tiles.querySelector('.highlighted');
  if (!current) return;
  const [dx, dy] = direction;
  const rect = current.getBoundingClientRect();
  let closest = Infinity,
    next = current;
  for (const option of tiles.children) {
    const other = option.getBoundingClientRect();
    const horizontal = other.x + other.width / 2 - rect.x - rect.width / 2;
    const vertical = other.y + other.height / 2 - rect.y - rect.height / 2;
    const advance = dx * horizontal + dy * vertical;
    const cost = advance + 2 * Math.abs(dx * vertical + dy * horizontal);
    if (advance > 1 && cost < closest) {
      closest = cost;
      next = option;
    }
  }
  event.preventDefault();
  next.focus();
});
if (key === 'story') {
  const input = $('username');
  $('story-name').onsubmit = (e) => e.preventDefault();
  const { currentPlayerRegistry, loadPlayer, createPlayer, renamePlayer } = await import(
    '../story/player-saves.js'
  );
  $('story-name').hidden = false;
  const norm = (name) => name.trim().toLowerCase();
  try {
    const saved = currentPlayerRegistry();
    for (const slot of saved.slots) $('saved').append(new Option(slot.name, slot.name));
    const active = saved.slots.find((s) => s.id === saved.active);
    if (active.name !== 'Player 1' || localStorage.getItem('outer-rim-fleet-v1'))
      input.value = active.name;
    input.onfocus = () => input.select();
    input.oninput = () => input.setCustomValidity('');
  } catch (error) {
    $('notice').textContent = error.message;
  }
  $('story-name').onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity('Enter a story username.');
      input.reportValidity();
      return;
    }
    try {
      const registry = currentPlayerRegistry();
      const matches = registry.slots.filter((s) => norm(s.name) === norm(name));
      const match = matches.find((s) => s.name === name) || matches[0];
      if (!match) {
        if (
          registry.slots.length === 1 &&
          registry.slots[0].name === 'Player 1' &&
          !localStorage.getItem('outer-rim-fleet-v1') &&
          !localStorage.getItem('outer-rim-campaign-v2')
        )
          renamePlayer(name);
        else createPlayer(name);
      } else if (match.id !== registry.active) loadPlayer(match.id);
      location.href =
        'hub.html?panel=briefing&side=' + (e.submitter?.value === 'dark' ? 'dark' : 'light');
    } catch (error) {
      $('notice').textContent = error.message;
    }
  };
}
const preview = $('match-preview');
const confirm = $('launch-match');
const roll = $('roll-match');
let selectedMatch;
let requestId = 0;
async function randomPlay(button) {
  const id = ++requestId;
  const reroll = preview.open;
  button.disabled = confirm.disabled = true;
  const status = reroll ? $('match-error') : $('notice');
  status.textContent = 'Preparing your match…';
  try {
    const { randomMatch } = await import('./random-match.js');
    const next = await randomMatch(selectedMatch?.mode);
    if (id !== requestId) return;
    selectedMatch = next;
    $('match-photo').src = next.character.portrait;
    $('match-mode').textContent = next.mode;
    $('match-hero').textContent = next.character.name;
    const overview = new Image();
    overview.alt = '';
    overview.src = next.overview;
    overview.onerror = () => overview.remove();
    $('match-map').replaceChildren(overview, next.map);
    $('match-detail').textContent = next.detail;
    status.textContent = '';
    if (!preview.open) preview.showModal();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
    confirm.disabled = !selectedMatch;
  }
}
$('cancel-match').onclick = () => preview.close();
preview.onclose = () => {
  requestId++;
  selectedMatch = null;
  $('match-error').textContent = '';
};
roll.onclick = () => randomPlay(roll);
confirm.onclick = () => {
  if (!selectedMatch) return;
  confirm.disabled = true;
  try {
    const url = selectedMatch.launch();
    preview.close();
    location.href = url;
  } catch (error) {
    $('match-error').textContent = error.message;
  }
};
addEventListener('pageshow', (e) => {
  if (e.persisted) {
    if (key === 'story' || key === 'home') location.reload();
    else {
      $('tiles').querySelector('button')?.removeAttribute('disabled');
      $('notice').textContent = '';
    }
  }
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && screen.back && !document.querySelector('dialog[open]'))
    location.href = screen.back;
});
