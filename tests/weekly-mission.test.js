import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyMission, missionPace } from '../src/story/weekly-mission.js';
import { chapters, missionDeadline } from '../src/story/campaign.js';
test('weekly mission stays fixed until Monday UTC, then rotates', () => {
  const week = weeklyMission(chapters, Date.UTC(2026, 2, 2));
  assert.deepEqual(weeklyMission(chapters, Date.UTC(2026, 2, 8, 23, 59, 59)), week);
  const next = weeklyMission(chapters, Date.UTC(2026, 2, 9));
  assert.notEqual(next.chapter.id, week.chapter.id);
  assert.notEqual(next.difficulty, week.difficulty);
});
test('mission labels include difficulty scaling and ignore withdrawals and undated results', () => {
  const chapter = chapters[0];
  const seconds = missionDeadline(chapter, 'master');
  const label = missionPace(
    chapter,
    [
      { chapter: chapter.id, won: true },
      { chapter: chapter.id, won: false, at: 8000, startedAt: 1 },
      { chapter: chapter.id, won: true, at: 43000, startedAt: 3000 },
    ],
    'master'
  );
  assert.ok(label.includes(Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'));
  assert.ok(label.includes('Recent best 40 s'));
});
