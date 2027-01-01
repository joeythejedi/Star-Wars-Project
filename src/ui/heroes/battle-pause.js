import { heroes } from '../../characters/definitions/hero-catalog.js';
import { heroActions } from './hero-loadout.js';

// Ground combat uses different targeting and timing from giant encounters.
export const groundTips = {
  rex: 'Aim at the ground up to 22 m away. The grenade bursts after 0.85 seconds, hitting enemies within 6 m. Lead moving groups.',
  padme:
    'Throw up to 22 m ahead. The blast stuns enemies within 6 m for four seconds. Use the opening to reload.',
  anakin:
    'Face enemies up to 18 m away and pull them into saber range. Strike while their shields are down.',
  ahsoka:
    'Leap forward and slash enemies within 3 m of your landing. Hold a sideways direction to cut across an attack.',
  obiwan:
    'Return incoming bolts from every direction for six seconds. Interacting with an objective interrupts your guard.',
  vader:
    'Face a group within 18 m and choke them together. Cover blocks the attack, so line up a clear view.',
  mace: 'Break the guard of the nearest enemy in front of you within 14 m. Follow up with a strike before they recover.',
  luminara:
    'Protect yourself for eight seconds. Stay within 5 m of the point where you activated the ward.',
  shaakti: 'Stand still to heal for up to six seconds. Find cover before starting your recovery.',
  sidious:
    'Spin through enemies within 8 m. Bosses resist the attack and cover blocks it. Close the distance before activating.',
  grievous:
    'Spin four sabers for six seconds to resist damage. Move close to hit enemies while the blades are turning.',
  embo: 'Aim up to 20 m away. Your hat cannot shield you until it returns, so throw from cover.',
  savage: 'Slam the ground to shatter shields and send enemies within 8 m flying.',
};
const icons = {
  sight: 'M22 2v12M22 30v12M2 22h12M30 22h12M22 6a16 16 0 1 1 0 32 16 16 0 1 1 0-32M20 22h4',
  blast: 'M4 33 31 6h7v7L11 40zM10 34l22-22M3 22 21 4M22 39l18-18',
  primary: 'M5 34 28 11l6-2-2 6L9 38M5 26l12 12M6 37l-3 3M26 6l1-4M36 17l5-1M35 7l4-4',
  secondary: 'M22 4 37 9v11c0 9-7 16-15 20C14 36 7 29 7 20V9ZM22 10v23',
  movement: 'M7 22 22 8l15 14M7 35l15-14 15 14',
};
function actionTile(kind, title, key, text) {
  const tile = document.createElement('div');
  tile.className = 'action-tile';
  tile.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 44"><path d="${icons[kind]}"/></svg>
    <div><strong>${title}</strong><kbd>${key}</kbd></div><p></p>`;
  tile.querySelector('p').textContent = text;
  return tile;
}

export function abilityCard(id, { cooldown, remaining, energy, description } = {}) {
  const hero = heroes[id];
  const card = document.createElement('article');
  card.className = 'ability-card';
  card.innerHTML = `<img alt="" />
    <div class="ability-copy">
      <h3></h3>
      <div class="signature"><kbd>E</kbd><strong></strong></div>
      <p></p>
      <div class="ability-stats">
        ${hero.cost ? `<span><b>${hero.cost}</b> energy</span>` : ''}
        <span><b>${Number((cooldown ?? hero.cooldown).toFixed(1))}s</b> cooldown</span>
      </div>
    </div>`;
  card.querySelector('img').src = hero.portrait;
  card.querySelector('h3').textContent = hero.name;
  card.querySelector('strong').textContent = hero.ability;
  card.querySelector('p').textContent =
    description ?? hero.abilityDescription.replace(/^E:\s*/i, '');
  if (remaining !== undefined) {
    const status = document.createElement('span');
    status.className = 'ability-status';
    status.textContent =
      remaining > 0
        ? `${(Math.ceil(remaining * 10) / 10).toFixed(1)}s left`
        : energy < hero.cost
          ? `Need ${Math.ceil(hero.cost - energy)} more energy`
          : 'Ready';
    card.querySelector('.ability-stats').append(status);
  }
  return card;
}

export function createBattlePause(panel) {
  const buttons = panel.querySelectorAll('.pause-menu button[aria-controls]');
  function select(active) {
    for (const button of buttons) {
      const selected = active === button;
      button.setAttribute('aria-pressed', String(selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
    }
    panel.querySelector('.pause-content').scrollTop = 0;
  }
  for (const button of buttons) button.onclick = () => select(button);
  return (id, options) => {
    const { primary, secondary, movement } = heroActions(id, options);
    const actions = document.createElement('div');
    actions.className = 'hero-actions';
    actions.append(
      actionTile(
        /blast|rifle|bowcaster|lightning|magic/i.test(primary) ? 'blast' : 'primary',
        'Attack',
        'LMB',
        primary
      ),
      actionTile(
        /aim|scope/i.test(secondary) ? 'sight' : 'secondary',
        'Secondary',
        'RMB',
        secondary
      ),
      actionTile('movement', 'Jump', 'Space', movement)
    );
    panel.querySelector('#pause-error').textContent = '';
    panel
      .querySelector('#pause-ability')
      .replaceChildren(abilityCard(id, { ...options, description: groundTips[id] }), actions);
    select(buttons[0]);
    panel.hidden = false;
    panel.scrollTop = 0;
    panel.querySelector('#resume').focus({ preventScroll: true });
  };
}
