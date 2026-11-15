import { enhanceSetup } from '../../ui/setup-polish.js';
import { sideFor } from '../../characters/definitions/hero-factions.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { battleDifficulties } from '../../combat/frontlines-difficulty.js';
import { frontlineOperations, frontlineById } from './frontline-content.js';
import { beginFrontline, readFrontlines, frontlineURL } from './frontline-records.js';
import { renderHeroLoadout } from '../../ui/heroes/hero-loadout.js';
const node = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
export function renderFrontlineMenu(parent, hub = 'light') {
  const data = readFrontlines(localStorage),
    pending = data.run?.stage < 3 ? data.run : null;
  parent.append(
    node(
      'p',
      'Capture a forward post, escort supplies, then defeat the enemy commander. Completed sectors stay secured when you lose or return to the ship. Your story progress is separate.'
    )
  );
  if (pending) {
    const card = node('article', null, 'service-card');
    card.append(
      node(
        'h3',
        `${frontlineById(pending.config.operation).name} · ${pending.stage}/3 sectors secured`
      )
    );
    const resume = node('a', 'Resume operation →', 'primary');
    resume.id = 'frontline-resume';
    resume.href = frontlineURL(pending, true);
    card.append(resume);
    parent.append(card);
  }
  const form = node('form', null, 'boss-setup'),
    fields = {};
  function select(key, label, options, value) {
    const wrap = node('label', label),
      s = node('select');
    s.id = 'frontline-' + key;
    for (const [id, name] of options) s.add(new Option(name, id));
    s.value = value || options[0][0];
    fields[key] = s;
    wrap.append(s);
    form.append(wrap);
  }
  select(
    'operation',
    'OPERATION',
    frontlineOperations.map((o) => [o.id, o.name]),
    data.run?.config.operation
  );
  select(
    'hero',
    'HERO',
    Object.entries(heroes)
      .sort((a, b) => a[1].name.localeCompare(b[1].name))
      .map(([id, h]) => [id, h.name]),
    data.run?.config.hero || 'rex'
  );
  select(
    'difficulty',
    'DIFFICULTY',
    battleDifficulties.map((d) => [d.id, d.name]),
    data.run?.config.difficulty || 'medium'
  );
  const briefing = node('p'),
    loadout = node('div', null, 'service-card'),
    error = node('p');
  error.setAttribute('role', 'alert');
  const start = node('button', 'Start new operation →', 'primary');
  start.id = 'frontline-launch';
  start.type = 'submit';
  function refresh() {
    briefing.textContent =
      frontlineById(fields.operation.value).description +
      ` Your ${sideFor(fields.hero.value) === 'light' ? 'Republic' : 'Separatist'} team will support you.`;
    renderHeroLoadout(loadout, fields.hero.value);
  }
  Object.values(fields).forEach((s) => (s.onchange = refresh));
  refresh();
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const run = beginFrontline(localStorage, {
        operation: fields.operation.value,
        hero: fields.hero.value,
        difficulty: fields.difficulty.value,
        hub,
      });
      location.href = frontlineURL(run, true);
    } catch (err) {
      error.textContent = err.message;
    }
  };
  form.append(start);
  parent.append(form, briefing, loadout, error);
  const records = node('details'),
    list = node('ul');
  records.append(node('summary', 'Operation records'));
  for (const [key, r] of Object.entries(data.records)) {
    const [op, side, difficulty] = key.split(':');
    list.append(
      node(
        'li',
        `${frontlineById(op).name} · ${side === 'light' ? 'Republic' : 'Separatists'} · ${difficulty} · ${r.clears} clears · best ${Math.round(r.best)}s`
      )
    );
  }
  if (!list.children.length) list.append(node('li', 'No completed operations yet.'));
  records.append(list);
  parent.append(records);
  enhanceSetup(parent.querySelector('form'), 'frontline', hub);
}
