import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/modes/film/screenplay.js';
import { recast } from '../src/modes/film/casting.js';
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
      ['Mera', 'No,'],
      ['Mera', 'over here.'],
    ]
  );
  assert.equal(film.shots.at(-1).actor, 'Renn');
  recast(film, film.cast[0], 'Mera');
  prepare(film);
  assert.ok(film.shots.every((s) => s.actor === 'Mera' && s.members.length === 1));
  assert.equal(compile(film.story, film.cast).cast.length, 1);
});
