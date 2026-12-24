import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/modes/film/screenplay.js';
import { recast } from '../src/modes/film/casting.js';
import { visibleCaption } from '../src/modes/film/pacing.js';
import { prepare } from '../src/modes/film/playback.js';

test('Prose joins titled and short forms without casting sentence starters or spoken words', () => {
  const film = compile(
    'So it began. Was it over? Even now Varo waited. Dying Varo heard the wind. Darth Varo, a Bith, nodded. “Has Orlo arrived?” asked Varo.'
  );
  assert.deepEqual(
    film.cast.map((c) => [c.name, c.species]),
    [['Darth Varo', 'Bith']]
  );
  assert.equal(film.shots.at(-1).actor, 'Darth Varo');
  assert.equal(film.shots.at(-1).text, 'Has Orlo arrived?');
  assert.equal(compile('So it began. Was it over? Even the wind stopped.').cast.length, 0);
});
test('Speech keeps its speaker across line breaks, tags and cast corrections', () => {
  const film = compile(
    'Renn, a Bith, entered. Mera, a Muun, turned. "In the\ncave?" asked Renn. “No,” Mera said, “over here.” The Bith nodded.'
  );
  prepare(film);
  assert.deepEqual(
    film.shots.filter((s) => s.dialogue).map((s) => [s.actor, s.text]),
    [
      ['Renn', 'In the cave?'],
      ['Mera', 'No, over here.'],
    ]
  );
  assert.equal(film.shots.at(-1).actor, 'Renn');
  recast(film, film.cast[0], 'Mera');
  prepare(film);
  assert.ok(film.shots.every((s) => s.actor === 'Mera' && s.members.length === 1));
  assert.equal(compile(film.story, film.cast).cast.length, 1);
});

test('Long sentences keep one camera setup while captions advance', () => {
  const sentence =
    'We need Dr. Renn to open the gates and get everyone across the bridge before the last transport leaves, because the storm will cover the valley and the pilots will have no way to find us.';
  const film = compile('Mera: ' + sentence.replace('across the', 'across\nthe') + ' Ready?');
  prepare(film);
  assert.deepEqual(
    film.shots.map((shot) => shot.text),
    [sentence, 'Ready?']
  );
  const [shot] = film.shots;
  assert.ok(shot.cues.length > 1);
  assert.equal(shot.cues.map((c) => c.text).join(' '), sentence);
  assert.equal(visibleCaption(shot, 0), '“' + shot.cues[0].text);
  assert.equal(visibleCaption(shot, 1), shot.cues.at(-1).text + '”');
});
test('Rebuilding respects cast removals without losing the spoken text', () => {
  const film = compile('Mera: Wait.\nRenn: No. Go!', [], ['Renn']);
  assert.deepEqual(
    film.cast.map((c) => c.name),
    ['Mera']
  );
  assert.deepEqual(
    film.shots.map((s) => [s.dialogue, s.text]),
    [
      [true, 'Wait.'],
      [false, 'No.'],
      [false, 'Go!'],
    ]
  );
});
