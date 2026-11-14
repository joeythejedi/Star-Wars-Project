export function duelTargetHint(d) {
  return `Place ${d.count || 3} strikes, then defend · each successful defence adds a smaller target`;
}
export function duelProgress(d) {
  return d.turn < 10 ? `Exchange ${d.turn + 1} / 10` : `Overtime · exchange ${d.turn - 9}`;
}
export function duelDefenceFeedback(d, me) {
  if (!d.responded) return '';
  if (me < 0) return d.success ? 'DEFENCE HELD' : 'STRIKE LANDED';
  const own = d.defender === me;
  return d.success
    ? own
      ? 'DEFENCE HELD'
      : 'OPPONENT DEFENDED'
    : own
      ? 'DEFENCE BROKEN'
      : 'STRIKE LANDED';
}
export function duelResultLabel(d, me) {
  if (d.winner === null) return 'LOCK BROKEN · NO ADVANTAGE';
  if (me >= 0)
    return d.winner === me ? 'YOU WON · FINISHING STRIKE' : 'YOU LOST THE DUEL · FINISHING STRIKE';
  return `${d.fighters[d.winner].name || d.fighters[d.winner].hero} wins · finishing strike`;
}
