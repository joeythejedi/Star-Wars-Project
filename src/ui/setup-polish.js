import { heroes } from '../characters/definitions/hero-catalog.js';
import { canSaberGuard } from '../characters/runtime/hero-guard.js';
import {
  readQol,
  writeQol,
  recentChoices,
  matchingChoices,
  difficultyHelp,
  hazardHelp,
} from './qol-preferences.js';
import { applyQolDisplay } from './qol-display.js';
const installed = new WeakSet(),
  active = new Set();
let pageEvents = false;
const roles = Object.fromEntries(
  Object.entries(heroes).map(([id, h]) => [
    id,
    {
      saber: canSaberGuard(id),
      ranged: !h.melee && (!h.force || ['lightning', 'ichor'].includes(h.weapon)),
    },
  ])
);
const node = (tag, text) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  return n;
};
const button = (text, fn) => {
  const b = node('button', text);
  b.type = 'button';
  b.onclick = fn;
  return b;
};
const fieldName = (s) => s.closest('label')?.childNodes[0]?.textContent?.trim() || s.name || s.id;
export function enhanceSetup(form, mode, side = 'light') {
  if (!form || installed.has(form)) return;
  installed.add(form);
  applyQolDisplay();
  for (const state of active) if (!state.form.isConnected) active.delete(state);
  const fields = [...form.querySelectorAll('select')],
    identity = mode + ':' + side;
  const defaults = fields.map((s) => {
    const key = (s.name || s.id).replace(/^(boss|kaiju|frontline|space)-/, '');
    const wanted = {
      hero:
        mode === 'arena'
          ? 'random'
          : mode === 'frontline'
            ? 'rex'
            : side === 'dark'
              ? 'maul'
              : 'anakin',
      saber: side === 'dark' ? 'maul' : 'anakin',
      blaster: side === 'dark' ? 'cadbane' : 'rex',
      enemy: 'random',
      map: mode === 'arena' ? 'random' : 'geonosis',
      planet: mode === 'boss' ? 'random' : 'geonosis',
      craft: 'interceptor',
      operation: mode === 'space' ? 'rishi' : undefined,
      beast: 'gorog',
      difficulty: mode === 'kaiju' ? 'standard' : 'medium',
    }[key];
    return (
      [...s.options].find((o) => o.value === wanted)?.value ||
      [...s.options].find((o) => !o.disabled)?.value ||
      s.value
    );
  });
  const status = node('p');
  status.className = 'qol-status';
  status.setAttribute('role', 'status');
  const summary = node('p');
  summary.className = 'qol-summary';
  summary.setAttribute('aria-label', 'Deployment summary');
  const warnings = node('p');
  warnings.className = 'qol-summary qol-warning';
  for (const field of fields) field.required = true;
  const saved = readQol().setups?.[identity],
    query = new URLSearchParams(location.search);
  const restored = [];
  for (const s of fields) {
    const before = s.value;
    const key = s.name || s.id,
      value = saved?.[key];
    if (
      typeof value === 'string' &&
      !query.has(key) &&
      !(key === 'map' && query.has('planet')) &&
      !(key === 'difficulty' && query.has('combatDifficulty')) &&
      [...s.options].some((o) => o.value === value && !o.disabled)
    )
      s.value = value;
    if (s.value !== before) restored.push(s);
  }
  for (const s of restored) s.dispatchEvent(new Event('change', { bubbles: true }));
  form.prepend(summary, warnings);
  form.append(status);
  function update() {
    summary.textContent = fields
      .map((s) => {
        const key = (s.name || s.id).replace(/^(boss|kaiju|frontline|space)-/, '');
        const name =
          {
            hero: 'Hero',
            enemy: 'Rival',
            saber: 'Saber',
            blaster: 'Ranged',
            beast: 'Boss',
            planet: 'Map',
            map: 'Map',
            craft: 'Fighter',
            operation: 'Operation',
            modifier: 'Rules',
          }[key] || '';
        return `${name ? name + ': ' : ''}${s.selectedOptions[0]?.textContent || 'Choose'}`;
      })
      .join(' · ');
    warnings.textContent = [
      ...new Set(
        fields.map((s) => hazardHelp[s.value] || difficultyHelp[s.value] || '').filter(Boolean)
      ),
    ].join(' ');
  }
  function save() {
    const setups = { ...(readQol().setups || {}) };
    setups[identity] = Object.fromEntries(fields.map((s) => [s.name || s.id, s.value]));
    if (!writeQol({ setups })) {
      status.textContent = 'Choices work for this visit. Browser storage could not save them.';
      status.className = 'qol-status qol-warning';
      status.dataset.storageFailure = '1';
    } else if (status.dataset.storageFailure) {
      status.textContent = 'Choices saved.';
      status.className = 'qol-status';
      delete status.dataset.storageFailure;
    }
    if (status.dataset.validationError && form.checkValidity()) {
      status.textContent = '';
      status.className = 'qol-status';
      delete status.dataset.validationError;
    }
    update();
  }
  const tools = [],
    randomizable = new Map();
  for (const select of fields) {
    const options = [...select.options].map((o) => ({
      value: o.value,
      label: o.textContent,
      disabled: o.disabled,
    }));
    const hero = options.filter((o) => heroes[o.value]).length > 2;
    const key = (select.name || select.id).replace(/^(boss|kaiju|frontline|space)-/, '');
    const map =
      !hero &&
      /^(map|planet|operation|encounter|beast|kaiju|location)$/.test(key) &&
      options.length > 3;
    if (!hero && !map) continue;
    randomizable.set(select, () =>
      matchingChoices(options, search.value, hero ? role.value : '', roles)
    );
    const kind = hero ? 'hero' : 'map',
      allowed = new Set(
        options.filter((o) => !o.disabled && !o.value.startsWith('random')).map((o) => o.value)
      );
    const details = node('details');
    details.className = 'qol-selector';
    details.append(
      node(
        'summary',
        hero
          ? 'Find a hero'
          : key === 'beast'
            ? 'Find an encounter'
            : key === 'operation'
              ? 'Find an operation'
              : 'Find a location'
      )
    );
    const toolbar = node('div');
    toolbar.className = 'qol-tools';
    const search = node('input');
    search.type = 'search';
    search.placeholder = hero
      ? 'Search hero names'
      : key === 'beast'
        ? 'Search creatures or locations'
        : 'Search locations';
    search.setAttribute('aria-label', search.placeholder);
    const count = node('small');
    count.setAttribute('role', 'status');
    const role = node('select');
    role.setAttribute('aria-label', 'Hero role');
    for (const [v, t] of [
      ['', 'All roles'],
      ['saber', 'Saber-capable'],
      ['ranged', 'Blaster / ranged'],
    ])
      role.add(new Option(t, v));
    const shortlist = node('div');
    shortlist.className = 'qol-shortlist';
    const star = button('☆ Favourite', () => {
      const current = readQol();
      const key = kind + 'Favourites';
      const list = Array.isArray(current[key]) ? current[key] : [];
      const next = list.includes(select.value)
        ? list.filter((v) => v !== select.value)
        : [select.value, ...list]
            .filter((v) => typeof v === 'string' && v.length < 100)
            .slice(0, 100);
      if (!writeQol({ [key]: next }))
        status.textContent = 'Favourite kept for this visit only; browser storage is unavailable.';
      render();
    });
    function render() {
      const found = matchingChoices(options, search.value, hero ? role.value : '', roles);
      const ids = new Set(found.map((o) => o.value));
      for (const o of select.options) {
        o.dataset.filtered = String(!ids.has(o.value));
        o.hidden = !ids.has(o.value) && o.value !== select.value;
      }
      count.textContent = found.length
        ? `${found.length} match${found.length === 1 ? '' : 'es'}`
        : 'No matches. Clear the search or change the role.';
      const data = readQol(),
        favourites = (
          Array.isArray(data[kind + 'Favourites']) ? data[kind + 'Favourites'] : []
        ).filter((v) => allowed.has(v));
      star.disabled = !allowed.has(select.value);
      star.textContent = favourites.includes(select.value) ? '★ Favourited' : '☆ Favourite';
      star.setAttribute('aria-pressed', String(favourites.includes(select.value)));
      shortlist.replaceChildren();
      for (const [title, ids] of [['Favourites', favourites]]) {
        if (!ids.length) continue;
        shortlist.append(node('small', title));
        for (const id of ids) {
          const o = options.find((o) => o.value === id);
          shortlist.append(
            button(o.label, () => {
              select.value = id;
              select.dispatchEvent(new Event('change', { bubbles: true }));
            })
          );
        }
      }
      const recent = (Array.isArray(data[kind + 'Recent']) ? data[kind + 'Recent'] : [])
        .filter((v) => allowed.has(v) && !favourites.includes(v))
        .slice(0, 6);
      if (recent.length) {
        shortlist.append(node('small', 'Recent'));
        for (const id of recent)
          shortlist.append(
            button(options.find((o) => o.value === id).label, () => {
              select.value = id;
              select.dispatchEvent(new Event('change', { bubbles: true }));
            })
          );
      }
    }
    search.oninput = role.onchange = render;
    details.addEventListener('toggle', () => {
      if (details.open) render();
    });
    search.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const found = matchingChoices(options, search.value, hero ? role.value : '', roles);
        if (found[0]) {
          select.value = found[0].value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          select.focus();
        }
      }
      if (e.key === 'Escape' && search.value) {
        e.preventDefault();
        e.stopPropagation();
        search.value = '';
        render();
      }
    };
    toolbar.append(
      search,
      button('Clear', () => {
        search.value = '';
        render();
        search.focus();
      })
    );
    if (hero) toolbar.append(role);
    toolbar.append(star, count);
    details.append(toolbar, shortlist);
    // Keep the native select available, with its existing preview and change handler.
    const label = select.closest('label');
    if (label) {
      const wrap = node('div');
      wrap.className = 'qol-field';
      if (label.classList.contains('arena-wide')) wrap.classList.add('arena-wide');
      label.before(wrap);
      wrap.append(label, details);
    }
    select.addEventListener('change', () => {
      if (allowed.has(select.value)) {
        const key = kind + 'Recent';
        writeQol({
          [key]: recentChoices(
            readQol()[key],
            select.value,
            hero
              ? new Set(Object.keys(heroes))
              : new Set([
                  ...allowed,
                  ...(Array.isArray(readQol()[key]) ? readQol()[key] : []).filter(
                    (v) => typeof v === 'string' && v.length < 100
                  ),
                ])
          ),
        });
      }
      render();
    });
    tools.push(() => {
      search.value = '';
      role.value = '';
      render();
      details.open = false;
    });
    render();
  }
  const actions = node('div');
  actions.className = 'qol-actions';
  actions.append(
    button('Reset', () => {
      fields.forEach((s, i) => {
        if ([...s.options].some((o) => o.value === defaults[i])) s.value = defaults[i];
      });
      tools.forEach((reset) => reset());
      fields.forEach((s) => s.dispatchEvent(new Event('change', { bubbles: true })));
      save();
      status.textContent = 'Setup reset.';
    })
  );
  if (mode !== 'boss' && randomizable.size)
    actions.append(
      button('Shuffle', () => {
        for (const s of fields) {
          const opts = (randomizable.get(s)?.() || []).filter(
            (o) => !o.disabled && !o.value.startsWith('random')
          );
          if (opts.length > 1 && randomizable.has(s)) {
            s.value = opts[Math.floor(Math.random() * opts.length)].value;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        save();
      })
    );
  if (mode === 'boss') {
    for (const existing of form.querySelectorAll('button'))
      if (['Swap fighters', 'Randomise everything'].includes(existing.textContent))
        existing.addEventListener('click', () =>
          fields.forEach((s) => s.dispatchEvent(new Event('change', { bubbles: true })))
        );
  }
  form.append(actions);
  form.addEventListener('change', save);
  update();
  let locked = false,
    timer;
  const originalButtons = [...form.querySelectorAll('button')].filter((b) => b.type === 'submit');
  const labels = originalButtons.map((b) => b.textContent);
  const recover = () => {
    locked = false;
    clearTimeout(timer);
    form.classList.remove('qol-launching');
    form.removeAttribute('aria-busy');
    originalButtons.forEach((b, i) => {
      b.disabled = false;
      b.textContent = labels[i];
    });
    if (status.dataset.departing) {
      status.textContent = '';
      delete status.dataset.departing;
    }
  };
  form.addEventListener(
    'submit',
    (e) => {
      if (locked) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (!form.checkValidity()) {
        e.preventDefault();
        form.reportValidity();
        return;
      }
      locked = true;
      save();
      status.dataset.departing = '1';
      status.textContent = 'Opening your deployment…';
      form.setAttribute('aria-busy', 'true');
      form.classList.add('qol-launching');
      queueMicrotask(() => {
        originalButtons.forEach((b) => {
          b.disabled = true;
          b.textContent = 'Opening…';
        });
      });
      timer = setTimeout(() => {
        if (form.isConnected) {
          recover();
          status.textContent = 'Still on setup? Check any message above and try again.';
        }
      }, 4000);
    },
    true
  );
  form.addEventListener(
    'invalid',
    (e) => {
      status.textContent = `Check ${fieldName(e.target)} before deploying.`;
      status.className = 'qol-status qol-error';
      status.dataset.validationError = '1';
    },
    true
  );
  const row = form.querySelector('.boss-actions') || node('div');
  row.classList.add('qol-standalone-actions');
  row.prepend(status);
  if (!row.parentNode) {
    for (const b of originalButtons) row.append(b);
    form.append(row);
  }
  active.add({ form, recover });
  if (!pageEvents) {
    pageEvents = true;
    addEventListener('pageshow', () => {
      for (const s of active) {
        if (s.form.isConnected) s.recover();
        else active.delete(s);
      }
    });
  }
}
