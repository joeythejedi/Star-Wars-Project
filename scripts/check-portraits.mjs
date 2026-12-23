import { readFileSync, existsSync } from 'node:fs';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { portraitFor } from '../src/ui/portraits.js';
const seen = new Map(),
  issues = [];
for (const [id, hero] of Object.entries(heroes)) {
  const path = portraitFor(id) || hero.portrait;
  if (!path || !existsSync(path)) {
    issues.push({ id, path, reason: 'Missing file' });
    continue;
  }
  if (/artwork-needed|model-render|\/models\//i.test(path))
    issues.push({ id, path, reason: 'Review fallback image' });
  const contents = readFileSync(path).toString('base64');
  if (seen.has(contents)) issues.push({ id, path, reason: 'Same file as ' + seen.get(contents) });
  else seen.set(contents, id);
}
console.log(Object.keys(heroes).length + ' portraits checked. ' + issues.length + ' flags.');
if (issues.length) {
  console.table(issues);
  process.exitCode = 1;
}
