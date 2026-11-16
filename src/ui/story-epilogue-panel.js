import { portraitFor } from './portraits.js';
export function renderStoryEpilogues(content, entries, selectedHero) {
  const element = (tag, text) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    return e;
  };
  content.append(
    element(
      'p',
      'Revisit a completed Story deployment. These archived conversations do not change its outcome.'
    )
  );
  if (!entries.length) {
    content.append(element('p', 'Complete a Story mission to unlock its recorded debrief.'));
    return;
  }
  const list = element('div'),
    panel = element('section');
  list.className = 'panel-actions';
  panel.setAttribute('aria-live', 'polite');
  const select = element('select');
  select.setAttribute('aria-label', 'Completed character');
  for (const entry of entries) {
    const option = element('option', entry.name);
    option.value = entry.hero;
    select.append(option);
  }
  select.onchange = () => show(entries.find((entry) => entry.hero === select.value));
  list.append(select);
  function show(entry) {
    panel.replaceChildren();
    const image = element('img');
    image.src = portraitFor(entry.hero);
    image.alt = entry.name;
    image.width = image.height = 72;
    panel.append(image, element('h3', entry.name), element('p', 'After ' + entry.title));
    const report = element('p', entry.report),
      reflection = element('blockquote', entry.reflection);
    const reply = element('button', 'What stays with you?');
    reflection.hidden = true;
    reply.onclick = () => {
      reflection.hidden = false;
      reply.setAttribute('aria-expanded', 'true');
    };
    reply.setAttribute('aria-expanded', 'false');
    panel.append(report, reply, reflection);
    select.value = entry.hero;
  }
  content.append(list, panel);
  show(entries.find((e) => e.hero === selectedHero) || entries.at(-1));
}
