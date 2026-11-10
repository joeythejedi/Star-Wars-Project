export function kaijuScoreMood(state) {
  if (state.status === 'won') return 'victory';
  if (state.status === 'lost') return 'defeat';
  if (state.status !== 'playing') return 'hub';
  return state.phase >= 2 ? 'clashFinale' : state.phase === 1 ? 'clashRise' : 'combat';
}
