import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = readdirSync(resolve(root, 'src'), { recursive: true }).filter((p) =>
  p.endsWith('.js')
);
const names = new Set();
const failures = [];
for (const file of files) {
  // Browser review instrumentation resolves modules by basename. Keep that unambiguous.
  const name = basename(file);
  if (names.has(name)) failures.push(`Duplicate source basename: ${name}`);
  names.add(name);
  const absolute = resolve(root, 'src', file);
  const source = readFileSync(absolute, 'utf8');
  const imports = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"](\.[^'"]+)['"]/g;
  for (const match of source.matchAll(imports)) {
    const target = resolve(dirname(absolute), match[1].split(/[?#]/)[0]);
    if (!existsSync(target)) failures.push(`${file}: missing ${match[1]}`);
  }
}
for (const page of readdirSync(root).filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(resolve(root, page), 'utf8');
  for (const match of html.matchAll(/<script\b[^>]*\bsrc=['"]([^'"]+)['"]/g)) {
    if (/^(https?:)?\/\//.test(match[1])) continue;
    const local = match[1].replace(/^\//, '').split(/[?#]/)[0];
    if (!existsSync(resolve(root, local))) failures.push(`${page}: missing script ${match[1]}`);
  }
}
const locations = JSON.parse(readFileSync(resolve(root, 'docs/module-locations.json'), 'utf8'));
for (const [oldName, location] of Object.entries(locations)) {
  if (!existsSync(resolve(root, location))) failures.push(`${oldName}: missing ${location}`);
}
if (failures.length) throw Error(failures.join('\n'));
console.log(
  `Checked imports, unique basenames and historical locations for ${files.length} source modules.`
);
