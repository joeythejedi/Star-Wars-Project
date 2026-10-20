import { chapters, heroes, getMission } from './campaign.js';
import { freeplayURL, chapterPresentation } from './frontlines-campaign.js';
import { portraitFor } from './portraits.js';
const roster = document.getElementById('hero');
const search = document.getElementById('search');
const library = document.getElementById('missions');
for (const hero of heroes) roster.add(new Option(hero.name, hero.id));
function render() {
  const query = search.value.trim().toLowerCase();
  const visible = chapters.filter((chapter) => {
    const mission = getMission(chapter.id);
    return (
      (!roster.value || chapter.hero === roster.value) &&
      `${chapter.title} ${chapter.location} ${chapter.era} ${chapterPresentation(mission)}`
        .toLowerCase()
        .includes(query)
    );
  });
  document.getElementById('count').textContent = `${visible.length} / ${chapters.length} missions`;
  library.replaceChildren();
  for (const chapter of visible) {
    const hero = heroes.find((h) => h.id === chapter.hero);
    const card = document.createElement('article');
    card.className = 'mission-card';
    const portrait = document.createElement('img');
    portrait.src = portraitFor(hero.id);
    portrait.alt = hero.name;
    portrait.loading = 'lazy';
    const content = document.createElement('div');
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = `${hero.name} · ${chapter.location || chapter.era}`;
    const title = document.createElement('h2');
    title.textContent = chapter.title;
    const briefing = document.createElement('p');
    briefing.textContent = chapter.briefing;
    const route = document.createElement('select');
    route.setAttribute('aria-label', `${chapter.title} route`);
    for (const choice of chapter.routes || [])
      route.add(new Option(choice.name || choice.label || choice.id, choice.id));
    const launch = document.createElement('a');
    launch.className = 'launch';
    const update = () => {
      const mission = getMission(chapter.id, route.value);
      launch.href = freeplayURL(mission);
      launch.textContent = `Play · ${chapterPresentation(mission).replace(' STORY MISSION', '').replace(' MISSION', '')} →`;
    };
    route.onchange = update;
    update();
    content.append(eyebrow, title, briefing);
    if (route.options.length) content.append(route);
    content.append(launch);
    card.append(portrait, content);
    library.append(card);
  }
}
roster.onchange = render;
search.oninput = render;
render();
