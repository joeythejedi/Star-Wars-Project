// A small distance advantage should not switch the F target at a service boundary.
export function chooseShipService(services, previous, position) {
  const candidates = services.map((s) => ({
    ...s,
    distance: Math.hypot(s.x - position.x, s.z - position.z),
  }));
  const nearest =
    candidates
      .filter((s) => s.distance < (s.interactionRange || 4))
      .sort((a, b) => a.distance - b.distance)[0] || null;
  const current = candidates.find((s) => s.id === previous?.id);
  if (
    current &&
    current.distance < (current.interactionRange || 4) + 0.4 &&
    (!nearest || nearest.distance > current.distance - 0.65)
  )
    return current;
  return nearest;
}
export function shipDirectory(stations, position, query = '') {
  const text = query.trim().toLocaleLowerCase();
  return stations
    .filter((s) => (s.name + ' ' + (s.purpose || '')).toLocaleLowerCase().includes(text))
    .map((s) => ({ ...s, distance: Math.hypot(s.x - position.x, s.z - position.z) }))
    .sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name));
}
