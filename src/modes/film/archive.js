import { uid } from './editing.js';
import { locations, actions, cameras, moods } from './screenplay.js';
// A small manifest followed by the original files, avoiding base64 expansion.
export function bundle(film) {
  const parts = [];
  const manifest = JSON.stringify({ format: 'film-1', film }, (key, value) => {
    if (key === 'file' && value instanceof Blob) {
      parts.push(value);
      return { name: value.name, size: value.size, type: value.type };
    }
    if (key === 'door' && typeof value === 'object') return;
    if (
      ['members', 'dressing', 'held', 'cues', 'fx', 'stage', 'blocking', 'voiceLevels'].includes(
        key
      )
    )
      return;
    return value;
  });
  const data = new TextEncoder().encode(manifest);
  const size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, data.length);
  return new Blob([size, data, ...parts], { type: 'application/octet-stream' });
}
export async function unpack(file) {
  const bytes = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0);
  if (bytes > 50000000 || bytes + 4 > file.size) throw new Error('Invalid manifest');
  const { format, film } = JSON.parse(await file.slice(4, bytes + 4).text(), (key, value) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('Invalid key');
    return value;
  });
  if (
    format !== 'film-1' ||
    typeof film.story !== 'string' ||
    typeof film.title !== 'string' ||
    !Array.isArray(film.cast) ||
    !Array.isArray(film.scenes) ||
    !Array.isArray(film.shots) ||
    !film.shots.length ||
    film.cast.some((c) => typeof c.name !== 'string') ||
    film.scenes.some((s) => !locations.includes(s.place) || typeof s.label !== 'string')
  )
    throw new Error('Invalid project');
  let offset = 4 + bytes;
  for (const s of film.shots) {
    if (
      !Number.isInteger(s.scene) ||
      !film.scenes[s.scene] ||
      typeof s.text !== 'string' ||
      !actions.includes(s.action) ||
      !cameras.includes(s.camera) ||
      !moods.includes(s.mood)
    )
      throw new Error('Invalid shot');
    if (!s.take) continue;
    const { size, name, type } = s.take.file;
    if (
      !Number.isSafeInteger(size) ||
      size <= 0 ||
      size + offset > file.size ||
      !(s.take.seconds > 0 && s.take.seconds < 86400)
    )
      throw new Error('Missing voice file');
    s.take.file = new File([file.slice(offset, offset + size)], name, { type });
    offset += size;
  }
  if (offset !== file.size) throw new Error('Invalid file size');
  for (const c of [...film.cast, film.narrator]) if (c) c.voice = '';
  film.id = uid();
  return film;
}
