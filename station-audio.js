// Match the physical apparatus; unlisted electronic panels retain terminal cues.
export function stationSoundFamily(mechanic = '') {
  if (mechanic === 'hive-bell' || mechanic === 'ward') return 'gong';
  if (['winch', 'gantry', 'ground', 'gate'].includes(mechanic)) return 'winch';
  if (['drain', 'pressure', 'steam', 'vent', 'fumigate', 'hive-purge', 'seal'].includes(mechanic))
    return 'pump';
  return 'terminal';
}
export function stationSoundCue(family, stage) {
  return `${['gong', 'winch', 'pump'].includes(family) ? family : 'terminal'}-${stage}`;
}
