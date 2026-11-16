import { chapters } from '../story/campaign.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { crewRoster } from './crew-roster.js';
export function nextAdviserMission(state, route) {
  const pending = state.pending;
  const id =
    pending?.mode === 'story' && pending.side === state.side
      ? pending.chapter
      : route[state.story.step]?.chapter;
  return chapters.find((c) => c.id === id) || null;
}
export function missionAdvisers(side, chapter, epilogue = null) {
  const contacts = [...(crewRoster[side] || [])];
  const hero = heroes[chapter?.hero];
  if (hero)
    contacts.push({
      id: 'mission-lead',
      name: hero.name,
      kind: chapter.hero,
      species: 'projection',
      role: 'Next mission · ' + chapter.title,
      archive: true,
      missionLead: true,
      x: 16,
      z: -12,
    });
  if (epilogue)
    contacts.push({
      id: 'story-epilogue',
      name: epilogue.name,
      kind: epilogue.hero,
      species: 'projection',
      role: 'Completed Story · recorded debrief',
      archive: true,
      epilogueHero: epilogue.hero,
      x: -16,
      z: -12,
    });
  return contacts;
}
const orders = {
  sabotage: 'Disable the marked objectives, then reach extraction.',
  recovery: 'Secure the required objectives, then return to the transport.',
  assault: 'Break the defenders and finish the marked objective.',
  defence: 'Protect the marked position until the defence is complete.',
  elimination: 'Clear the required enemies, then follow the extraction marker.',
  escort: 'Stay with the escort and keep the route clear.',
};
export function missionAdviserText(person, chapter) {
  if (!chapter || !heroes[chapter.hero]) return null;
  const hero = heroes[chapter.hero].name,
    location = chapter.location || chapter.title;
  const objective = chapter.deployment?.label;
  const task = objective
    ? objective.replace(/[.!?]+$/, '') + '.'
    : orders[chapter.deployment?.mode || chapter.mode] || 'Follow the required objective marker.';
  if (person.missionLead) return `I’m leading ${chapter.title} at ${location}. ${task}`;
  if (person.id === 'yularen')
    return `${hero} leads ${chapter.title} at ${location}. ${task} Keep the extraction route clear.`;
  if (person.id === 'satine')
    return `${chapter.title} takes you to ${location}. ${task} ${['recovery', 'escort', 'defence'].includes(chapter.deployment?.mode || chapter.mode) ? 'Protect the people relying on this operation.' : 'Keep the fighting at the objective and bring your team home.'}`;
  return null;
}
