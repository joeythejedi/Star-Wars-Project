const styles = {
  balanced: { label: 'Balanced lightsaber strikes', beats: [0.35, 0.35, 0.47], guard: 1 },
  acrobat: { label: 'Agile lightsaber flurries', beats: [0.3, 0.28, 0.52], guard: 0.95 },
  onslaught: { label: 'Rapid lightsaber combinations', beats: [0.28, 0.3, 0.5], guard: 1 },
  duellist: { label: 'Precise lightsaber cuts', beats: [0.36, 0.32, 0.52], guard: 1.1 },
  defensive: { label: 'Measured lightsaber cuts', beats: [0.39, 0.36, 0.48], guard: 1.05 },
  heavy: { label: 'Heavy lightsaber blows', beats: [0.52, 0.48, 0.62], guard: 1.4 },
};
const families = {
  malgus: 'heavy',
  revan: 'duellist',
  bastila: 'defensive',
  satele: 'acrobat',
  quigon: 'defensive',
  vader: 'heavy',
  savage: 'heavy',
  krell: 'heavy',
  ahsoka: 'acrobat',
  yoda: 'acrobat',
  aayla: 'acrobat',
  gallia: 'acrobat',
  kit: 'acrobat',
  maul: 'onslaught',
  ventress: 'onslaught',
  grievous: 'onslaught',
  dooku: 'duellist',
  mace: 'duellist',
  luminara: 'duellist',
  obiwan: 'defensive',
  shaakti: 'defensive',
  plo: 'defensive',
  vizsla: 'defensive',
};
export function saberRhythm(hero, chain = 1) {
  const family = families[hero] || 'balanced',
    style = styles[family],
    duration = style.beats[(Math.max(1, chain) - 1) % 3];
  return { family, label: style.label, duration, impactAt: duration * 0.6, guard: style.guard };
}
