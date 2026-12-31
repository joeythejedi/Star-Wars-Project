import { portraitFor, portraitAlt } from './portraits.js';
import { locationFor } from './location-art.js';
const safe = (s) =>
  String(s || '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export function missionArt(m) {
  const place = locationFor(m);
  return place
    ? { file: place.file, alt: place.name + ' landscape' }
    : { file: portraitFor(m.hero), alt: 'Protagonist portrait / ' + m.hero };
}
export function missionThumb(m, cls = 'mission-photo') {
  const art = missionArt(m);
  return `<img class="${cls}" src="${art.file}" alt="${safe(art.alt)}" loading="lazy" decoding="async">`;
}
export function heroThumb(id, cls = 'hero-inset') {
  return `<img class="${cls}" src="${portraitFor(id)}" alt="${safe(portraitAlt(id, id))}" loading="lazy" decoding="async">`;
}
const bosses = [
  { id: 'dooku', name: 'Count Dooku', file: portraitFor('dooku') },
  { id: 'grievous', name: 'General Grievous', file: 'assets/portraits/grievous.jpg' },
  { id: 'sidious', name: 'Darth Sidious', file: 'assets/portraits/sidious.jpg' },
  { id: 'maul', name: 'Maul', file: portraitFor('maul') },
];
export function opponentDossier(m) {
  const name = (m.enemy || '').toLowerCase(),
    boss = bosses.find(
      (b) => name.includes(b.id) || (b.id === 'sidious' && name.includes('palpatine'))
    );
  return boss
    ? `<aside class="opponent-dossier"><img src="${boss.file}" alt="${boss.name} portrait" loading="lazy"><div><small>OPPONENT REFERENCE</small><strong>${boss.name}</strong><span>Read the attack warnings. Exploit recovery openings.</span></div></aside>`
    : '';
}
export function bossGallery() {
  return `<section class="boss-gallery"><p class="eyebrow">NAMED OPPONENTS / VISUAL REFERENCES</p><div>${bosses.map((b) => `<figure><img src="${b.file}" alt="${b.name} portrait" loading="lazy"><figcaption>${b.name}</figcaption></figure>`).join('')}</div></section>`;
}
export function setDialogArt(dialog, m, cls = 'dialog-scene') {
  let image = dialog.querySelector(':scope > [data-scene-image]');
  if (!image) {
    image = document.createElement('img');
    image.dataset.sceneImage = '';
    dialog.prepend(image);
  }
  const art = missionArt(m);
  image.className = cls;
  image.src = art.file;
  image.alt = art.alt;
  image.decoding = 'async';
}
export function epiloguePortraits() {
  return `<div class="epilogue-portraits" aria-label="Characters in the final chronicle">${['anakin', 'obiwan', 'padme', 'maul', 'ahsoka', 'rex'].map((id) => heroThumb(id)).join('')}</div>`;
}
// Explicit click only. Browsing artwork changes no campaign state or timers.
export function installArtworkViewer() {
  const dialog = document.createElement('dialog');
  dialog.id = 'artwork-viewer';
  dialog.setAttribute('aria-labelledby', 'artwork-title');
  dialog.innerHTML =
    '<form method="dialog"><button class="close" aria-label="Close artwork">×</button></form><h2 id="artwork-title"></h2><div class="artwork-toolbar"><button type="button" id="artwork-zoom" aria-pressed="false">Zoom in</button><button type="button" id="artwork-original" aria-pressed="false" hidden>Show full source</button></div><div class="artwork-stage"><img alt=""></div><p id="artwork-description" role="status"></p><p>Artwork sources · <a id="artwork-sources" href="assets/locations/sources.json">Image sources</a></p>';
  document.body.append(dialog);
  const stage = dialog.querySelector('.artwork-stage'),
    image = stage.querySelector('img'),
    zoom = dialog.querySelector('#artwork-zoom'),
    original = dialog.querySelector('#artwork-original'),
    description = dialog.querySelector('#artwork-description');
  function reset() {
    stage.classList.remove('zoomed');
    stage.scrollTo(0, 0);
    zoom.setAttribute('aria-pressed', 'false');
    zoom.textContent = 'Zoom in';
    original.setAttribute('aria-pressed', 'false');
    original.textContent = 'Show full source';
    delete image.dataset.original;
  }
  zoom.onclick = () => {
    const active = stage.classList.toggle('zoomed');
    zoom.setAttribute('aria-pressed', String(active));
    zoom.textContent = active ? 'Fit image' : 'Zoom in';
  };
  original.onclick = () => {
    const active = original.getAttribute('aria-pressed') !== 'true';
    original.setAttribute('aria-pressed', String(active));
    original.textContent = active ? 'Show illustration' : 'Show full source';
    image.dataset.original = String(active);
  };
  image.addEventListener('load', () => {
    description.textContent = image.dataset.fallback
      ? 'Original project artwork shown because the downloaded image could not load.'
      : `${image.naturalWidth} × ${image.naturalHeight} source pixels · ` +
        (original.hidden
          ? 'Use Zoom in to inspect the image.'
          : 'Illustration from a community card. Show full source to view the complete card and credits.');
  });
  dialog.addEventListener('close', reset);
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-open-art]');
    if (!button) return;
    const thumbnail = button.querySelector('img');
    if (!thumbnail) return;
    reset();
    delete image.dataset.fallback;
    if (thumbnail.dataset.fallback) image.dataset.fallback = 'true';
    const src = thumbnail.getAttribute('src');
    dialog.querySelector('h2').textContent = button.dataset.openArt;
    description.textContent = 'Loading image…';
    original.hidden = !/portraits\/(plagueis|ventress)\.png$/.test(src);
    dialog.querySelector('#artwork-sources').href =
      button.classList.contains('portrait-art') || src.includes('portraits/')
        ? 'assets/portraits/sources.json'
        : 'assets/locations/sources.json';
    image.src = src;
    image.alt = thumbnail.alt;
    dialog.showModal();
  });
}
export function installImageFallbacks() {
  const heroes = new Set([
    'anakin',
    'obiwan',
    'padme',
    'maul',
    'dooku',
    'ahsoka',
    'rex',
    'ventress',
    'plagueis',
  ]);
  const scenes = { geonosis: 'desert', coruscant: 'city', naboo: 'jungle', kamino: 'hangar' };
  document.addEventListener(
    'load',
    (event) => {
      const image = event.target;
      if (
        image instanceof HTMLImageElement &&
        /(?:^|\/)assets\/(portraits|locations)\//.test(image.getAttribute('src') || '')
      )
        delete image.dataset.fallback;
    },
    true
  );
  document.addEventListener(
    'error',
    (event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || image.hasAttribute('srcset')) return;
      const match = (image.getAttribute('src') || '').match(
        /(?:^|\/)assets\/(portraits|locations)\/([a-z]+)\.(?:png|jpg|jpeg|webp)$/
      );
      if (!match) return;
      const [, kind, id] = match;
      image.dataset.fallback = 'true';
      image.src =
        kind === 'portraits' && heroes.has(id)
          ? `assets/${id}.svg`
          : `assets/scene-${scenes[id] || 'hangar'}.svg`;
      if (image.alt) image.alt += ' (original project artwork fallback)';
    },
    true
  );
}
