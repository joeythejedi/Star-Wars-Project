import { sideFor } from '../story/fleet-state.js';
import { latestBattleCheckpoint } from '../story/battle-checkpoint-store.js';
import { campaignURL } from '../story/frontlines-campaign.js';
import {
  heroes,
  difficulties,
  cleanProgress,
  getDifficulty,
  heroChapters,
  getMission,
} from '../story/campaign.js';
import { loadChronicle, storeChronicle } from '../story/save-store.js';
import { portraitFor } from '../ui/portraits.js';
const $ = (id) => document.getElementById(id);
const shipParams = new URLSearchParams(location.search);
const hubSide = ['light', 'dark'].includes(shipParams.get('hub')) ? shipParams.get('hub') : null;
function destination(url) {
  if (!hubSide) return url;
  const result = new URL(url, location.href);
  result.searchParams.set('hub', hubSide);
  return result.href;
}
const savedValue = loadChronicle(localStorage).value;
const saved = savedValue ? cleanProgress(savedValue) : null;
const savedCheckpoint = latestBattleCheckpoint();
if (
  savedCheckpoint &&
  (!savedCheckpoint.campaignId ||
    (savedCheckpoint.campaignId === saved?.campaignId && saved.resolve > 0))
) {
  $('continue-checkpoint').href = savedCheckpoint.url;
  $('continue-checkpoint').textContent = `Resume 3D checkpoint · ${savedCheckpoint.title} →`;
  $('continue-checkpoint').hidden = false;
}
let selectedHero = null,
  selectedDifficulty = 'story';
let fresh = new URLSearchParams(location.search).get('new') === '1';
const hasHistory =
  !!saved &&
  (saved.completed.length > 0 ||
    saved.failures?.length > 0 ||
    saved.pendingRun ||
    Object.keys(saved.operations || {}).length > 0);
function show(step) {
  for (const name of ['mode', 'character', 'difficulty']) $(`${name}-step`).hidden = name !== step;
  scrollTo(0, 0);
  $(`${step}-step`).querySelector('h1').setAttribute('tabindex', '-1');
  $(`${step}-step`).querySelector('h1').focus();
}
$('story-mode').onclick = () => show('character');
$('back-modes').onclick = () => show('mode');
$('back-characters').onclick = () => show('character');
if (saved && (!hubSide || sideFor(saved.hero) === hubSide)) {
  const hero = heroes.find((h) => h.id === saved.hero);
  $('continue-story').hidden = false;
  const next = heroChapters(saved.hero).find((c) => !saved.completed.includes(c.id));
  $('continue-story').href = destination(
    next ? campaignURL(getMission(next.id)) : `story-complete.html?hero=${saved.hero}`
  );
  $('continue-story').textContent =
    `Continue ${hero?.name || 'your story'} · ${getDifficulty(saved.difficulty).name} →`;
}
for (const hero of heroes.filter((h) => !hubSide || sideFor(h.id) === hubSide)) {
  const card = document.createElement('button');
  card.className = 'character-card';
  const image = document.createElement('img');
  image.src = portraitFor(hero.id);
  image.alt = '';
  const name = document.createElement('strong');
  name.textContent = hero.name;
  const detail = document.createElement('span');
  detail.textContent =
    hero.id === 'plagueis'
      ? 'What If story'
      : hero.id === 'jango'
        ? 'Pre-war bounty contracts'
        : '3 operations + boss finale';
  card.append(image, name, detail);
  card.onclick = () => {
    selectedHero = hero;
    renderDifficulty();
    show('difficulty');
  };
  $('characters').append(card);
}
function renderDifficulty() {
  const continuing = hasHistory && !fresh;
  selectedDifficulty = continuing ? getDifficulty(saved.difficulty).id : 'story';
  $('difficulty-heading').textContent = `${selectedHero.name}: choose difficulty.`;
  $('story-save-note').textContent = continuing
    ? 'Your current chronicle will continue with this character. Change difficulty freely; completed progress stays saved.'
    : saved
      ? 'Starting a new chronicle replaces the current story save. Freeplay never changes your chronicle.'
      : 'Story difficulty offers gentler combat. Completed progress is kept after defeat on every difficulty.';
  $('play-story').textContent = continuing
    ? 'Continue story →'
    : saved
      ? 'Start new story · replace current save →'
      : 'Play story →';
  $('start-fresh').hidden = !continuing;
  $('difficulties').replaceChildren();
  for (const rules of difficulties) {
    const button = document.createElement('button');
    button.className = 'difficulty-card';
    button.innerHTML = `<strong>${rules.name}</strong><span>${rules.description}</span>`;
    button.disabled = false;
    button.setAttribute('aria-pressed', String(rules.id === selectedDifficulty));
    button.onclick = () => {
      selectedDifficulty = rules.id;
      for (const sibling of $('difficulties').children)
        sibling.setAttribute('aria-pressed', String(sibling === button));
    };
    $('difficulties').append(button);
  }
}
$('start-fresh').onclick = () => {
  fresh = true;
  renderDifficulty();
};
$('play-story').onclick = () => {
  try {
    const progress =
      hasHistory && !fresh
        ? cleanProgress({ ...loadChronicle(localStorage).value, difficulty: selectedDifficulty })
        : cleanProgress({ difficulty: selectedDifficulty });
    progress.hero = selectedHero.id;
    storeChronicle(localStorage, progress);
    const next = heroChapters(selectedHero.id).find((c) => !progress.completed.includes(c.id));
    location.href = destination(
      next ? campaignURL(getMission(next.id)) : `story-complete.html?hero=${selectedHero.id}`
    );
  } catch {
    $('menu-error').textContent =
      'The story save could not be written. Enable browser storage before starting.';
  }
};
if (new URLSearchParams(location.search).get('mode') === 'story') show('character');

if (hubSide) {
  const home = document.createElement('a');
  home.href = `hub.html?side=${hubSide}`;
  home.textContent = '← Return to ship';
  document.querySelector('header nav').append(home);
}
