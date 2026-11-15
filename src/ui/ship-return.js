import { heroes } from '../characters/definitions/hero-catalog.js';
import { sideFor, switchFleetSide } from '../story/fleet-state.js';

// Keep the walked ship avatar separate from menu fighter selections and story progress.
export function shipReturnURL(destination, hero) {
  const [path, query = ''] = destination.split('?');
  const params = new URLSearchParams(query);
  if (Object.hasOwn(heroes, hero)) {
    params.set('shipHero', hero);
    params.set('side', sideFor(hero));
  }
  return `${path}?${params}`;
}
export function applyShipReturn(state, params) {
  const hero = params.get('shipHero');
  if (!Object.hasOwn(heroes, hero)) return false;
  const side = sideFor(hero);
  if (side !== state.side) switchFleetSide(state, side);
  state.hero = hero;
  state.shipHeroes[side] = hero;
  return true;
}
