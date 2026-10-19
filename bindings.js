export const bindingNames = {
  w: 'Move up',
  a: 'Move left',
  s: 'Move down',
  d: 'Move right',
  ' ': 'Primary attack',
  shift: 'Guard',
  q: 'Signature ability / flight roll',
  e: 'Special ability',
  f: 'Use / interact',
  r: 'Utility',
  g: 'Heavy attack',
  z: 'Crouch',
  m: 'Holomap',
  b: 'Combat style / afterburner',
  h: 'Countermeasures',
};
export const defaultBindings = Object.fromEntries(Object.keys(bindingNames).map((k) => [k, k]));
export const bindingOptions = [' ', 'shift', ...'abdefghijklmnoqrstuvwxyz'];
export function cleanBindings(value) {
  const result = { ...defaultBindings };
  if (!value || typeof value !== 'object') return result;
  const proposed = Object.keys(result).map((k) =>
    bindingOptions.includes(value[k]) ? value[k] : k
  );
  if (new Set(proposed).size !== proposed.length) return result;
  Object.keys(result).forEach((k, i) => (result[k] = proposed[i]));
  return result;
}
export function normalizeKey(key, bindings) {
  return (
    Object.entries(bindings || defaultBindings).find(
      ([canonical, actual]) => actual === key
    )?.[0] || key
  );
}
export const keyLabel = (k) => (k === ' ' ? 'SPACE' : k === 'shift' ? 'SHIFT' : k.toUpperCase());
