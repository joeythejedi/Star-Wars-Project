import { renderOperation } from './ship/operation-builder.js';
import { operationsView } from './ship/operations-view.js';
import { heroAliases } from './hero-aliases.js';
import { weeklyMission, missionPace } from '../story/weekly-mission.js';
import { applyQolDisplay } from './qol-display.js';
import { readQol, writeQol } from './qol-preferences.js';
import { node, button } from './ship/ship-dom.js';
import { storyTrails } from '../story/story-trails.js';
import { getBattleDifficulty } from '../combat/frontlines-difficulty.js';
import {
  loadFleet,
  saveFleet,
  storyFor,
  switchFleetSide,
  launchFleetMission,
  settleFleetMission,
} from '../story/fleet-state.js';
import { heroes, chapters, getMission, getDifficulty } from '../story/campaign.js';
import { portraitFor, setPortraitThumbnail } from './portraits.js';
import { mapPreview } from './map-previews.js';
import { frontlineById } from '../modes/frontline/frontline-content.js';
import {
  campaignDeployment,
  chapterPresentation,
  freeplayURL,
} from '../story/frontlines-campaign.js';

import { installPicker } from './visual-picker.js';
import { currentPlayerRegistry } from '../story/player-saves.js';
const elementById = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const panel = params.get('panel');
const state = loadFleet();
const back = elementById('back');
const contentRoot = elementById('dialog-content');
const isBattle = ['arena', 'kaijuClash', 'bossBattle', 'frontline', 'space'].includes(panel);
if (isBattle) back.href = 'index.html?screen=more';
if (panel === 'briefing') back.href = 'index.html?screen=story';
elementById(isBattle ? 'modes-link' : 'home-link').setAttribute('aria-current', 'page');
const side = params.get('side');
if (panel === 'briefing' && ['light', 'dark'].includes(side) && state.side !== side)
  switchFleetSide(state, side);
applyQolDisplay();
let returnTo;
function open(title, label = 'Campaign') {
  document.title = title + ' · Battlefront 3';
  elementById('dialog-heading').textContent = title;
  elementById('dialog-label').textContent = label;
  contentRoot.replaceChildren();
  contentRoot.className = '';
  returnTo = null;
  window.scrollTo(0, 0);
  if (
    !document.documentElement.classList.contains('qol-reduced-motion') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    contentRoot.animate(
      [
        { opacity: 0.3, transform: 'translateX(20px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 200 }
    );
  return contentRoot;
}
back.onclick = (e) => {
  if (returnTo) {
    e.preventDefault();
    returnTo();
  }
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) back.click();
});
addEventListener('pageshow', (e) => {
  if (e.persisted && ['briefing', 'freeplay'].includes(panel)) location.reload();
});
function notify(text) {
  elementById('storage-note').textContent = text;
}
function persist() {
  try {
    saveFleet(state);
    notify('');
    return true;
  } catch (error) {
    notify(error.message);
    return false;
  }
}
function difficultySelect(value = 'story') {
  const select = node('select');
  select.setAttribute('aria-label', 'Mission difficulty');
  for (const [id, name] of [
    ['story', 'Easy'],
    ['standard', 'Medium'],
    ['master', 'Hard'],
    ['nightmare', 'Nightmare'],
  ])
    select.add(new Option(name, id));
  select.value = value;
  return select;
}
function pendingActions(container, requestedSide) {
  if (!state.pending) return false;
  const pending = state.pending;
  container.append(
    node('h3', 'Deployment in progress'),
    node(
      'p',
      `You left ${getMission(pending.chapter).title} with a checkpoint in progress. Resume it or record a withdrawal before choosing another deployment.`,
      'subtle'
    )
  );
  const row = node('div', undefined, 'panel-actions');
  row.append(
    button('Resume deployment', () => {
      const url = new URL(
        pending.url ||
          freeplayURL(
            getMission(pending.chapter),
            pending.mode === 'story' ? state.story.difficulty : 'story'
          ),
        location.href
      );
      url.searchParams.set('resume', '1');
      url.searchParams.set('fleet', pending.id);
      url.searchParams.set('hub', pending.side);
      location.href = url.href;
    }),
    button('Record withdrawal', () => {
      const p = new URLSearchParams({ fleet: pending.id, practiceChapter: pending.chapter });
      const result = settleFleetMission(false, p);
      if (!result) return notify('The pending deployment could not be settled.');
      Object.assign(state, loadFleet());
      if (requestedSide && state.side !== requestedSide) {
        switchFleetSide(state, requestedSide);
        persist();
      }
      briefing();
    })
  );
  container.append(row);
  return true;
}
function deploy(chapter, difficulty, mode, week) {
  try {
    // A simulation can be launched without taking ownership of an unfinished campaign chapter.
    if (mode === 'freeplay' && state.pending) {
      const mission = typeof chapter === 'string' ? getMission(chapter) : chapter;
      const url = new URL(freeplayURL(mission, difficulty), location.href);
      url.searchParams.set('autodeploy', '1');
      location.href = url.href;
      return;
    }
    const url = launchFleetMission(state, chapter, difficulty, mode);
    state.pending.url = url;
    state.pending.startedAt = Date.now();
    if (Number.isInteger(week)) state.pending.week = week;
    if (persist()) location.href = url;
    else Object.assign(state, loadFleet());
  } catch (error) {
    notify(error.message);
  }
}
function missionOverview(mission) {
  const deployment = campaignDeployment(mission);
  if (!deployment) return null;
  const { field, planet } = deployment;
  if (field?.kind === 'flight') return mapPreview('space', field.operation, mission.location);
  const world = field?.kind === 'frontline' ? frontlineById(field.operation)?.world : planet;
  return world ? mapPreview('world', world, mission.location) : null;
}

function briefing() {
  let storyName = '';
  try {
    const registry = currentPlayerRegistry();
    storyName = registry.slots.find((slot) => slot.id === registry.active).name;
  } catch (error) {
    notify(error.message);
  }
  const content = open(
    state.side === 'light' ? 'Light side story' : 'Dark-side story',
    'STORY · ' + storyName
  );
  if (state.pending && state.pending.side !== state.side) {
    const desired = state.side;
    switchFleetSide(state, state.pending.side);
    content.append(
      node(
        'p',
        'A mission is still active on the other side. Finish it or record a withdrawal before switching sides.'
      )
    );
    pendingActions(content, desired);
    return;
  }
  if (pendingActions(content)) return;
  if (state.story.step >= storyFor(state).length) {
    content.append(
      node('h3', 'The fleet operation is complete.'),
      node(
        'p',
        'The crew made it home. The operation log keeps the chapters you cleared; Freeplay remains available.',
        'subtle'
      )
    );
  } else {
    const entry = storyFor(state)[state.story.step],
      chapter = getMission(entry.chapter),
      hero = heroes.find((h) => h.id === chapter.hero),
      lead = node('div', undefined, 'story-lead'),
      image = node('img');
    image.src = portraitFor(hero.id);
    image.alt = hero.name;
    const copy = node('div');
    copy.append(
      node('p', `${entry.year} / CHAPTER ${state.story.step + 1} / ${hero.name}`, 'eyebrow'),
      node('h3', entry.title),
      node('p', entry.text),
      node('p', entry.next, 'subtle'),
      node('small', missionPace(chapter, state.history, state.story.difficulty), 'chapter-pace')
    );
    const overview = missionOverview(chapter);
    if (overview) copy.append(overview);
    lead.append(image, copy);
    content.append(lead);
    const route = node('div', undefined, 'story-route');
    route.setAttribute(
      'aria-label',
      `Fleet story chapter ${state.story.step + 1} of ${storyFor(state).length}`
    );
    storyFor(state).forEach((e, i) => {
      const item = node('span');
      item.dataset.state = state.story.completedHeroes.includes(getMission(e.chapter).hero)
        ? 'complete'
        : i === state.story.step
          ? 'active'
          : 'pending';
      item.title = e.title;
      route.append(item);
    });
    content.append(route);
    const actions = node('div', undefined, 'panel-actions'),
      difficulty = difficultySelect(state.story.difficulty);
    difficulty.disabled = false;
    const launch = button(`Deploy as ${hero.name} →`, () =>
      deploy(chapter.id, difficulty.value, 'story')
    );

    actions.append(difficulty, launch);
    const rulesNote = node('p', undefined, 'subtle');
    function describeRules() {
      copy.querySelector('.chapter-pace').textContent = missionPace(
        chapter,
        state.history,
        difficulty.value
      );
      rulesNote.textContent = `${getBattleDifficulty(difficulty.value).description}. Progress is kept after defeat. Change difficulty at any time; completed chapters stay saved.`;
    }
    difficulty.onchange = () => {
      state.story.difficulty = difficulty.value;
      persist();
      describeRules();
    };
    describeRules();
    content.append(actions, rulesNote);
  }
  content.append(
    button('Character field assignments', fieldAssignments),
    button('Operation log', showLog),
    button('Manage story saves', manageSaves)
  );
}
async function manageSaves() {
  const { renderPlayerMenu } = await import('./ship/player-menu.js');
  renderPlayerMenu({ open, notify, close: briefing, depart: () => {} });
  returnTo = briefing;
}
function showLog() {
  const content = open('Fleet operation log');
  returnTo = briefing;
  operationsView(content, state, storyFor(state)[state.story.step], { briefing, frontline, space });
  content.append(node('h3', 'Recent routes and outcomes'));
  if (!state.history.length)
    content.append(
      node('p', 'No deployments recorded yet. Your first chapter is waiting in Story.')
    );
  for (const record of [...state.history].reverse()) {
    const card = node('article', undefined, 'service-card');
    card.append(
      node('h3', getMission(record.chapter)?.title || 'Deployment'),
      node(
        'p',
        `${record.won ? 'Completed' : 'Lost'} · ${record.mode === 'story' ? 'Fleet story' : record.mode === 'character' ? 'Character story' : 'Freeplay'} · ${heroes.find((h) => h.id === record.hero)?.name || record.hero}`
      )
    );
    const mission = getMission(record.chapter, record.routeId);
    const details = node('details');
    details.append(node('summary', mission.routeName + ' · ' + mission.location));
    if (record.won && mission.victory) details.append(node('p', mission.victory));
    if (Array.isArray(record.casualties) && record.casualties.length)
      details.append(node('p', 'Squad lost · ' + record.casualties.join(', ')));
    const visited = state.history
      .filter((r) => r.chapter === record.chapter && r.won)
      .map((r) => r.routeId);
    for (const route of mission.routes || [])
      if (visited.includes(route.id)) details.append(node('p', 'Cleared → ' + route.name));
    card.append(details);
    content.append(card);
  }
}
function freeplay() {
  const content = open('Free Play', 'Missions');
  content.append(
    node(
      'p',
      'Choose a character, mission and difficulty. Simulations never change story outcomes. Jango and Plagueis keep their pre-war and What If settings.',
      'subtle'
    )
  );
  const controls = node('div', undefined, 'mission-controls'),
    character = node('select'),
    difficulty = difficultySelect(),
    search = node('input'),
    list = node('div', undefined, 'mission-list'),
    count = node('p', undefined, 'subtle');
  character.setAttribute('aria-label', 'Freeplay character');
  character.add(new Option('All characters', 'all'));
  [...heroes]
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((h) => character.add(new Option(h.name, h.id)));
  const savedFilters = readQol().freeplayFilters?.[state.side] || {};
  character.value = [...character.options].some((o) => o.value === savedFilters.hero)
    ? savedFilters.hero
    : 'all';
  const type = node('select');
  type.setAttribute('aria-label', 'Mission type');
  for (const [id, label] of [
    ['all', 'All missions'],
    ['boss', 'Boss fights only'],
    ['field', 'Field missions'],
  ])
    type.add(new Option(label, id));
  search.placeholder = 'Search missions or planets';
  search.setAttribute('aria-label', 'Search missions');
  if ([...type.options].some((o) => o.value === savedFilters.type)) type.value = savedFilters.type;
  if ([...difficulty.options].some((o) => o.value === savedFilters.difficulty))
    difficulty.value = savedFilters.difficulty;
  search.value = typeof savedFilters.search === 'string' ? savedFilters.search.slice(0, 100) : '';
  controls.append(
    character,
    type,
    difficulty,
    search,
    button('Reset filters', () => {
      character.value = type.value = 'all';
      character.dispatchEvent(new Event('change'));
      difficulty.value = 'story';
      search.value = '';
      render();
    })
  );
  renderOperation(content, { deploy, difficulty, notify });
  const challenge = weeklyMission(chapters);
  if (challenge) {
    const { week, chapter, difficulty } = challenge;
    const info = node('details');
    const runs = state.history.filter(
      (r) => r.week === week && r.chapter === chapter.id && r.won && r.at > r.startedAt
    );
    const best = Math.min(...runs.map((r) => Math.ceil((r.at - r.startedAt) / 1000)));
    info.append(
      node('summary', 'Weekly challenge · ' + chapter.title),
      node(
        'p',
        heroes.find((h) => h.id === chapter.hero).name +
          ' · ' +
          chapter.location +
          ' · ' +
          (difficulty === 'master' ? 'Hard' : 'Medium') +
          ' · Changes Monday UTC'
      ),
      node(
        'p',
        'Try to beat your time. Time includes pauses.' +
          (runs.length ? ' Recent best · ' + best + ' s' : '')
      ),
      button('Start weekly challenge', () => deploy(chapter.id, difficulty, 'freeplay', week))
    );
    content.append(info);
  }
  content.append(controls, count, list);
  installPicker(character, 'hero', 'Character');
  function render() {
    list.replaceChildren();
    const query = search.value.toLowerCase();
    const heroNames = new Map(heroes.map((h) => [h.id, h.name + ' ' + heroAliases(h.id)]));
    const visible = chapters.filter(
      (c) =>
        (character.value === 'all' || c.hero === character.value) &&
        (type.value === 'all' || (type.value === 'boss') === !!c.deployment?.boss) &&
        `${c.title} ${c.location} ${heroNames.get(c.hero)}`.toLowerCase().includes(query)
    );
    writeQol({
      freeplayFilters: {
        ...(readQol().freeplayFilters || {}),
        [state.side]: {
          hero: character.value,
          type: type.value,
          difficulty: difficulty.value,
          search: search.value.slice(0, 100),
        },
      },
    });
    count.textContent = `${visible.length} missions · story progress is preserved`;
    const groups = new Map();
    for (const chapter of visible) {
      if (!groups.has(chapter.hero)) {
        const group = node('details', null, 'mission-group');
        const header = node('summary');
        const portrait = node('img');
        portrait.loading = 'lazy';
        portrait.alt = '';
        setPortraitThumbnail(portrait, portraitFor(chapter.hero));
        const heading = node(
          'span',
          heroes.find((h) => h.id === chapter.hero)?.name || chapter.hero
        );
        header.append(portrait, heading, node('small'));
        group.append(header);
        group.addEventListener('toggle', () => {
          if (group.open) {
            for (const other of groups.values()) if (other !== group) other.open = false;
          }
        });
        groups.set(chapter.hero, group);
        list.append(group);
      }
      const mission = getMission(chapter.id),
        tile = button('', () => missionBriefing(chapter, difficulty.value));
      tile.className = 'mission-tile';
      const copy = node('span');
      copy.append(
        node('small', `${chapter.location} / ${chapterPresentation(mission)}`),
        node('strong', chapter.title),
        node(
          'em',
          [
            chapter.era || 'Original encounter',
            missionPace(mission, state.history, difficulty.value),
          ]
            .filter(Boolean)
            .join(' · ')
        )
      );
      const overview = missionOverview(mission);
      if (overview) tile.append(overview);
      tile.append(copy);
      groups.get(chapter.hero).append(tile);
    }
    for (const group of groups.values()) {
      const total = group.childElementCount - 1;
      group.querySelector('small').textContent = total + ' mission' + (total === 1 ? '' : 's');
      group.open = groups.size === 1;
    }
    if (!visible.length) list.append(node('p', 'No missions match. Try another search.', 'subtle'));
  }
  character.onchange = render;
  type.onchange = difficulty.onchange = render;
  search.oninput = render;
  render();
}
function missionBriefing(chapter, selectedDifficulty) {
  const content = open(chapter.title, 'SIMULATION / MISSION BRIEFING');
  returnTo = freeplay;
  const hero = heroes.find((h) => h.id === chapter.hero),
    lead = node('div', undefined, 'story-lead'),
    image = node('img'),
    copy = node('div');
  image.src = portraitFor(hero.id);
  image.alt = hero.name;
  const ruleDescription = node('p', undefined, 'subtle');
  const description = node('p'),
    routeLabel = node('p', undefined, 'eyebrow');
  copy.append(routeLabel, node('h3', hero.name), description);
  lead.append(image, copy);
  content.append(lead);
  const controls = node('div', undefined, 'panel-actions'),
    difficulty = difficultySelect(selectedDifficulty),
    route = node('select');
  route.setAttribute('aria-label', 'Mission route');
  for (const choice of chapter.routes || [])
    route.add(new Option(choice.name || choice.label || choice.id, choice.id));
  function describe() {
    const mission = getMission(chapter.id, route.value);
    routeLabel.textContent = `${chapter.location} / ${chapterPresentation(mission)}`;
    description.textContent = mission.briefing || chapter.briefing;
    copy.querySelector('.map-overview')?.remove();
    const overview = missionOverview(mission);
    if (overview) copy.append(overview);
    const rules = getDifficulty(difficulty.value);
    ruleDescription.textContent = chapterPresentation(mission).startsWith('3D')
      ? getBattleDifficulty(difficulty.value).description
      : `${Math.round(rules.incoming * 100)}% incoming damage · ${Math.round(rules.enemyHealth * 100)}% enemy health · specialist timing follows this difficulty.`;
  }
  route.onchange = describe;
  difficulty.onchange = describe;
  describe();
  if (route.options.length) controls.append(route);
  controls.append(
    difficulty,
    button('Launch simulation →', () =>
      deploy(getMission(chapter.id, route.value), difficulty.value, 'freeplay')
    ),
    button('Back to simulations', freeplay)
  );
  content.append(
    controls,
    ruleDescription,
    node('p', 'Simulations leave story progress unchanged.', 'subtle')
  );
}

async function loadSetup(title, label, load) {
  const content = open(title, label);
  const pending = node('p', 'Loading ' + title + '…', 'subtle');
  content.append(pending);
  try {
    const render = await load();
    if (!pending.isConnected) return;
    pending.remove();
    render(content, state.side, state.hero);
    const form = content.querySelector('form');
    const primary = document.createElement('div');
    primary.className = 'match-choices';
    for (const select of form.querySelectorAll('select')) {
      const key = (select.name || select.id).replace(/^(boss|kaiju|frontline|space)-/, '');
      const label = select.closest('label');
      if (
        !label ||
        ![
          'map',
          'planet',
          'hero',
          'saber',
          'blaster',
          'enemy',
          'beast',
          'craft',
          'operation',
        ].includes(key)
      )
        continue;
      const field = label.closest('.qol-field') || label;
      primary.append(field);
      installPicker(select, key, label.firstChild.textContent.split(' · ')[0].split(' / ')[0]);
    }
    form.prepend(primary);
    const actions = form.querySelector('.qol-standalone-actions');
    if (actions) form.after(actions);
    for (const button of actions?.querySelectorAll('button') || []) {
      if (!form.id) form.id = 'match-settings';
      button.setAttribute('form', form.id);
      if (button.type === 'submit') button.setAttribute('type', 'submit');
    }
    content.className = 'battle';
    const details = node('details', null, 'intel');
    details.append(node('summary', 'Briefing, controls & records'));
    for (const section of [...content.children]) {
      if (
        section === form ||
        section === actions ||
        section.querySelector('a,button,select') ||
        section.getAttribute('role') === 'alert'
      )
        continue;
      details.append(section);
    }
    for (const section of form.querySelectorAll(
      ':scope > article,:scope > figure,.boss-matchup,.boss-summary,:scope > p:not(.qol-status,[role="alert"])'
    )) {
      if (!section.classList.contains('qol-summary')) details.append(section);
    }
    content.append(details);
  } catch (error) {
    if (content.contains(pending) || elementById('dialog-heading').textContent === title)
      content.replaceChildren(
        node('p', error.message),
        button('Retry', () => loadSetup(title, label, load))
      );
  }
}
function space() {
  return loadSetup('Starfighters', 'Space combat', () =>
    import('../modes/starfighter/space-menu.js').then((m) => m.renderSpaceMenu)
  );
}
function frontline() {
  return loadSetup('Frontline Assault', 'Ground war', () =>
    import('../modes/frontline/frontline-menu.js').then((m) => m.renderFrontlineMenu)
  );
}
function fieldAssignments() {
  const content = open('Character field assignments', 'STORY / RECOVERED ARCHIVES');
  content.append(
    node(
      'p',
      'Tracking is now part of character stories. These earlier assignments also extend each side’s story route; Freeplay lets you revisit them without changing campaign progress.'
    )
  );
  if (panel === 'briefing') returnTo = briefing;
  for (const trail of storyTrails) {
    const card = node('article', null, 'service-card');
    card.append(
      node('h3', trail.title),
      node('p', trail.briefing),
      button('Play as ' + heroes.find((hero) => hero.id === trail.hero).name, () =>
        deploy(getMission(trail.id), state.story.difficulty, 'freeplay')
      )
    );
    content.append(card);
  }
}

function bossBattle() {
  return loadSetup('Boss Battle', 'Character duels', () =>
    import('../modes/boss-battle/boss-battle-menu.js').then((m) => m.renderBossBattleMenu)
  );
}
function kaijuClash() {
  return loadSetup('Kaiju Clash', 'Colossal encounters', () =>
    import('../modes/kaiju/kaiju-menu.js').then((m) => m.renderKaijuMenu)
  );
}
function arena() {
  return loadSetup('Arenas', 'Endless survival', () =>
    import('../modes/arena/arena-form.js').then((m) => m.renderArenaSetup)
  );
}

const menus = {
  briefing,
  freeplay,
  arena,
  frontline,
  space,
  bossBattle,
  kaijuClash,
  fieldAssignments,
  hunt: fieldAssignments,
};
if (Object.hasOwn(menus, panel)) {
  if (panel === 'briefing' && !state.pending) persist();
  menus[panel]();
} else if (!['hungerGames', 'filmCreator'].includes(panel)) location.replace('index.html');
