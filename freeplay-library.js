export const missionFavouritesKey = 'outer-rim-freeplay-favourites-v1';

export function matchesMissionSearch(query, ...parts) {
  const normalise = (value) =>
    String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const text = normalise(parts.join(' '));
  return normalise(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

export function readMissionFavourites(storage, allowedIds) {
  try {
    const value = JSON.parse(storage.getItem(missionFavouritesKey) || 'null');
    return new Set(
      value?.version === 1 && Array.isArray(value.ids)
        ? value.ids.filter((id) => allowedIds.has(id))
        : []
    );
  } catch {
    return new Set();
  }
}

export function writeMissionFavourites(storage, ids) {
  storage.setItem(missionFavouritesKey, JSON.stringify({ version: 1, ids: [...ids].sort() }));
}
