import { groundTips } from './heroes/battle-pause.js';
import { installPicker } from './visual-picker.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { heroActions } from './heroes/hero-loadout.js';
import { canSaberGuard } from '../characters/runtime/hero-guard.js';
import { arenaMaps } from '../modes/arena/arena-content.js';
import { tutorialLessons, tutorialURL } from '../modes/training/frontlines-tutorial.js';
import {
  practiceTargets,
  drills,
  personalBest,
  scoreLabel,
} from '../modes/training/practice-drills.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
function choices(control, items, key, defaultId) {
  const select = $(control);
  for (const [id, title] of items) select.add(new Option(title, id));
  const requested = params.get(key);
  select.value = items.some(([id]) => id === requested) ? requested : defaultId;
}
const named = (group) => Object.entries(group).map(([id, info]) => [id, info.name]);
choices(
  'hero',
  named(heroes).sort((a, b) => a[1].localeCompare(b[1])),
  'hero',
  'rex'
);
choices('exercise', named(drills), 'drill', 'free');
choices('target', named(practiceTargets), 'practiceTarget', 'droid');
choices('practice-map', arenaMaps, 'planet', 'geonosis');
$('behaviour').value = params.get('practiceLive') === '1' ? 'reactive' : 'passive';
installPicker($('hero'), 'hero', 'Training hero');
installPicker($('practice-map'), 'map', 'Training ground');

function setup() {
  return {
    hero: $('hero').value,
    planet: $('practice-map').value,
    drill: $('exercise').value,
    target: $('target').value,
    live: $('exercise').value === 'guard' || $('behaviour').value === 'reactive',
  };
}
function updateDrill() {
  const config = setup();
  const guard = config.drill === 'guard';
  const blocked = guard && !canSaberGuard(config.hero);
  const best = personalBest(config);
  const hero = heroes[config.hero];
  $('signature').textContent = hero.ability;
  $('ability-copy').textContent = groundTips[config.hero] ?? hero.abilityDescription;
  $('ability-cost').textContent =
    `E · ${hero.cost ? hero.cost + ' energy · ' : ''}${hero.cooldown}s cooldown`;
  const actions = heroActions(config.hero);
  const list = $('training-actions');
  list.replaceChildren();
  for (const [key, description] of [
    ['LMB', actions.primary],
    ['RMB', actions.secondary],
    ['Space', actions.movement],
  ]) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = key;
    dd.textContent = description;
    list.append(dt, dd);
  }
  $('exercise-tip').textContent = drills[config.drill].tip;
  $('begin-drill').disabled = blocked;
  $('behaviour').disabled = guard;
  if (guard) $('behaviour').value = 'reactive';
  $('drill-best').textContent = blocked
    ? 'Select a hero with a saber guard, such as Anakin.'
    : best
      ? 'Personal best · ' + scoreLabel(config.drill, best)
      : config.drill === 'free'
        ? 'Pause with Esc to view your report.'
        : 'No score for this setup yet.';
}
$('practice-config').addEventListener('change', updateDrill);
$('practice-config').onsubmit = (event) => {
  event.preventDefault();
  if ($('begin-drill').disabled) return;
  const { hero, planet, target, live, drill } = setup();
  location.href =
    'geonosis.html?' +
    new URLSearchParams({
      practice: 1,
      autodeploy: 1,
      hero,
      planet,
      combatDifficulty: 'easy',
      practiceTarget: target,
      practiceLive: Number(live),
      drill,
    });
};

function showLessons() {
  let completed = [];
  try {
    const saved = JSON.parse(localStorage.getItem('outer-rim-training-v1'));
    if (Array.isArray(saved)) completed = saved;
  } catch {}
  $('lessons').replaceChildren();
  let count = 0;
  tutorialLessons.forEach((lesson, index) => {
    const tile = document.createElement('a');
    const complete = completed.includes(index);
    if (complete) count++;
    tile.classList.toggle('complete', complete);
    tile.href = tutorialURL(index) + '&autodeploy=1';
    const id = document.createElement('small');
    id.textContent = `${complete ? '✓ ' : ''}0${index + 1} · ${heroes[lesson.hero].short}`;
    tile.append(id, lesson.title);
    tile.title = lesson.text;
    $('lessons').append(tile);
  });
  $('lesson-count').textContent = `${count} / ${tutorialLessons.length} complete`;
}
updateDrill();
showLessons();
addEventListener('pageshow', (event) => {
  if (event.persisted) {
    updateDrill();
    showLessons();
  }
});
