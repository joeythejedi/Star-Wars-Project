// Local images and exact location matches prevent unrelated planets appearing.
export const locations = [
  {
    id: 'geonosis',
    name: 'Geonosis',
    file: 'assets/locations/geonosis.jpeg',
    tint: '#d8a46a',
    description: 'Sunlit spires above the opening battlefield of the Clone Wars.',
  },
  {
    id: 'coruscant',
    name: 'Coruscant',
    file: 'assets/locations/coruscant.jpeg',
    tint: '#9cbfdb',
    description: 'The city-world at the heart of the Republic.',
  },
  {
    id: 'naboo',
    name: 'Naboo',
    file: 'assets/locations/naboo.png',
    tint: '#a7c8ab',
    description: 'Lake country and civilian relief routes.',
  },
  {
    id: 'kamino',
    name: 'Kamino',
    file: 'assets/locations/kamino.png',
    tint: '#9bc9d8',
    description: 'Ocean platforms and the birthplace of the clone army.',
  },
  {
    id: 'mustafar',
    name: 'Mustafar',
    file: 'assets/locations/mustafar.png',
    tint: '#d46d36',
    description: 'Original in-game view of the suspended lava refinery and its service gantries.',
  },
];
// Use the same place names for story chapters, setup cards and training maps.
const placeNames = {
  coruscant: /\b(coruscant|senate|jedi-temple|exp-temple-cloister|exp-council-arboretum)\b/,
  geonosis: /\b(geonosis|geonosian|petranaki)\b/,
  naboo: /\b(naboo|theed|otoh[- ]gunga|gunga-bubble|varykino)\b/,
  mustafar: /\b(mustafar|vader-fortress)\b/,
  kamino: /\b(kamino|tipoca)\b/,
};
export function locationFor(m) {
  const name = (m.location || '').toLowerCase();
  return locations.find((place) => placeNames[place.id].test(name)) ?? null;
}
const loaded = new Map();
export function drawLocationBackdrop(c, m) {
  // Showcases have their own gap/fire-lane floor. Never paint over those cues.
  if (m.setpiece) return;
  const place = locationFor(m);
  if (!place) return;
  let entry = loaded.get(place.id);
  if (!entry) {
    const image = new Image();
    entry = { image, ready: false };
    loaded.set(place.id, entry);
    image.onload = () => {
      entry.ready = true;
    };
    image.src = place.file;
  }
  if (!entry.ready) return;
  const image = entry.image,
    scale = Math.max(900 / image.naturalWidth, 560 / image.naturalHeight),
    w = image.naturalWidth * scale,
    h = image.naturalHeight * scale;
  c.save();
  c.globalAlpha = 0.38;
  c.drawImage(image, (900 - w) / 2, (560 - h) / 2, w, h);
  c.globalAlpha = 1;
  const wash = c.createLinearGradient(0, 0, 0, 560);
  wash.addColorStop(0, '#07121b20');
  wash.addColorStop(0.45, '#07121b55');
  wash.addColorStop(1, '#07121ba0');
  c.fillStyle = wash;
  c.fillRect(0, 0, 900, 560);
  c.restore();
}
export function locationGallery() {
  return `<section class="location-gallery"><p class="eyebrow">WORLDS OF THE CLONE WARS</p><h2>Across the Republic.</h2><div>${locations.map((l) => `<figure><button type="button" data-open-art="${l.name}" aria-label="View ${l.name} image"><img src="${l.file}" alt="${l.name} landscape" loading="lazy" decoding="async"></button><figcaption><strong>${l.name}</strong><span>${l.description}</span></figcaption></figure>`).join('')}</div></section>`;
}
