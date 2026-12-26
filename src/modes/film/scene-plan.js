import { presentClause } from './story-time.js';
import { performers, stepsOf } from './movement.js';
import { namedSpace, roomPlace } from './spaces.js';

// Only physical descriptions of the current setting count. A destination,
// a memory or a line of speech isn't evidence of where the shot starts.
const imagined =
  /\b(?:dream\w*|imagin\w*|remember\w*|recalled|mentioned|discussed|planned|wanted|hoped|thought (?:of|about)|visions? of|picture of|map of|story of|used to|would|could|might|should|if|unless|once lived|long ago|years ago|had been|going to|on (?:his|her|their) way to|far away|off in the distance|towards?|looked at|could see)\b/i;
const changeOfPlace =
  /\b(?:entered|enters|arrived|returned|crossed into|travelled|traveled|stepped into|walked (?:into|to|through)|ran (?:into|to)|moved (?:into|to)|went (?:into|to)|headed (?:into|to)|meanwhile|elsewhere|^back (?:in|at|on)|cut to|later that|next (?:day|morning)|(?:days?|years?|hours?) later)\b/i;
const here =
  /\b(?:in|inside|at|on|beneath|under|deep within|within|around|across|through|aboard|underground|surrounded|ceiling|walls?|floor|roof|enclosed|echoed|filled|shook|collapsed|collapsed around|shimmered)\b/i;
const buried =
  /\b(?:mine(?:shaft| shaft| tunnel|s)|cave[- ]in|subterranean|stalactites?|stalagmites?|underground|tunnel|cavern|caves?|grotto)\b/i;
const rubble =
  /\b(?:rubble|fallen rock|rockfall|boulders|crushed stone|collapsed rock|rocky ceiling|cave-in)\b/i;

export function physicalText(text) {
  return presentClause(text)
    .split(imagined, 1)[0]
    .replace(
      /\b(?:is|was|are|it's|all|of|be) mine\b(?! (?:shaft|tunnel|walls?|floor|ceiling)\b)/gi,
      ''
    );
}

export function openingSetting(events, first, locate) {
  let best;
  let buriedClue;
  for (let i = first; i < events.length; i++) {
    const event = events[i];
    if (event.kind === 'heading') break;
    if (event.kind !== 'narration') continue;
    const text = physicalText(event.text);
    if (i > first && changeOfPlace.test(text)) break;
    if (rubble.test(text)) buriedClue ||= event.text;
    const space = namedSpace(text);
    const place = locate(text) || roomPlace(space);
    if (!place) continue;
    // Avoid treating stars, a generic room or a visible ship as the
    // literal set when stronger architectural evidence appears later.
    const anchored =
      here.test(text) || buried.test(text) || (i === first && changeOfPlace.test(text));
    const weak =
      /\b(?:stars|galaxy|cosmos|space|room|ship|ice|frozen|trees)\b/i.test(text) && !space;
    const score = anchored && !weak ? 3 : anchored || space ? 2 : weak ? 0 : 1;
    if (!best || score > best.score) best = { place, space, score, source: event.text };
    if (score === 3) break;
  }
  if (
    buriedClue &&
    (!best || best.score < 2) &&
    /\b(?:buried|pinned|trapped|beneath|under|ceiling|crushed)\b/i.test(buriedClue)
  )
    return { place: 'Cavern', space: 'Tunnel', source: buriedClue, tentative: true };
  return best;
}

export const startPoses = [
  'Stand',
  'Sit',
  'Kneel',
  'Crouch',
  'Meditate',
  'Lie down',
  'Lie on side',
  'Lie face down',
  'Sleep',
];
const barrier = new Set([
  ...startPoses,
  'Rise',
  'Fall',
  'Walk',
  'Run',
  'Enter',
  'Exit',
  'Run out',
  'Approach',
  'Follow',
  'Back away',
  'Jump',
  'Pace',
  'Strike',
  'Turn away',
  'Fold arms',
  'Hands up',
]);
function existingPose(action, text) {
  // Look only as far as the relevant clause. A later conditional or
  // memory cannot undo “as she lay there, she could hear ...”.
  const lying =
    /\b(?:(?:as|while|where)\b[^,;.!?]{0,60}\b(?:lay|lies|lying)|(?:was|were|is|already|still|remained) (?:still )?(?:lying|prone|unconscious)|(?:lay|lies|lying) (?:still|there|dying|trapped|buried|pinned|prone|motionless|unconscious|on|in|beneath|under|beside|face|flat|across))\b/i;
  const sleeping = /\b(?:slept|lay asleep|(?:was|is|already|still) (?:sleeping|asleep))\b/i;
  const seated =
    /\b(?:(?:as|while)\b[^,;.!?]{0,56}\b(?:sat|knelt|crouched|meditated)|(?:is|was|still|already|remained) (?:sitting|seated|kneeling|crouching|crouched|meditating))\b/i;
  const cue =
    action === 'Sleep'
      ? sleeping
      : ['Sit', 'Kneel', 'Crouch', 'Meditate'].includes(action)
        ? seated
        : lying;
  const found = cue.exec(text);
  if (!found) return;
  const before = text.slice(0, found.index + found[0].length);
  if (
    /\b(?:fell|dropped|rolled|lowered|collapsed|slumped|curled|began to|started to|decided to|pretended|never|not|would|could|should|if|remembered|imagined|dreamed|planned to|had once|used to)\b/i.test(
      before
    )
  )
    return;
  if (
    /^\s+(?:(?:himself|herself|themselves|back) )?(?:down|the|a|an|aside)\b/i.test(
      text.slice(before.length)
    ) &&
    /\b(?:lay|knelt|sat|lies|lying)$/i.test(before)
  )
    return;
  if (cue !== lying || action.startsWith('Lie ')) return action;
  if (!barrier.has(action)) return 'Lie down';
}

// Only use a later introduction for an otherwise anonymous opening when
// that person is already present. Don't anticipate an entrance or a cut.
export function laterSubject(events, start) {
  for (let i = start + 1; i < Math.min(events.length, start + 6); i++) {
    const next = events[i];
    if (next.kind === 'heading') break;
    if (next.kind !== 'narration') continue;
    if (
      changeOfPlace.test(next.text) ||
      /\b(?:appeared|came in|came back|walked in|stepped in|arrived|opened the door)\b/i.test(
        next.text
      )
    )
      break;
    if (next.names.length)
      return next.names.length === 1 && next.subject === next.names[0] ? next.subject : '';
  }
  return '';
}

// Work forward once per actor, even on book-length input. Only the first
// posture evidence before a movement can describe the opening of this scene.
export function openingPoses(film) {
  const result = film.scenes.map(() => new Map());
  const fixed = film.scenes.map(() => new Set());
  for (const shot of film.shots) {
    const poses = result[shot.scene],
      locked = fixed[shot.scene];
    if (shot.path) locked.add(shot.path.actor);
    for (const [part, action] of stepsOf(shot).entries()) {
      for (const name of performers(shot, part)) {
        if (locked.has(name)) continue;
        if (!poses.has(name)) poses.set(name, {});
        if (shot.dialogue || shot.reflection) continue;
        const stance =
          !shot.beatActors || action.startsWith('Lie ')
            ? existingPose(action, shot.text)
            : undefined;
        if (stance) {
          poses.set(name, { stance, source: shot.text });
          locked.add(name);
        } else if (
          barrier.has(action) ||
          /\b(?:stood|stands|standing|upright|rising to|on (?:his|her|their) feet)\b/i.test(
            shot.text
          )
        )
          locked.add(name);
      }
    }
  }
  return result;
}
