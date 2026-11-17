export function journalMatches(entries, known, query = '', order = 'recent', names = {}) {
  const q = query.trim().toLocaleLowerCase();
  const found = [...new Set(known)]
    .map((id) => entries.find((e) => e.id === id))
    .filter(Boolean)
    .reverse()
    .filter(
      (e) =>
        !q || `${e.title} ${names[e.planet] || e.planet} ${e.text}`.toLocaleLowerCase().includes(q)
    );
  if (order === 'location')
    found.sort(
      (a, b) =>
        (names[a.planet] || a.planet).localeCompare(names[b.planet] || b.planet) ||
        a.title.localeCompare(b.title)
    );
  return found;
}
export function createFieldJournal(root, entries, names = {}) {
  const node = (tag, text, className) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (className) e.className = className;
    return e;
  };
  const heading = node('summary', 'Field discoveries'),
    form = node('form'),
    search = node('input'),
    sort = node('select'),
    count = node('p', '', 'journal-count'),
    list = node('div', '', 'discovery-list');
  search.type = 'search';
  search.placeholder = 'Search titles, locations or stories';
  search.maxLength = 120;
  search.setAttribute('aria-label', 'Search field discoveries');
  sort.setAttribute('aria-label', 'Order field discoveries');
  for (const [value, label] of [
    ['recent', 'Newest first'],
    ['location', 'Group by location'],
  ]) {
    const o = node('option', label);
    o.value = value;
    sort.append(o);
  }
  const button = (label, action) => {
    const b = node('button', label);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const clear = button('Clear search', () => {
    search.value = '';
    render();
    search.focus();
  });
  const expanded = new Set();
  let known = [],
    planet = '';
  const setOpen = (open) => {
    for (const d of list.querySelectorAll('details')) {
      d.open = open;
      if (open) expanded.add(d.dataset.discovery);
      else expanded.delete(d.dataset.discovery);
    }
  };
  const actions = node('div', '', 'journal-actions');
  actions.append(
    button('Expand matches', () => setOpen(true)),
    button('Collapse matches', () => setOpen(false))
  );
  count.setAttribute('role', 'status');
  form.append(search, sort, clear);
  root.append(heading, form, count, actions, list);
  function render() {
    heading.textContent = `Field discoveries · ${known.length} / ${entries.length}`;
    const found = journalMatches(entries, known, search.value, sort.value, names);
    count.textContent = `${found.length} matching · ${known.length} / ${entries.length} collected`;
    list.replaceChildren();
    let group = '';
    for (const entry of found) {
      const location = names[entry.planet] || entry.planet;
      if (sort.value === 'location' && group !== location) {
        list.append(node('h4', location));
        group = location;
      }
      const record = node('details', '', 'discovery-record');
      record.dataset.discovery = entry.id;
      record.open = expanded.has(entry.id);
      const title = node('summary', entry.title),
        context = node(
          'small',
          `${location}${entry.planet === planet ? ' · Current location' : ''}`
        );
      record.append(title, context, node('p', entry.text));
      record.ontoggle = () => {
        if (record.open) expanded.add(entry.id);
        else expanded.delete(entry.id);
      };
      list.append(record);
    }
    if (!found.length)
      list.append(
        node(
          'p',
          known.length
            ? 'No matching discoveries. Clear the search to see your collection.'
            : 'Look for personal belongings away from the fighting. Approach to collect their stories.'
        )
      );
  }
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || search.value) e.stopPropagation();
  });
  search.oninput = sort.onchange = render;
  search.onkeydown = (e) => {
    if (e.key === 'Escape' && search.value) {
      e.preventDefault();
      e.stopPropagation();
      search.value = '';
      render();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      list.querySelector('summary')?.focus();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    list.querySelector('summary')?.focus();
  };
  return {
    update(ids, currentPlanet) {
      known = [...new Set(ids)].filter((id) => entries.some((e) => e.id === id));
      planet = currentPlanet;
      render();
    },
  };
}
