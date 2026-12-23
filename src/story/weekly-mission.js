import { missionDeadline } from './campaign.js';
const weekMs = 7 * 24 * 60 * 60 * 1000;
export function weeklyMission(chapters, now = Date.now()) {
  const week = Math.floor((now - Date.UTC(2024, 0, 1)) / weekMs);
  const pool = chapters.filter((c) => c.deployment && c.storyMain);
  const chapter = pool[((week % pool.length) + pool.length) % pool.length];
  if (!chapter) return null;
  return { chapter, week, difficulty: week % 2 ? 'master' : 'standard' };
}
export function missionPace(chapter, history, difficulty) {
  const seconds = missionDeadline(chapter, difficulty);
  const records = history.filter((r) => r.chapter === chapter.id && r.won && r.at > r.startedAt);
  const best = Math.min(...records.map((r) => Math.ceil((r.at - r.startedAt) / 1000)));
  return [
    chapter.deployment?.boss ? 'Boss encounter' : null,
    seconds ? 'Mission clock ' + Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's' : null,
    chapter.difficulty ? 'Challenge ' + chapter.difficulty : null,
    Number.isFinite(best) ? 'Recent best ' + best + ' s' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
