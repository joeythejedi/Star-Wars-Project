export const discoveryKey = 'outer-rim-field-discoveries-v1';
export const discoveries = [
  {
    id: 'kamino-night-shift',
    planet: 'kamino',
    title: 'The night shift',
    prop: 'helmet',
    color: '#8acbdf',
    text: 'A maintenance log lists three repairs to the same nursery window. The last entry reads: “Storm shutters first. The cadets should be able to sleep.” Someone has left a dry clone helmet beside the repair kit.',
  },
  {
    id: 'ryloth-water-route',
    planet: 'ryloth',
    title: 'A route for water',
    prop: 'canisters',
    color: '#daaa6e',
    text: 'A Twi’lek supply tag marks a shaded route between cisterns. The heavy canisters are reserved for families who cannot make the climb. The route is drawn around the checkpoints, not through them.',
  },
  {
    id: 'felucia-growers-lamp',
    planet: 'felucia',
    title: 'The grower’s lamp',
    prop: 'garden',
    color: '#c0a5eb',
    text: 'Tiny seedlings grow beneath a patched lamp. A hand-drawn chart pairs each plant with a different fungal glow. The grower has crossed out the harvest date and written: “Leave these for next season.”',
  },
  {
    id: 'kashyyyk-returning-path',
    planet: 'kashyyyk',
    title: 'The returning path',
    prop: 'ribbons',
    color: '#b2d893',
    text: 'Woven strips mark the way back to the village. One strip is newer than the rest, tied low enough for a child to reach. A small carving shows a transport beside a tree: a promise to return, rather than a tally of victories.',
  },
  {
    id: 'naboo-ferry-tools',
    planet: 'naboo',
    title: 'The last ferry',
    prop: 'tools',
    color: '#d6c79b',
    text: 'A ferry mechanic’s case contains a repaired impeller and an unfinished passenger list. Every name has a seat beside it. A note on the lid says: “Keep the launch ready. There may still be someone on the far bank.”',
  },
  {
    id: 'geonosis-workers-mark',
    planet: 'geonosis',
    title: 'A worker’s mark',
    prop: 'tablet',
    color: '#d6a078',
    text: 'A worn clay tally sits beside a factory tool. Its marks record rest intervals and water deliveries, not production totals. Beneath the official stamp, a worker has scratched a second route out of the foundry.',
  },
];
export function readDiscoveries(storage) {
  try {
    const data = JSON.parse(storage.getItem(discoveryKey) || '[]');
    return Array.isArray(data)
      ? data.filter((id, i) => discoveries.some((d) => d.id === id) && data.indexOf(id) === i)
      : [];
  } catch {
    return [];
  }
}
export function recordDiscovery(storage, id) {
  const known = readDiscoveries(storage);
  if (!discoveries.some((d) => d.id === id)) return known;
  if (!known.includes(id)) {
    known.push(id);
    storage.setItem(discoveryKey, JSON.stringify(known));
  }
  return known;
}
