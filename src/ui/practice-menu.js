import { installPicker } from './visual-picker.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { renderHeroLoadout } from './heroes/hero-loadout.js';

const $ = (id) => document.getElementById(id);
for (const [id, hero] of Object.entries(heroes)) $('hero').add(new Option(hero.name, id));
const requested = new URLSearchParams(location.search).get('hero');
$('hero').value = Object.hasOwn(heroes, requested) ? requested : 'rex';
$('hero').onchange = () => renderHeroLoadout($('hero-preview'), $('hero').value);
$('hero').onchange();
installPicker($('hero'), 'hero', 'Training hero');
$('practice-config').onsubmit = (e) => {
  e.preventDefault();
  location.href =
    'geonosis.html?' +
    new URLSearchParams({
      practice: '1',
      autodeploy: '1',
      hero: $('hero').value,
      planet: 'geonosis',
      combatDifficulty: 'easy',
      practiceTarget: $('target').value,
      practiceLive: $('behaviour').value === 'reactive' ? '1' : '0',
    });
};
