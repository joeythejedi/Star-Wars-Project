import { setPortraitThumbnail } from '../../ui/portraits.js';
import { crowdSizes } from './crowd-cues.js';
import { node, button } from '../../ui/ship/ship-dom.js';
import { aliasesFor, applyReview, preserveCuts, canJoin, joinShot, splitShot } from './editing.js';
import { layouts, layoutOf } from './spaces.js';
import { openingPoses, startPoses } from './scene-plan.js';
import { actions, moods, cameras, locations } from './screenplay.js';
import { gameModel } from './game-cast.js';
export const modal = () => document.getElementById('modal');
export function row(...children) {
  const el = node('div', null, 'row');
  el.append(...children);
  return el;
}
export function field(label, control) {
  const el = node('label', label);
  control.setAttribute('aria-label', label);
  el.append(control);
  return el;
}
export function choose(label, values, value, onchange) {
  const select = node('select');
  for (const v of values) select.add(Array.isArray(v) ? new Option(...v) : new Option(v, v));
  select.value = value;
  select.onchange = () => onchange(select.value);
  return field(label, select);
}
function input(type, value) {
  const el = node('input');
  el.type = type;
  el.value = value;
  return el;
}
export function box(...children) {
  const el = node('div', null, 'workspace-form');
  el.append(...children);
  return el;
}
export function popup(heading, ...children) {
  document.getElementById('heading').textContent = heading;
  document.getElementById('body').replaceChildren(...children);
  modal().showModal();
  modal().scrollTop = 0;
}
export function check(label, value = false) {
  const el = input('checkbox', '');
  el.checked = value;
  const container = node('label');
  container.append(el, label);
  return container;
}
function sceneReview(film, changed) {
  const opening = openingPoses(film);
  const content = box();
  for (const [i, scene] of film.scenes.entries()) {
    const section = box();
    const source = scene.settingClue;
    section.append(
      node(
        'strong',
        'Scene ' +
          (i + 1) +
          ' · ' +
          (scene.flashback ? 'Flashback · ' : scene.returning ? 'Present · ' : '') +
          scene.label
      )
    );
    if (scene.resume !== undefined)
      section.append(node('small', 'Returns to scene ' + (scene.resume + 1)));
    if (!source)
      section.append(node('small', 'No clear setting in the text. Choose a location here.'));
    else section.append(node('small', (scene.uncertain ? 'Possible clue · ' : '') + source));
    function update(values) {
      Object.assign(scene, values, { custom: true });
      changed();
    }
    function areaMenu() {
      return choose('Area', layouts[scene.place], layoutOf(scene), (layout) => update({ layout }));
    }
    const area = areaMenu();
    const options = row(
      choose('Location', locations, scene.place, (place) => {
        const light = place === 'Cavern' || place === 'Orbit' ? 'Night' : scene.light;
        update({ place, layout: layouts[place][0], light });
        options.lastChild.replaceWith(areaMenu());
      }),
      area
    );
    section.append(
      options,
      choose('Background extras', crowdSizes, scene.extras || 'Auto', (extras) =>
        update({ extras })
      )
    );
    for (const [name, info] of opening[i]) {
      const current = scene.startPoses?.find((p) => p.name === name);
      const automatic = info.stance || (scene.resume !== undefined ? 'Previous pose' : 'Stand');
      const pose = choose(
        name + ' · starting pose',
        [['Auto · ' + automatic, ''], ...startPoses],
        current?.stance || '',
        (stance) => {
          const overrides = (scene.startPoses || []).filter((p) => p.name !== name);
          if (stance) overrides.push({ name, stance });
          update({ startPoses: overrides });
        }
      );
      section.append(pose);
      if (info.source) section.append(node('small', info.source));
    }
    content.append(section);
  }
  return content;
}
export function review(next, previous, finish) {
  if (previous?.edited && !next.declared?.length)
    for (const person of previous.cast)
      if (person.manual && !next.cast.some((c) => c.name === person.name)) next.cast.push(person);
  const choices = new Map(next.cast.map((c) => [c.name, c.name]));
  const list = box(),
    note = node('p', null, 'hint'),
    warning = node('p', null, 'warning');
  const keep = check('Keep unchanged shots and voice files', true);
  const copy = structuredClone(next);
  if (previous?.edited) {
    const { kept, takes, changed } = preserveCuts(previous, copy);
    note.textContent =
      kept +
      ' matching shots · ' +
      takes +
      ' of ' +
      previous.shots.filter((s) => s.take).length +
      ' voice files retained. Changed lines get fresh direction.';
    list.append(keep, note);
    if (changed.length) {
      const changes = node('details');
      changes.append(
        node('summary', changed.length + ' fresh lines'),
        ...changed.map((t) => node('p', t))
      );
      list.append(changes);
    }
  }
  list.append(
    node(
      'small',
      next.declared?.length
        ? 'Using the Cast line at the start of your story.'
        : 'To limit the cast, start the story with a line like “Cast: Mira, Orin”.'
    )
  );
  const edits = new Map();
  const go = button('Create & play', () => {
    const draft = structuredClone(previous?.edited && keep.firstChild.checked ? copy : next);
    try {
      applyReview(draft, choices);
      for (const person of draft.cast) {
        const edit = edits.get(person.name);
        if (edit && edit.value !== edit.defaultValue) {
          const additions = (person.aliases || []).filter(
            (n) => !next.cast.find((c) => c.name === person.name).aliases?.includes(n)
          );
          aliasesFor(person, [edit.value, ...additions].join(','), draft.cast);
        }
      }
    } catch (e) {
      warning.textContent = e.message;
      return;
    }
    draft.edited = rolesChanged || (!!previous?.edited && keep.firstChild.checked);
    modal().close();
    finish(draft);
  });
  go.className = 'primary';
  list.append(
    row(node('span', next.cast.length + ' roles · ' + next.shots.length + ' shots'), go),
    warning
  );
  let rolesChanged = false;
  const questions = node('details');
  list.append(questions);
  function reviewLines() {
    const shots = previous?.edited && keep.firstChild.checked ? copy.shots : next.shots;
    const count = shots.filter((s) => s.inferred).length;
    questions.hidden = !count;
    questions.replaceChildren(
      node('summary', 'Check ' + count + ' inferred ' + (count === 1 ? 'role' : 'roles'))
    );
    questions.ontoggle = () => {
      if (!questions.open || questions.children.length > 1) return;
      for (const [i, shot] of shots.entries()) {
        if (!shot.inferred) continue;
        const others = shot.withActors;
        const original = { actor: shot.actor, scenery: shot.scenery, frame: shot.frame };
        const role = choose(
          shot.dialogue ? 'Speaker' : 'Performer',
          [
            ['Auto · ' + [shot.actor, ...(others || [])].join(' + '), ''],
            ...(!shot.dialogue ? [['Scenery only', '@scenery']] : []),
            ...next.cast.map((c) => c.name),
          ],
          '',
          (name) => {
            shot.withActors = name ? undefined : others;
            Object.assign(shot, original);
            if (name === '@scenery') Object.assign(shot, { actor: '', scenery: true, frame: [] });
            else if (name) {
              shot.actor = name;
              if (shot.frame && !shot.offscreen)
                shot.frame = [...new Set([name, ...shot.frame])].slice(0, 4);
            }
            shot.inferred = !name;
            rolesChanged = true;
          }
        );
        questions.append(
          box(
            node('small', i + 1 + ' · ' + (shot.reason || 'No name given')),
            node('span', shot.text),
            role
          )
        );
      }
    };
  }
  const plan = node('details');
  plan.append(node('summary', 'Review scenes · locations and starting poses'));
  plan.ontoggle = () => {
    if (!plan.open) return;
    const film = previous?.edited && keep.firstChild.checked ? copy : next;
    plan.replaceChildren(
      plan.firstChild,
      sceneReview(film, () => {
        rolesChanged = true;
      })
    );
  };
  list.append(plan);
  reviewLines();
  keep.firstChild.onchange = () => {
    questions.open = false;
    plan.open = false;
    reviewLines();
  };
  for (const person of next.cast) {
    const name = person.name;
    const from = next.shots.filter((s) => s.actor === name || s.others?.includes(name));
    const label = node('strong', name);
    const role = check('', true);
    role.firstChild.setAttribute('aria-label', 'Include ' + name);
    const photo = gameModel(person.gameModel);
    const header = row(
      role,
      label,
      node('span', from.filter((s) => s.actor === name && s.dialogue).length + ' spoken')
    );
    if (photo) {
      const img = node('img');
      setPortraitThumbnail(img, photo.portrait);
      img.alt = '';
      header.insertBefore(img, label);
    }
    const merge = choose(
      'Role',
      [
        ['Keep separate', name],
        ...next.cast.filter((c) => c !== person).map((c) => ['Merge into ' + c.name, c.name]),
      ],
      name,
      (v) => choices.set(name, v)
    );
    role.firstChild.onchange = () => {
      merge.lastChild.disabled = !role.firstChild.checked;
      choices.set(name, role.firstChild.checked ? merge.lastChild.value : '');
    };
    const lines = person.evidence?.length ? person.evidence : from.slice(0, 4).map((s) => s.text);
    const why = node('details');
    why.append(
      node('summary', lines[0] || 'No source line'),
      ...lines.slice(1).map((t) => node('p', t))
    );
    const aliases = input('text', '');
    aliases.defaultValue = aliases.value = (person.aliases || []).join(', ');
    edits.set(name, aliases);
    why.append(field('Aliases for future chapters · separate with commas', aliases));
    header.append(merge);
    const item = box(header, why);
    item.classList.add('role-review');
    list.append(item);
  }
  popup('Review cast', list);
}
export function aliasEditor(person, cast, done) {
  const text = input('text', (person.aliases || []).join(', ')),
    message = node('p', null, 'warning');
  const source = node('details');
  source.append(
    node('summary', 'Source mentions'),
    ...(person.evidence || []).map((t) => node('p', t))
  );
  return box(
    field('Aliases · separate with commas', text),
    source,
    message,
    button('Save aliases', () => {
      try {
        aliasesFor(person, text.value, cast);
        done();
      } catch (e) {
        message.textContent = e.message;
      }
    })
  );
}
export function findShots(film, clock, current, director, restore, go) {
  const query = input('search', '');
  const list = node('div', null, 'board-grid');
  const pageSize = 6;
  const scenes = film.scenes.map((scene, i) => [
    String(i + 1).padStart(2, '0') + ' · ' + scene.label,
    String(i),
  ]);
  let scene = '',
    start = Math.floor(current / pageSize) * pageSize,
    pending;
  const sceneFilter = choose('Scene', [['All scenes', ''], ...scenes], scene, (value) => {
    scene = value;
    start = 0;
    show();
  });
  const count = node('small');
  count.setAttribute('aria-live', 'polite');
  const prev = button('Previous', () => {
    start -= pageSize;
    show();
  });
  const next = button('Next', () => {
    start += pageSize;
    show();
  });
  function cancel() {
    cancelAnimationFrame(pending);
  }
  function show() {
    cancel();
    const term = query.value.toLowerCase().trim();
    const matches = film.shots.filter(
      (s) =>
        (!scene || s.scene === Number(scene)) &&
        [s.actor, s.text, s.action, s.camera, film.scenes[s.scene].label]
          .join(' ')
          .toLowerCase()
          .includes(term)
    );
    const end = Math.min(start + pageSize, matches.length);
    prev.disabled = start === 0;
    next.disabled = end === matches.length;
    count.textContent = matches.length
      ? start + 1 + '–' + end + ' of ' + matches.length
      : 'No matching shots';
    list.replaceChildren();
    const frames = [];
    for (const shot of matches.slice(start, end)) {
      const i = shot.ordinal;
      const card = button('', () => {
        modal().close();
        go(i);
      });
      if (i === current) card.setAttribute('aria-current', 'true');
      if (director) {
        const canvas = node('canvas');
        canvas.width = 320;
        canvas.height = 180;
        canvas.setAttribute('aria-hidden', 'true');
        card.append(canvas);
        frames.push([shot, canvas]);
      }
      const name = shot.actor || (shot.scenery ? 'Scenery' : 'Narrator');
      card.append(
        node(
          'small',
          clock(shot.start) + ' · ' + shot.camera + ' · ' + shot.length.toFixed(1) + 's'
        ),
        node('strong', name + ' · ' + (shot.dialogue ? shot.mood : shot.action)),
        node('span', shot.text)
      );
      card.title = film.scenes[shot.scene].label + ' — ' + shot.text;
      list.append(card);
    }
    // Yield between frames so a long project never blocks searching or closing.
    function draw() {
      if (!modal().open || !list.isConnected) return;
      const [shot, canvas] = frames.shift();
      try {
        director.storyboardFrame(film, shot, canvas);
      } catch (error) {
        canvas.hidden = true;
        console.warn('Frame unavailable', error);
      }
      if (frames.length) pending = requestAnimationFrame(draw);
      else restore();
    }
    if (frames.length) pending = requestAnimationFrame(draw);
    else restore();
    modal().scrollTop = 0;
  }
  query.oninput = () => {
    start = 0;
    show();
  };
  popup(
    'Storyboard',
    box(row(field('Find words, actor or camera', query), sceneFilter), row(count, prev, next), list)
  );
  modal().addEventListener(
    'close',
    () => {
      cancel();
      restore();
    },
    { once: true }
  );
  show();
  query.focus();
}
export function batch(film, index, done, uncertain = false) {
  const list = box(),
    picks = new Map(),
    edits = {},
    count = node('p'),
    top = box();
  const selected = () => [...picks].filter(([, el]) => el.checked).map(([s]) => s);
  const update = () => (count.textContent = selected().length + ' shots selected');
  const buttons = row();
  for (const [text, test] of [
    ['All', () => true],
    ['This scene', (s) => s.scene === film.shots[index].scene],
    ['None', () => false],
  ]) {
    buttons.append(
      button(text, () => {
        for (const [s, el] of picks) el.checked = test(s);
        update();
      })
    );
  }
  for (const [key, title, values] of [
    ['actor', 'Character', film.cast.map((c) => c.name)],
    ...(uncertain
      ? []
      : [
          ['camera', 'Camera', cameras],
          ['mood', 'Emotion', moods],
          ['action', 'Action', actions],
        ]),
  ]) {
    top.append(choose(title, [['Keep current', ''], ...values], '', (v) => (edits[key] = v)));
  }
  film.shots.forEach((s, i) => {
    if (uncertain && !s.inferred) return;
    const tick = check(
      i + 1 + ' · ' + (s.actor || 'Scenery') + ' — ' + s.text,
      i === index && !uncertain
    );
    picks.set(s, tick.firstChild);
    tick.firstChild.onchange = update;
    const context = (j) => node('small', film.shots[j]?.text || '');
    list.append(uncertain ? box(context(i - 1), tick, context(i + 1)) : tick);
  });
  update();
  buttons.append(
    button(uncertain ? 'Confirm selected' : 'Apply to selected', () => {
      if (!selected().length) return;
      for (const s of selected()) {
        for (const [key, value] of Object.entries(edits)) if (value) s[key] = value;
        if (uncertain || edits.actor) s.inferred = false;
        if (edits.actor) {
          s.scenery = false;
          delete s.withActors;
        }
        if (edits.action) {
          delete s.beats;
          delete s.beatActors;
        }
      }
      modal().close();
      done();
    })
  );
  popup(
    uncertain ? 'Review uncertain lines' : 'Edit multiple shots',
    box(top, buttons, count, list)
  );
}
export function trim(film, index, done) {
  const shot = film.shots[index],
    next = film.shots[index + 1],
    words = node('textarea');
  words.value = shot.text;
  words.readOnly = true;
  words.rows = 4;
  const cut = button('Split at cursor', () => {
    let at = words.selectionStart;
    while (at > 0 && at < words.value.length && !/\s/.test(words.value[at - 1])) at--;
    if (splitShot(film, index, at)) {
      modal().close();
      done();
    } else message.textContent = 'Place the cursor between two words.';
  });
  const join = button('Join next shot', () => {
    joinShot(film, index);
    modal().close();
    done();
  });
  cut.disabled = !!shot.take;
  join.disabled = !canJoin(shot, next);
  const message = node(
    'p',
    shot.take
      ? 'Detach the recording to split this shot.'
      : 'Join works with the same performer and delivery in one scene, without recordings.'
  );
  const seconds = input('number', shot.seconds || ''),
    pause = input('number', shot.hold || 0);
  seconds.placeholder = 'Auto';
  for (const n of [seconds, pause]) {
    n.min = 0;
    n.max = 600;
    n.step = 0.1;
  }
  const beats = [...(shot.beats || [shot.action])];
  const performers = [...(shot.beatActors || [])];
  const series = Array.from({ length: 4 }, (_, i) =>
    box(
      choose(
        'Action ' + (i + 1),
        i ? [['None', ''], ...actions] : actions,
        beats[i] || '',
        (v) => (beats[i] = v)
      ),
      ...(!i || shot.dialogue || film.cast.length < 2
        ? []
        : [
            choose(
              'Performer ' + (i + 1),
              [['Lead', ''], ...film.cast.map((p) => p.name)],
              performers[i] || '',
              (v) => (performers[i] = v)
            ),
          ])
    )
  );
  popup(
    'Timing & cuts',
    box(
      row(field('Shot length (s)', seconds), field('Pause after (s)', pause)),
      node('small', 'Voice takes always play in full. Set up to four actions within the shot.'),
      row(...series.slice(0, 2)),
      row(...series.slice(2)),
      button('Apply timing & actions', () => {
        if (!seconds.reportValidity() || !pause.reportValidity()) return;
        shot.seconds = Number(seconds.value);
        shot.hold = Number(pause.value);
        shot.beats = beats.filter(Boolean);
        shot.action = shot.beats[0];
        const actors = beats.flatMap((beat, i) =>
          beat ? [(i && performers[i]) || shot.actor] : []
        );
        shot.beatActors = actors.some((n) => n !== shot.actor) ? actors : undefined;
        modal().close();
        done();
      }),
      node('hr'),
      words,
      row(cut, join),
      message
    )
  );
}
