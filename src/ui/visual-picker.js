import { mapPreview } from './map-previews.js';
import { frontlineById, frontlineLayout } from '../modes/frontline/frontline-content.js';
import { menuCover } from './menu-art.js';
import { searchRoster } from './roster-search.js';
import { heroAliases } from './hero-aliases.js';
import { button, node } from './ship/ship-dom.js';
import { portraitFor, setPortraitThumbnail } from './portraits.js';
import { drawLayoutPreview, modelPreview } from './mode-previews.js';
import { heroes } from '../characters/definitions/hero-catalog.js';

const fighters = ['hero', 'enemy', 'saber', 'blaster'];
async function showMapLayout(frame, key, option, space) {
  const id = option.value;
  frame.replaceChildren();
  if (space) {
    const { spaceOperation } = await import('../modes/starfighter/space-content.js');
    const op = spaceOperation(id);
    frame.classList.add('orbit');
    frame.append(node('small', op?.stages?.[0] || op?.name || option.textContent));
    return;
  }
  let layout;
  if (key === 'operation') {
    layout = frontlineLayout(frontlineById(id)?.world ?? id);
  } else if (key === 'map') {
    const { createSurvivalArenaLayout } = await import('../modes/arena/survival-arena-layouts.js');
    layout = createSurvivalArenaLayout(id);
  } else {
    const { createLayout } = await import('../world/layouts/level-layouts.js');
    layout = createLayout(id);
  }
  if (layout) drawLayoutPreview(frame, layout, option.textContent);
  else frame.textContent = option.textContent;
}

function art(frame, key, option, small, space) {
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
    const mode = {
      hero: 'random',
      saber: 'arena',
      blaster: 'more',
      enemy: 'duel',
      map: 'kaiju',
      planet: 'directory',
      beast: 'kaiju',
      craft: 'space',
      operation: space ? 'space' : 'frontline',
    };
    const cover = menuCover(mode[key] || 'random');
    frame.style.backgroundImage = `linear-gradient(105deg,#06132098,#09131ca1),url("${cover.src}")`;
    frame.style.backgroundPosition = cover.position;
    if (id !== 'all') {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 40 30');
      icon.setAttribute('aria-hidden', 'true');
      const lines = document.createElementNS(icon.namespaceURI, 'path');
      lines.setAttribute(
        'd',
        'M2 6h5c9 0 12 18 22 18h8m-6-6 6 6-6 5M2 24h5c4 0 6-3 9-6m8-7c2-3 4-5 7-5h6m-6-5 6 5-6 6'
      );
      icon.append(lines);
      frame.append(icon);
    }
    return;
  } else if (key === 'craft') {
    image.src = 'assets/previews/craft-' + id + '.webp';
  } else if (key === 'beast') {
    frame.classList.add('map-art');
    frame.append(mapPreview('kaiju', id, ''));
    return;
  } else {
    const kind = space ? 'space' : key === 'map' ? 'arena' : 'world';
    const world = key === 'operation' && !space ? frontlineById(id)?.world : id;
    const fallback = () => showMapLayout(frame, key, option, space);
    if (!world) return fallback();
    frame.classList.add('map-art');
    frame.append(mapPreview(kind, world, '', fallback));
    return;
  }
  frame.append(image);
}
export function installPicker(select, key, title) {
  const label = select.closest('label');
  const trigger = button('', open);
  trigger.className = 'selection';
  const maps = ['map', 'planet', 'operation', 'beast'].includes(key);
  if (maps) trigger.classList.add('map-selection');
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
    const name = choice.textContent;
    text.append(node('small', title), node('strong', name), node('i', '›'));
    const hero = heroes[choice.value];
    if (hero) text.append(node('span', hero.style, 'role-name'));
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
    const content = node('div', null, 'choice-body');
    content.append(grid);
    const inspector = node('aside', null, 'choice-inspector');
    const inspect = fighters.includes(key) || maps;
    if (maps) dialog.classList.add('map-browser');
    if (inspect) content.append(inspector);
    dialog.append(bar, tools || search, content);
    let highlighted;
    function preview(option) {
      if (!inspect || highlighted === option) return;
      highlighted = option;
      inspector.replaceChildren();
      if (!option) return;
      const hero = heroes[option.value];
      const frame = node('div', null, 'choice-art');
      art(frame, previewKey(), option, false, space);
      inspector.append(frame, node('h3', option.textContent));
      if (maps) {
        if (key === 'beast' && option.value !== 'atst') {
          inspector.append(modelPreview('kaiju', option.value, option.textContent));
        }
        if (option.value.startsWith('random'))
          inspector.append(node('p', 'The battlefield will be chosen at launch.'));
        return;
      }

      if (hero)
        inspector.append(
          node('small', hero.style),
          node('strong', hero.ability),
          node('p', hero.abilityDescription)
        );
      else
        inspector.append(
          node(
            'p',
            option.value === 'all'
              ? 'Show missions for every hero.'
              : 'Your hero will be chosen when the match starts.'
          )
        );
    }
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
      // Scrolling to keyboard focus can move another tile under a stationary cursor.
      tile.onpointermove = tile.onfocus = () => preview(option);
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
      const index = tiles.findIndex((tile, i) => !tile.hidden && choices[i].selected);
      preview(choices[index < 0 ? tiles.findIndex((tile) => !tile.hidden) : index]);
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
