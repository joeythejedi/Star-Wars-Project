import uFuzzy from '../../vendor/ufuzzy/ufuzzy.js';
import { heroAliases } from './hero-aliases.js';

const fuzzy = new uFuzzy({ intraMode: 1 });
const normalize = (value) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const compact = (value) => value.replaceAll(' ', '');

// Search only within eligible options. Never use spelling guesses for casting, saves or IDs.
export function searchRoster(rows, query, describe = (h) => h.name + ' ' + heroAliases(h.id)) {
  const term = normalize(query);
  if (!term) return rows;
  const key = compact(term);
  const labels = rows.map((row) => normalize(describe(row)));
  const exact = rows.filter((_, i) => compact(labels[i]).includes(key));
  if (exact.length || key.length < 4 || term.length > 48) return exact;
  return (fuzzy.filter(labels, term) || []).map((i) => rows[i]);
}
