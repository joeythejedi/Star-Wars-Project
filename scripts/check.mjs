import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = [
  'server.js',
  ...readdirSync(new URL('../src/', import.meta.url), { recursive: true })
    .filter((name) => name.endsWith('.js'))
    .map((name) => 'src/' + name),
];
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log(`Syntax checked ${files.length} modules.`);
await import('./check-module-links.mjs');
