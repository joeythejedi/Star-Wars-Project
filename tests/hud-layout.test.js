import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rectanglesOverlap,
  placeWorldLabel,
  objectiveBearing,
  subtitleLane,
} from '../src/ui/hud-layout.js';
test('world labels avoid instructions, warnings and one another at laptop sizes', () => {
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
  ]) {
    const reserved = [
      { x: 18, y: 128, width: 290, height: 210 },
      { x: 20, y: 350, width: 270, height: 90 },
    ];
    const occupied = [];
    for (const point of [
      { x: 150, y: 220 },
      { x: 150, y: 220 },
      { x: width / 2, y: 300 },
      { x: width - 10, y: 180 },
    ]) {
      const p = placeWorldLabel(
        point,
        { width: 220, height: 40 },
        { width, height },
        reserved,
        occupied
      );
      assert(p);
      assert(p.x >= 12 && p.x + p.width <= width - 12);
      assert([...reserved, ...occupied].every((r) => !rectanglesOverlap(p, r)));
      occupied.push(p);
    }
  }
});

test('behind and offscreen objectives use an edge bearing instead of a label over the monster', () => {
  const viewport = { width: 1366, height: 768 };
  const behind = objectiveBearing({ x: 683, y: 300, behind: true, bearing: Math.PI }, viewport);
  assert.equal(behind.arrow, '↓');
  assert(behind.y > 550);
  const right = objectiveBearing({ x: 1600, y: 350, behind: false }, viewport);
  assert.equal(right.arrow, '→');
  assert(right.x > 1300);
  const normal = objectiveBearing({ x: 600, y: 300, behind: false }, viewport);
  assert.equal(normal.edge, false);
});

test('subtitle lanes stay low and avoid overlapping telemetry/ammo at laptop widths', () => {
  for (const width of [1280, 1366, 1440]) {
    const reserved = [
      { x: 32, y: 500, width: 270, height: 220 },
      { x: width - 500, y: 620, width: 260, height: 90 },
    ];
    const lane = subtitleLane({ width, height: 768 }, 80, reserved);
    const rect = {
      x: lane.left - lane.maxWidth / 2,
      y: 768 - lane.bottom - 80,
      width: lane.maxWidth,
      height: 80,
    };
    assert(rect.y > 650);
    assert(reserved.every((r) => !rectanglesOverlap(rect, r, 0)));
  }
});
