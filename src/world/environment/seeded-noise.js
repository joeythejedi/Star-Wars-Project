// The same sky and camera path must survive reloads, scrubbing and export.
export function noiseSeed(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
