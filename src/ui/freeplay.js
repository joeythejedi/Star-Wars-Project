import { heroAliases } from './hero-aliases.js';
import { applyQolDisplay } from './qol-display.js';
import { cloneWarsLightIds } from '../characters/definitions/clone-wars-roster.js';
import { squadOperations } from '../story/squad-operation-content.js';
import { chapters, heroes, getMission, difficulties } from '../story/campaign.js';
import { freeplayURL, chapterPresentation } from '../story/frontlines-campaign.js';
import { portraitFor } from './portraits.js';
import { assertPlayerSession, playerSaves } from '../story/player-saves.js';
import {
  missionFavouritesKey,
  matchesMissionSearch,
  readMissionFavourites,
  writeMissionFavourites,
} from './freeplay-library.js';
applyQolDisplay();
const roster = document.getElementById('hero');
const search = document.getElementById('search');
const library = document.getElementById('missions');
const format = document.getElementById('mission-format');
const savedOnly = document.getElementById('favourites-only');
const reset = document.getElementById('reset-filters');
const message = document.getElementById('library-message');
const favouriteIds = new Set([
  ...chapters.map((chapter) => `chapter:${chapter.id}`),
  ...Object.keys(squadOperations).map((planet) => `squad:${planet}`),
]);
let favourites = readMissionFavourites(localStorage, favouriteIds);
try {
  playerSaves();
} catch {
  /* Browsing remains available without writable storage. */
}
for (const hero of heroes) roster.add(new Option(hero.name, hero.id));
const params = new URLSearchParams(location.search);
roster.value = heroes.some((hero) => hero.id === params.get('hero')) ? params.get('hero') : '';
search.value = params.get('q') || '';
format.value = [...format.options].some((option) => option.value === params.get('type'))
  ? params.get('type')
  : '';
savedOnly.checked = params.get('saved') === '1';

function missionFormat(mission) {
  const presentation = chapterPresentation(mission);
  return presentation.startsWith('3D')
    ? '3d'
    : presentation.startsWith('2D')
      ? '2d'
      : mission.mode === 'flight'
        ? 'flight'
        : 'special';
}
function matchingRoutes(chapter) {
  const hero = heroes.find((hero) => hero.id === chapter.hero);
  const routes = chapter.routes?.length ? chapter.routes : [{ id: undefined }];
  return routes
    .map((route) => getMission(chapter.id, route.id))
    .filter(
      (mission) =>
        (!format.value || missionFormat(mission) === format.value) &&
        matchesMissionSearch(
          search.value,
          hero.name,
          heroAliases(hero.id),
          chapter.title,
          chapter.location,
          chapter.era,
          mission.briefing,
          mission.objective,
          mission.mode,
          mission.routeName,
          chapterPresentation(mission)
        )
    );
}
function favouriteButton(id, title) {
  const button = document.createElement('button');
  button.className = 'mission-favourite';
  const update = () => {
    const saved = favourites.has(id);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute(
      'aria-label',
      `${saved ? 'Remove' : 'Save'} ${title} ${saved ? 'from' : 'to'} favourites`
    );
    button.textContent = saved ? '★ Saved' : '☆ Save';
  };
  update();
  button.onclick = () => {
    try {
      assertPlayerSession();
      const next = readMissionFavourites(localStorage, favouriteIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      writeMissionFavourites(localStorage, next);
      favourites = next;
      message.textContent = '';
      if (savedOnly.checked) {
        render();
        (library.querySelector('.mission-favourite') || reset).focus();
      } else update();
    } catch (error) {
      message.textContent = `Favourites could not be saved. ${error.message || 'Browser storage is unavailable.'}`;
    }
  };
  return button;
}
function clearFilters() {
  roster.value = search.value = format.value = '';
  savedOnly.checked = false;
  render();
  search.focus();
}
reset.onclick = clearFilters;
function render() {
  const query = search.value.trim();
  const visible = chapters.filter(
    (chapter) =>
      (!roster.value || chapter.hero === roster.value) &&
      (!savedOnly.checked || favourites.has(`chapter:${chapter.id}`)) &&
      matchingRoutes(chapter).length
  );
  const filtered = !!(roster.value || query || format.value || savedOnly.checked);
  reset.hidden = !filtered;
  document.querySelector('.featured-operation').hidden = filtered;
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({
    hero: roster.value,
    q: query,
    type: format.value,
    saved: savedOnly.checked ? '1' : '',
  })) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(null, '', url);
  library.replaceChildren();
  let operationCount = 0;
  const republic = [
    ...cloneWarsLightIds,
    'anakin',
    'rex',
    'ahsoka',
    'obiwan',
    'plo',
    'padme',
    'yoda',
    'tarfful',
  ];
  if (
    (!roster.value || republic.includes(roster.value)) &&
    ['', '3d', 'squad'].includes(format.value)
  )
    for (const [planet, operation] of Object.entries(squadOperations)) {
      const hero = roster.value || 'rex';
      if (
        (savedOnly.checked && !favourites.has(`squad:${planet}`)) ||
        !matchesMissionSearch(
          query,
          planet,
          operation.title,
          operation.intro,
          operation.finale,
          '3D squad rescue',
          heroAliases(hero),
          heroes.find((entry) => entry.id === hero).name
        )
      )
        continue;
      operationCount++;
      const card = document.createElement('article');
      card.className = 'mission-card';
      const portrait = document.createElement('img');
      portrait.src = portraitFor(hero);
      portrait.alt = '';
      portrait.loading = 'lazy';
      const content = document.createElement('div'),
        eyebrow = document.createElement('p'),
        title = document.createElement('h2'),
        copy = document.createElement('p'),
        launch = document.createElement('a');
      eyebrow.className = 'eyebrow';
      const finaleLabel =
        {
          artillery: 'ARTILLERY DESIGNATOR',
          prisms: 'CRYSTAL RELAYS',
          brakes: 'RUNAWAY TRAIN',
          escort: 'LIVE ESCORT',
          demolition: 'TIMED DEMOLITION',
          network: 'SHIELD NETWORK',
        }[operation.finale] || 'SQUAD OPERATION';
      eyebrow.textContent = `${finaleLabel} · ${planet.toUpperCase()}`;
      title.textContent = operation.title;
      copy.textContent = operation.intro;
      launch.className = 'launch';
      launch.textContent = 'Choose difficulty & deploy →';
      launch.href = `geonosis.html?hero=${hero}&planet=${planet}`;
      content.append(
        eyebrow,
        title,
        favouriteButton(`squad:${planet}`, operation.title),
        copy,
        launch
      );
      card.append(portrait, content);
      library.append(card);
    }
  document.getElementById('count').textContent =
    `${visible.length} chapter${visible.length === 1 ? '' : 's'} + ${operationCount} squad operation${operationCount === 1 ? '' : 's'}`;
  for (const chapter of visible) {
    const hero = heroes.find((h) => h.id === chapter.hero);
    const card = document.createElement('article');
    card.className = 'mission-card';
    const portrait = document.createElement('img');
    portrait.src = portraitFor(hero.id);
    portrait.alt = hero.name;
    portrait.loading = 'lazy';
    const content = document.createElement('div');
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = `${hero.name} · ${chapter.location || chapter.era}`;
    const title = document.createElement('h2');
    title.textContent = chapter.title;
    const briefing = document.createElement('p');
    briefing.textContent = chapter.briefing;
    const route = document.createElement('select');
    route.setAttribute('aria-label', `${chapter.title} route`);
    for (const mission of matchingRoutes(chapter))
      route.add(
        new Option(
          `${mission.routeName} · ${chapterPresentation(mission).replace(' STORY MISSION', '').replace(' MISSION', '')}`,
          mission.routeId
        )
      );
    const launch = document.createElement('a');
    launch.className = 'launch';
    const update = () => {
      const mission = getMission(chapter.id, route.value);
      launch.href = freeplayURL(mission);
      launch.textContent = `Play · ${chapterPresentation(mission).replace(' STORY MISSION', '').replace(' MISSION', '')} →`;
    };
    launch.onclick = (event) => {
      event.preventDefault();
      chooseDifficulty(getMission(chapter.id, route.value));
    };
    route.onchange = update;
    update();
    content.append(
      eyebrow,
      title,
      favouriteButton(`chapter:${chapter.id}`, chapter.title),
      briefing
    );
    if (route.options.length) content.append(route);
    content.append(launch);
    card.append(portrait, content);
    library.append(card);
  }
  document.getElementById('library-empty').hidden = visible.length + operationCount > 0;
}
format.onchange = savedOnly.onchange = render;
window.addEventListener('storage', (event) => {
  if (event.key !== null && event.key !== missionFavouritesKey) return;
  favourites = readMissionFavourites(localStorage, favouriteIds);
  render();
});
roster.onchange = render;
search.oninput = render;
render();

function chooseDifficulty(mission) {
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  document.getElementById('freeplay-selected').textContent =
    `${heroes.find((h) => h.id === mission.hero).name} · ${mission.title} · ${mission.routeName}`;
  const grid = document.getElementById('freeplay-rules');
  const launch = document.getElementById('launch-freeplay');
  grid.replaceChildren();
  for (const rules of difficulties) {
    const button = document.createElement('button');
    button.className = 'difficulty-card';
    button.innerHTML = `<strong>${rules.name}</strong><span>${Math.round(rules.incoming * 100)}% incoming damage · ${Math.round(rules.enemyHealth * 100)}% enemy health. ${rules.unlimitedLives ? 'Gentler combat.' : 'Unlimited Freeplay replays.'}</span>`;
    button.setAttribute('aria-pressed', String(rules.id === 'story'));
    button.onclick = () => {
      launch.href = freeplayURL(mission, rules.id, seed);
      for (const sibling of grid.children)
        sibling.setAttribute('aria-pressed', String(sibling === button));
    };
    grid.append(button);
  }
  launch.href = freeplayURL(mission, 'story', seed);
  document.getElementById('freeplay-difficulty').showModal();
}
