import { node, button } from './ship-dom.js';
import { shipModes } from './ship-mode-guide.js';

export function renderShipIntroduction({ open, onFinish }) {
  const content = open('Your first visit aboard', 'QUICK START / CHOOSE YOUR ADVENTURE');
  content.append(
    node(
      'p',
      'Walk to a lit terminal and press F to choose what to play. The blue Next mission table starts Story.'
    )
  );
  const modes = node('div', null, 'ship-mode-list');
  for (const mode of shipModes) {
    const card = node('article', null, 'ship-mode-card');
    card.append(node('h3', mode.name), node('p', mode.summary));
    modes.append(card);
  }
  const status = node('p', '', 'subtle');
  status.setAttribute('role', 'status');
  const finish = (guide) => {
    try {
      onFinish(guide);
    } catch (error) {
      status.textContent =
        error.message ||
        'The introduction could not be saved. Enable browser storage, then try again.';
    }
  };
  const actions = node('div', null, 'panel-actions');
  actions.append(
    button('Guide me to Story', () => finish(true)),
    button('Explore the ship', () => finish(false))
  );
  content.append(modes, actions, status);
}
