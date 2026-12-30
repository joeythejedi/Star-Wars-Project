import { enhanceSetup } from '../../ui/setup-polish.js';
import { modelPreview } from '../../ui/mode-previews.js';
import { spaceCraft, spaceOperations, spaceOperation, spaceAbilities } from './space-content.js';
import { beginSpaceOperation, readSpaceOperations, spaceURL } from './space-records.js';
import { battleDifficulties } from '../../combat/frontlines-difficulty.js';
const node = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
export function renderSpaceMenu(parent, hub = 'light', hero = 'anakin') {
  const data = readSpaceOperations(localStorage),
    pending = data.run?.stage < 3 ? data.run : null;
  parent.append(
    node(
      'p',
      'Choose a theatre and ship. Secured stages stay saved after defeat or returning to the menu. Story progress is separate.'
    )
  );
  if (pending) {
    const card = node('article', null, 'service-card'),
      resume = node('a', 'Resume operation →', 'primary');
    resume.id = 'space-resume';
    resume.href = spaceURL(pending, true);
    card.append(
      node(
        'h3',
        `${spaceOperation(pending.config.operation).name} · ${pending.stage}/3 secured · ${pending.config.difficulty}`
      ),
      resume
    );
    parent.append(card);
  }
  const form = node('form', null, 'boss-setup'),
    ship = node('select'),
    difficulty = node('select'),
    operation = node('select'),
    briefing = node('p'),
    loadout = node('article', null, 'service-card'),
    error = node('p');
  ship.id = 'space-craft';
  difficulty.id = 'space-difficulty';
  operation.id = 'space-operation';
  for (const o of spaceOperations) operation.add(new Option(o.name, o.id));
  for (const [id, c] of Object.entries(spaceCraft)) ship.add(new Option(c.name, id));
  for (const d of battleDifficulties) difficulty.add(new Option(d.name, d.id));
  difficulty.value = data.run?.config.difficulty || 'medium';
  ship.value = data.run?.config.craft || 'interceptor';
  operation.value = data.run?.config.operation || 'rishi';
  for (const [label, select] of [
    ['OPERATION', operation],
    ['FIGHTER', ship],
    ['DIFFICULTY', difficulty],
  ]) {
    const l = node('label', label);
    l.append(select);
    form.append(l);
  }
  const wing = node('select'),
    role = node('label', 'WINGMAN');
  wing.name = 'wingman';
  for (const [id, label] of [
    ['', 'Solo'],
    ['cover', 'Cover me'],
    ['intercept', 'Intercept my target'],
    ['escort', 'Guard the escort'],
  ])
    wing.add(new Option(label, id));
  role.append(wing);
  form.append(role);
  const start = node('button', 'Launch space operation →', 'primary');
  start.id = 'space-launch';
  start.type = 'submit';
  error.setAttribute('role', 'alert');
  form.append(start, error);
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const run = beginSpaceOperation(localStorage, {
        craft: ship.value,
        wingman: wing.value,
        operation: operation.value,
        difficulty: difficulty.value,
        hub,
        hero,
      });
      location.href = spaceURL(run, true);
    } catch (e) {
      error.textContent = e.message;
    }
  };
  const refresh = () => {
    briefing.textContent = spaceOperation(operation.value).description;
    loadout.replaceChildren(
      modelPreview('craft', ship.value, spaceCraft[ship.value].name),
      node('h3', spaceCraft[ship.value].name),
      node('p', spaceCraft[ship.value].description),
      node(
        'p',
        'E · ' +
          spaceAbilities[spaceCraft[ship.value].ability].name +
          ' / T · universal countermeasures' +
          (spaceCraft[ship.value].ability === 'countermeasures'
            ? ''
            : ' · Ability uses boost energy')
      )
    );
  };
  ship.onchange = operation.onchange = refresh;
  refresh();
  parent.append(form, briefing, loadout);
  const details = node('details'),
    list = node('ul');
  details.append(node('summary', 'Space records'));
  for (const [key, r] of Object.entries(data.records))
    list.append(
      node('li', `${key.replaceAll(':', ' · ')} · ${r.clears} clears · best ${Math.round(r.best)}s`)
    );
  if (!list.children.length) list.append(node('li', 'No blockade cleared yet.'));
  details.append(list);
  parent.append(details);
  enhanceSetup(parent.querySelector('form'), 'space', hub);
}
