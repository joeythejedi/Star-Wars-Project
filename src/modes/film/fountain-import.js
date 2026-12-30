import { Lexer } from '../../../vendor/fountain-js/lexer.js';

// Convert to the studio's editable speaker labels. Never render Fountain HTML.
function plain(text = '') {
  return text
    .replace(/\[\[[\s\S]*?\]\]/g, '')
    .replace(/(?<!\\)\*{1,3}/g, '')
    .replace(/\b_([^_\n]+)_\b/g, '$1')
    .replace(/\\([*_@!])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function importFountain(source) {
  if (source.length > 150000)
    throw new Error('Import one chapter at a time (up to 150,000 characters).');
  const [metadata, tokens] = Lexer.tokenize(source.trim());
  const title = plain(metadata.find((t) => t.type === 'title')?.text);
  const lines = [];
  let speaker,
    delivery,
    direction,
    transition = '';
  let speeches = 0,
    scenes = 0,
    actions = 0;
  for (const token of tokens) {
    const text = plain(token.text);
    if (!text) continue;
    switch (token.type) {
      case 'transition':
        transition = /dissolve/i.test(text) ? 'Dissolve' : /fade/i.test(text) ? 'Fade' : 'Cut';
        break;
      case 'scene_heading': {
        const heading = text.replace(/^(?:int\.?\/ext|i\.?\/e|int|ext|est)[. ]+\s*/i, '');
        lines.push('Scene: ' + heading + (transition ? ' [' + transition + ']' : ''));
        scenes++;
        transition = '';
        break;
      }
      case 'character':
        speaker = text.replace(/\s*\([^)]*\)/g, '').trim();
        delivery = [...text.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(' ');
        direction = '';
        break;
      case 'parenthetical':
        direction = text.replace(/[()]/g, '');
        break;
      case 'dialogue': {
        const hint = [delivery, direction].filter(Boolean).join(' ');
        lines.push(speaker + (hint ? ' (' + hint + ')' : '') + ': ' + text);
        direction = '';
        speeches++;
        break;
      }
      case 'action':
        lines.push(text);
        actions++;
        break;
    }
  }
  if (!speeches && !actions) throw new Error('Add action or dialogue to the script first.');
  return { title, story: lines.join('\n\n'), scenes, speeches };
}
