import { searchRoster } from '../../ui/roster-search.js';
import { setPortraitThumbnail } from '../../ui/portraits.js';
import { vehicleOptions, propOptions, movements } from './set-cues.js';
import { crowdSizes } from './crowd-cues.js';
import { effects } from './story-cues.js';
import { loadRelay } from './relay.js';
import { layouts, layoutOf } from './spaces.js';
import { uid, markSources, spokenText, download } from './editing.js';
import {
  box,
  row,
  popup,
  field,
  choose,
  aliasEditor,
  review,
  findShots,
  batch,
  trim,
} from './workbench.js';
import { bundle, unpack } from './archive.js';
import { stageForm, roomForm } from './staging.js';
import { voiceTools, exportPanel, fixedExport } from './output.js';
import { gameCast, gameModel, matchingModel } from './game-cast.js';
import { visibleCaption } from './pacing.js';
import { species, speciesOf, changeSpecies } from './species.js';
import { recast } from './casting.js';
import { caption } from './reading.js';
import { node, button } from '../../ui/ship/ship-dom.js';
import {
  example,
  compile,
  character,
  outfits,
  locations,
  cameras,
  actions,
  moods,
} from './screenplay.js';
import { createDirector, prepareRigs } from './director.js';
import { saveFilm, removeFilm, films } from './library.js';
import { prepare, voices, createSpeech, createTakes, recordFilm } from './playback.js';

const $ = (id) => document.getElementById(id);
const status = (message) => ($('status').textContent = message);
const pad = (n) => String(n).padStart(2, '0');
const clock = (seconds) => Math.floor(seconds / 60) + ':' + pad(Math.floor(seconds % 60));
let director,
  film,
  tab = 'script',
  index = 0,
  offset = 0,
  running = false,
  ended = false;
let revision = 0,
  dirty = false,
  selected = '',
  lastTick,
  loop,
  recording,
  activeCard,
  stripPage,
  stripEnd;
const removals = [];
const takes = createTakes();
const speech = createSpeech(() => status('Voice unavailable. Continuing with subtitles.'));
let imported = [],
  importedDictionary = '';
let loopMode = '',
  previewAudio = false,
  previewEnd = 0;
function updateTitle() {
  $('title').style.width = Math.max(12, $('title').value.length * 0.57 + 1) + 'em';
}
function count() {
  const text = $('story').value.trim();
  $('words').textContent = (text ? text.split(/\s+/).length : 0).toLocaleString() + ' words';
  $('build').disabled = !text;
  if (unmatched($('story').value) >= 0) $('words').textContent += ' · Check quotes';
}
function changed() {
  revision++;
  dirty = true;
  $('state').textContent = film && $('story').value !== film.story ? 'Rebuild needed' : 'Unsaved';
  status('');
}
function stale() {
  if (!film || film.story !== $('story').value) {
    panel('script');
    status('Choose Generate film to apply your story first.');
    return true;
  }
  return false;
}
function canLeave() {
  return !dirty || confirm('Discard unsaved changes to this film?');
}
function refresh() {
  const enabled = !!film && !!director;
  for (const id of ['prev', 'next', 'toggle', 'full', 'cc', 'seek', 'export'])
    $(id).disabled = !enabled;
  for (const id of ['store', 'edit', 'find', 'loop', 'multi']) $(id).disabled = !film;
  $('empty').hidden = enabled;
  $('view').hidden = !enabled;
  const overlay = $('frame').querySelector('.transition');
  if (overlay) overlay.hidden = !enabled;
  $('cue').hidden = !enabled || $('cc').getAttribute('aria-pressed') !== 'true';
  $('summary').textContent = film
    ? film.scenes.length +
      (film.scenes.length === 1 ? ' scene · ' : ' scenes · ') +
      film.shots.length +
      (film.shots.length === 1 ? ' shot' : ' shots')
    : 'No shots yet';
  $('seek').max = film?.length || 1;
  if (!film) {
    $('strip').replaceChildren();
    $('time').textContent = '0:00 / 0:00';
    $('seek').value = 0;
  }
}
function load(value, state) {
  stop();
  imported = [];
  importedDictionary = '';
  film = value;
  loopMode = $('loop').value = '';
  previewAudio = false;
  if (film) markSources(film);
  removals.length = 0;
  index = offset = 0;
  ended = false;
  selected = film?.cast[0]?.name || '';
  prepareRigs(film)?.catch(() => status('Game models unavailable. Using film actors.'));
  director?.reset();
  $('title').value = film?.title || '';
  $('story').value = film?.story || '';
  $('state').textContent = state;
  dirty = state === 'Unsaved';
  $('dialogue').checked = film?.dialogue ?? true;
  $('narration').checked = film?.narration ?? true;
  status('');
  updateTitle();
  count();
  if (film) prepare(film);
  voiceInfo();
  refresh();
  stripPage = null;
  panel('script');
  if (film) jump(0);
}
function install(story, title, state, previous) {
  try {
    const value = compile(story, previous?.cast, previous?.removed);
    load(
      {
        ...value,
        id: previous?.id || crypto.randomUUID?.() || Date.now().toString(36),
        title: title || 'Untitled film',
        dialogue: $('dialogue').checked,
        narration: $('narration').checked,
        narrator: previous?.narrator || { voice: '', pitch: 1 },
      },
      state
    );
    return true;
  } catch (error) {
    status(error.message);
    return false;
  }
}
function build(skipCheck = false) {
  stop();
  const story = $('story').value,
    title =
      film?.story === example && story !== example && $('title').value === 'The Last Relay'
        ? 'Untitled film'
        : $('title').value.trim() || 'Untitled film';
  const quote = unmatched(story);
  if (skipCheck !== true && quote >= 0) {
    popup(
      'Check dialogue',
      box(
        node('p', 'A quotation may be missing its closing mark.'),
        node('p', story.slice(quote, quote + 200)),
        row(
          button('Show in script', () => {
            $('modal').close();
            $('story').focus();
            $('story').setSelectionRange(quote, quote + 1);
          }),
          button('Close at line end', () => {
            const end = story.indexOf('\n', quote);
            $('story').setRangeText(
              story[quote] === '“' ? '”' : '"',
              end < 0 ? story.length : end,
              end < 0 ? story.length : end
            );
            $('modal').close();
            changed();
            build();
          }),
          button('Continue anyway', () => build(true))
        )
      )
    );
    return;
  }
  try {
    const next = {
      ...compile(story, film?.cast || imported, film?.removed),
      id: film?.id || uid(),
      title,
      dialogue: $('dialogue').checked,
      narration: $('narration').checked,
      narrator: film?.narrator || { voice: '', pitch: 1 },
      dictionary: film?.dictionary || importedDictionary,
      rooms: film?.rooms || {},
    };
    review(next, film, (draft) => {
      load(draft, 'Unsaved');
      if (draft.story === example && !draft.edited) attachRelay();
      play();
    });
  } catch (e) {
    status(e.message);
  }
}
function unmatched(text) {
  let open = -1;
  for (const m of text.matchAll(/["“”«»„]/g)) open = open < 0 ? m.index : -1;
  return open;
}
function exampleFilm() {
  if (!install(example, 'The Last Relay', 'Example')) return;
  attachRelay();
}
function attachRelay() {
  const project = film;
  loadRelay(project).then(() => {
    if (film !== project) return;
    prepare(film);
    voiceInfo();
    refresh();
    if (!running) render();
  });
}
$('new').onclick = () => {
  if (canLeave()) {
    load(null, 'New');
    $('story').focus();
  }
};
$('sample').onclick = () => {
  if (canLeave()) exampleFilm();
};
$('fountain').onclick = () => {
  stop();
  const source = node('textarea');
  source.rows = 8;
  source.placeholder = 'INT. HANGAR - NIGHT\n\nMIRA\n(quietly)\nWe have company.';
  const file = node('input');
  file.type = 'file';
  file.accept = '.fountain,.txt';
  const message = node('p');
  message.setAttribute('role', 'status');
  const use = button('Use script', () => {
    $('story').value = draft.story;
    if (draft.title) $('title').value = draft.title;
    updateTitle();
    count();
    changed();
    $('modal').close();
    status('Script imported. Choose Generate film to review the cast.');
    $('story').focus();
  });
  use.className = 'primary';
  let draft;
  const preview = node('textarea');
  preview.rows = 6;
  preview.readOnly = true;
  const reviewPanel = box(field('Converted script', preview), use);
  reviewPanel.hidden = true;
  const reset = () => {
    reviewPanel.hidden = true;
    message.textContent = '';
  };
  file.onchange = async () => {
    const next = file.files[0];
    if (!next) return;
    reset();
    try {
      if (next.size > 600000) throw new Error();
      source.value = await next.text();
      convert.click();
    } catch {
      message.textContent =
        'Choose a smaller .fountain or plain text file, or paste one scene below.';
    }
  };
  source.oninput = reset;
  const convert = button('Preview script', async () => {
    reset();
    try {
      const { importFountain } = await import('./fountain-import.js');
      draft = importFountain(source.value);
      message.textContent = [
        draft.title,
        draft.scenes + ' scene headings',
        draft.speeches + ' dialogue blocks',
      ]
        .filter(Boolean)
        .join(' · ');
      preview.value = draft.story;
      reviewPanel.hidden = false;
      use.scrollIntoView({ block: 'nearest' });
    } catch (error) {
      message.textContent = error.message;
    }
  });
  popup(
    'Import a Fountain screenplay',
    box(
      node(
        'small',
        'Leave a blank line between blocks. Notes and credits are skipped. Use script replaces the editor text and keeps the film open for review.'
      ),
      field('Open .fountain or .txt', file),
      field('Or paste a screenplay', source),
      convert,
      message,
      reviewPanel
    )
  );
  source.focus();
};
$('story').oninput = () => {
  count();
  changed();
};
$('title').oninput = () => {
  updateTitle();
  changed();
};
$('build').onclick = build;
$('tips').onclick = () =>
  popup(
    'Writing for the screen',
    node(
      'p',
      'Paste English prose or use a screenplay. Start a scene on its own line with EXT. or INT. and a place. Add a time of day or weather, like EXT. Forest — Rain.'
    ),
    node(
      'p',
      'Use single or double quotation marks for English dialogue. Try “I heard it,” Mira whispered. You can also write Mira: I heard it. Use names when the focus changes.'
    ),
    node(
      'p',
      'Choose Import script to preview a Fountain file or paste a formatted screenplay. For simple scripts in the editor, put MIRA on its own line, then (whispering) and her dialogue. Use ORIN (V.O.) or ORIN (O.S.) for a voice outside the frame.'
    ),
    node(
      'p',
      'Try “Mira handed the crystal to Orin. An alarm sounded. A hologram appeared. Sparks flew. The lights went out. Power returned.” Direction lets you change the effect, follow a prop with Insert, move around the cast with Arc or pan to a listener with Reaction.'
    ),
    node(
      'p',
      'Introduce a species next to a name, as in “Renn, a Bith, entered the cave.” Use Cast to choose a species or merge duplicate names. Try “Mira lay down. She sat up and waved.” Use Rise to stand again. Write “She entered the corridor” to change rooms, or choose an Area in Direction. The script reader uses word patterns and can misread a line. Click a shot and open Direction to correct it.'
    ),
    node(
      'p',
      'Try “Orin entered the corridor. He approached Mira. They both knelt. Orin stood up and left.” Use Direction to choose Enter, Approach, Follow or Exit. In Stage, choose who moves with the lead.'
    ),
    node(
      'p',
      'Use FLASHBACK and END FLASHBACK on separate lines, or write “Years earlier, …” and “Back in the present, …”. A thought like “Mira remembered the forest” stays in the current scene.'
    ),
    node(
      'p',
      'Open a story with “Cast: Mira, Orin” on its own line to use only those names. Try “Mira, a Kel Dor, entered a cantina packed with fifty patrons.” Set Background extras in Direction to override the crowd.'
    ),
    node(
      'p',
      'Try “A freighter landed. Fuel drums stood beside the cargo crates. The ship took off.” In Direction, use Ships & set props to add a vehicle or object on the selected shot.'
    ),
    node(
      'p',
      'Try “Mira lay still. Orin knelt beside her. He checked her pulse and took her hand.” To change the other person, open Direction and choose Stage.'
    ),
    node(
      'p',
      'For a long story, work a chapter at a time. Use Review cast to keep matching edits and voice files. Use My films to save a copy before rebuilding. Saves stay in this browser.'
    )
  );
$('store').onclick = async () => {
  if (stale()) return;
  stop();
  film.title = $('title').value.trim() || 'Untitled film';
  film.updated = Date.now();
  const saving = film,
    version = revision;
  $('store').disabled = true;
  try {
    await saveFilm(structuredClone(film));
    if (film === saving && version === revision) {
      dirty = false;
      $('state').textContent = 'Saved';
      status('Saved to My films on this device.');
    }
  } catch {
    status('Could not save. Check browser storage and free space.');
  } finally {
    $('store').disabled = !film;
  }
};
$('library').onclick = async () => {
  stop();
  popup('My films', node('p', 'Loading films…'));
  try {
    const items = (await films()).sort((a, b) => b.updated - a.updated);
    const list = $('body');
    list.replaceChildren(
      node(
        'p',
        items.length
          ? 'Stored in this browser on this device.'
          : 'Save a generated film to find it here.'
      )
    );
    const upload = node('input');
    upload.type = 'file';
    upload.accept = '.film';
    upload.onchange = async () => {
      if (!upload.files.length || !canLeave()) return;
      try {
        const project = await unpack(upload.files[0]);
        prepare(project);
        $('modal').close();
        load(project, 'Unsaved');
        status('Imported copy. Select voices on this device.');
      } catch {
        popup('Import failed', node('p', 'Choose an intact .film project.'));
      }
    };
    list.append(field('Open .film backup', upload));
    if (film) {
      const tools = row(
        button('Save a copy', async () => {
          const copy = {
            ...structuredClone(film),
            title: ($('title').value.trim() || 'Film') + ' (copy)',
            updated: Date.now(),
            id: uid(),
          };
          try {
            await saveFilm(copy);
            $('library').click();
          } catch {
            list.append(node('p', 'Could not save copy. Check browser storage.'));
          }
        }),
        button('Download backup', () => {
          const title = $('title').value.trim() || 'Film';
          download(bundle({ ...film, title }), title + '.film');
        })
      );
      if (film.story !== $('story').value)
        list.append(
          node('p', 'Copies include the current cut. Generate again to include the new script.')
        );
      list.append(tools);
    }
    for (const item of items) {
      const row = node('div', null, 'row');
      row.append(
        node('span', item.title + ' · ' + clock(item.length)),
        button('Open', () => {
          if (!canLeave()) return;
          $('modal').close();
          load(item, 'Saved');
        }),
        button('Use cast', () => {
          const cast = structuredClone(item.cast);
          if (film) {
            for (const c of cast)
              if (!film.cast.some((p) => p.name.toLowerCase() === c.name.toLowerCase()))
                film.cast.push(c);
            film.dictionary ||= item.dictionary;
            edited(true);
          } else {
            imported = cast;
            importedDictionary = item.dictionary || '';
          }
          $('modal').close();
          status('Cast ready. Generate the chapter to match names and aliases.');
        }),
        button('Delete', async () => {
          if (!confirm('Delete “' + item.title + '” from this browser?')) return;
          try {
            await removeFilm(item.id);
            row.remove();
            if (film?.id === item.id) changed();
          } catch {
            row.append(node('span', 'Unable to delete.'));
          }
        })
      );
      list.append(row);
    }
  } catch {
    $('body').textContent = 'Library unavailable. Allow site storage to use saved films.';
  }
};
addEventListener('beforeunload', (e) => {
  if (dirty || recording) {
    e.preventDefault();
    e.returnValue = '';
  }
});
function adjust(label, type, value, apply) {
  const input = node('input');
  input.type = type;
  input.value = value;
  if (type === 'range') {
    input.min = 0.55;
    input.max = 1.65;
    input.step = 0.05;
    input.value = value;
  }
  input.oninput = () => apply(input.value);
  return field(label, input);
}
function edited(reset = false, preserveUndo = false) {
  if (!preserveUndo) {
    removals.length = 0;
    $('cast').querySelector('.undo-cast')?.remove();
  }
  stop();
  changed();
  film.edited = true;
  if (reset) director?.reset();
  prepare(film);
  voiceInfo();
  stripPage = null;
  refresh();
  jump(index);
}
function manageCast(person) {
  const name = node('input');
  name.value = person.name;
  name.maxLength = 50;
  const others = film.cast.filter((c) => c !== person);
  let target = others[0]?.name;
  function apply(value) {
    selected = recast(film, person, value) || film.cast[0]?.name || '';
    $('modal').close();
    edited(true);
    panel('cast');
  }
  const rename = button('Rename', () => {
    const value = name.value.trim();
    if (!value) return;
    if (others.some((c) => c.name.toLowerCase() === value.toLowerCase())) {
      name.setCustomValidity('Use Merge to combine two cast members.');
      name.reportValidity();
      return;
    }
    apply(value);
  });
  name.oninput = () => name.setCustomValidity('');
  const row = node('div', undefined, 'row');
  row.append(field('Name', name), rename);
  const info = node(
    'p',
    person.aliases?.length
      ? 'Also recognised as ' + person.aliases.join(', ') + '.'
      : 'Corrections apply to all shots. The original story stays unchanged.'
  );
  popup(
    'Manage character',
    row,
    info,
    aliasEditor(person, film.cast, () => {
      $('modal').close();
      edited(true);
      panel('cast');
      status('Aliases saved for the next generation.');
    })
  );
  if (others.length) {
    const merge = node('div', undefined, 'row');
    merge.append(
      choose(
        'Merge into',
        others.map((c) => c.name),
        target,
        (value) => (target = value)
      ),
      button('Merge', () => {
        if (
          confirm(
            'Give all of ' +
              person.name +
              '’s shots to ' +
              target +
              ' and keep ' +
              target +
              '’s appearance and voice?'
          )
        )
          apply(target);
      })
    );
    $('body').append(merge);
  }
}
// Store only references to the affected shots. Long scripts and audio clips
// should not be cloned for each click, even during a run of removals.
function removePerson(person) {
  const position = film.cast.indexOf(person);
  const shots = film.shots
    .filter(
      (s) =>
        s.actor === person.name ||
        s.others?.includes(person.name) ||
        s.beatActors?.includes(person.name) ||
        s.withActors?.includes(person.name) ||
        s.frame?.includes(person.name) ||
        [s.holder, s.listener, s.partner, s.path?.actor].includes(person.name)
    )
    .map((shot) => [shot, { ...shot }]);
  removals.push({ person, position, shots, removed: film.removed });
  film.removed = [...new Set([...(film.removed || []), person.name, ...(person.aliases || [])])];
  recast(film, person, '');
  selected = (film.cast[position] || film.cast.at(-1))?.name || '';
  edited(true, true);
  panel('cast');
}
function undoRemoval() {
  if (!removals.length) return;
  const { person, position, shots, removed } = removals.pop();
  film.cast.splice(position, 0, person);
  film.removed = removed;
  for (const [shot, old] of shots) {
    // Scenery and inferred may have been added by recast.
    delete shot.scenery;
    delete shot.inferred;
    Object.assign(shot, old);
  }
  selected = person.name;
  edited(true, true);
  panel('cast');
}
function allowName(name) {
  film.removed = film.removed?.filter((n) => n.toLowerCase() !== name.toLowerCase());
}
function pickGameModel(person) {
  const grid = node('div', undefined, 'game-portraits');
  const search = node('input');
  search.type = 'search';
  search.placeholder = 'Search ' + gameCast.length + ' game characters';
  search.setAttribute('aria-label', 'Find a game character');
  for (const model of gameCast) {
    const item = button('', () => {
      let role = person;
      if (!role) {
        role =
          film.cast.find((c) => c.name.toLowerCase() === model.name.toLowerCase()) ||
          film.cast.find((c) => matchingModel(c.name) === model.id);
        if (!role) {
          role = { ...character(model.name, '', film.cast.length), manual: true };
          film.cast.push(role);
        }
        allowName(model.name);
        const shot = film.shots[index];
        if (!shot.actor || shot.scenery) {
          shot.actor = role.name;
          shot.scenery = false;
        } else if (shot.actor !== role.name) {
          shot.others = [...new Set([role.name, ...(shot.others || [])])];
        }
      }
      if (!person && film.shots[index].frame) {
        const current = film.shots[index];
        current.frame = [...new Set([current.actor, role.name, ...current.frame])].slice(0, 4);
      }
      role.gameModel = model.id;
      selected = role.name;
      $('modal').close();
      edited(true);
      panel('cast');
    });
    item.dataset.model = model.id;
    const photo = node('img');
    photo.alt = '';
    setPortraitThumbnail(photo, model.portrait);
    photo.loading = 'lazy';
    item.append(photo, node('span', model.name));
    grid.append(item);
  }
  const none = node('p', 'No matching characters.');
  none.hidden = true;
  search.oninput = () => {
    const matches = new Set(searchRoster(gameCast, search.value).map((m) => m.id));
    matches.add(matchingModel(search.value));
    for (const item of grid.children) item.hidden = !matches.has(item.dataset.model);
    none.hidden = !!grid.querySelector('button:not([hidden])');
  };
  popup(
    person ? 'Choose a model for ' + person.name : 'Add to shot ' + pad(index + 1),
    search,
    grid,
    none
  );
  search.focus();
}
function castForm(container) {
  const list = film.cast.map((c) => c.name);
  const person = film.cast.find((c) => c.name === selected);
  const profile = person || film.narrator;
  container.append(
    choose('Character', [['Narrator', ''], ...list], selected, (name) => {
      selected = name;
      const shot = film.shots.findIndex((s) => s.actor === name || s.others?.includes(name));
      if (shot >= 0) jump(shot);
      panel('cast');
    })
  );
  if (removals.length) {
    const undo = button('Undo remove · ' + removals.at(-1).person.name, undoRemoval);
    undo.className = 'undo-cast';
    container.append(undo);
  }
  if (person) {
    const type = speciesOf(person);
    const summary = node('div', undefined, 'row subtle');
    const lines = film.shots.filter((shot) => shot.actor === person.name && shot.dialogue).length;
    const manage = button('Name & aliases', () => manageCast(person));
    manage.className = 'link';
    const remove = button('Remove', () => removePerson(person));
    remove.className = 'remove-cast';
    summary.append(node('span', lines + (lines === 1 ? ' line' : ' lines')), manage, remove);
    const model = gameModel(person.gameModel);
    const chooseModel = button(model ? model.name : 'Choose game model', () =>
      pickGameModel(person)
    );
    chooseModel.className = 'model-button';
    if (model) {
      const photo = node('img');
      setPortraitThumbnail(photo, model.portrait);
      photo.alt = '';
      chooseModel.prepend(photo);
    }
    container.append(summary, chooseModel);
    if (model) {
      container.append(
        button('Use custom appearance', () => {
          person.gameModel = '';
          edited(true);
          panel('cast');
        })
      );
    } else {
      container.append(
        choose('Species', Object.keys(species), type, (value) => {
          changeSpecies(person, value);
          edited(true);
          panel('cast');
        }),

        choose(
          'Costume',
          outfits,
          person.outfit === 'Automaton' ? 'Scout' : person.outfit,
          (value) => {
            person.outfit = value;
            edited(true);
            panel('cast');
          }
        )
      );
      for (const [key, name] of [
        ['color', 'Costume colour'],
        ['skin', 'Skin'],
        ['hair', 'Hair'],
      ]) {
        if (
          key !== 'color' &&
          (type === 'Droid' || (person.outfit === 'Sentinel' && species[type].hair))
        )
          continue;
        if (key === 'hair' && !species[type].hair) continue;
        container.append(
          adjust(name, 'color', person[key], (value) => {
            person[key] = value;
            edited(true);
          })
        );
      }
    }
    container.append(
      choose(
        'Height',
        [
          ['Shorter', '0.9'],
          ['Standard', '1'],
          ['Taller', '1.1'],
        ],
        String(person.stature || 1),
        (value) => {
          person.stature = Number(value);
          edited(true);
        }
      )
    );
  }
  const available = voices(true);
  container.append(
    choose(
      'Voice',
      [
        ['Automatic', ''],
        ...available.map((v) => [
          v.name + ' · ' + v.lang + (v.localService ? '' : ' · Online'),
          v.voiceURI,
        ]),
      ],
      available.some((v) => v.voiceURI === profile.voice) ? profile.voice : '',
      (value) => {
        if (
          available.some((v) => v.voiceURI === value && !v.localService) &&
          !confirm(
            'Use an online voice for this role? Your browser may send this role’s lines to its voice provider during playback. This choice is kept with the film.'
          )
        ) {
          panel('cast');
          return;
        }
        profile.voice = value;
        changed();
        panel('cast');
      }
    ),
    adjust('Voice pitch', 'range', profile.pitch, (value) => {
      profile.pitch = Number(value);
      changed();
    }),
    adjust('Voice speed', 'range', profile.rate ?? 1, (value) => {
      profile.rate = Number(value);
      changed();
    })
  );
  const matches = (shot) => (person ? shot.dialogue && shot.actor === person.name : !shot.dialogue);
  const sample = film.shots.slice(index).find(matches) || film.shots.find(matches);
  if (film.shots.some((s) => matches(s) && s.take))
    container.append(node('span', 'Recorded lines take priority over device voices.', 'subtle'));
  const preview = button('Preview voice', () => {
    stop();
    speech.speak(
      sample
        ? { text: spokenText(sample.text, film.dictionary), mood: sample.mood }
        : {
            text: person ? 'My name is ' + person.name + '.' : 'This is the narrator.',
            mood: 'Calm',
          },
      profile,
      film.cast.indexOf(person) + 1
    );
  });
  preview.disabled = !available.some((v) => v.localService || v.voiceURI === profile.voice);
  if (!available.length)
    container.append(
      node(
        'span',
        'No English voices found. Add an English speech voice on this device or attach a voice recording.',
        'subtle'
      )
    );
  const add = button('+ Custom', () => {
    const name = prompt('Character name')?.trim().slice(0, 50);
    if (!name) return;
    if (list.some((n) => n.toLowerCase() === name.toLowerCase())) {
      status('That name is already in the cast.');
      return;
    }
    allowName(name);
    film.cast.push({ ...character(name, name, film.cast.length), gameModel: '', manual: true });
    selected = name;
    film.shots[index].actor = name;
    if (film.shots[index].frame)
      film.shots[index].frame = [...new Set([name, ...film.shots[index].frame])].slice(0, 4);
    film.shots[index].scenery = false;
    film.shots[index].inferred = false;
    edited(true);
    panel('cast');
  });
  const game = button('+ Game character', () => pickGameModel(null));
  const additions = node('div', undefined, 'row add-cast');
  additions.append(game, add);
  // Let existing films opt in without changing hand-picked appearances on load.
  const matchesFound = film.cast.filter((c) => !c.gameModel && matchingModel(c.name));
  if (matchesFound.length) {
    const match = button('Match game models (' + matchesFound.length + ')', () => {
      for (const c of matchesFound) c.gameModel = matchingModel(c.name);
      edited(true);
      panel('cast');
    });
    match.title = matchesFound
      .map((c) => c.name + ' → ' + gameModel(matchingModel(c.name)).name)
      .join('\n');
    additions.append(match);
  }
  container.append(
    preview,
    button('Pronunciation & takes', () => voiceTools(film, takes, () => edited(true)))
  );
  container.insertBefore(additions, container.children[1]);
}
let dressingOpen = false;
function shotForm(container) {
  const shot = film.shots[index],
    scene = film.scenes[shot.scene];
  function change(object, key, value) {
    if ((key === 'actor' && value !== shot.actor) || key === 'dialogue') delete shot.withActors;
    object[key] = value;
    if (object === scene) scene.custom = true;
    if (object === scene && (key === 'sky' || key === 'light')) {
      for (const s of film.shots) if (s.scene === shot.scene) delete s[key + 'Cue'];
    }
    if (key === 'place') scene.layout = layouts[value][0];
    if (key === 'action' || key === 'dialogue') {
      delete shot.beats;
      delete shot.beatActors;
    }
    if (key === 'actor' || key === 'dialogue') {
      if (key === 'actor' && shot.frame && !value) shot.frame = [];
      shot.inferred = false;
      shot.scenery = key === 'actor' && !value;
      if (shot.dialogue && !shot.actor) {
        shot.actor = film.cast[0]?.name || '';
        shot.dialogue = !!shot.actor;
        if (!shot.actor) {
          panel('direct');
          status('Add a character in Cast to speak this line.');
          return;
        }
      }
      if (key === 'dialogue' && ['Talk', 'Stand', 'Hold pose'].includes(shot.action))
        shot.action = value ? 'Talk' : 'Stand';
    }
    edited(true);
  }
  const preview = node('input');
  preview.type = 'range';
  preview.min = 0;
  preview.max = 100;
  preview.step = 0.25;
  preview.value = Math.min(100, (100 * offset) / shot.contentLength);
  preview.id = 'pose-preview';
  preview.oninput = () => {
    stop();
    render((shot.contentLength * Number(preview.value)) / 100);
  };
  const text = node('textarea');
  text.value = shot.text;

  text.setAttribute('aria-label', 'Shot text');
  text.onchange = () => {
    if (text.value.trim())
      change(
        shot,
        'text',
        shot.dialogue ? text.value.trim().replace(/^["“](.+)["”]$/s, '$1') : text.value.trim()
      );
    else text.value = shot.text;
  };
  const clip = node('input');
  clip.type = 'file';
  clip.accept = 'audio/*';
  clip.onchange = async () => {
    const file = clip.files[0];
    if (!file) return;
    stop();
    status('Reading voice file…');
    try {
      const buffer = await takes.decode(file);
      if (shot !== film?.shots[index]) return;
      change(shot, 'take', { file, seconds: buffer.duration });
    } catch {
      status('Choose a playable audio file, such as MP3 or WAV.');
    }
  };
  const header = node('div', undefined, 'row');
  header.append(node('h2', 'Shot ' + pad(index + 1)));
  const review = film.shots.findIndex((s, i) => i > index && s.inferred && s.dialogue);
  const pending = review >= 0 ? review : film.shots.findIndex((s) => s.inferred && s.dialogue);
  if (pending >= 0 && pending !== index) {
    const next = button('Next inferred speaker', () => {
      stop();
      jump(pending);
      container.scrollTop = 0;
    });
    next.className = 'link';
    header.append(next);
  }
  container.append(
    header,
    row(
      button('Timing & cuts', () => trim(film, index, () => edited(true))),
      button('Stage', () => stageForm(film, index, () => edited(true)))
    )
  );
  if (film.shots.some((s) => s.inferred))
    container.append(
      button('Review uncertain lines', () => batch(film, index, () => edited(true), true))
    );
  if (shot.inferred) {
    const note = node('div', undefined, 'row subtle');
    const accept = button('Confirm', () => change(shot, 'actor', shot.actor));
    accept.className = 'link';
    note.append(node('span', (shot.reason || 'Inferred role') + ' · ' + shot.actor), accept);
    container.append(note);
  }
  const dressing = node('details');
  dressing.open = dressingOpen;
  dressing.ontoggle = () => {
    if (dressing.isConnected) dressingOpen = dressing.open;
  };
  const summary = [shot.dressing?.craft, ...(shot.dressing?.props || [])].filter(Boolean);
  dressing.append(
    node('summary', 'Ships & set props' + (summary.length ? ' · ' + summary.join(', ') : '')),
    box(
      choose('Vehicle', vehicleOptions, shot.vehicle || 'Auto', (v) => change(shot, 'vehicle', v)),
      choose('Vehicle motion', movements, shot.movement || 'Auto', (v) =>
        change(shot, 'movement', v)
      ),
      choose(
        'Vehicle side',
        ['Left', 'Right'],
        shot.vehicleSide || shot.dressing?.side || 'Left',
        (v) => change(shot, 'vehicleSide', v)
      ),
      choose('Set prop', propOptions, shot.setProp || 'Auto', (v) => change(shot, 'setProp', v)),
      node(
        'small',
        'Parked vehicles and props stay for later shots in this scene. Choose None or Clear to remove them.'
      )
    )
  );
  container.append(
    text,
    choose(
      'Delivery',
      [
        ['Dialogue', 'yes'],
        ['Off-screen dialogue', 'off'],
        ['Narration', 'no'],
      ],
      shot.dialogue ? (shot.offscreen ? 'off' : 'yes') : 'no',
      (v) => {
        shot.offscreen = v === 'off';
        if (shot.frame && shot.offscreen) shot.frame = shot.frame.filter((n) => n !== shot.actor);
        else if (shot.frame && v === 'yes' && !shot.frame.includes(shot.actor))
          shot.frame = [shot.actor, ...shot.frame].slice(0, 4);
        change(shot, 'dialogue', v !== 'no');
      }
    ),
    choose(
      'Character',
      [...(shot.dialogue ? [] : [['Scenery only', '']]), ...film.cast.map((c) => c.name)],
      shot.actor || '',
      (v) => change(shot, 'actor', v)
    ),
    ...[
      ['Camera', 'camera', cameras],
      ['Action', 'action', actions],
      ['Emotion', 'mood', moods],
    ].map(([name, key, items]) => choose(name, items, shot[key], (v) => change(shot, key, v))),
    choose(
      'Set effect',
      effects.map((v) =>
        v === 'Automatic' && (!shot.effect || shot.effect === 'Automatic') && shot.fx?.effect
          ? ['Automatic · ' + shot.fx.effect, v]
          : v
      ),
      shot.effect || 'Automatic',
      (v) => change(shot, 'effect', v)
    ),
    dressing,
    field('Preview pose', preview),
    shot.take
      ? button('Remove voice · ' + shot.take.file.name.slice(0, 20), () =>
          change(shot, 'take', null)
        )
      : field('Voice file', clip),
    node('h2', 'Scene ' + pad(shot.scene + 1) + ' · All shots'),
    choose('Location', locations, scene.place, (v) => change(scene, 'place', v)),
    choose('Background extras', crowdSizes, scene.extras || 'Auto', (v) =>
      change(scene, 'extras', v)
    ),
    choose('Area', layouts[scene.place], layoutOf(scene), (v) => change(scene, 'layout', v)),
    choose(
      'Light',
      ['Day', 'Sunset', 'Night'],
      shot.lightCue ||
        scene.light ||
        (['Day', 'Sunset', 'Night'].includes(scene.weather) ? scene.weather : 'Day'),
      (v) => change(scene, 'light', v)
    ),
    choose(
      'Weather',
      ['Clear', 'Rain', 'Mist', 'Snow'],
      shot.skyCue ||
        scene.sky ||
        (['Rain', 'Mist', 'Snow'].includes(scene.weather) ? scene.weather : 'Clear'),
      (v) => change(scene, 'sky', v)
    ),
    choose('Transition', ['Cut', 'Fade', 'Dissolve'], scene.transition || 'Cut', (v) =>
      change(scene, 'transition', v)
    ),
    button('Room layout', () => roomForm(film, scene, () => edited(true))),
    button('Pronunciation & takes', () => voiceTools(film, takes, () => edited(true)))
  );
}
function panel(name, updating = false) {
  if (name !== 'script' && !film) {
    status('Generate a film first.');
    return;
  }
  tab = name;
  for (const b of $('tabs').children) {
    const current = b.dataset.tab === name;
    b.setAttribute('aria-pressed', current);
    $(b.dataset.tab).hidden = !current;
  }
  if (!updating && !running && film && stripPage != null) render();
  if (tab === 'script') return;
  const container = $(tab);
  container.replaceChildren();
  if (tab === 'cast') castForm(container);
  else shotForm(container);
}
for (const b of $('tabs').children)
  b.onclick = () => {
    stop();
    if (b.dataset.tab === 'cast' && film?.shots[index].actor) selected = film.shots[index].actor;
    panel(b.dataset.tab);
  };
$('edit').onclick = () => {
  stop();
  panel('direct');
};
function shots() {
  const strip = $('strip');
  // Bound the number of DOM nodes even for chapter-length scripts.
  if (stripPage == null || index < stripPage || index >= stripEnd) {
    stripPage = Math.max(0, index - 35);
    stripEnd = Math.min(film.shots.length, stripPage + 80);
    strip.replaceChildren();
    for (let i = stripPage; i < stripEnd; i++) {
      const shot = film.shots[i];
      const card = button('', () => {
        stop();
        jump(i);
      });
      card.append(
        node('small', pad(i + 1) + '  /  ' + (shot.dialogue ? shot.actor : shot.camera)),
        node('span', caption(shot))
      );
      strip.append(card);
    }
  }
  activeCard?.removeAttribute('aria-current');
  activeCard = strip.children[index - stripPage];
  activeCard.setAttribute('aria-current', 'true');
  const card = activeCard.getBoundingClientRect(),
    area = strip.getBoundingClientRect();
  if (card.right > area.right || card.left < area.left)
    strip.scrollLeft += card.left - area.left - 3;
}
function render(at = offset) {
  if (!film) return;
  const shot = film.shots[index];
  const slider = tab === 'direct' && $('pose-preview');
  if (slider) slider.value = Math.min(100, (100 * at) / shot.contentLength);
  const now = shot.start + Math.min(at, shot.length);
  $('time').textContent = clock(now) + ' / ' + clock(film.length);
  $('seek').value = now;
  // While adjusting a costume show the selected performer, even if their first shot faces away.
  const fitting = tab === 'cast' && selected && !running && !recording;
  $('cue').hidden = !!fitting || !director || $('cc').getAttribute('aria-pressed') !== 'true';
  const take = fitting
    ? {
        ...shot,
        actor: selected,
        members: [selected],
        camera: 'Portrait',
        beats: null,
        stage: null,
        path: null,
        blocking: null,
        action: 'Stand',
        held: {},
        mood: 'Calm',
      }
    : shot;
  const holding = at >= shot.contentLength && !speech.busy;
  if (holding) $('cue').hidden = true;
  const level = holding
    ? 0
    : shot.take && film.dialogue
      ? takes.level(shot.take.file, at)
      : speech.spokenIndex !== undefined
        ? speech.level
        : undefined;
  const label = shot.dialogue && !holding ? shot.actor : '';
  if ($('speaker').textContent !== label) $('speaker').textContent = label;
  director?.render(
    film,
    take,
    Math.min(1, at / shot.contentLength),
    shot.start + at,
    running,
    level
  );
  const captionText = holding
    ? ''
    : visibleCaption(shot, at / shot.contentLength, running ? speech.spokenIndex : undefined);
  if ($('caption').textContent !== captionText) $('caption').textContent = captionText;
  recording?.frame(shot, captionText);
}
let voiceStart;
function say() {
  voiceStart = performance.now();
  const shot = film.shots[index];
  if (shot.dialogue ? !film.dialogue : !film.narration) return;
  if (shot.take) {
    takes
      .play(shot.take.file, offset, recording?.outputAudio)
      .catch(() => status('Could not play this voice file.'));
    return;
  }
  if (recording || previewAudio || offset > 0.1) return;
  const person = film.cast.find((c) => c.name === shot.actor);
  speech.speak(
    { ...shot, cues: shot.cues.map((c) => ({ ...c, text: spokenText(c.text, film.dictionary) })) },
    shot.dialogue && person ? person : film.narrator,
    shot.dialogue ? film.cast.indexOf(person) + 1 : 0
  );
}
function jump(to, elapsed = 0) {
  speech.stop();
  takes.stop();
  ended = false;
  index = Math.max(0, Math.min(to, film.shots.length - 1));
  offset = elapsed;
  $('prev').disabled = index === 0;
  $('next').disabled = index === film.shots.length - 1;
  shots();
  if (tab === 'direct') panel('direct', true);
  controls();
  if (running) say();
  render();
}
function controls() {
  $('symbol').setAttribute('href', running ? '#pause' : '#play');
  $('toggle').title = running ? 'Pause' : ended ? 'Replay' : 'Play';
  $('toggle').setAttribute('aria-label', $('toggle').title);
}
function stop() {
  cancelAnimationFrame(loop);
  running = false;
  speech.stop();
  takes.stop();
  previewAudio = false;
  controls();
}
function tick(time) {
  if (!running) return;
  offset += Math.min(0.4, Math.max(0, (time - lastTick) / 1000));
  lastTick = time;
  const shot = film.shots[index];
  if (previewAudio && shot.start + offset >= previewEnd) {
    stop();
    status('Export preview ended.');
    return;
  }
  if (
    speech.busy &&
    shot.hold &&
    offset >= shot.contentLength &&
    time - voiceStart < (shot.contentLength * 2 + 8) * 1000
  )
    offset = shot.contentLength;
  else if (speech.busy && time - voiceStart > (shot.contentLength * 2 + 8) * 1000) speech.stop();
  if (offset >= shot.length && (!speech.busy || offset > shot.length * 2 + 8)) {
    if (!recording && !previewAudio && loopMode === 'shot') jump(index);
    else if (
      !recording &&
      !previewAudio &&
      loopMode === 'scene' &&
      film.shots[index + 1]?.scene !== shot.scene
    )
      jump(film.shots.findIndex((s) => s.scene === shot.scene));
    else if (index === film.shots.length - 1) {
      offset = shot.length;
      render();
      ended = true;
      stop();
      recording?.stop();
      return;
    } else jump(index + 1);
  } else render();
  loop = requestAnimationFrame(tick);
}
function play() {
  if (!film || !director) return;
  if (ended) jump(loopMode ? index : 0);
  if (running) return;
  running = true;
  controls();
  say();
  lastTick = performance.now();
  render();
  loop = requestAnimationFrame(tick);
}
function toggle() {
  if (!film || recording) return;
  if (running) {
    const speaking = speech.busy;
    stop();
    if (speaking) {
      offset = 0;
      render();
    }
  } else play();
}
$('loop').onchange = () => (loopMode = $('loop').value);
$('find').onclick = () => {
  stop();
  findShots(film, clock, index, director, render, (i) => {
    jump(i);
    panel('direct');
  });
};
$('multi').onclick = () => {
  stop();
  batch(film, index, () => edited(true));
};
$('toggle').onclick = $('frame').onclick = toggle;
$('next').onclick = () => jump(index + 1);
$('prev').onclick = () => jump(index - 1);
$('seek').oninput = () => {
  stop();
  const t = Number($('seek').value);
  const i = Math.max(
    0,
    film.shots.findLastIndex((s) => s.start <= t)
  );
  jump(i, t - film.shots[i].start);
};
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('theatre').requestFullscreen();
  } catch {
    status('Full screen is unavailable in this browser.');
  }
};
$('cc').onclick = () => {
  $('cc').setAttribute('aria-pressed', $('cc').getAttribute('aria-pressed') !== 'true');
  $('cue').hidden = $('cc').getAttribute('aria-pressed') !== 'true';
};
for (const key of ['dialogue', 'narration'])
  $(key).onchange = () => {
    if (!film) return;
    film[key] = $(key).checked;
    changed();
    if (film.shots[index].dialogue === (key === 'dialogue')) {
      speech.stop();
      takes.stop();
    }
  };
function voiceInfo() {
  const recorded = film?.shots.filter((s) => s.dialogue && s.take?.relay).length;
  $('voiceInfo').textContent = recorded
    ? recorded + ' AI lines · ' + (voices().length ? 'device narration' : 'narration subtitled')
    : voices().length
      ? 'English device voices'
      : voices(true).length
        ? 'Choose a voice in Cast'
        : 'No English voices · subtitles only';
  if (tab === 'cast') panel('cast');
}
window.speechSynthesis?.addEventListener('voiceschanged', voiceInfo);
addEventListener('keydown', (e) => {
  if (!film || recording || $('modal').open || e.target.closest('input,textarea,select,button'))
    return;
  if (e.code === 'Space') {
    e.preventDefault();
    toggle();
  }
  if (e.key === 'ArrowLeft') jump(index - 1);
  if (e.key === 'ArrowRight') jump(index + 1);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (recording) {
      stop();
      recording.stop(true);
    } else if (running) toggle();
  }
});
addEventListener('pagehide', stop);
$('export').onclick = async () => {
  if (stale()) return;
  stop();
  const project = film;
  try {
    await prepareRigs(project);
  } catch {
    status('Could not load game models for export. Please retry.');
    return;
  }
  if (film !== project) return;
  const title = $('title').value || 'Film';
  const preview = () => {
    previewAudio = true;
    previewEnd = film.shots[index].start + 12;
    jump(index);
    play();
  };
  const real = (captions, hasAudio) => {
    try {
      jump(0);
      recording = recordFilm(
        $('view'),
        title,
        hasAudio ? takes.output() : null,
        (ok) => {
          recording = null;
          $('modal').onclose = null;
          $('modal').close();
          status(ok ? 'WebM exported.' : 'Recording stopped.');
        },
        captions,
        director
      );
      popup(
        'Recording',
        node('p', 'Keep this tab visible.'),
        button('Cancel recording', () => $('modal').close())
      );
      $('modal').onclose = () => {
        if (recording) {
          stop();
          recording.stop(true);
        }
      };
      play();
    } catch {
      status('Recording failed. Check WebM support.');
      $('modal').close();
    }
  };
  const offline = async (captions, audio) => {
    const controller = new AbortController();
    const text = node('p', 'Preparing frames…');
    recording = { stop: () => controller.abort() };
    popup(
      'Rendering film',
      text,
      button('Cancel render', () => controller.abort())
    );
    $('modal').onclose = () => controller.abort();
    try {
      await fixedExport({
        film,
        view: $('view'),
        director,
        takes,
        title,
        captions,
        audio,
        signal: controller.signal,
        progress: (n) => (text.textContent = n + '% rendered · Keep this tab visible.'),
      });
      status('WebM exported.');
    } catch (e) {
      status(
        controller.signal.aborted
          ? 'Render cancelled.'
          : 'Render unavailable. Try real-time recording.'
      );
      if (!controller.signal.aborted) console.error(e);
    } finally {
      recording = null;
      $('modal').onclose = null;
      $('modal').close();
      render();
    }
  };
  exportPanel(film, title, preview, real, offline);
};
exampleFilm();
voiceInfo();
// Let the story editor paint before opening a WebGL context and compiling shaders.
const emptyPrompt = $('empty').textContent;
$('empty').textContent = 'Preparing 3D preview…';
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    try {
      director = createDirector($('view'));
      $('empty').textContent = emptyPrompt;
    } catch {
      $('empty').textContent = 'Enable WebGL 2 in your browser for 3D playback.';
      return;
    }
    refresh();
    render();
  })
);
