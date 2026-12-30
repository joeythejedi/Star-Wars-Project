import test from 'node:test';
import assert from 'node:assert/strict';
import { importFountain } from '../src/modes/film/fountain-import.js';
import { compile } from '../src/modes/film/screenplay.js';
import { searchRoster } from '../src/ui/roster-search.js';

test('Fountain imports speaker directions and transitions without narrating notes', () => {
  const draft = importFountain(`Title: Escape

INT. PALACE - DAY #1#

Mira nodded.

@Mira
(quietly)
Wait **here**.

[[This is a note from Nina.]]

Mira ran across the courtyard.

DISSOLVE TO:

EXT. FOREST - NIGHT

ORIN (V.O.)
I can hear them.`);
  const film = compile(draft.story);
  assert.equal(draft.title, 'Escape');
  assert.deepEqual(
    film.cast.map((c) => c.name),
    ['Mira', 'Orin']
  );
  assert.equal(film.shots.length, 4);
  assert.equal(film.shots[1].text, 'Wait here.');
  assert.equal(film.shots[1].mood, 'Quiet');
  assert.equal(film.shots[1].camera, 'Push in');
  assert.equal(film.shots[2].camera, 'Handheld');
  assert.equal(film.shots[3].offscreen, true);
  assert.equal(film.scenes[1].transition, 'Dissolve');
  assert.equal(film.scenes[1].place, 'Forest');
});
test('Typos are a fallback only within the available selection', () => {
  const pilot = { id: 'pilot', name: 'Mira Sunwing' };
  const other = { id: 'scout', name: 'Orin Sunwig' };
  assert.deepEqual(searchRoster([pilot, other], 'sunwig'), [other]);
  assert.deepEqual(searchRoster([pilot], 'sunwig'), [pilot]);
  assert.deepEqual(searchRoster([pilot], 'Orin'), []);
});
