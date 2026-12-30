import { applyQolDisplay } from './qol-display.js';
applyQolDisplay();
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const screens = {
  home: {
    name: 'Play',
    cards: [
      ['Random game', 'menu/quick-play', 'random', 'Quick play'],
      ['All modes', 'menu/skyline', '?directory=1', 'Browse'],
      ['Story', 'menu/campaign', '?screen=story', 'Campaign'],
      ['Free play', 'menu/free-play', 'hub.html?panel=freeplay', 'Missions'],
    ],
  },
  directory: {
    name: 'All modes',
    back: 'index.html',
    cards: [
      ['Online', 'menu/pilots', 'online.html', 'Two players'],
      ['Simulation', 'menu/simulation', '?screen=simulation', 'Direct & create'],
      ['More modes', 'menu/ground-battles', '?screen=more', 'Solo battles'],
    ],
  },
  more: {
    name: 'More modes',
    back: '?directory=1',
    cards: [
      ['Arenas', 'menu/arena', 'hub.html?panel=arena', 'Survival'],
      ['Kaiju Clash', 'menu/beast', 'hub.html?panel=kaijuClash', 'Giant beasts'],
      ['Boss Battle', 'menu/duel', 'hub.html?panel=bossBattle', 'Duels'],
      ['Frontline Assault', 'menu/assault', 'hub.html?panel=frontline', 'Ground war'],
      ['Starfighters', 'menu/interceptor', 'hub.html?panel=space', 'Space combat'],
    ],
  },
  simulation: {
    name: 'Simulation',
    back: '?directory=1',
    cards: [
      ['Film Creator', 'orbit', 'film-creator.html', 'Direct a story'],
      ['Hunger Games', 'locations/naboo', 'hunger-games.html', 'Last survivor'],
    ],
  },
  story: {
    name: 'Story',
    back: 'index.html',
    cards: [
      ['Light side', 'locations/kamino', 'light', 'Republic'],
      ['Dark side', 'locations/mustafar', 'dark', 'Separatists'],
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
document.title = screen.name + ' · Battlefront III';
if (screen.back) {
  $('parent').hidden = false;
  $('parent').href = screen.back;
}
$('tiles').className = key;
for (const [name, art, to, category] of screen.cards) {
  const action = key === 'story' || to === 'random';
  const tile = document.createElement(action ? 'button' : 'a');
  const image = document.createElement('img');
  image.src = 'assets/' + art + '.webp';
  image.alt = '';
  const text = document.createElement('span'),
    tag = document.createElement('small');
  tag.textContent = category;
  text.append(tag, name);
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
