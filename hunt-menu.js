import { firstSentence } from './mission-briefing.js';
import { hunts, huntById } from './hunt-content.js';
import { readHunts, beginHunt, huntTrailURL, huntLairURL } from './hunt-records.js';
import { heroes } from './frontlines-heroes.js';
import { isSaberHero } from './boss-battle-rules.js';
import { kaijuDifficulties } from './kaiju-content.js';
import { renderHeroLoadout } from './hero-loadout.js';
export function renderHuntMenu(parent, side = 'light') {
  const node = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const data = readHunts(localStorage),
    run = data.run;
  parent.append(
    node(
      'p',
      'Read a giant creature’s trail, examine three fresh signs, then meet your partner for its full lair battle. Small wildlife is not a target.',
      'subtle'
    )
  );
  if (run && run.stage !== 'complete') {
    const resume = node(
      'a',
      run.stage === 'lair'
        ? 'Resume at the lair →'
        : `Continue survey · ${run.clues.filter(Boolean).length}/3 signs →`,
      'primary'
    );
    resume.id = 'hunt-resume';
    resume.href = run.stage === 'lair' ? huntLairURL(run) : huntTrailURL(run);
    parent.append(node('h3', `In progress · ${huntById(run.config.contract).name}`), resume);
  }
  if (run && run.clues.some(Boolean)) {
    const notes = node('details'),
      list = node('ul'),
      contract = huntById(run.config.contract);
    notes.append(node('summary', `Survey notes · ${run.clues.filter(Boolean).length}/3`));
    run.clues.forEach((found, i) => {
      if (found) list.append(node('li', contract.findings[i]));
    });
    notes.append(list);
    parent.append(notes);
  }
  const form = node('form', null, 'boss-setup hunt-setup'),
    fields = {};
  function select(key, label, options, value) {
    const wrap = node('label', label),
      s = node('select');
    s.id = 'hunt-' + key;
    s.name = key;
    for (const [id, title] of options) s.add(new Option(title, id));
    s.value = options.some(([id]) => id === value) ? value : options[0]?.[0] || '';
    wrap.append(s);
    form.append(wrap);
    fields[key] = s;
    return s;
  }
  select(
    'contract',
    'SURVEY / DEDICATED TRAIL',
    hunts.map((h) => [h.id, `${h.planet} · ${h.beast[0].toUpperCase() + h.beast.slice(1)}`]),
    run?.config.contract || hunts[0].id
  );
  select(
    'hero',
    'TRACKER',
    Object.entries(heroes).map(([id, h]) => [id, h.name]),
    run?.config.hero || 'hunter'
  );
  const partner = select('partner', 'LAIR PARTNER', [], null);
  const loadouts = node('div', null, 'kaiju-loadouts'),
    dossier = node('article', null, 'kaiju-dossier'),
    error = node('p');
  error.setAttribute('role', 'alert');
  function refreshPartner(initial) {
    const wanted = initial || partner.value,
      saber = isSaberHero(fields.hero.value);
    partner.replaceChildren();
    for (const [id, h] of Object.entries(heroes))
      if (isSaberHero(id) !== saber) partner.add(new Option(h.name, id));
    partner.value = [...partner.options].some((o) => o.value === wanted)
      ? wanted
      : saber
        ? side === 'dark'
          ? 'cadbane'
          : 'rex'
        : side === 'dark'
          ? 'maul'
          : 'anakin';
    refreshHeroes();
  }
  function refreshHeroes() {
    loadouts.replaceChildren();
    for (const [label, id] of [
      ['Tracker', fields.hero.value],
      ['Lair partner', partner.value],
    ]) {
      const h = heroes[id];
      if (!h) continue;
      const card = node('article', null, 'hunt-hero-card'),
        image = node('img'),
        title = node('h3', `${label} · ${h.name}`),
        copy = node('p');
      image.src = h.portrait;
      image.alt = h.name;
      image.width = 72;
      image.height = 90;
      renderHeroLoadout(copy, id, { kaiju: true });
      card.append(image, title, copy);
      loadouts.append(card);
    }
  }
  select(
    'difficulty',
    'DIFFICULTY',
    Object.entries(kaijuDifficulties).map(([id, d]) => [id, d.name]),
    run?.config.difficulty || 'standard'
  );
  function refreshContract() {
    const h = huntById(fields.contract.value),
      record = data.records[h.id + ':' + fields.difficulty.value];
    dossier.replaceChildren(node('h3', h.name), node('p', firstSentence(h.introduction)));
    const stages = node('ol');
    stages.append(
      node('li', `Survey · ${h.planet} · three fresh signs`),
      node('li', 'Lair · three complete Kaiju phases with your chosen team')
    );
    dossier.append(
      stages,
      node(
        'p',
        record
          ? `Best complete hunt: ${Math.round(record.best)}s · ${record.clears} clears`
          : 'No completed hunt recorded yet.',
        'subtle'
      )
    );
  }
  fields.hero.onchange = () => refreshPartner();
  partner.onchange = refreshHeroes;
  fields.contract.onchange = fields.difficulty.onchange = refreshContract;
  const submit = node(
    'button',
    run && run.stage !== 'complete' ? 'Start a new hunt →' : 'Begin hunt →',
    'primary'
  );
  submit.type = 'submit';
  submit.id = 'hunt-launch';
  const teamDetails = node('details');
  teamDetails.append(node('summary', 'Team loadouts'), loadouts);
  form.append(submit, error, dossier, teamDetails);
  if (run && run.stage !== 'complete')
    form.append(
      node(
        'p',
        'A new hunt replaces the current Hunt survey. Story and other simulator records are preserved.',
        'subtle'
      )
    );

  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const next = beginHunt(localStorage, {
        contract: fields.contract.value,
        hero: fields.hero.value,
        partner: partner.value,
        difficulty: fields.difficulty.value,
        hub: side,
      });
      location.href = huntTrailURL(next);
    } catch (e) {
      error.textContent = e.message || 'This Hunt could not be saved.';
    }
  };
  parent.append(form);
  refreshPartner(run?.config.partner);
  refreshContract();
}
