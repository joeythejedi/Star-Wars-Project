import { beginSpaceOperation, readSpaceOperations, spaceURL } from './space-records.js';
import { battleDifficulties } from './frontlines-difficulty.js';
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
      'Rishi · Debris corridor. Clear enemy fighters, escort an evacuation shuttle, then dismantle a capital ship. Each secured stage stays saved; defeat retries the current stage. Story progress is separate.'
    )
  );
  if (pending) {
    const card = node('article', null, 'service-card'),
      resume = node('a', 'Resume operation →', 'primary');
    resume.id = 'space-resume';
    resume.href = spaceURL(pending);
    card.append(
      node('h3', `${pending.stage}/3 stages secured · ${pending.config.difficulty}`),
      resume
    );
    parent.append(card);
  }
  const form = node('form', null, 'boss-setup'),
    ship = node('select'),
    difficulty = node('select'),
    error = node('p');
  ship.id = 'space-craft';
  difficulty.id = 'space-difficulty';
  for (const [id, label] of [
    [
      'interceptor',
      hub === 'dark' ? 'Separatist interceptor · nimble' : 'Republic interceptor · nimble',
    ],
    [
      'strike',
      hub === 'dark' ? 'Separatist strike fighter · tougher' : 'Republic strike fighter · tougher',
    ],
  ])
    ship.add(new Option(label, id));
  for (const d of battleDifficulties) difficulty.add(new Option(d.name, d.id));
  difficulty.value = 'medium';
  for (const [label, select] of [
    ['FIGHTER', ship],
    ['DIFFICULTY', difficulty],
  ]) {
    const l = node('label', label);
    l.append(select);
    form.append(l);
  }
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
        difficulty: difficulty.value,
        hub,
        hero,
      });
      location.href = spaceURL(run);
    } catch (e) {
      error.textContent = e.message;
    }
  };
  parent.append(form);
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
}
