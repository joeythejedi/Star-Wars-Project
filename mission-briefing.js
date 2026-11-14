export function firstSentence(text, max = 160) {
  const sentence = String(text || '')
    .split(/(?<=[.!?])\s+/)[0]
    .trim();
  if (sentence.length <= max) return sentence;
  return sentence.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}
export function missionBriefing({
  mission = {},
  context = '',
  arena = false,
  duel = false,
  elevated = false,
  hazard = false,
} = {}) {
  if (mission.field?.kind === 'assault')
    return [
      'Break through three Jedi-defended temple halls.',
      'Defeat each hall’s defenders to open the next seal.',
      'Your power is greatly increased for this assault.',
      'Finish by securing the inner sanctum.',
    ];
  if (arena)
    return [
      'Survive every wave.',
      'Choose one upgrade between waves.',
      'Defeat all arrivals to advance.',
    ];
  if (duel)
    return [
      `Defeat your rival.${mission.rounds > 1 ? ' Win the majority of rounds.' : ''}`,
      'Both fighters reset each round.',
      ...(elevated ? ['Watch the open edges.'] : []),
    ];
  const goal =
    mission.label ||
    (mission.verb ? `${mission.verb} at the marked sites` : '') ||
    {
      defence: 'Protect the uplink',
      elimination: 'Defeat the marked enemies',
      sabotage: 'Disable the marked controls',
      recovery: 'Recover the marked records',
    }[mission.mode] ||
    'Complete the marked objective';
  return [
    firstSentence(context),
    `Goal: ${goal.replace(/[.!?]$/, '')}.`,
    ...(hazard
      ? ['Keep clear of warned environmental attacks.']
      : elevated
        ? ['Watch the open edges.']
        : []),
    mission.boss
      ? 'Use the commander’s recovery openings.'
      : 'Then follow the extraction marker and board the ship.',
  ].filter(Boolean);
}
export function renderMissionBriefing(parent, options) {
  parent.replaceChildren();
  for (const line of missionBriefing(options)) {
    const text = document.createElement('span');
    text.textContent = line;
    text.style.cssText = 'display:block;margin:6px 0';
    parent.append(text);
  }
}
