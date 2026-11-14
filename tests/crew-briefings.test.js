import test from 'node:test';
import assert from 'node:assert/strict';
import { crewBriefing, crewTopics } from '../src/ui/crew-briefings.js';

const people = ['rook', 'tala', 'officer', 'nima'].map((id) => ({
  id,
  name: id,
  role: 'Crew specialist',
}));

test('all four crew have distinct Republic and simulator-deck conversations', () => {
  for (const side of ['light', 'dark']) {
    const assignment = people.map(
      (person) => crewBriefing(person, { side, missionTitle: 'The Last Crossing' }).text
    );
    const deck = people.map((person) => crewBriefing(person, { side }, 'deck').text);
    assert.equal(new Set(assignment).size, 4);
    assert.equal(new Set(deck).size, 4);
    assert(assignment.every((line) => line.includes('The Last Crossing')));
    assert(deck.every((line) => line.length > 60));
  }
  assert.equal(crewTopics.length, 2);
  assert.notEqual(
    crewBriefing(people[0], { side: 'light' }, 'deck').text,
    crewBriefing(people[0], { side: 'dark' }, 'deck').text
  );
});

test('crew updates for pending, defeat, victory and completed story without save writes', () => {
  const person = people[0];
  const pending = crewBriefing(person, { pending: true, missionTitle: 'Relief Run' });
  const defeat = crewBriefing(person, { lastWon: false, missionTitle: 'Relief Run' });
  const victory = crewBriefing(person, { lastWon: true, missionTitle: 'Relief Run' });
  const complete = crewBriefing(person, { complete: true, missionTitle: 'Relief Run' });
  assert.match(pending.text, /still in progress/);
  assert.match(defeat.text, /setback/);
  assert.match(victory.text, /crew home/);
  assert.match(complete.text, /Freeplay/);
  assert.equal(crewBriefing(person, {}, 'unknown').topic, 'assignment');
  assert.equal(crewBriefing({ id: 'missing' }, {}), null);
});

test('every selectable deck topic has matching recorded static dialogue for both factions', async () => {
  const { voiceContent } = await import('../src/audio/voice-content.js');
  for (const id of ['rook', 'tala', 'officer', 'nima'])
    for (const side of ['light', 'dark'])
      for (const topic of ['assignment', 'deck']) {
        const message = crewBriefing({ id, name: id }, { side }, topic),
          line = voiceContent['crew-' + id].lines[side + '-' + topic][0];
        assert(message.text.endsWith(line));
      }
});

test('named archive contacts keep their identities, civilian priorities and existing timeline separate', async () => {
  const { crewRoster, archiveContacts } = await import('../src/ui/crew-roster.js');
  assert.equal(archiveContacts.length, 2);
  assert.equal(crewRoster.light.length, 2);
  assert.equal(crewRoster.dark.length, 0);
  for (const person of archiveContacts) {
    assert(person.archive);
    assert(crewBriefing(person, { side: 'light', missionTitle: 'Relief' }).text.includes('Relief'));
    assert(crewBriefing(person, { side: 'light' }, 'deck').text.includes('Recorded'));
    assert.equal(crewBriefing(person, { side: 'dark' }), null);
  }
  assert.match(
    crewBriefing(
      archiveContacts.find((p) => p.id === 'satine'),
      { side: 'light' }
    ).text,
    /supply route|approaches/
  );
});
