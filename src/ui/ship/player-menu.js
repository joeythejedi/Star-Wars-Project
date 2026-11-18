import { node, button } from './ship-dom.js';
import { renderPlayerBackupControls } from './player-backup-controls.js';
import {
  savePlayer,
  loadPlayer,
  createPlayer,
  removePlayer,
  renamePlayer,
} from '../../story/player-saves.js';
import { fleetStories } from '../../story/fleet-state.js';

export function renderPlayerMenu({ open, persist, notify, close, depart }) {
  const refresh = () => renderPlayerMenu({ open, persist, notify, close, depart });
  const content = open('Players & saves', 'LOCAL SAVE SLOTS');
  let registry;
  try {
    if (!persist()) {
      renderPlayerBackupControls(content, depart);
      return;
    }
    registry = savePlayer();
  } catch (error) {
    notify(error.message);
    renderPlayerBackupControls(content, depart);
    return;
  }
  content.append(
    node(
      'p',
      'Choose your player or start fresh. Each slot keeps your stories and checkpoints. Progress autosaves in this browser on this website; other players will not overwrite your slot.',
      'subtle'
    )
  );
  const grid = node('div', undefined, 'service-grid');
  function switchPlayer(id) {
    try {
      loadPlayer(id);
      depart();
      location.href = 'index.html?player=loaded';
    } catch (error) {
      notify(error.message);
    }
  }
  for (const slot of registry.slots) {
    const card = node('article', undefined, 'service-card');
    let fleet = {};
    try {
      fleet = JSON.parse(slot.data['outer-rim-fleet-v1'] || '{}');
    } catch {}
    const light = fleet.stories?.light?.step ?? fleet.story?.step ?? 0;
    const dark = fleet.stories?.dark?.step ?? 0;
    const current = slot.id === registry.active;
    card.append(
      node('p', current ? 'CURRENT PLAYER · AUTOSAVED' : 'SAVED PLAYER', 'eyebrow'),
      node('h3', slot.name),
      node(
        'p',
        `Republic: ${Math.min(light, fleetStories.light.length)}/${fleetStories.light.length} · Dark: ${Math.min(dark, fleetStories.dark.length)}/${fleetStories.dark.length} chapters complete`
      ),
      node('small', new Date(slot.updated).toLocaleString()),
      button(current ? `Continue as ${slot.name}` : `Load ${slot.name}`, () =>
        current ? close() : switchPlayer(slot.id)
      )
    );
    if (!current)
      card.append(
        button('Remove this save…', () => {
          const confirm = node('div');
          confirm.append(
            node('p', `Permanently remove ${slot.name} from this browser?`),
            button('Remove save', () => {
              try {
                removePlayer(slot.id);
                refresh();
              } catch (error) {
                notify(error.message);
              }
            }),
            button('Keep save', () => confirm.remove())
          );
          card.append(confirm);
        })
      );
    grid.append(card);
  }
  content.append(grid);
  const create = node('form', undefined, 'player-form'),
    name = node('input'),
    add = node('button', 'Start a new player');
  name.placeholder = 'New player name';
  name.maxLength = 24;
  name.required = true;
  name.setAttribute('aria-label', 'New player name');
  add.type = 'submit';
  create.append(name, add);
  create.onsubmit = (event) => {
    event.preventDefault();
    try {
      createPlayer(name.value);
      depart();
      location.href = 'index.html?player=new';
    } catch (error) {
      notify(error.message);
    }
  };
  content.append(node('h3', 'Someone else playing?'), create);
  const actions = node('div', undefined, 'panel-actions');
  actions.append(
    button('Save current progress', () => {
      try {
        savePlayer();
        notify('Progress saved in this browser.');
      } catch (error) {
        notify(error.message);
      }
    }),
    button('Rename current player…', () => {
      const form = node('form', undefined, 'player-form'),
        input = node('input'),
        submit = node('button', 'Save name');
      input.value = registry.slots.find((s) => s.id === registry.active).name;
      input.maxLength = 24;
      input.required = true;
      input.setAttribute('aria-label', 'Player name');
      submit.type = 'submit';
      form.append(input, submit);
      content.append(form);
      form.onsubmit = (event) => {
        event.preventDefault();
        try {
          renamePlayer(input.value);
          refresh();
        } catch (error) {
          notify(error.message);
        }
      };
      input.focus();
    })
  );
  content.append(actions);
  renderPlayerBackupControls(content, depart);
}
