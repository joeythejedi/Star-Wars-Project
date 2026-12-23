import { node, button } from './ship-dom.js';
import { chapters, getMission } from '../../story/campaign.js';
import { readQol, writeQol } from '../qol-preferences.js';
import { assertPlayerSession } from '../../story/player-saves.js';

export function validateOperation(value) {
  if (
    value?.version !== 1 ||
    !Array.isArray(value.stages) ||
    !value.stages.length ||
    value.stages.length > 12
  )
    throw Error('Choose an operation with 1–12 stages.');
  const stages = value.stages.map((row) => {
    const chapter = chapters.find((c) => c.id === row?.chapter);
    if (!chapter || !['story', 'standard', 'master', 'nightmare'].includes(row.difficulty))
      throw Error('This operation uses an unknown mission or difficulty.');
    const mission = getMission(chapter.id, row.route);
    if (mission.routeId !== row.route) throw Error('This route is unavailable.');
    return { chapter: chapter.id, route: mission.routeId, difficulty: row.difficulty };
  });
  return { version: 1, stages };
}

export function renderOperation(parent, { deploy, difficulty, notify }) {
  const details = node('details'),
    picker = node('select'),
    routes = node('select'),
    list = node('ol'),
    file = node('input'),
    summary = node('summary'),
    exportLink = node('a'),
    status = node('p');
  let stages = [];
  try {
    stages = validateOperation(readQol().operation).stages;
  } catch {
    /* No active draft. */
  }
  picker.setAttribute('aria-label', 'Operation mission');
  routes.setAttribute('aria-label', 'Operation approach');
  for (const c of chapters) picker.add(new Option(c.title + ' · ' + c.location, c.id));
  function refresh() {
    const c = chapters.find((c) => c.id === picker.value);
    routes.replaceChildren(...(c.routes || []).map((r) => new Option(r.name || r.id, r.id)));
    routes.hidden = !routes.length;
  }
  picker.onchange = refresh;
  refresh();
  const save = (next) => {
    assertPlayerSession();
    const operation = next.length ? validateOperation({ version: 1, stages: next }) : null;
    if (!writeQol({ operation }))
      status.textContent = 'Storage is full. Export the draft to keep it.';
    stages = operation?.stages || [];
    paint();
  };
  const act = (fn) => () => {
    try {
      fn();
    } catch (e) {
      notify(e.message);
    }
  };
  function paint() {
    summary.textContent = 'Build an operation · ' + stages.length + '/12 stages';
    list.replaceChildren();
    stages.forEach(({ chapter, route, difficulty }, index) => {
      const mission = getMission(chapter, route);
      const item = node('li', mission.title + ' · ' + mission.routeName + ' · ' + difficulty + ' ');
      item.append(
        button('Test stage', () => deploy(mission, difficulty, 'freeplay')),
        button(
          'Remove',
          act(() => save(stages.filter((_, i) => i !== index)))
        )
      );
      if (index)
        item.append(
          button(
            'Move up',
            act(() => {
              const next = [...stages];
              next.splice(index - 1, 0, ...next.splice(index, 1));
              save(next);
            })
          )
        );
      list.append(item);
    });
    exportLink.hidden = !stages.length;
    exportLink.href =
      'data:application/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify({ version: 1, stages }));
  }
  exportLink.textContent = 'Export operation';
  exportLink.download = 'operation.json';
  file.type = 'file';
  file.accept = '.json,application/json';
  file.setAttribute('aria-label', 'Import operation');
  file.onchange = async () => {
    try {
      const selection = file.files[0];
      if (!selection) return;
      if (selection.size > 16384) throw Error('Operation files must be under 16 KB.');
      const imported = validateOperation(JSON.parse(await selection.text()));
      save([...stages, ...imported.stages]);
    } catch (e) {
      notify(e.message);
    } finally {
      file.value = '';
    }
  };
  details.append(
    summary,
    node(
      'p',
      'Use the Freeplay difficulty below. Each stage keeps its original hero, map and objectives. Test stages individually. Imports append to this draft.'
    ),
    picker,
    routes,
    button(
      'Add stage',
      act(() =>
        save([
          ...stages,
          {
            chapter: picker.value,
            route: getMission(picker.value, routes.value).routeId,
            difficulty: difficulty.value,
          },
        ])
      )
    ),
    list,
    exportLink,
    file,
    status
  );
  paint();
  parent.append(details);
}
