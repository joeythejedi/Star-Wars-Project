import { referenceEntries } from './field-reference-content.js';
import { referenceCategories, referenceMatches, arenaPlan } from './field-reference-rules.js';
const root = document.getElementById('reference-cards'),
  search = document.getElementById('reference-search'),
  category = document.getElementById('reference-category');
const node = (tag, text) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  return e;
};
const present = new Set(referenceEntries.map((e) => e.category));
for (const [id, label] of Object.entries(referenceCategories))
  if (present.has(id)) {
    const o = node('option', label);
    o.value = id;
    category.append(o);
  }
function restore() {
  const p = new URLSearchParams(location.search);
  search.value = (p.get('q') || '').slice(0, 120);
  category.value = present.has(p.get('category')) ? p.get('category') : '';
}
function render(update = true) {
  if (update) {
    const u = new URL(location.href);
    u.searchParams.delete('q');
    u.searchParams.delete('category');
    if (search.value.trim()) u.searchParams.set('q', search.value.trim());
    if (category.value) u.searchParams.set('category', category.value);
    history.replaceState(history.state, '', u);
  }
  const found = referenceMatches(referenceEntries, category.value, search.value);
  root.replaceChildren();
  for (const { entry, details } of found) {
    const card = node('article');
    card.className = 'reference-card';
    card.id = 'ref-' + entry.id;
    card.dataset.reference = entry.id;
    card.dataset.batch = entry.batch;
    const title = node('h2'),
      anchor = node('a', details.name);
    anchor.href = '#' + card.id;
    title.tabIndex = -1;
    title.append(anchor);
    card.append(node('small', referenceCategories[entry.category]), title);
    if (details.plan) {
      const plan = arenaPlan(entry.subject),
        ns = 'http://www.w3.org/2000/svg',
        svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '-52 -56 104 104');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', details.name + ' · static walkable floor and cover plan');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', plan.floor);
      path.setAttribute('fill', '#537b7c');
      svg.append(path);
      for (const [x, z, w, d] of plan.cover) {
        const r = document.createElementNS(ns, 'rect');
        for (const [key, value] of Object.entries({
          x: x - w / 2,
          y: z - d / 2,
          width: w,
          height: d,
          fill: '#e0c193',
        }))
          r.setAttribute(key, String(value));
        svg.append(r);
      }
      for (const wall of plan.obstacles) {
        const r = document.createElementNS(ns, 'rect');
        for (const [key, value] of Object.entries({
          x: wall.x - wall.w / 2,
          y: wall.z - wall.d / 2,
          width: wall.w,
          height: wall.d,
          fill: '#a6b4bd',
        }))
          r.setAttribute(key, String(value));
        svg.append(r);
      }
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', plan.spawn[0]);
      dot.setAttribute('cy', plan.spawn[1]);
      dot.setAttribute('r', 2);
      dot.setAttribute('fill', '#68d5ff');
      svg.append(dot);
      card.append(
        svg,
        node(
          'small',
          'Approximate plan: green floor · gold cover · grey walls · blue solo arrival. Not a live tactical map.'
        )
      );
    }
    const list = node('ul');
    for (const line of details.lines) list.append(node('li', line));
    card.append(list);
    if (details.link) {
      const link = node('a', details.linkText);
      link.href = details.link;
      card.append(link);
    }
    root.append(card);
  }
  document.getElementById('reference-count').textContent =
    `${found.length} / ${referenceEntries.length} reference entries`;
  document.getElementById('reference-empty').hidden = !!found.length;
}
search.oninput = category.onchange = () => render();
document.getElementById('reference-form').onsubmit = (e) => {
  e.preventDefault();
  root.querySelector('h2')?.focus();
};
search.onkeydown = (e) => {
  if (e.key === 'Escape' && search.value) {
    e.preventDefault();
    search.value = '';
    render();
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    root.querySelector('h2')?.focus();
  }
};
document.getElementById('reference-reset').onclick = () => {
  search.value = '';
  category.value = '';
  render();
  search.focus();
};
window.addEventListener('popstate', () => {
  restore();
  render(false);
});
restore();
render(false);
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
