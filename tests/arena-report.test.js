import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaReport, arenaReportRows } from '../src/modes/arena/arena-report.js';

test('Arena report counts actual HP damage and separates enemy classes', () => {
  const report = createArenaReport();
  report.hit({ hp: 50 }, 1000);
  report.hit({ hp: 80, duelHero: 'maul' }, 20);
  report.hit({ hp: 60, duelHero: 'maul' }, 60);
  report.hit({ hp: 100, arenaGiant: {} }, 1000);
  report.hit({ hp: 0, arenaGiant: {} }, 1000);
  report.hit({ hp: 20 }, 0);
  const snapshot = report.snapshot({ wave: 8, cleared: 7, stacks: { damage: 2, health: 0 } });
  assert.equal(snapshot.damage, 230);
  assert.deepEqual(snapshot.defeated, { troops: 1, rivals: 1, giants: 1 });
  assert.deepEqual(snapshot.build, ['Focused fire ×2']);
  assert.deepEqual(arenaReportRows(snapshot).slice(0, 2), [['Waves cleared', 7], ['Final wave reached', 8]]);
  snapshot.defeated.troops = 99;
  assert.equal(report.snapshot({ wave: 1, cleared: 0, stacks: {} }).defeated.troops, 1);
  assert.equal(createArenaReport().snapshot({ wave: 1, cleared: 0, stacks: {} }).damage, 0);
});
