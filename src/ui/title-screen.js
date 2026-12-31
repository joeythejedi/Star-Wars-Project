import { readQol, writeQol } from './qol-preferences.js';
import { applyQolDisplay } from './qol-display.js';
applyQolDisplay();
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const screens = {
  home: {
    name: 'Play',
    cards: [
      [
        'Random game',
        'menu/quick-play',
        'random',
        'Start a match with a random mode, character and map.',
      ],
      ['All modes', 'menu/skyline', '?directory=1', 'Choose a game mode and set up a match.'],
      ['Story', 'menu/campaign', '?screen=story', 'Continue a campaign or start a new story.'],
      [
        'Free play',
        'menu/free-play',
        'hub.html?panel=freeplay',
        'Replay a mission without changing your story progress.',
      ],
    ],
  },
  directory: {
    name: 'All modes',
    back: 'index.html',
    cards: [
      ['Online', 'menu/pilots', 'online.html', 'Play with a friend.'],
      [
        'Simulation',
        'menu/simulation',
        '?screen=simulation',
        'Direct a film or run the Hunger Games.',
      ],
      [
        'More modes',
        'menu/ground-battles',
        '?screen=more',
        'Choose a battle on the ground or in space.',
      ],
    ],
  },
  more: {
    name: 'More modes',
    back: '?directory=1',
    cards: [
      ['Arenas', 'menu/arena', 'hub.html?panel=arena', 'Survive waves of enemies and earn perks.'],
      ['Kaiju Clash', 'menu/beast', 'hub.html?panel=kaijuClash', 'Take on a giant creature.'],
      ['Boss Battle', 'menu/duel', 'hub.html?panel=bossBattle', 'Choose your opponent for a duel.'],
      [
        'Frontline Assault',
        'menu/assault',
        'hub.html?panel=frontline',
        'Lead a squad through a ground battle.',
      ],
      ['Starfighters', 'menu/interceptor', 'hub.html?panel=space', 'Fly a combat mission.'],
    ],
  },
  simulation: {
    name: 'Simulation',
    back: '?directory=1',
    cards: [
      ['Film Creator', 'orbit', 'film-creator.html', 'Turn a story or screenplay into a film.'],
      [
        'Hunger Games',
        'locations/naboo',
        'hunger-games.html',
        'Choose tributes and direct a survival match.',
      ],
    ],
  },
  story: {
    name: 'Story',
    back: 'index.html',
    cards: [
      ['Light side', 'locations/kamino', 'light', 'Fight for the Republic.'],
      ['Dark side', 'locations/mustafar', 'dark', 'Fight for the Separatists.'],
    ],
  },
};
const requested = params.has('directory')
  ? 'directory'
  : params.get('screen') || params.get('mode');
const key = Object.hasOwn(screens, requested) ? requested : 'home';
const screen = screens[key];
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
  const image = document.createElement('img');
  image.src = 'assets/' + art + '.webp';
  image.alt = '';
  const text = document.createElement('span');
  text.textContent = name;
  tile.dataset.hint = hint;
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
    !$('controls').open &&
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
    $('controls').open ||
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
async function randomPlay(button) {
  button.disabled = true;
  $('notice').textContent = 'Preparing your match…';
  try {
    const { randomMatch } = await import('./random-match.js');
    location.href = await randomMatch();
  } catch (error) {
    button.disabled = false;
    $('notice').textContent = error.message;
  }
}
addEventListener('pageshow', (e) => {
  if (e.persisted) {
    if (key === 'story') location.reload();
    else {
      $('tiles').querySelector('button')?.removeAttribute('disabled');
      $('notice').textContent = '';
    }
  }
});
$('help').onclick = async () => {
  const effects = $('cinematic-light');
  effects.checked = readQol().cinematicLight !== false;
  effects.onchange = () => {
    if (!writeQol({ cinematicLight: effects.checked }))
      $('light-note').textContent =
        'Could not save this setting. Enable browser storage and try again.';
  };
  $('controls').showModal();
  if (!$('controls').dataset.ready) {
    const { installQolDisplay } = await import('./qol-display.js');
    installQolDisplay($('controls'));
    $('controls').dataset.ready = '1';
  }
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && screen.back && !$('controls').open) location.href = screen.back;
});
