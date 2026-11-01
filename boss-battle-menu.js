import { createLayout } from './frontlines-layout.js';
import { heroes } from './frontlines-heroes.js';
import { planets } from './frontlines-content.js';
import { battleDifficulties } from './frontlines-difficulty.js';
import {
  resolveBossBattle,
  bossBattleURL,
  bossRecordKey,
  bossRecordId,
} from './boss-battle-rules.js';
import { assertPlayerSession } from './player-saves.js';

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
    [['random', 'Random character'], ...roster],
    side === 'light' ? 'anakin' : 'maul'
  );
  add('enemy', 'AI OPPONENT', [['random', 'Random opponent'], ...roster], 'random');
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
    [['random', 'Random difficulty'], ...battleDifficulties.map((d) => [d.id, d.name])],
    'medium'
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
    summary = node('p', null, 'boss-summary');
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
      previews.append(card);
    }
    const values = Object.fromEntries(Object.entries(choices).map(([k, v]) => [k, v.value]));
    const d = battleDifficulties.find((d) => d.id === values.difficulty);
    summary.textContent = `${d ? `${d.name}: ${d.description}.` : 'Difficulty will be chosen at launch.'} Both fighters reset between rounds. Map hazards and ambient reinforcements are disabled; open edges remain dangerous.`;
    if (!Object.values(values).includes('random')) {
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
    for (const key of ['hero', 'enemy', 'planet', 'difficulty']) choices[key].value = 'random';
    refresh();
  };
  const launch = node('button', 'Enter Boss Battle →', 'primary');
  launch.type = 'submit';
  actions.append(swap, random, launch);
  form.append(previews, summary, actions);
  form.onsubmit = (event) => {
    event.preventDefault();
    try {
      assertPlayerSession();
      const values = Object.fromEntries(Object.entries(choices).map(([k, v]) => [k, v.value]));
      location.href = bossBattleURL(resolveBossBattle({ ...values, hub: side }, planets));
    } catch (error) {
      summary.textContent = error.message;
    }
  };
  parent.append(form);
  refresh();
}
