import { currentPlayerRegistry } from '../../story/player-saves.js';
let opening;
async function store(mode) {
  const owner = currentPlayerRegistry().active;
  opening ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('arena-history', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('saves');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  const db = await opening;
  return { table: db.transaction('saves', mode).objectStore('saves'), owner };
}

export async function archive(snapshot) {
  const { owner, table } = await store('readwrite');
  await new Promise((resolve, reject) => {
    const req = table.get(owner);
    req.onsuccess = () => {
      const old = req.result || [];
      const next = [
        { time: Date.now(), snapshot },
        ...old.filter(
          (e) => e.snapshot.matchId !== snapshot.matchId || e.snapshot.round !== snapshot.round
        ),
      ].slice(0, 3);
      table.put(next, owner);
    };
    table.transaction.oncomplete = () => resolve();
    table.transaction.onabort = () => reject(table.transaction.error);
  });
}
export async function recentMatches() {
  const { owner, table } = await store('readonly');
  return new Promise((resolve, reject) => {
    const request = table.get(owner);
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export function seasonRecord(snapshot) {
  const name = snapshot.rules?.season;
  if (!name) return null;
  currentPlayerRegistry();
  const key = 'outer-rim-arena-standings';
  const seasons = JSON.parse(localStorage.getItem(key) || '[]');
  let season = seasons.find((s) => s.name === name);
  if (!season) {
    season = { name, matches: [] };
    seasons.push(season);
  }
  if (!season.matches.some((m) => m.id === snapshot.matchId)) {
    season.matches.push({
      id: snapshot.matchId,
      rivalries: snapshot.events
        .filter((e) => e.report && e.loser)
        .map((e) =>
          [e.winner, e.loser]
            .map((slot) => snapshot.tributes.find((t) => t.slot === slot)?.displayName)
            .sort()
            .join(' vs ')
        ),
      results: snapshot.tributes.map((t) => ({
        name: t.displayName,
        won: t.slot === snapshot.winnerSlot,
        upsets: snapshot.events.filter((e) => e.upset && (e.winners || [e.winner]).includes(t.slot))
          .length,
        eliminations: t.eliminations,
        stages: t.fallenAt ?? snapshot.round,
      })),
    });
    localStorage.setItem(key, JSON.stringify(seasons));
  }
  const pairs = new Map();
  for (const match of season.matches)
    for (const pair of match.rivalries || []) pairs.set(pair, (pairs.get(pair) || 0) + 1);
  const rivalry = [...pairs].sort((a, b) => b[1] - a[1])[0];
  const totals = new Map();
  for (const match of season.matches)
    for (const result of match.results) {
      const score = totals.get(result.name) || { wins: 0, kos: 0, stages: 0, upsets: 0 };
      score.wins += Number(result.won);
      score.kos += result.eliminations;
      score.upsets += result.upsets || 0;
      score.stages += result.stages;
      totals.set(result.name, score);
    }
  return [...totals]
    .sort((a, b) => b[1].wins - a[1].wins || b[1].kos - a[1].kos)
    .map(
      ([name, r]) =>
        name +
        ' · ' +
        r.wins +
        ' wins · ' +
        r.kos +
        ' KO · ' +
        r.stages +
        ' stages · ' +
        r.upsets +
        ' upsets'
    )
    .concat(
      rivalry?.[1] > 1
        ? ['Most frequent duel · ' + rivalry[0] + ' · ' + rivalry[1] + ' fights']
        : []
    );
}
