// Decide who performs each beat before positioning anyone. The same list
// drives the stage, the camera and continuity when the viewer seeks.
export const departures = new Set(['Exit', 'Run out']);
export const crossing = (action) => action === 'Enter' || departures.has(action);
export const contact = new Set(['Check on', 'Take hand']);
export const directed = new Set(['Approach', 'Follow', 'Face', 'Back away', ...contact]);
export const beside = (action, text) =>
  ['Kneel', 'Crouch'].includes(action) &&
  /\b(?:beside|next to|alongside|at (?:his|her|their) side|over (?:him|her|them))\b/i.test(text);
export const stepsOf = (shot) => (shot.beats?.length ? shot.beats : [shot.action]);
export function beatActor(shot, part) {
  return part && shot.beats && shot.beatActors ? shot.beatActors[part] : shot.actor;
}
export function performers(shot, part) {
  const lead = beatActor(shot, part);
  if (!lead || shot.scenery || shot.offscreen) return [];
  return !shot.dialogue && lead === shot.actor && shot.withActors?.length
    ? [...new Set([lead, ...shot.withActors])]
    : [lead];
}
// “Left” may instead describe direction, a body part, or an object left behind.
export function travelCue(text) {
  if (
    /\b(?:ran (?:away|out\b(?! of (?:time|breath|fuel)))|sprinted out|fled|bolted out|rushed out|dashed out)\b/i.test(
      text
    )
  )
    return 'Run out';
  if (
    /\b(?:exited|departed|walked out|went out|stepped out|slipped out|walked away|leaves? the (?:room|building|hall|bridge|ship|temple)|left (?:the |a |her |his |their )?(?:room|hall|bridge|ship|temple|chamber|building|cave|corridor|station|palace|camp|forest|laboratory|quarters|area|scene|hangar|reactor))\b/i.test(
      text
    ) ||
    (/\b(?:leaves|left)(?: (?:quietly|quickly|silently|at once|together|in a hurry))?[.!?…]*$/i.test(
      text.trim()
    ) &&
      !/\b(?:turn(?:ed|s)?|look(?:ed|s)?|moved|to (?:the|his|her|their)|on (?:the|his|her|their)|went|walked|was|had|is|nothing|no one|time) left\b/i.test(
        text
      ))
  )
    return 'Exit';
  if (
    /\b(?:enter(?:s|ed)?|arrived|came (?:in|back|inside)|(?:walked|stepped) (?:in(?! (?:silence|circles|the|a|his|her|their|an)\b)|inside)|re-?entered|returned(?! (?:the|his|her|their|a)\b)|comes back|returns|stepped through the (?:door|gate))\b/i.test(
      text
    )
  )
    return 'Enter';
  if (
    /\b(?:approach(?:es|ed)?|(?:walked|stepped|moved|ran|strode) (?:closer|up to|over to|towards?)|came closer|drew near)\b/i.test(
      text
    )
  )
    return 'Approach';
  if (/\b(?:followed|follows?|trailed behind|caught up with)\b/i.test(text)) return 'Follow';
  if (/\b(?:faces|faced|turned (?:to face|towards?|to look at|to(?= [A-Z])))\b/.test(text))
    return 'Face';
}
