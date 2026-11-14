import {
  heroes,
  chapters,
  cleanProgress,
  trainHero,
  trainingCost,
  heroChapters,
  getMission,
} from '../story/campaign.js';
import { loadChronicle, storeChronicle } from '../story/save-store.js';
import { disciplines } from '../story/mastery.js';
import { techniques } from '../combat/techniques.js';
import { renderStrategy } from '../story/strategy-ui.js';
import { sideFor } from '../story/fleet-state.js';

const mainKey = 'outer-rim-campaign-v2';
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function action(text, handler, disabled = false) {
  const button = element('button', text);
  button.type = 'button';
  button.onclick = handler;
  button.disabled = disabled;
  return button;
}
// Use the existing chronicle rules and currencies; viewing a ship terminal never creates a save.
export function mountShipTraining(root, side, reportError) {
  root.className = 'character-training';
  let chosen = null;
  function render() {
    root.replaceChildren();
    let source, snapshot;
    try {
      source = loadChronicle(localStorage).value;
      snapshot = localStorage.getItem(mainKey);
    } catch {
      reportError('Browser storage is unavailable. Character training cannot be saved.');
      return;
    }
    root.append(
      element('h3', 'Character-story training'),
      element(
        'p',
        'Your original chronicle keeps its ability points and supplies. These controls use that save; fleet credits remain separate. Ranks improve character-story 3D combat. Disciplines, techniques and deployment equipment retain their existing ground/flight rules.',
        'subtle'
      )
    );
    if (!source) {
      root.append(
        element(
          'p',
          'Start an individual character story from the briefing table to establish a chronicle. You can then manage all of its training here.',
          'subtle'
        )
      );
      return;
    }
    const progress = cleanProgress(source),
      roster = heroes.filter((h) => sideFor(h.id) === side);
    if (!roster.some((h) => h.id === chosen))
      chosen = roster.some((h) => h.id === progress.hero) ? progress.hero : roster[0].id;
    const hero = roster.find((h) => h.id === chosen),
      level = progress.levels[chosen];
    const busy = !!progress.pendingRun,
      closed = progress.resolve === 0;
    const locked = busy || closed;
    const select = element('select');
    select.setAttribute('aria-label', 'Story training character');
    for (const h of roster) select.add(new Option(h.name, h.id));
    select.value = chosen;
    select.onchange = () => {
      chosen = select.value;
      render();
    };
    root.append(
      select,
      element(
        'p',
        `${hero.name} · rank ${level} / 3 · ${progress.points} ability points`,
        'training-balance'
      )
    );
    if (busy)
      root.append(
        element(
          'p',
          'A character-story deployment is active. Finish or withdraw from it before changing its equipment.',
          'subtle'
        )
      );
    if (closed)
      root.append(
        element(
          'p',
          'This character chronicle has ended. Its history is retained; start a new chronicle to train again.',
          'subtle'
        )
      );
    function commit(next) {
      try {
        if (localStorage.getItem(mainKey) !== snapshot)
          throw Error(
            'Your character chronicle changed in another tab. Reopen the armoury before changing training.'
          );
        if (locked) return;
        // Selecting training for another hero must not switch the active story character.
        next.hero = progress.hero;
        storeChronicle(localStorage, cleanProgress(next));
        render();
      } catch (error) {
        reportError(error.message || 'Character training could not be saved.');
      }
    }
    root.append(
      action(
        level >= 3 ? 'Fully trained' : `Train ${hero.name} · ${trainingCost(level)} AP`,
        () => commit(trainHero(progress, chosen)),
        locked || level >= 3 || progress.points < trainingCost(level)
      )
    );
    function choices(title, entries, selected, threshold, field) {
      const section = element('section');
      section.append(element('h4', `${title} · rank ${threshold}`));
      if (!entries.length)
        section.append(
          element('p', 'This character has no additional choices in this system.', 'subtle')
        );
      const grid = element('div', undefined, 'training-choices');
      for (const item of entries) {
        const button = action(
          '',
          () => commit({ ...progress, [field]: { ...progress[field], [chosen]: item.id } }),
          locked || level < threshold
        );
        button.setAttribute('aria-pressed', String(item.id === selected));
        button.append(element('strong', item.name), element('span', item.description));
        grid.append(button);
      }
      section.append(grid);
      root.append(section);
    }
    choices(
      'Ground discipline',
      disciplines[chosen] || [],
      progress.disciplines[chosen],
      1,
      'disciplines'
    );
    choices(
      'Advanced technique',
      Object.entries(techniques)
        .filter(([, t]) => t.heroes.includes(chosen))
        .map(([id, t]) => ({ ...t, id })),
      progress.techniques[chosen],
      2,
      'techniques'
    );
    const equipment = element('section', undefined, 'ship-strategy');
    // The strategy UI uses p.hero as its target; restore the active story hero before saving.
    const target = cleanProgress({ ...progress, hero: chosen });
    if (busy) target.resolve = 0;
    const next = heroChapters(chosen).find((c) => !progress.completed.includes(c.id));
    renderStrategy(equipment, target, next ? getMission(next.id) : null, chapters, () =>
      commit(target)
    );
    root.append(equipment);
  }
  render();
}
