import { heroes, heroChapters } from './campaign.js';
import { loadChronicle } from './save-store.js';
const saved = loadChronicle(localStorage).value,
  heroId = new URLSearchParams(location.search).get('hero') || saved?.hero,
  hero = heroes.find((h) => h.id === heroId),
  path = heroChapters(heroId),
  complete =
    !!hero && path.length > 0 && saved && path.every((c) => saved.completed.includes(c.id));
document.getElementById('title').textContent = complete
  ? `${hero.name} · story complete`
  : 'Your next story awaits.';
document.getElementById('aftermath').textContent = complete
  ? path.at(-1).victory
  : 'Choose Story to continue your current character, or choose Freeplay to explore without changing the chronicle.';
