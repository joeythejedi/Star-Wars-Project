// Older root links carry ship-return state or open a particular station.
// Preserve those URLs without putting an extra screen in a return journey.
const params = new URLSearchParams(location.search);
if (
  ['panel', 'side', 'return', 'shipHero', 'transfer', 'player', 'mode', 'fleet'].some((key) =>
    params.has(key)
  ) ||
  location.hash
) {
  location.replace('hub.html' + location.search + location.hash);
}

import { shipModes } from './ship/ship-mode-guide.js';
import { readQol, writeQol } from './qol-preferences.js';
const menu = document.getElementById('quick-modes');
const list = menu.querySelector('nav');
const prefs = readQol();
let pins = shipModes
  .filter((mode) => Array.isArray(prefs.pinnedModes) && prefs.pinnedModes.includes(mode.id))
  .map((mode) => mode.id)
  .slice(0, 3);
function route(id) {
  if (id === 'filmCreator') return 'film-creator.html';
  if (id === 'hungerGames') return 'hunger-games.html';
  if (id === 'online') return 'online.html';
  return 'hub.html?panel=' + id + '&lite=1';
}
function link(mode) {
  const item = document.createElement('a');
  item.href = route(mode.id);
  item.textContent = mode.name;
  item.onclick = () => writeQol({ recentMode: mode.id });
  return item;
}
function paint() {
  list.replaceChildren();
  const pinned = (m) => pins.includes(m.id);
  for (const mode of [...shipModes].sort((a, b) => Number(pinned(b)) - Number(pinned(a)))) {
    const row = document.createElement('div'),
      button = document.createElement('button');
    button.textContent = pinned(mode) ? '★' : '☆';
    button.setAttribute('aria-label', (pinned(mode) ? 'Unpin ' : 'Pin ') + mode.name);
    button.disabled = !pinned(mode) && pins.length >= 3;
    button.onclick = () => {
      pins = pinned(mode) ? pins.filter((id) => id !== mode.id) : [...pins, mode.id];
      if (!writeQol({ pinnedModes: pins }))
        menu.querySelector('p').textContent =
          'Pins are temporary because browser storage is unavailable.';
      paint();
      list.querySelector('[data-mode="' + mode.id + '"]').focus();
    };
    button.dataset.mode = mode.id;
    const launch = link(mode);
    const caption = document.createElement('small');
    caption.textContent = mode.summary;
    launch.append(caption);
    row.dataset.launch = mode.id;
    button.setAttribute('aria-pressed', String(pinned(mode)));
    row.append(launch, button);
    list.append(row);
  }
}
const home = document.getElementById('home');
const featured = document.getElementById('featured');
const defaults = [...featured.children];
function shortcuts() {
  const custom = pins
    .map((id) => shipModes.find((m) => m.id === id))
    .map((mode) => {
      const el = link(mode);
      el.dataset.launch = mode.id;
      const tag = document.createElement('small');
      tag.textContent = '★ Pinned';
      el.prepend(tag);
      return el;
    });
  featured.replaceChildren(
    ...[...custom, ...defaults.filter((a) => !pins.includes(a.dataset.launch))].slice(0, 3)
  );
}
featured.addEventListener('click', (event) => {
  const a = event.target.closest('[data-launch]');
  if (a) writeQol({ recentMode: a.dataset.launch });
});
function showMenu() {
  const open = new URLSearchParams(location.search).has('directory');
  home.hidden = open;
  menu.hidden = !open;
  for (const [id, current] of [
    ['home-link', !open],
    ['modes-link', open],
  ]) {
    const tab = document.getElementById(id);
    if (current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (open) paint();
  else shortcuts();
}
for (const id of ['home-link', 'modes-link', 'quick-open']) {
  const tab = document.getElementById(id);
  tab.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', tab.href);
    showMenu();
    document.querySelector('[aria-current=page]').focus();
  };
}
addEventListener('popstate', showMenu);
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const help = document.querySelector('footer details');
  if (help.open) help.open = false;
  else if (!menu.hidden) document.getElementById('home-link').click();
});
showMenu();
try {
  const registry = JSON.parse(localStorage.getItem('outer-rim-player-slots-v1'));
  const active = registry?.slots.find((s) => s.id === registry.active);
  if (active) {
    const fleet = JSON.parse(localStorage.getItem('outer-rim-fleet-v1') || '{}');
    const recent = shipModes.find(
      (m) => m.id === (prefs.recentMode || prefs.lastStation?.[fleet.side])
    );
    const play = document.getElementById('enter-ship');
    play.href = 'hub.html?player=loaded';
    play.textContent = 'Play as ' + active.name;
    document.querySelector('.profile span').textContent = active.name;
    const panel = document.getElementById('continue');
    panel.hidden = false;
    if (recent) {
      const item = link(recent);
      item.textContent = 'Return to ' + recent.name;
      if (recent.id === 'briefing')
        item.textContent += ' · Chapter ' + ((fleet.story?.step || 0) + 1);
      panel.prepend(item, ' · ');
    }
  }
} catch {
  /* Keep Play available for recovery. */
}
