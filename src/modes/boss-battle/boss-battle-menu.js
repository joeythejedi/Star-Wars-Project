import { enhanceSetup } from '../../ui/setup-polish.js';
import { mapFigure } from '../../ui/map-previews.js';
import { drawLayoutPreview } from '../../ui/mode-previews.js';
import { renderHeroLoadout } from '../../ui/heroes/hero-loadout.js';
import { createLayout } from '../../ui/frontlines-layout.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { battleMaps as planets } from '../../world/catalog/battle-map-catalog.js';
import { bossDifficulties, getBossDifficulty } from './boss-battle-difficulty.js';
import { randomFighterChoices } from './boss-battle-rules.js';
import {
  resolveBossBattle,
  bossBattleURL,
  bossRecordKey,
  bossRecordId,
} from './boss-battle-rules.js';
import { assertPlayerSession } from '../../story/player-saves.js';

export function renderBossBattleMenu(parent, side) {
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  parent.append(
    node(
      'p',
      'Your fighter. Your rival. Your arena. Every character is available, including mirror matches. This simulator never changes story progress, lives, credits or canonical outcomes.',
      'subtle'
    )
  );
  const form = node('form', null, 'boss-setup');
  const choices = {};
  const query = new URLSearchParams(location.search);
  const add = (key, title, options, initial) => {
    const label = node('label', title),
      select = node('select');
    select.name = key;
    select.id = `boss-${key}`;
    for (const [value, text] of options) select.add(new Option(text, value));
    select.value = options.some(([id]) => id === query.get(key)) ? query.get(key) : initial;
    label.append(select);
    form.append(label);
    choices[key] = select;
  };
  const roster = Object.entries(heroes)
    .sort((a, b) => a[1].name.localeCompare(b[1].name))
    .map(([id, h]) => [id, h.name]);
  add(
    'hero',
    'YOUR CHARACTER',
    [...randomFighterChoices, ...roster],
    side === 'light' ? 'anakin' : 'maul'
  );
  add('enemy', 'AI OPPONENT', [...randomFighterChoices, ...roster], 'random');
  add(
    'planet',
    'BATTLE MAP',
    [
      ['random', 'Random map'],
      ...planets.map((p) => {
        const name = createLayout(p.id).name;
        return [p.id, p.name.includes(name) ? p.name : `${p.name} · ${name}`];
      }),
    ],
    'random'
  );
  add(
    'difficulty',
    'DIFFICULTY',
    [['random', 'Random difficulty'], ...bossDifficulties.map((d) => [d.id, d.name])],
    'medium'
  );
  add(
    'arena',
    'ARENA INTENSITY',
    [
      ['calm', 'Classic arena'],
      ['volatile', 'Volatile · themed hazards'],
      ['chaos', 'Chaos · overlapping hazards'],
      ['random', 'Random intensity'],
    ],
    'calm'
  );
  add(
    'rounds',
    'MATCH LENGTH',
    [
      ['1', 'Single round'],
      ['3', 'Best of three'],
      ['5', 'Best of five'],
    ],
    '1'
  );
  const previews = node('div', null, 'boss-matchup'),
    summary = node('p', null, 'boss-summary'),
    mapPreview = node('figure', null, 'boss-map-preview');
  summary.setAttribute('role', 'status');
  function refresh() {
    previews.replaceChildren();
    for (const key of ['hero', 'enemy']) {
      const profile = heroes[choices[key].value],
        card = node('article');
      if (profile) {
        const image = node('img');
        image.src = profile.portrait;
        image.alt = profile.name;
        card.append(image);
      } else card.append(node('div', '?', 'boss-mystery'));
      card.append(
        node('small', key === 'hero' ? 'YOU' : 'AI RIVAL'),
        node('h3', profile?.name || 'Unknown challenger'),
        node(
          'p',
          profile
            ? `${profile.style} · ${profile.ability}`
            : 'Revealed when you launch. Random opponents differ from your fighter.'
        )
      );
      if (profile) {
        const controls = node('p');
        renderHeroLoadout(controls, choices[key].value);
        card.append(controls);
      }
      previews.append(card);
    }
    const values = Object.fromEntries(Object.entries(choices).map(([k, v]) => [k, v.value]));
    mapPreview.hidden = values.planet === 'random';
    if (!mapPreview.hidden) {
      const label = planets.find((p) => p.id === values.planet)?.name || 'Battle map';
      mapFigure(mapPreview, 'world', values.planet, label, () =>
        drawLayoutPreview(mapPreview, createLayout(values.planet), label)
      );
    }
    const d = values.difficulty === 'random' ? null : getBossDifficulty(values.difficulty);
    summary.textContent = `${d ? `${d.name}: ${d.description}.` : 'Difficulty will be chosen at launch.'} Both fighters reset between rounds. Opponents may heal or call weaker allies. Arena intensity controls additional themed hazards; open edges remain dangerous.`;
    if (!Object.values(values).some((value) => value.startsWith('random'))) {
      try {
        const old = JSON.parse(localStorage.getItem(bossRecordKey) || 'null')?.matches?.[
          bossRecordId(values)
        ];
        if (old)
          summary.textContent += ` This matchup: ${old.wins || 0} wins / ${old.losses || 0} losses${old.best ? ` · best ${old.best.toFixed(1)}s` : ''}.`;
      } catch {}
    }
  }
  form.addEventListener('change', refresh);
  const actions = node('div', null, 'boss-actions');
  const swap = node('button', 'Swap fighters');
  swap.type = 'button';
  swap.onclick = () => {
    [choices.hero.value, choices.enemy.value] = [choices.enemy.value, choices.hero.value];
    refresh();
  };
  const random = node('button', 'Randomise everything');
  random.type = 'button';
  random.onclick = () => {
    for (const key of ['hero', 'enemy', 'planet', 'difficulty', 'arena'])
      choices[key].value = 'random';
    refresh();
  };
  const launch = node('button', 'Enter Boss Battle →', 'primary');
  launch.type = 'submit';
  actions.append(swap, random, launch);
  form.append(previews, mapPreview, summary, actions);
  form.onsubmit = (event) => {
    event.preventDefault();
    try {
      assertPlayerSession();
      const values = Object.fromEntries(Object.entries(choices).map(([k, v]) => [k, v.value]));
      location.href = bossBattleURL(resolveBossBattle({ ...values, hub: side }, planets), true);
    } catch (error) {
      summary.textContent = error.message;
    }
  };
  parent.append(form);
  refresh();
  enhanceSetup(parent.querySelector('form'), 'boss', side);
}
