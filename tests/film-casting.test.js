import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/modes/film/screenplay.js';
import { recast } from '../src/modes/film/casting.js';
import { visibleCaption } from '../src/modes/film/pacing.js';
import { prepare, voices } from '../src/modes/film/playback.js';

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

test('Regeneration preserves grouped edits and takes while replacing changed lines', async () => {
  const { markSources, splitShot, joinShot, preserveCuts } = await import(
    '../src/modes/film/editing.js'
  );
  const film = compile('Mira: I can see the gate. It is closed. Wait.\nOrin: Yes.');
  markSources(film);
  splitShot(film, 0, 6);
  joinShot(film, 2);
  film.shots[1].camera = 'Tracking';
  film.shots[2].take = { seconds: 1 };
  const draft = compile(film.story.replace('Yes.', 'Ready.'), film.cast);
  const result = preserveCuts(film, draft);
  assert.deepEqual(result.changed, ['Ready.']);
  assert.equal(result.takes, 1);
  assert.equal(draft.shots[1].camera, 'Tracking');
  assert.equal(draft.shots[2].text, 'It is closed. Wait.');
});
test('Blocking follows exits and an off-screen speaker stays out of the frame', () => {
  const film = compile(
    'INT. Cave — Night\nMira entered the cave. Orin nodded. Mira left the cave. Orin remembered the palace.\nOrin: Wait!'
  );
  film.shots.at(-1).frame = [];
  prepare(film);
  assert.equal(film.scenes.length, 1);
  assert.deepEqual(film.shots.at(-2).members, ['Orin']);
  assert.deepEqual(film.shots.at(-1).members, []);
  assert.equal(film.shots.at(-1).actor, 'Orin');
});

test('A resting actor keeps the pose through dialogue and stands up on cue', () => {
  const film = compile(
    'Mira lay down. Orin crouched beside Mira.\nMira: Wait.\nMira sat up and shook her head. She rose to her feet.'
  );
  prepare(film);
  const [rest, other, dialogue, sit, rise] = film.shots;
  assert.equal(rest.action, 'Lie down');
  assert.equal(other.blocking.Mira[0].to.stance, 'Lie down');
  assert.equal(dialogue.blocking.Mira[0].from.stance, 'Lie down');
  assert.equal(sit.blocking.Mira[1].to.stance, 'Sit');
  assert.equal(rise.blocking.Mira[0].to.stance, 'Stand');
  assert.equal(rise.blocking.Orin[0].to.stance, 'Crouch');
});
test('Rooms change within one ship without changing the light or following a spoken reference', () => {
  const film = compile(
    'INT. Starship — Infirmary — Night\nMira stood up. She walked into the corridor.\nMira: Meet me on the bridge.\nShe entered the reactor room.'
  );
  assert.deepEqual(
    film.scenes.map((s) => s.layout),
    ['Infirmary', 'Passage', 'Reactor']
  );
  assert.ok(film.scenes.every((s) => s.place === 'Starship' && s.light === 'Night'));
});

test('A single sentence can stage different actors without losing the pose on the next line', () => {
  const film = compile('Mira knelt while Orin folded his arms. “Mira, are you there?” “Yes.”');
  prepare(film);
  const [action, question, reply] = film.shots;
  assert.deepEqual(
    action.blocking.Mira.map((r) => r.action),
    ['Kneel', 'Hold pose']
  );
  assert.deepEqual(
    action.blocking.Orin.map((r) => r.action),
    ['Hold pose', 'Fold arms']
  );
  assert.equal(question.blocking.Mira[0].from.stance, 'Kneel');
  assert.equal(question.actor, 'Orin');
  assert.equal(question.listener, 'Mira');
  assert.equal(reply.actor, 'Mira');
  assert.equal(reply.inferred, true);
  recast(
    film,
    film.cast.find((c) => c.name === 'Orin'),
    'Renn'
  );
  prepare(film);
  assert.equal(action.blocking.Renn[1].action, 'Fold arms');
  assert.deepEqual(compile('Mira and Orin nodded.').shots[0].beatActors, ['Mira', 'Orin']);
});

test('Pronoun tags follow the conversation and hypothetical action stays off screen', () => {
  const film = compile(
    'INT. Temple\nMira glanced at Orin. “Wait,” she told him. “Why?” he asked. He did not shoot Mira. She almost fell. Orin never entered the forest.'
  );
  assert.deepEqual(
    film.shots.filter((s) => s.dialogue).map((s) => s.actor),
    ['Mira', 'Orin']
  );
  assert.deepEqual(
    film.shots.slice(-3).map((s) => s.action),
    ['Hold pose', 'Hold pose', 'Hold pose']
  );
  assert.equal(film.scenes.length, 1);
});

test('Screenplay blocks keep wrapped speech, performance notes and off-screen voices separate', () => {
  const film = compile(
    'INT. STARSHIP — NIGHT\nMIRA\n(whispering)\nWhere are you?\nCan you hear me?\n\nORIN (V.O.)\nYes.\n\nOrin entered.'
  );
  prepare(film);
  assert.deepEqual(
    film.shots.map((s) => s.actor),
    ['Mira', 'Mira', 'Orin', 'Orin']
  );
  assert.equal(film.shots[1].mood, 'Quiet');
  assert.equal(film.shots[2].text, 'Yes.');
  assert.deepEqual(film.shots[2].members, ['Mira']);
  assert.ok(film.shots[3].members.includes('Orin'));
});

test('Weather, set cues and object transfers start on their line and survive a seek', () => {
  const film = compile(
    'EXT. Forest — Day\nMira picked up a crystal. She handed it to Orin. Orin placed it on the table. Rain began. An alarm sounded.\nMira: What if the lights went out?\nA hologram appeared. The lights went out. Power returned. The rain stopped.'
  );
  prepare(film);
  const shots = film.shots;
  assert.deepEqual(shots[1].stage, { kind: 'Crystal', from: 'Mira', holder: 'Orin' });
  assert.equal(shots[2].stage.holder, '@table');
  assert.equal(shots[0].skyCue, undefined);
  assert.equal(shots[3].skyCue, 'Rain');
  assert.equal(shots[5].fx.light, 'Alarm');
  assert.equal(shots[6].fx.projected, true);
  assert.equal(shots[7].fx.projected, false);
  assert.equal(shots[7].fx.light, 'Blackout');
  assert.equal(shots[8].fx.light, 'Normal');
  assert.equal(shots[9].skyCue, undefined);
  shots[1].holder = 'Mira';
  shots[4].effect = 'Normal';
  prepare(film);
  assert.equal(shots[1].stage.holder, 'Mira');
  assert.equal(shots[5].fx.light, 'Normal');
});

test('English single quotes preserve apostrophes and the dialogue speaker', () => {
  const film = compile(
    "Mira waited. Orin entered. ‘Don’t touch Mira’s ship,’ he whispered. 'I won't,' Mira said."
  );
  assert.deepEqual(
    film.shots.filter((s) => s.dialogue).map((s) => [s.actor, s.text]),
    [
      ['Orin', 'Don’t touch Mira’s ship,'],
      ['Mira', "I won't,"],
    ]
  );
});

test('Only English voices are offered, with network voices opt-in', () => {
  const previous = globalThis.window;
  const local = { name: 'Local', lang: 'en_GB', localService: true };
  const online = { name: 'Online', lang: 'en-US', localService: false };
  const other = { name: 'Other', lang: 'fr-FR', localService: true, default: true };
  const installed = [other, local, online];
  try {
    globalThis.window = { speechSynthesis: { getVoices: () => installed } };
    assert.deepEqual(voices(), [local]);
    assert.deepEqual(voices(true), [local, online]);
    installed.splice(1);
    assert.deepEqual(voices(true), []);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('An entrance, a shared movement and a departure survive cuts and seeking', () => {
  const film = compile(
    'INT. Starship — Corridor\nMira waited. Orin entered. Orin walked up to Mira. They both knelt. They rose. Orin left. The door closed. Orin came back.'
  );
  prepare(film);
  const [wait, entry, approach, kneel, rise, exit, door, back] = film.shots;
  assert.deepEqual(wait.members, ['Mira']);
  assert.ok(entry.blocking.Orin[0].from.z < -3);
  const target = approach.blocking.Mira[0].to;
  const distance = (p) => Math.hypot(p.x - target.x, p.z - target.z);
  const walk = approach.blocking.Orin[0];
  assert.ok(distance(walk.to) < distance(walk.from));
  for (const actor of ['Mira', 'Orin']) {
    assert.equal(kneel.blocking[actor][0].to.stance, 'Kneel');
    assert.equal(rise.blocking[actor][0].to.stance, 'Stand');
  }
  assert.ok(exit.blocking.Orin[0].to.z < -3);
  assert.deepEqual(door.members, ['Mira']);
  assert.deepEqual(back.blocking.Orin[0].from, entry.blocking.Orin[0].from);
  const pair = compile(
    'Mira and Orin entered the corridor. They ran. They both fled. The lights went out.'
  );
  prepare(pair);
  assert.deepEqual(pair.shots.at(-1).members, []);
  assert.notEqual(compile('Mira turned left.').shots[0].action, 'Exit');
});

test('All playable names resolve to distinct game models, including similar names', async () => {
  const { gameCast } = await import('../src/modes/film/game-cast.js');
  const { heroes } = await import('../src/characters/definitions/hero-catalog.js');
  const film = compile(gameCast.map((c) => c.name + ' nodded.').join(' '));
  assert.deepEqual(film.cast.map((c) => c.gameModel).sort(), Object.keys(heroes).sort());
  const aliases = compile(
    'General Grevious marched. Grievous looked up. Master Kenobi watched. Obi-Wan Kenobi turned to Rex. Captain Rex nodded.'
  );
  assert.deepEqual(
    aliases.cast.map((c) => c.gameModel),
    ['grievous', 'obiwan', 'rex']
  );
  assert.equal(aliases.shots[0].actor, aliases.shots[1].actor);
  assert.equal(aliases.shots[0].text, 'General Grevious marched.');
});

test('Book headings, repeated scenery and ranks do not invent extra performers', () => {
  const film = compile(
    'THE LAST RELAY\nThunder rolled. Thunder rolled. Tomorrow would be different. Destiny had other plans. Renn, a pilot, waited. The pilot heard a sound. A cold wind rose. A shadow moved across the floor. Orin stood up.'
  );
  prepare(film);
  assert.deepEqual(
    film.cast.map((c) => c.name),
    ['Renn', 'Orin']
  );
  assert.deepEqual(film.shots[0].members, []);
  assert.equal(film.shots[5].actor, 'Renn');
  assert.equal(film.shots[5].action, 'Listen');
  assert.ok(film.shots.slice(6, 8).every((s) => !s.actor && s.action === 'Hold pose'));
  assert.deepEqual(film.shots[7].members, ['Renn']);
});

test('Narration follows the subject, distinguishes memories and uses reaction close-ups', () => {
  const film = compile(
    'Mira remembered Orin. Behind Mira, Orin lifted his head. She looked up. He closed his eyes. Anakin turned to Padme. She looked down. He took a deep breath.'
  );
  prepare(film);
  assert.deepEqual(film.shots[0].members, ['Mira']);
  assert.deepEqual(
    film.shots.map((s) => [s.actor, s.action]),
    [
      ['Mira', 'Think'],
      ['Orin', 'Look up'],
      ['Mira', 'Look up'],
      ['Orin', 'Close eyes'],
      ['Anakin', 'Face'],
      ['Padme', 'Look down'],
      ['Anakin', 'Take a breath'],
    ]
  );
  assert.equal(film.shots[5].camera, 'Close-up');
});

test('Prose connectors cannot become speakers or prefixes of a hyphenated name', () => {
  for (const prefix of ['Or worse', 'Or worse:', 'OR WORSE\n']) {
    const story = '**' + prefix + ' “What if the palace collapsed? What if the lights went out?”**';
    const film = compile(story);
    prepare(film);
    assert.equal(film.story, story);
    assert.deepEqual(film.cast, []);
    assert.ok(film.shots.every((s) => !s.dialogue && !s.actor && !s.fx.effect));
    assert.match(film.shots[0].text, /Or worse/i);
    assert.match(film.shots.at(-1).text, /lights went out/);
  }
  const film = compile(
    'However-as Tenebrous lay there, he could hear nothing. Tenebrous waited. “Yes,” said Te-Var.'
  );
  assert.deepEqual(
    film.cast.map((c) => c.name),
    ['Tenebrous', 'Te-Var']
  );
  assert.equal(film.shots.at(-1).actor, 'Te-Var');
});

test('A later setting and an existing pose apply from the opening without inventing travel', () => {
  const film = compile(
    'He listened. As Orin lay in the mine he remembered the city. Or worse: “What if the reactor exploded?”'
  );
  prepare(film);
  assert.equal(film.scenes.length, 1);
  assert.equal(film.scenes[0].place, 'Cavern');
  assert.equal(film.shots[0].actor, 'Orin');
  assert.equal(film.shots[0].blocking.Orin[0].from.stance, 'Lie down');
  assert.equal(film.shots.at(-1).action, 'Think');
  assert.deepEqual(
    film.cast.map((c) => c.name),
    ['Orin']
  );
  film.scenes[0].startPoses = [{ name: 'Orin', stance: 'Lie on side' }];
  prepare(film);
  assert.equal(film.shots[0].blocking.Orin[0].from.stance, 'Lie on side');
  for (const story of [
    'Orin waited. He lay down.',
    'Orin walked forward. As he lay there, he listened.',
    'Orin stood still. He was lying on the floor.',
    'Orin waited. He imagined lying in a cave.',
  ]) {
    const other = compile(story);
    prepare(other);
    assert.equal(other.shots[0].blocking.Orin[0].from.stance, 'Stand');
    assert.notEqual(other.scenes[0].place, 'Cavern');
  }
});

test('A cut back remembers a room and its cast without applying their poses elsewhere', () => {
  const film = compile(
    'Orin lay down inside a cave. Meanwhile, in a palace, Mira watched. Back in the cave, he sighed.'
  );
  prepare(film);
  assert.deepEqual(
    film.scenes.map((s) => s.place),
    ['Cavern', 'Palace', 'Cavern']
  );
  const [before, away, back] = film.shots;
  assert.deepEqual(away.members, ['Mira']);
  assert.equal(away.blocking.Mira[0].from.stance, 'Stand');
  assert.equal(back.actor, 'Orin');
  assert.deepEqual(back.blocking.Orin[0].from, before.blocking.Orin[0].to);
});

test('Care actions and a return from a flashback preserve both actors’ poses', () => {
  const film = compile(
    'Mira lay on her back in the cave. Orin knelt beside her. He checked her pulse and took her hand. She closed her eyes. Years earlier, she had run across the desert. Back in the present, she opened her eyes.'
  );
  prepare(film);
  assert.deepEqual(
    film.scenes.map((s) => s.place),
    ['Cavern', 'Desert', 'Cavern']
  );
  assert.equal(film.scenes[1].flashback, true);
  assert.equal(film.scenes[2].resume, 0);
  const [, kneel, care, sleep, , wake] = film.shots;
  assert.equal(kneel.blocking.Orin[0].to.stance, 'Kneel');
  assert.equal(care.actor, 'Orin');
  assert.equal(care.listener, 'Mira');
  assert.deepEqual(care.beats, ['Check on', 'Take hand']);
  assert.equal(sleep.blocking.Mira[0].to.eyesClosed, true);
  assert.equal(wake.blocking.Mira[0].from.eyesClosed, true);
  assert.equal(wake.blocking.Mira[0].to.eyesClosed, false);
  assert.equal(wake.blocking.Mira[0].to.stance, 'Lie down');
  assert.deepEqual(wake.blocking.Orin[0].from, sleep.blocking.Orin[0].to);
});
test('Script time markers keep props, lighting and people on their own sets', () => {
  const film = compile(
    'Mira picked up a crystal in the cave. An alarm sounded.\nFLASHBACK\nINT. Temple\nOrin picked up a datapad.\nEND FLASHBACK\nMira sighed.'
  );
  prepare(film);
  assert.deepEqual(
    film.shots.slice(2).map((s) => [s.stage.kind, s.fx.light, s.members]),
    [
      ['Datapad', 'Normal', ['Orin']],
      ['Crystal', 'Alarm', ['Mira']],
    ]
  );
});
test('Role references follow the named pair and thoughts do not stage hypothetical events', () => {
  const film = compile(
    'Lord Varo was dying. Renn, his apprentice, stood over him. The apprentice knelt. The old master breathed in. He remembered the day Lira entered the temple and knelt. He thought, “What if Lira fired?”'
  );
  assert.deepEqual(
    film.cast.map((c) => c.name),
    ['Lord Varo', 'Renn']
  );
  assert.equal(film.shots[2].actor, 'Renn');
  assert.equal(film.shots[3].actor, 'Lord Varo');
  assert.notEqual(film.scenes[0].place, 'Temple');
  assert.deepEqual(
    film.shots.slice(4).map((s) => [s.actor, s.action, s.dialogue]),
    [
      ['Lord Varo', 'Think', false],
      ['Lord Varo', 'Think', false],
    ]
  );
  const pair = compile(
    'Mira stood. Orin turned to her. “Stay,” she whispered. Mira took his hand. He smiled.'
  );
  assert.equal(pair.shots[2].actor, 'Mira');
  assert.equal(pair.shots[3].listener, 'Orin');
  assert.equal(pair.shots[4].actor, 'Orin');
});

test('Crowds, abstract nouns and stage furnishings are not named roles', async () => {
  const { extraCount } = await import('../src/modes/film/crowd-cues.js');
  const f = compile(
    'Mira, a Kel Dor, entered the packed cantina. Fifty patrons watched. Laughter rose. Chaos followed. Disbelief took hold. Doubt crept in. Passengers waited. Orin, a Mon Calamari, nodded. The crowd dispersed.'
  );
  prepare(f);
  assert.deepEqual(
    f.cast.map((c) => [c.name, c.species]),
    [
      ['Mira', 'Kel Dor'],
      ['Orin', 'Mon Calamari'],
    ]
  );
  assert.equal(extraCount(f.scenes[0]), 50);
  assert.equal(extraCount({ ...f.scenes[0], extras: 'None' }), 0);
  assert.equal(f.shots.at(-1).dressing.dispersed, true);
  const locked = compile(
    'Cast: Captain Mira, Orin\nMira waited. Nadra entered. Orin nodded.\nNadra: Where is Mira?'
  );
  assert.deepEqual(
    locked.cast.map((c) => c.name),
    ['Captain Mira', 'Orin']
  );
  assert.deepEqual(
    locked.shots.map((s) => s.actor),
    ['Captain Mira', '', 'Orin', '']
  );
});

test('Planets, a landing and persistent cargo survive the cut without staging imagined ships', () => {
  const f = compile(
    'Mira waited at the spaceport. A freighter landed. Cargo crates stood beside the ship. Mira remembered a starfighter. “A speeder!” said Mira. The ship took off. She waved. She arrived on Mustafar. She entered the swamp on Dagobah. She returned to Kamino.'
  );
  prepare(f);
  assert.deepEqual(
    f.scenes.map((s) => s.place),
    ['Spaceport', 'Lava fields', 'Swamp', 'Ocean platform']
  );
  assert.deepEqual(
    f.shots.slice(1, 7).map((s) => [s.dressing.craft, s.dressing.movement]),
    [
      ['Freighter', 'Land'],
      ['Freighter', 'Parked'],
      ['Freighter', 'Parked'],
      ['Freighter', 'Parked'],
      ['Freighter', 'Take off'],
      [undefined, 'Parked'],
    ]
  );
  assert.deepEqual(f.shots[6].dressing.props, ['Cargo crates']);
  assert.deepEqual(f.shots[7].dressing.props, []);
});
