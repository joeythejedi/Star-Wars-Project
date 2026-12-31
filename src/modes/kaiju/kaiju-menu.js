import { enhanceSetup } from '../../ui/setup-polish.js';
import { mapPreview } from '../../ui/map-previews.js';
import { modelPreview } from '../../ui/mode-previews.js';
import { portraitFor } from '../../ui/portraits.js';
import { firstSentence } from '../../ui/mission-briefing.js';
import { renderHeroLoadout } from '../../ui/heroes/hero-loadout.js';
import { readKaijuRecords } from './kaiju-records.js';
import { kaijus, kaijuDifficulties } from './kaiju-content.js';
import { kaijuConfig } from './kaiju-simulation.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { isSaberHero } from '../boss-battle/boss-battle-rules.js';
import { isKaijuRangedHero as isBlasterHero } from './kaiju-abilities.js';
export function renderKaijuMenu(parent, side) {
  const node = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  parent.append(
    node(
      'p',
      `Two heroes, ${kaijus.length} giants. Swap roles at each phase. Your partner helps you fight.`,
      'subtle'
    )
  );
  const form = node('form', null, 'boss-setup'),
    selects = {};
  const params = new URLSearchParams(location.search);
  let records;
  try {
    records = readKaijuRecords(localStorage);
  } catch {
    records = { encounters: {} };
  }
  function select(key, label, options, initial) {
    const wrapper = node('label', label),
      field = node('select');
    field.id = `kaiju-${key}`;
    field.name = key;
    for (const [id, title] of options) field.add(new Option(title, id));
    field.value = options.some(([id]) => id === params.get(key)) ? params.get(key) : initial;
    selects[key] = field;
    wrapper.append(field);
    form.append(wrapper);
  }
  select(
    'beast',
    'ENCOUNTER / DEDICATED ARENA',
    kaijus.map((k) => [k.id, `${k.name} · ${k.world}`]),
    'gorog'
  );
  for (const [role, predicate, initial] of [
    ['saber', isSaberHero, side === 'dark' ? 'maul' : 'anakin'],
    ['blaster', isBlasterHero, side === 'dark' ? 'cadbane' : 'rex'],
  ])
    select(
      role,
      role === 'blaster' ? 'RANGED HERO · BLASTER / FORCE' : 'SABER HERO',
      [
        ['random', `Random ${role} hero`],
        ...Object.entries(heroes)
          .sort((a, b) => a[1].name.localeCompare(b[1].name))
          .filter(([id]) => predicate(id))
          .map(([id, h]) => [id, h.name]),
      ],
      initial
    );
  select(
    'difficulty',
    'DIFFICULTY',
    Object.entries(kaijuDifficulties).map(([id, d]) => [id, d.name]),
    'standard'
  );
  const practice = node('details'),
    phase = node('select'),
    speed = node('select');
  practice.append(
    node('summary', 'Practise one phase'),
    node('p', 'Practice clears are separate from simulator records. Retry repeats this phase.')
  );
  phase.setAttribute('aria-label', 'Practice phase');
  speed.setAttribute('aria-label', 'Practice speed');
  phase.add(new Option('Full encounter', ''));
  for (let i = 1; i <= 3; i++) phase.add(new Option('Practice phase ' + i, i));
  for (const n of [100, 75, 50]) speed.add(new Option(n + '% speed', n));
  speed.disabled = true;
  phase.onchange = () => {
    speed.disabled = !phase.value;
  };
  practice.append(phase, speed);
  const loadouts = node('div', null, 'kaiju-loadouts');
  const refreshHeroes = () => {
    loadouts.replaceChildren();
    for (const role of ['saber', 'blaster']) {
      const id = selects[role].value,
        card = node('article'),
        title = node('h3', heroes[id]?.name || `Random ${role} hero`),
        copy = node('p');
      if (heroes[id]) renderHeroLoadout(copy, id, { kaiju: true });
      else copy.textContent = 'Loadout is revealed at launch.';
      if (heroes[id]) {
        const image = node('img');
        image.src = portraitFor(id);
        image.alt = heroes[id].name;
        card.append(image);
      }
      card.append(title, copy);
      loadouts.append(card);
    }
  };
  selects.saber.onchange = selects.blaster.onchange = refreshHeroes;
  refreshHeroes();
  const card = node('article', null, 'kaiju-dossier'),
    heading = node('h3'),
    description = node('p'),
    phases = node('ol');
  const plan = node('details'),
    planTitle = node('summary', 'Phase plan');
  plan.append(planTitle, phases);
  card.append(heading, description, plan);
  const update = () => {
    const beast = kaijus.find((k) => k.id === selects.beast.value);
    card.querySelector('.mode-model-preview')?.remove();
    card.querySelector('figure')?.remove();
    const location = node('figure');
    location.append(mapPreview('kaiju', beast.id, beast.world), node('figcaption', beast.world));
    if (beast.id !== 'atst') card.prepend(modelPreview('kaiju', beast.id, beast.name));
    card.insertBefore(location, plan);
    heading.textContent = `${beast.name} — ${beast.epithet}`;
    const record = records.encounters[`${beast.id}:${selects.difficulty.value}`];
    description.textContent =
      firstSentence(beast.introduction) +
      (record
        ? ` Cleared ${record.clears} time${record.clears === 1 ? '' : 's'} on this difficulty. Best: ${record.best.toFixed(1)}s.`
        : ' No clear recorded for this difficulty yet.');
    phases.replaceChildren(
      ...beast.phases.map((p) => {
        const item = node('li');
        item.append(
          node('strong', `${p.role.toUpperCase()} · ${p.name}`),
          node('p', p.instruction)
        );
        return item;
      })
    );
  };
  selects.beast.onchange = selects.difficulty.onchange = update;
  update();
  const launch = node('button', 'Deploy the team');
  launch.type = 'submit';
  form.append(launch);
  parent.append(form, practice, loadouts, card);
  parent.append(
    node(
      'p',
      'WASD move · aim with the pointer · left mouse attack · right mouse saber guard/parry · Space jump / double jump · Shift dodge · E personal ability · hold F at consoles · Escape pause. Amber warns of attacks; red station diamonds are locked and blue diamonds are ready. A blue weak point appears during recovery.',
      'subtle'
    )
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    const config = kaijuConfig({
      ...Object.fromEntries(Object.entries(selects).map(([key, select]) => [key, select.value])),
      hub: side,
    });
    location.href = `kaiju.html?${new URLSearchParams({ ...config, autodeploy: '1', ...(phase.value ? { practicePhase: phase.value, practiceSpeed: speed.value } : {}) })}`;
  };
  enhanceSetup(parent.querySelector('form'), 'kaiju', side);
}
