// Mode coordinators share score vocabulary; results always outrank combat proximity.
export function resultScore(status) {
  return ['won', 'victory', 'secured'].includes(status)
    ? 'victory'
    : ['lost', 'defeat', 'failed'].includes(status)
      ? 'defeat'
      : null;
}
export function spaceScoreMood(status, stage) {
  return resultScore(status) || (stage === 2 ? 'clashFinale' : 'flight');
}
export function onlineScoreMood(match, localId) {
  if (match.stage !== 'ended') return 'combat';
  return match.config.mode === 'duel' && match.winner === localId ? 'victory' : 'defeat';
}
