import { fleetHistory } from '../../story/fleet-history.js';
import { node, button } from './ship-dom.js';
import {
  currentPlayerRegistry,
  loadPlayer,
  createPlayer,
  removePlayer,
  renamePlayer,
} from '../../story/player-saves.js';
import { fleetStories, fleetKey } from '../../story/fleet-state.js';

export function renderPlayerMenu({ open, notify, close, depart }) {
  const refresh = () => renderPlayerMenu({ open, notify, close, depart });
  const content = open('Players & saves', 'LOCAL SAVE SLOTS');
  let registry;
  try {
    registry = currentPlayerRegistry();
  } catch (error) {
    notify(error.message);
    return;
  }
  content.append(
    node(
      'p',
      'Each player’s stories and checkpoints autosave in this browser on this site.',
      'subtle'
    )
  );
  const grid = node('div', undefined, 'service-grid player-slots');
  function switchPlayer(id) {
    try {
      loadPlayer(id);
      depart();
      location.href = 'hub.html?player=loaded';
    } catch (error) {
      notify(error.message);
    }
  }
  const active = registry.slots.find((slot) => slot.id === registry.active);
  const others = registry.slots.filter((slot) => slot !== active);
  for (const slot of [active, ...others]) {
    const card = node('article', undefined, 'service-card');
    const current = slot.id === registry.active;
    if (current) card.classList.add('current-player');
    let fleet = {};
    try {
      // Live progress is copied into the slot when switching players.
      const raw = current ? localStorage.getItem(fleetKey) : slot.data[fleetKey];
      fleet = JSON.parse(raw || '{}') || {};
    } catch {
      fleet = null;
    }
    const light = fleet?.stories?.light?.step ?? fleet?.story?.step ?? 0;
    const dark = fleet?.stories?.dark?.step ?? 0;
    card.append(
      node('p', current ? 'CURRENT PLAYER' : 'SAVED PLAYER', 'eyebrow'),
      node('h3', slot.name),
      node(
        'p',
        fleet === null
          ? 'Progress unavailable. The original save is still stored.'
          : `Republic: ${Math.min(light, fleetStories.light.length)}/${fleetStories.light.length} · Dark: ${Math.min(dark, fleetStories.dark.length)}/${fleetStories.dark.length} chapters complete`
      ),
      ...(current ? [] : [node('small', new Date(slot.updated).toLocaleString())]),
      button(current ? `Continue as ${slot.name}` : `Load ${slot.name}`, () =>
        current ? close() : switchPlayer(slot.id)
      )
    );
    if (!current)
      card.append(
        button('Remove this save…', (event) => {
          const trigger = event.currentTarget;
          trigger.hidden = true;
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
            button('Keep save', () => {
              confirm.remove();
              trigger.hidden = false;
              trigger.focus();
            })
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
  add.id = 'station-launch';
  add.type = 'submit';
  create.append(name, add);
  create.onsubmit = (event) => {
    event.preventDefault();
    try {
      createPlayer(name.value);
      depart();
      location.href = 'hub.html?player=new';
    } catch (error) {
      notify(error.message);
    }
  };
  if (registry.slots.length < 6) content.append(node('h3', 'Someone else playing?'), create);
  else
    content.append(
      node('p', 'All six slots are full. Remove an unused save to create another player.')
    );
  const activeCard = grid.firstElementChild;
  const savedAt = Number(localStorage.getItem('outer-rim-fleet-time'));
  if (savedAt)
    activeCard.append(
      node('small', 'Fleet saved in this browser · ' + new Date(savedAt).toLocaleString())
    );
  const history = node('details');
  history.append(node('summary', 'Earlier fleet saves'));
  activeCard.append(history);
  fleetHistory(active.id)
    .then((entries) => {
      if (!entries.length) history.append(node('p', 'No earlier fleet saves yet.'));
      for (const { time, previous } of entries) {
        const step = previous.story?.step || 0;
        history.append(
          node(
            'p',
            new Date(time).toLocaleString() +
              ' · ' +
              previous.side +
              ' · ' +
              step +
              ' chapters complete'
          ),
          button('Copy fleet to a new player', () => {
            try {
              createPlayer(active.name.slice(0, 16) + ' (copy)', previous);
              depart();
              location.href = 'hub.html?player=loaded';
            } catch (error) {
              notify(error.message);
            }
          })
        );
      }
    })
    .catch(() => history.append(node('p', 'Backup history unavailable in this browser.')));
  activeCard.append(
    button('Rename current player…', (event) => {
      const trigger = event.currentTarget;
      trigger.hidden = true;
      const form = node('form', undefined, 'player-form'),
        input = node('input'),
        submit = node('button', 'Save name');
      input.value = active.name;
      input.maxLength = 24;
      input.required = true;
      input.setAttribute('aria-label', 'Player name');
      submit.type = 'submit';
      form.append(
        input,
        submit,
        button('Cancel', () => {
          form.remove();
          trigger.hidden = false;
          trigger.focus();
        })
      );
      const savedAt = Number(localStorage.getItem('outer-rim-fleet-time'));
      if (savedAt)
        activeCard.append(
          node('small', 'Fleet saved in this browser · ' + new Date(savedAt).toLocaleString())
        );
      const history = node('details');
      history.append(node('summary', 'Earlier fleet saves'));
      activeCard.append(history);
      fleetHistory(active.id)
        .then((entries) => {
          if (!entries.length) history.append(node('p', 'No earlier fleet saves yet.'));
          for (const { time, previous } of entries) {
            const step = previous.story?.step || 0;
            history.append(
              node(
                'p',
                new Date(time).toLocaleString() +
                  ' · ' +
                  previous.side +
                  ' · ' +
                  step +
                  ' chapters complete'
              ),
              button('Copy fleet to a new player', () => {
                try {
                  createPlayer(active.name.slice(0, 16) + ' (copy)', previous);
                  depart();
                  location.href = 'hub.html?player=loaded';
                } catch (error) {
                  notify(error.message);
                }
              })
            );
          }
        })
        .catch(() => history.append(node('p', 'Backup history unavailable in this browser.')));
      activeCard.append(form);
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
}
