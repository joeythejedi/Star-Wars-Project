import { storyFieldFor } from './story-field-content.js';
import { fleetMissionContext, settleFleetMission } from './fleet-state.js';
import {
  readSpaceOperations,
  beginSpaceOperation,
  spaceURL,
} from '../modes/starfighter/space-records.js';
import {
  readFrontlines,
  beginFrontline,
  frontlineURL,
} from '../modes/frontline/frontline-records.js';
const key = 'outer-rim-story-mode-link-v1';
const combatDifficulty = (d) =>
  ({ story: 'easy', standard: 'medium', master: 'hard', nightmare: 'nightmare' })[d] || 'easy';
function read(storage) {
  try {
    return JSON.parse(storage.getItem(key) || 'null');
  } catch {
    return null;
  }
}
function paramsFor(link) {
  return new URLSearchParams({ fleet: link.lease, practiceChapter: link.chapter });
}
function matches(link, kind, run, storage) {
  if (!link || link.kind !== kind || link.run !== run?.id) return null;
  const assignment = storyFieldFor(link.chapter),
    context = fleetMissionContext(paramsFor(link), storage);
  return context &&
    assignment?.kind === kind &&
    assignment.hero === run.config.hero &&
    assignment.operation === run.config.operation &&
    (kind !== 'flight' || assignment.craft === run.config.craft) &&
    context.pending.hero === assignment.hero &&
    context.pending.side === run.config.hub
    ? context
    : null;
}
// A story lease authorizes the cross-mode run. The mode's own saved run remains its checkpoint owner.
export function launchStoryMode(params, storage) {
  const context = fleetMissionContext(params, storage),
    chapter = params.get('practiceChapter'),
    assignment = storyFieldFor(chapter);
  if (!assignment || !['flight', 'frontline'].includes(assignment.kind))
    throw Error('This field assignment is unavailable.');
  if (params.has('fleet') && !context)
    throw Error('This story deployment changed. Return to Story.');
  const kind = assignment.kind,
    old = read(storage),
    records = kind === 'flight' ? readSpaceOperations(storage) : readFrontlines(storage);
  let run =
    context && old?.lease === context.pending.id && matches(old, kind, records.run, storage)
      ? records.run
      : null;
  if (run?.stage === 3 && context) {
    if (completeStoryMode(kind, run, storage))
      return `hub.html?panel=briefing&side=${context.pending.side}&return=1&hero=${assignment.hero}`;
    throw Error(
      'The completed deployment could not settle. Return to the menu in the active player tab.'
    );
  }
  if (!run || run.stage === 3) {
    const config = {
      hero: assignment.hero,
      hub: context?.pending.side || (assignment.side === 'dark' ? 'dark' : 'light'),
      difficulty: combatDifficulty(params.get('difficulty')),
      operation: assignment.operation,
    };
    run =
      kind === 'flight'
        ? beginSpaceOperation(storage, { ...config, craft: assignment.craft })
        : beginFrontline(storage, config);
    if (context)
      storage.setItem(
        key,
        JSON.stringify({ kind, chapter, lease: context.pending.id, run: run.id })
      );
  }
  return kind === 'flight' ? spaceURL(run, true) : frontlineURL(run, true);
}
export function storyModeContext(kind, run, storage) {
  const link = read(storage);
  return matches(link, kind, run, storage)
    ? {
        chapter: link.chapter,
        mode: fleetMissionContext(paramsFor(link), storage).pending.mode,
        params: paramsFor(link),
      }
    : null;
}
export function completeStoryMode(kind, run, storage) {
  const context = storyModeContext(kind, run, storage);
  if (!context || run.stage !== 3) return null;
  // Validate the authoritative saved run, not a caller-supplied stage value.
  const saved = kind === 'flight' ? readSpaceOperations(storage).run : readFrontlines(storage).run;
  if (saved?.id !== run.id || saved.stage !== 3 || !storyModeContext(kind, saved, storage))
    return null;
  const result = settleFleetMission(true, context.params, storage);
  if (result) storage.removeItem(key);
  return result;
}
