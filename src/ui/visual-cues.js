export function readinessCue(ready) {
  return ready
    ? { symbol: '◆', label: 'READY', shape: 'diamond' }
    : { symbol: '×', label: 'LOCKED', shape: 'cross' };
}
export function attackCue(counter = '', active = false) {
  return {
    symbol: /jump|crest/i.test(counter) ? '↑' : /parry|guard|block/i.test(counter) ? '◈' : '↔',
    phase: active ? 'IMPACT' : 'WARNING',
    border: active ? 'solid' : 'dashed',
  };
}
