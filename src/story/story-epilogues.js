import { chapters } from './campaign.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { sideFor } from '../characters/definitions/hero-factions.js';
import { epilogueReflections } from './story-epilogue-content.js';

// Read only: old completions remain available even after the bounded history rolls over.
export function storyEpilogues(state, side, route) {
  const unlocked = new Map();
  const bank = state.side === side ? state.story : state.stories?.[side];
  function add(id) {
    const chapter = chapters.find((c) => c.id === id);
    if (!chapter || !heroes[chapter.hero] || sideFor(chapter.hero) !== side) return;
    unlocked.delete(chapter.hero);
    unlocked.set(chapter.hero, {
      hero: chapter.hero,
      name: heroes[chapter.hero].name,
      chapter: chapter.id,
      title: chapter.title,
      report:
        (chapter.storyField
          ? chapter.victory
          : route.find((entry) => entry.chapter === chapter.id)?.text) ||
        (chapter.victory && !chapter.victory.startsWith('The local objective is complete')
          ? chapter.victory
          : `${chapter.location || chapter.title} · ${chapter.deployment?.label || chapter.title} — completed.`),
      reflection: epilogueReflections[chapter.hero],
    });
  }
  for (const hero of bank?.completedHeroes || []) {
    const entry = route.find((e) => chapters.find((c) => c.id === e.chapter)?.hero === hero);
    if (entry) add(entry.chapter);
  }
  for (const result of [...(state.history || []), state.last]) {
    if (result?.won === true && result.mode === 'story' && result.side === side) {
      const chapter = chapters.find((c) => c.id === result.chapter);
      if (chapter?.hero === result.hero) add(result.chapter);
    }
  }
  return [...unlocked.values()];
}
