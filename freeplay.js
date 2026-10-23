import { squadOperations } from './squad-operation-content.js';
import { chapters, heroes, getMission, difficulties } from './campaign.js';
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
  let operationCount = 0;
  const republic = ['anakin', 'rex', 'ahsoka', 'obiwan', 'plo', 'padme', 'yoda'];
  if (!roster.value || republic.includes(roster.value))
    for (const [planet, operation] of Object.entries(squadOperations)) {
      if (
        !`${planet} ${operation.title} ${operation.intro} ${operation.finale || ''} squad rescue`
          .toLowerCase()
          .includes(query)
      )
        continue;
      operationCount++;
      const hero = roster.value || 'rex';
      const card = document.createElement('article');
      card.className = 'mission-card';
      const portrait = document.createElement('img');
      portrait.src = portraitFor(hero);
      portrait.alt = '';
      portrait.loading = 'lazy';
      const content = document.createElement('div'),
        eyebrow = document.createElement('p'),
        title = document.createElement('h2'),
        copy = document.createElement('p'),
        launch = document.createElement('a');
      eyebrow.className = 'eyebrow';
      const finaleLabel =
        {
          artillery: 'ARTILLERY DESIGNATOR',
          prisms: 'CRYSTAL RELAYS',
          brakes: 'RUNAWAY TRAIN',
          escort: 'LIVE ESCORT',
          demolition: 'TIMED DEMOLITION',
          network: 'SHIELD NETWORK',
        }[operation.finale] || 'SQUAD OPERATION';
      eyebrow.textContent = `${finaleLabel} · ${planet.toUpperCase()}`;
      title.textContent = operation.title;
      copy.textContent = operation.intro;
      launch.className = 'launch';
      launch.textContent = 'Choose difficulty & deploy →';
      launch.href = `geonosis.html?hero=${hero}&planet=${planet}`;
      content.append(eyebrow, title, copy, launch);
      card.append(portrait, content);
      library.append(card);
    }
  document.getElementById('count').textContent =
    `${visible.length} chapters + ${operationCount} squad operations`;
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
    launch.onclick = (event) => {
      event.preventDefault();
      chooseDifficulty(getMission(chapter.id, route.value));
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

function chooseDifficulty(mission) {
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  document.getElementById('freeplay-selected').textContent =
    `${heroes.find((h) => h.id === mission.hero).name} · ${mission.title} · ${mission.routeName}`;
  const grid = document.getElementById('freeplay-rules');
  const launch = document.getElementById('launch-freeplay');
  grid.replaceChildren();
  for (const rules of difficulties) {
    const button = document.createElement('button');
    button.className = 'difficulty-card';
    button.innerHTML = `<strong>${rules.name}</strong><span>${Math.round(rules.incoming * 100)}% incoming damage · ${Math.round(rules.enemyHealth * 100)}% enemy health. ${rules.unlimitedLives ? 'Gentler combat.' : 'Unlimited Freeplay replays.'}</span>`;
    button.setAttribute('aria-pressed', String(rules.id === 'story'));
    button.onclick = () => {
      launch.href = freeplayURL(mission, rules.id, seed);
      for (const sibling of grid.children)
        sibling.setAttribute('aria-pressed', String(sibling === button));
    };
    grid.append(button);
  }
  launch.href = freeplayURL(mission, 'story', seed);
  document.getElementById('freeplay-difficulty').showModal();
}
