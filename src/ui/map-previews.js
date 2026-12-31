import { customArt } from './custom-art.js';
// World IDs can refer to both an enclosed arena and an open battlefield.
// Keep the game mode in the key even when the two share a planet name.
export function mapPreviewURL(kind, id) {
  if (customArt[kind + '_' + id]) return customArt[kind + '_' + id];
  return `assets/previews/maps/${kind}_${id}.webp`;
}

export function mapPreview(kind, id, label, fallback) {
  const image = document.createElement('img');
  image.className = 'map-overview';
  image.alt = label ? label + ' · map overview' : '';
  image.width = 640;
  image.height = 400;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener(
    'error',
    () => {
      image.remove();
      fallback?.();
    },
    { once: true }
  );
  image.src = mapPreviewURL(kind, id);
  return image;
}

export function mapFigure(parent, kind, id, label, fallback) {
  parent.classList.remove('layout-preview');
  const caption = document.createElement('figcaption');
  caption.textContent = label;
  const image = mapPreview(kind, id, label, () => {
    if (caption.parentNode === parent) fallback();
  });
  parent.replaceChildren(image, caption);
}
