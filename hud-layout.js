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

export function objectiveBearing(projected, viewport) {
  const offscreen =
    projected.behind ||
    projected.x < 12 ||
    projected.x > viewport.width - 12 ||
    projected.y < 140 ||
    projected.y > viewport.height - 200;
  if (!offscreen) return { ...projected, arrow: '', edge: false };
  let dx, dy;
  if (projected.behind) {
    dx = Math.sin(projected.bearing ?? Math.PI);
    dy = -Math.cos(projected.bearing ?? Math.PI);
  } else {
    dx = projected.x - viewport.width / 2;
    dy = projected.y - viewport.height / 2;
  }
  if (Math.hypot(dx, dy) < 0.001) dy = 1;
  const angle = Math.atan2(dx, -dy),
    arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
      (Math.round(angle / (Math.PI / 4)) + 8) % 8
    ];
  const halfWidth = viewport.width / 2 - 28,
    halfHeight = (viewport.height - 200 - 150) / 2;
  const factor = Math.min(
    halfWidth / Math.max(0.0001, Math.abs(dx)),
    Math.max(12, halfHeight) / Math.max(0.0001, Math.abs(dy))
  );
  return {
    x: viewport.width / 2 + dx * factor,
    y: (150 + viewport.height - 200) / 2 + dy * factor,
    arrow,
    edge: true,
    behind: projected.behind,
  };
}

export function subtitleLane(viewport, height, reserved = []) {
  const bottom = 18,
    top = viewport.height - bottom - height;
  const blockers = reserved
    .filter((r) => r.y + r.height > top && r.y < viewport.height - bottom)
    .sort((a, b) => a.x - b.x);
  const gaps = [];
  let left = 18;
  for (const r of blockers) {
    if (r.x - left >= 220) gaps.push({ left, right: r.x - 12 });
    left = Math.max(left, r.x + r.width + 12);
  }
  if (viewport.width - 18 - left >= 220) gaps.push({ left, right: viewport.width - 18 });
  const gap = gaps.sort(
    (a, b) =>
      Math.abs((a.left + a.right) / 2 - viewport.width / 2) -
      Math.abs((b.left + b.right) / 2 - viewport.width / 2)
  )[0] || { left: 18, right: viewport.width - 18 };
  const maxWidth = Math.max(160, Math.min(620, gap.right - gap.left));
  return {
    bottom,
    maxWidth,
    left: Math.max(gap.left + maxWidth / 2, Math.min(gap.right - maxWidth / 2, viewport.width / 2)),
  };
}
