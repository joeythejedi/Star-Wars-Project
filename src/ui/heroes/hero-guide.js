import { heroAliases } from '../hero-aliases.js';
import { searchRoster } from '../roster-search.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { sideFor } from '../../characters/definitions/hero-factions.js';
import { renderHeroLoadout, heroLoadout } from './hero-loadout.js';
import { portraitFor, portraitAlt, setPortraitThumbnail } from '../portraits.js';
import { readQol, writeQol } from '../qol-preferences.js';
import {
  readGuideFilters,
  guideHeroURL,
  guideFilterURL,
  guideMatches,
  toggleGuideFavourite,
} from './hero-guide-filters.js';
import { referenceEntries } from '../field-reference-content.js';
const tactics = new Map(
  referenceEntries.filter((e) => e.category === 'heroes').map((e) => [e.subject, e.tip])
);
const root = document.getElementById('heroes'),
  form = document.getElementById('guide-search');
const search = document.getElementById('search'),
  style = document.getElementById('style'),
  faction = document.getElementById('faction'),
  favouritesOnly = document.getElementById('favourites-only'),
  notice = document.getElementById('guide-notice');
function restoreFilters() {
  const filters = readGuideFilters(location.search);
  search.value = filters.query;
  style.value = filters.style;
  faction.value = filters.faction;
  favouritesOnly.checked = filters.favourites;
}
function render(updateURL = true, focusHero = null) {
  const filters = {
    query: search.value,
    style: style.value,
    faction: faction.value,
    favourites: favouritesOnly.checked,
  };
  if (updateURL) history.replaceState(history.state, '', guideFilterURL(location.href, filters));
  const saved = readQol(),
    favourites = Array.isArray(saved.heroFavourites) ? saved.heroFavourites : [];
  root.replaceChildren();
  let count = 0;
  const eligible = Object.entries(heroes).filter(([id]) =>
    guideMatches(id, { ...filters, query: '' }, [], favourites)
  );
  const direct = eligible.filter(([id]) => guideMatches(id, filters, heroLoadout(id), favourites));
  const matches = direct.length
    ? direct
    : searchRoster(eligible, filters.query, ([id, hero]) => hero.name + ' ' + heroAliases(id));
  for (const [id, hero] of matches.sort((a, b) => a[1].name.localeCompare(b[1].name))) {
    count++;
    const card = document.createElement('article');
    card.className = 'hero-reference';
    card.dataset.hero = id;
    card.id = 'hero-' + id;
    const header = document.createElement('header'),
      image = document.createElement('img'),
      title = document.createElement('h2'),
      permalink = document.createElement('a');
    setPortraitThumbnail(image, portraitFor(id));
    image.alt = portraitAlt(id, hero.name);
    image.loading = 'lazy';
    permalink.href = guideHeroURL(location.href, id).href;
    permalink.textContent = hero.name;
    permalink.title = 'Link to ' + hero.name;
    title.append(permalink);
    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'hero-favourite';
    star.dataset.favourite = id;
    const selected = favourites.includes(id);
    star.textContent = selected ? '★' : '☆';
    star.setAttribute('aria-pressed', String(selected));
    star.setAttribute(
      'aria-label',
      `${selected ? 'Remove' : 'Add'} ${hero.name} ${selected ? 'from' : 'to'} favourites`
    );
    star.onclick = () => {
      const next = toggleGuideFavourite(readQol().heroFavourites, id);
      notice.textContent = writeQol({ heroFavourites: next })
        ? 'Favourites saved.'
        : 'Favourite kept for this visit only; browser storage is unavailable.';
      render(true, id);
    };
    header.append(image, title, star);
    const role = document.createElement('p');
    role.className = 'style';
    role.textContent = `${sideFor(id) === 'light' ? 'Light side' : 'Dark side'} · ${hero.style}`;
    const controls = document.createElement('div');
    renderHeroLoadout(controls, id);
    const play = document.createElement('a');
    play.href = `hub.html?panel=arena&hero=${encodeURIComponent(id)}`;
    play.textContent = 'Try in Arena →';
    const practice = document.createElement('a');
    practice.className = 'guide-practice';
    practice.href = `hero-guide.html?hero=${encodeURIComponent(id)}`;
    practice.textContent = 'Train with hero ↑';
    card.append(header, role, controls);
    if (tactics.has(id)) {
      const tip = document.createElement('p');
      tip.className = 'hero-tactic';
      tip.textContent = tactics.get(id);
      card.append(tip);
    }
    card.append(practice, play);
    root.append(card);
  }
  document.getElementById('count').textContent = `${count} / ${Object.keys(heroes).length} heroes`;
  document.getElementById('empty').hidden = count > 0;
  if (focusHero)
    (root.querySelector(`[data-favourite="${focusHero}"]`) || search).focus({
      preventScroll: true,
    });
}
search.oninput = style.onchange = faction.onchange = favouritesOnly.onchange = () => render();
form.onsubmit = (e) => {
  e.preventDefault();
  root.querySelector('.guide-practice')?.focus();
};
search.onkeydown = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    root.querySelector('.guide-practice')?.focus();
    return;
  }
  if (e.key === 'Escape' && search.value) {
    e.preventDefault();
    search.value = '';
    render();
  }
};
document.getElementById('clear-guide').onclick = () => {
  search.value = '';
  style.value = faction.value = 'all';
  favouritesOnly.checked = false;
  render();
  search.focus();
};
document.addEventListener('keydown', (e) => {
  const target = e.target,
    typing = target?.matches?.('input,textarea,select') || target?.isContentEditable;
  if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    search.focus();
    search.select();
  }
});
window.addEventListener('popstate', () => {
  restoreFilters();
  render(false);
});
window.addEventListener('storage', () => render(false));
restoreFilters();
render(false);
if (location.hash)
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });

const compare = document.querySelector('#comparison div');
const roster = Object.entries(heroes).sort((a, b) => a[1].name.localeCompare(b[1].name));
for (const [index, initial] of ['anakin', 'rex'].entries()) {
  const column = document.createElement('article'),
    pick = document.createElement('select'),
    stats = document.createElement('p'),
    practice = document.createElement('a');
  pick.setAttribute('aria-label', 'Comparison hero ' + (index + 1));
  for (const [id, hero] of roster) pick.add(new Option(hero.name, id));
  pick.value = initial;
  pick.onchange = () => {
    const hero = heroes[pick.value];
    stats.textContent =
      'Base damage ' +
      hero.damage +
      ' · Speed ' +
      hero.speed +
      ' · Attack interval ' +
      hero.swing +
      ' s\n' +
      hero.ability +
      ' · ' +
      hero.cooldown +
      ' s cooldown\n' +
      hero.abilityDescription;
    practice.href = 'hero-guide.html?hero=' + encodeURIComponent(pick.value);
    practice.textContent = 'Practise with ' + hero.name + ' →';
  };
  pick.onchange();
  column.append(pick, stats, practice);
  compare.append(column);
}

// Keep the roster filters intact when switching the drill to another hero.
document.addEventListener('click', (e) => {
  const link = e.target.closest('.guide-practice,#comparison a');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const hero = new URL(link.href).searchParams.get('hero');
  if (!Object.hasOwn(heroes, hero)) return;
  e.preventDefault();
  const select = document.getElementById('hero');
  select.value = hero;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  const url = new URL(location.href);
  url.searchParams.set('hero', hero);
  url.hash = '';
  history.replaceState(history.state, '', url);
  document.querySelector('#practice-config .selection')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
