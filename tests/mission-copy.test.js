import test from 'node:test';
import assert from 'node:assert/strict';
import { missionBriefing, firstSentence } from '../src/ui/mission-briefing.js';
import { heroLoadout } from '../src/ui/heroes/hero-loadout.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
test('every hero has a concise loadout with primary, secondary, ability and movement', () => {
  for (const id of Object.keys(heroes)) {
    const lines = heroLoadout(id);
    assert.equal(lines.length, 4, id);
    assert(
      lines.every((s) => s.length < 210),
      id
    );
    assert(!lines.join(' ').includes('%'));
    assert(!/^E · .*: E:/.test(lines[2]), id + ' has only one ability key label');
  }
  assert(heroLoadout('crosshair')[1].includes('Magnified'));
  assert(heroLoadout('talzin')[1].includes('green lightning'));
  assert(heroLoadout('sidious')[1].includes('guard'));
});
test('short briefings retain specific objectives, real hazards and the correct ending', () => {
  const lines = missionBriefing({
    context: 'Rescue the scouts. Generic extra detail.',
    mission: { label: 'Disable the three transmitters' },
    elevated: true,
  });
  assert(lines.includes('Goal: Disable the three transmitters.'));
  assert(lines.includes('Watch the open edges.'));
  assert(!lines.join(' ').includes('Generic'));
  assert(missionBriefing({ duel: true }).every((l) => !l.includes('board')));
  assert(missionBriefing({ arena: true }).some((l) => l.includes('upgrade')));
  assert(firstSentence('A '.repeat(200)).length <= 160);
});
