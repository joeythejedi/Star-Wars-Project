// Layered resonances distinguish species while retaining shared physical Foley families.
export function kaijuAudioProfile(id = 'gorog') {
  if (id === 'atst') return { rate: 1, body: 62, overtone: 3.5, wave: 'square', tail: 0.45 };
  const seed = [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
  const heavy = ['gorog', 'krayt', 'zillo', 'summa', 'mythosaur', 'exogorth'].includes(id);
  const chitin = ['acklay', 'krykna', 'queen', 'geonosian-queen', 'knobby', 'colicoid'].some((x) =>
    id.includes(x)
  );
  const aquatic = ['sando', 'opee', 'colo', 'summa', 'sarlacc', 'rathtar'].some((x) =>
    id.includes(x)
  );
  return {
    rate: (heavy ? 0.79 : chitin ? 1.18 : 0.96) + (seed % 17) * 0.008,
    body: (heavy ? 34 : chitin ? 220 : aquatic ? 63 : 85) + (seed % 47),
    overtone: 1.4 + (seed % 13) * 0.14,
    wave: chitin ? 'triangle' : aquatic ? 'sine' : 'sawtooth',
    tail: heavy ? 0.8 : aquatic ? 0.55 : 0.24,
  };
}
