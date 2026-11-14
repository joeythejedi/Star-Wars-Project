export function holdPrompt(label, elapsed, duration, detail = '') {
  const progress = Math.max(0, Math.min(duration, elapsed));
  return `Hold F · ${label} · ${Math.max(0, duration - progress).toFixed(1)}s · ${Math.floor((progress / duration) * 100)}%${detail ? ` · ${detail}` : ''}`;
}
