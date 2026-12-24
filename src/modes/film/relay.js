// Match both actor and wording so a changed script never plays an unrelated take.
const lines = [
  ['02', 'Orin', 'Wake up.', 1.29],
  ['03', 'Orin', 'The beacon is back.', 1.85],
  ['05', 'Mira', "That's impossible.", 1.78],
  ['06', 'Mira', 'I took it apart.', 1.82],
  ['10', 'Orin', "It's coming from the old power core.", 2.6],
  ['13', 'Mira', 'Wait.', 1.12],
  ['14', 'Mira', 'Listen to the signal.', 1.94],
  ['15', 'Orin', "That's our own distress call.", 2.88],
  ['18', 'Mira', "It's coming from tomorrow.", 2.68],
];

export function relayLine(shot) {
  return (
    shot.dialogue && lines.find(([, actor, text]) => actor === shot.actor && text === shot.text)
  );
}
export async function loadRelay(film) {
  // Keep the example playable even if some assets are unavailable offline.
  await Promise.allSettled(
    film.shots.map(async (shot) => {
      const line = relayLine(shot);
      if (!line || shot.take) return;
      const [id, actor, , seconds] = line;
      const response = await fetch('./assets/film/relay/' + id + '.mp3');
      if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) return;
      const data = await response.blob();
      if (!shot.take && relayLine(shot) === line) {
        const file = new File([data], actor + '-' + id + '.mp3', { type: 'audio/mpeg' });
        shot.take = { file, seconds, relay: id };
      }
    })
  );
}
