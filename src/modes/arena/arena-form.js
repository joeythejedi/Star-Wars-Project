import { enhanceSetup } from '../../ui/setup-polish.js';
import { mapFigure } from '../../ui/map-previews.js';
import { drawLayoutPreview } from '../../ui/mode-previews.js';
import { createSurvivalArenaLayout } from './survival-arena-layouts.js';
import { arenaProfile } from './arena-content.js';
import { readArenaSuspension, arenaResumeURL } from './arena-suspend.js';
import { arenaModifiers, arenaModifier, arenaRecordKey } from './arena-modifiers.js';
import { readArenaSetup, arenaSetupKey } from './arena-setup.js';
import { renderHeroLoadout } from '../../ui/heroes/hero-loadout.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { portraitFor } from '../../ui/portraits.js';
import { battleDifficulties } from '../../combat/frontlines-difficulty.js';
import { arenaMaps } from './survival-arena-rules.js';
import { assertPlayerSession } from '../../story/player-saves.js';

export function renderArenaSetup(parent, side = 'light') {
  parent.innerHTML = `
    <form id="arena-config">
      <label class="arena-wide">Hero<select id="hero"></select></label>
      <article id="hero-preview"></article>
      <label>Arena<select id="map"></select></label>
      <label>Difficulty<select id="difficulty"></select></label>
      <p id="arena-map-copy"></p>
      <p id="difficulty-copy"></p>
      <label class="arena-wide">Encounter rules<select id="modifier"></select></label>
      <p id="modifier-copy"></p>
      <button id="arena-launch" class="primary" value="endless">Enter endless Arena →</button>
    </form>
    <figure id="arena-map-preview"></figure>
    <p id="record"></p>
    <aside>
      <h2>Escalation</h2>
      <p>Easy starts with small patrols and introduces stronger enemies gradually.
        Higher difficulties bring rivals from wave four and giants from wave six.
        Encounter rules can introduce them earlier.</p>
      <p>Esc pauses. P finds safe ground. Story progress stays separate.</p>
    </aside>`;
  const $ = (id) => parent.querySelector('#' + id);
  $('hero').innerHTML =
    '<option value="random">Random hero</option>' +
    Object.entries(heroes)
      .sort((a, b) => a[1].name.localeCompare(b[1].name))
      .map(([id, h]) => `<option value="${id}">${h.name}</option>`)
      .join('');
  $('map').innerHTML =
    '<option value="random">Random arena</option>' +
    arenaMaps.map(([id, name]) => `<option value="${id}">${name}</option>`).join('');
  $('difficulty').innerHTML = battleDifficulties
    .map((d) => `<option value="${d.id}" ${d.id === 'medium' ? 'selected' : ''}>${d.name}</option>`)
    .join('');
  $('modifier').innerHTML = arenaModifiers
    .map((m) => `<option value="${m.id}">${m.name}</option>`)
    .join('');
  const setup = (() => {
    const query = new URLSearchParams(location.search);
    try {
      return readArenaSetup(localStorage, query);
    } catch {
      return readArenaSetup(null, query);
    }
  })();
  for (const key of ['hero', 'map', 'difficulty', 'modifier']) $(key).value = setup[key];
  function refresh() {
    const hero = heroes[$('hero').value];
    $('hero-preview').replaceChildren();
    if (hero) {
      const image = document.createElement('img');
      image.src = portraitFor($('hero').value);
      image.alt = hero.name;
      const text = document.createElement('p');
      renderHeroLoadout(text, $('hero').value);
      $('hero-preview').append(image, text);
    } else
      $('hero-preview').textContent =
        'Every playable hero is available, with their personal weapons, E ability and traversal.';
    $('difficulty-copy').textContent = battleDifficulties.find(
      (d) => d.id === $('difficulty').value
    ).description;
    let records = {};
    try {
      records = JSON.parse(localStorage.getItem('outer-rim-arena-records-v1') || '{}');
    } catch {}
    const map = arenaProfile($('map').value);
    $('arena-map-preview').hidden = $('map').value === 'random';
    if (!$('arena-map-preview').hidden)
      mapFigure($('arena-map-preview'), 'arena', $('map').value, map.name, () =>
        drawLayoutPreview(
          $('arena-map-preview'),
          createSurvivalArenaLayout($('map').value),
          map.name
        )
      );
    $('arena-map-copy').textContent =
      $('map').value === 'random'
        ? 'A random arena, from compact pits to large coliseums.'
        : `${map.rx >= 44 ? 'Large' : map.rx <= 38 ? 'Compact' : 'Medium'} · ${{ circle: 'Circular', rectangle: 'Rectangular', octagon: 'Octagonal', ellipse: 'Oval' }[map.shape] || map.shape} arena${map.theme === 'hutt' ? ' · Inspired by The Mandalorian & Grogu' : ''}`;
    $('modifier-copy').textContent = arenaModifier($('modifier').value).text;
    const best =
      records[
        arenaRecordKey($('hero').value, $('map').value, $('difficulty').value, $('modifier').value)
      ];
    $('record').textContent = best
      ? `Personal best: ${best.waves} waves cleared · ${best.kills} enemies defeated`
      : 'Build a run. Set a new personal best.';
  }
  for (const id of ['hero', 'map', 'difficulty', 'modifier'])
    $(id).onchange = () => {
      try {
        assertPlayerSession();
        localStorage.setItem(
          arenaSetupKey,
          JSON.stringify(
            Object.fromEntries(
              ['hero', 'map', 'difficulty', 'modifier'].map((k) => [k, $(k).value])
            )
          )
        );
      } catch {}
      refresh();
    };
  $('arena-config').onsubmit = (e) => {
    e.preventDefault();
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const hero = $('hero').value === 'random' ? pick(Object.keys(heroes)) : $('hero').value,
      map = $('map').value === 'random' ? pick(arenaMaps)[0] : $('map').value;
    location.href = `geonosis.html?${new URLSearchParams({ arena: '1', autodeploy: '1', hub: side, hero, planet: map, combatDifficulty: $('difficulty').value, modifier: $('modifier').value })}`;
  };
  refresh();
  if (new URLSearchParams(location.search).get('focus') === 'hero') $('hero').focus();

  try {
    const saved = readArenaSuspension(localStorage);
    if (saved) {
      const panel = document.createElement('section'),
        heading = document.createElement('h2'),
        copy = document.createElement('p'),
        resume = document.createElement('button');
      heading.textContent = 'Resume saved run';
      copy.textContent = `${heroes[saved.config.hero].name} · ${arenaMaps.find(([id]) => id === saved.config.map)[1]} · ${battleDifficulties.find((d) => d.id === saved.config.difficulty)?.name} · ${arenaModifier(saved.config.modifier).name} · ${saved.cleared} waves cleared`;
      resume.textContent = 'Resume reward choice →';
      resume.onclick = () => {
        assertPlayerSession();
        location.href = arenaResumeURL(saved, true);
      };
      panel.id = 'arena-resume';
      panel.append(heading, copy, resume);
      $('arena-config').before(panel);
    }
  } catch {}
  enhanceSetup(parent.querySelector('form'), 'arena', side);
}
