// Older root links carry ship-return state or open a particular station.
// Preserve those URLs without putting an extra screen in a return journey.
const params = new URLSearchParams(location.search);
if (
  ['panel', 'side', 'return', 'shipHero', 'transfer', 'player', 'mode', 'fleet'].some((key) =>
    params.has(key)
  ) ||
  location.hash
) {
  location.replace('hub.html' + location.search + location.hash);
}
