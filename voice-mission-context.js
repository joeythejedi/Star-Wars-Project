export function missionLineAllowed(profile, index, context = 'calm') {
  if (context === 'danger') return false;
  const tag = profile?.missionContexts?.[index];
  if (tag && tag !== 'any' && tag !== context) return false;
  const text = profile?.lines?.mission?.[index] || '';
  // Character reflections remain available; calm-only travel filler should not interrupt combat.
  if (
    context === 'combat' &&
    /time to think|take a moment|check the next|next passage|we will proceed|wonder what comes next/i.test(
      text
    )
  )
    return false;
  return true;
}
export function missionVoiceContext({
  danger = false,
  combat = false,
  escort = false,
  moving = false,
} = {}) {
  return danger ? 'danger' : combat ? 'combat' : escort ? 'escort' : moving ? 'travel' : 'calm';
}
