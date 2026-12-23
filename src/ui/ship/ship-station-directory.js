import { readQol, writeQol } from '../qol-preferences.js';
import { node, button } from './ship-dom.js';
import { shipDirectory } from '../ship-navigation.js';
import { stationPurposes } from './ship-mode-guide.js';

export function renderStationDirectory({ open, close, world, visit }) {
  const content = open('Find a station', 'SHIP DIRECTORY');
  content.append(node('p', 'Choose a station for a walking guide.'));
  const wrap = node('div');
  wrap.className = 'qol-directory';
  const search = node('input');
  search.type = 'search';
  search.placeholder = 'Find a station';
  search.setAttribute('aria-label', 'Search stations');
  const list = node('div'),
    empty = node('p', 'No stations match. Try another name.');
  const render = () => {
    list.replaceChildren();
    const rows = shipDirectory(
      (world?.stations || []).map((s) => ({ ...s, purpose: stationPurposes[s.id] })),
      world?.actor.root.position || { x: 0, z: 10 },
      search.value
    );
    empty.hidden = rows.length > 0;
    const pinned = Array.isArray(readQol().pinnedModes) ? readQol().pinnedModes : [];
    rows.sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)));
    for (const station of rows) {
      const row = node('article', null, 'service-card');
      const tracked = world.trackedStation === station.id;
      row.classList.toggle('tracked', tracked);
      row.append(
        node('h3', station.name),
        node(
          'small',
          `${Math.ceil(station.distance)}m away${tracked ? ' · Currently guided' : ''}`
        ),
        node('p', station.purpose),
        button(tracked ? 'Continue guide' : 'Guide me', () => {
          world.trackStation(station.id);
          close();
        })
      );
      if (visit && station.id !== 'transfer') {
        const marked = pinned.includes(station.id);
        const pin = button(marked ? '★ Unpin' : '☆ Pin', () => {
          writeQol({
            pinnedModes: marked
              ? pinned.filter((id) => id !== station.id)
              : [...pinned, station.id],
          });
          render();
        });
        pin.disabled = !marked && pinned.length >= 3;
        row.append(
          button('Open now', () => visit(station)),
          pin
        );
      }
      list.append(row);
    }
  };
  search.oninput = render;
  wrap.append(search, list, empty);
  content.append(wrap);
  render();
  search.focus();
}
