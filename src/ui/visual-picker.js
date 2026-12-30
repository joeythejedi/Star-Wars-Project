import { searchRoster } from './roster-search.js';
import { heroAliases } from './hero-aliases.js';
import { button, node } from './ship/ship-dom.js';
import { portraitFor, setPortraitThumbnail } from './portraits.js';
import { drawLayoutPreview } from './mode-previews.js';
import { heroes } from '../characters/definitions/hero-catalog.js';

const fighters = ['hero', 'enemy', 'saber', 'blaster'];
async function art(frame, key, option, small, space) {
  const id = option.value;
  const image = node('img');
  image.alt = '';
  if (small) image.loading = 'lazy';
  if (fighters.includes(key) && Object.hasOwn(heroes, id)) {
    if (small) setPortraitThumbnail(image, portraitFor(id));
    else image.src = portraitFor(id);
    frame.classList.add('portrait');
  } else if (id.startsWith('random') || id === 'all') {
    frame.classList.add('unknown');
    const cover = {
      hero: 'quick-play',
      saber: 'duel',
      blaster: 'pilots',
      enemy: 'duel',
      map: 'arena',
      planet: 'ground-battles',
    };
    frame.style.backgroundImage =
      'linear-gradient(105deg,#06132098,#09131ca1),url(assets/menu/' + cover[key] + '.webp)';
    frame.textContent = id === 'all' ? '✦' : '?';
    return;
  } else if (key === 'beast' || key === 'craft') {
    image.src = 'assets/previews/' + (key === 'beast' ? 'kaiju' : 'craft') + '-' + id + '.webp';
  } else {
    const planet = ['coruscant', 'geonosis', 'naboo', 'mustafar', 'kamino'].find((name) =>
      option.textContent.toLowerCase().includes(name)
    );
    if (planet) image.src = 'assets/locations/' + planet + '.webp';
    else if (space) {
      const { spaceOperation } = await import('../modes/starfighter/space-content.js');
      const op = spaceOperation(id);
      frame.classList.add('orbit');
      frame.append(node('small', op.stages?.[0] || op.name));
      return;
    } else {
      const layout =
        key === 'map'
          ? (await import('../modes/arena/survival-arena-layouts.js')).createSurvivalArenaLayout(id)
          : key === 'operation'
            ? (await import('../modes/frontline/frontline-content.js')).frontlineById(id)
            : (await import('../world/layouts/level-layouts.js')).createLayout(id);
      drawLayoutPreview(frame, layout, option.textContent);
      return;
    }
  }
  frame.append(image);
}
export function installPicker(select, key, title) {
  const label = select.closest('label');
  const trigger = button('', open);
  trigger.className = 'selection';
  trigger.setAttribute('aria-haspopup', 'dialog');
  const space = select.id === 'space-operation';
  const previewKey = () => (select.dataset.mode === 'duel' ? 'planet' : key);
  const tools = label?.parentNode.querySelector(':scope > .qol-selector');
  const original = label || select;
  original.before(trigger);
  original.hidden = true;
  if (tools) tools.hidden = true;
  let renderedOption;
  function paint() {
    trigger.disabled = select.disabled;
    const choice = select.selectedOptions[0];
    if (!choice || choice === renderedOption) return;
    renderedOption = choice;
    const frame = node('span', null, 'choice-art');
    art(frame, previewKey(), choice, false, space);
    const text = node('span', null, 'choice-title');
    text.append(node('small', title), node('strong', choice.textContent), node('i', '›'));
    trigger.replaceChildren(frame, text);
  }
  select.addEventListener('change', paint);
  paint();
  return { trigger, paint };
  function open() {
    const dialog = node('dialog', null, 'choice-browser');
    dialog.setAttribute('aria-label', title);
    const bar = node('div', null, 'choice-bar');
    bar.append(
      node('h2', title),
      button('Back  ×', () => dialog.close())
    );
    const grid = node('div', null, 'choice-grid');
    const search = tools?.querySelector('input') || node('input');
    if (!tools) {
      search.type = 'search';
      search.placeholder = 'Search ' + title.toLowerCase();
      search.setAttribute('aria-label', search.placeholder);
    } else {
      tools.hidden = false;
      tools.open = true;
    }
    dialog.append(bar, tools || search, grid);
    const choices = [...select.options].filter((o) => !o.disabled);
    const tiles = choices.map((option) => {
      const tile = button('', () => {
        if (select.disabled || !select.contains(option)) {
          dialog.close();
          return;
        }
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const frame = node('span', null, 'choice-art');
      art(frame, previewKey(), option, true, space);
      tile.append(frame, node('strong', option.textContent));
      tile.setAttribute('aria-pressed', String(option.selected));
      grid.append(tile);
      return tile;
    });
    function filter() {
      const q = search.value.trim().toLowerCase();
      const visible =
        !tools && fighters.includes(key)
          ? new Set(searchRoster(choices, q, (o) => o.textContent + ' ' + heroAliases(o.value)))
          : null;
      tiles.forEach((tile, i) => {
        const option = choices[i];
        tile.hidden = tools
          ? option.dataset.filtered === 'true'
          : visible
            ? !visible.has(option)
            : !option.textContent.toLowerCase().includes(q);
      });
      grid.scrollTop = 0;
    }
    const done = () => dialog.close();
    select.addEventListener('change', done);
    dialog.addEventListener('input', filter);
    dialog.addEventListener('change', filter);
    dialog.addEventListener('click', filter);
    dialog.onclose = () => {
      select.removeEventListener('change', done);
      if (tools) {
        tools.hidden = true;
        tools.open = false;
        original.after(tools);
      }
      dialog.remove();
      trigger.focus({ preventScroll: true });
    };
    document.body.append(dialog);
    dialog.showModal();
    filter();
    search.focus();
  }
}
