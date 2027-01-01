// Distances are measured from the existing collision pivot. Aim, scopes and
// duel lock keep their calibrated framing regardless of the chase view.
const views = [
  { name: 'Classic', rifle: 5.25, melee: 6.4, height: 1, offset: 0.96, meleeOffset: 0.4, fov: 62 },
  {
    name: 'Close',
    rifle: 3.42,
    melee: 4.34,
    height: 0.53,
    offset: 0.89,
    meleeOffset: 0.84,
    fov: 56,
  },
  {
    name: 'Raised',
    rifle: 4.65,
    melee: 5.45,
    height: 1.58,
    offset: 1.08,
    meleeOffset: 0.87,
    fov: 67,
  },
  {
    name: 'Wide',
    rifle: 7.35,
    melee: 8.25,
    height: 1.42,
    offset: 0.54,
    meleeOffset: 0.33,
    fov: 71,
  },
];
const storageKey = 'ground-camera-view';
export function createGroundCamera() {
  let index = 0;
  try {
    const name = localStorage.getItem(storageKey);
    index = Math.max(
      0,
      views.findIndex((v) => v.name === name)
    );
  } catch {
    /* Session-only controls work without storage. */
  }
  return {
    cycle() {
      index = (index + 1) % views.length;
      const name = views[index].name;
      try {
        localStorage.setItem(storageKey, name);
      } catch {
        /* Keep the in-memory choice. */
      }
      return name;
    },
    current(fixedView) {
      return views[fixedView ? 0 : index];
    },
  };
}
