export function rectanglesOverlap(a, b, gap = 8) {
  return (
    a.x < b.x + b.width + gap &&
    a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap &&
    a.y + a.height + gap > b.y
  );
}
export function placeWorldLabel(point, size, viewport, reserved = [], occupied = []) {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const width = Math.min(size.width, viewport.width - 24),
    height = size.height;
  const desired = {
    x: clamp(point.x - width / 2, 12, viewport.width - width - 12),
    y: clamp(point.y - height, 140, viewport.height - height - 190),
    width,
    height,
  };
  const candidates = [];
  const xs = [
    desired.x,
    desired.x + width + 16,
    desired.x - width - 16,
    (viewport.width - width) / 2,
    12,
    viewport.width - width - 12,
  ];
  for (const x of xs)
    for (let y = 140; y <= viewport.height - height - 190; y += 24)
      candidates.push({ x: clamp(x, 12, viewport.width - width - 12), y, width, height });
  candidates.unshift(desired);
  return (
    candidates
      .filter((a) => ![...reserved, ...occupied].some((b) => rectanglesOverlap(a, b)))
      .sort(
        (a, b) =>
          Math.hypot(a.x - desired.x, a.y - desired.y) -
          Math.hypot(b.x - desired.x, b.y - desired.y)
      )[0] || null
  );
}
