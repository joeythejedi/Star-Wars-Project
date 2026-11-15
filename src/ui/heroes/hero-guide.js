import { heroes } from '../../characters/definitions/hero-catalog.js';
import { renderHeroLoadout, heroLoadout } from './hero-loadout.js';
import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
import { portraitFor, portraitAlt } from '../portraits.js';
const root = document.getElementById('heroes');
const search = document.getElementById('search'),
  style = document.getElementById('style');
document.getElementById('guide-search').onsubmit = (e) => e.preventDefault();
function render() {
  root.replaceChildren();
  const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let count = 0;
  for (const [id, hero] of Object.entries(heroes).sort((a, b) =>
    a[1].name.localeCompare(b[1].name)
  )) {
    const text = [hero.name, hero.weapon, hero.style, ...heroLoadout(id)].join(' ').toLowerCase();
    if (!words.every((word) => text.includes(word))) continue;
    if (style.value === 'saber' && !canSaberGuard(id, false)) continue;
    if (
      style.value === 'ranged' &&
      !['sidious', 'plagueis', 'talzin'].includes(id) &&
      (hero.melee || hero.force)
    )
      continue;
    if (style.value === 'support' && !['echo', 'commandos'].includes(id)) continue;
    count++;
    const card = document.createElement('article');
    card.className = 'hero-reference';
    card.dataset.hero = id;
    const header = document.createElement('header'),
      image = document.createElement('img'),
      title = document.createElement('h2');
    image.src = portraitFor(id);
    image.alt = portraitAlt(id, hero.name);
    image.loading = 'lazy';
    title.textContent = hero.name;
    header.append(image, title);
    const role = document.createElement('p');
    role.className = 'style';
    role.textContent = hero.style;
    const controls = document.createElement('div');
    renderHeroLoadout(controls, id);
    const play = document.createElement('a');
    play.href = `arena.html?hero=${encodeURIComponent(id)}`;
    play.textContent = 'Try in Arena →';
    const practice = document.createElement('a');
    practice.href = `practice.html?hero=${encodeURIComponent(id)}`;
    practice.textContent = 'Safe practice →';
    card.append(header, role, controls, practice, play);
    root.append(card);
  }
  document.getElementById('count').textContent = `${count} / ${Object.keys(heroes).length} heroes`;
  document.getElementById('empty').hidden = count > 0;
}
search.oninput = style.onchange = render;
render();
