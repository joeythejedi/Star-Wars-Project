import { readdirSync } from 'node:fs';
import { basename } from 'node:path';
const root = new URL('../src/', import.meta.url);
const files = new Map(
  readdirSync(root, { recursive: true })
    .filter((p) => p.endsWith('.js'))
    .map((p) => [basename(p), new URL(p, root)])
);
export function sourceFile(name) {
  return (
    files.get(name === 'frontlines-heroes.js' ? 'hero-catalog.js' : name) ||
    new URL('../' + name, import.meta.url)
  );
}
