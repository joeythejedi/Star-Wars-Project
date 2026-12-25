import { node, button } from '../../ui/ship/ship-dom.js';
import { box, field, popup, check, choose, row, modal } from './workbench.js';

export function roomForm(film, scene, done) {
  const name = node('input');
  name.value = scene.room || scene.label.split(/\s+[—–-]/)[0];
  const draft = {};
  const options = box();
  function refresh() {
    Object.assign(
      draft,
      { door: 'Open', lamp: 'On', table: 'None' },
      film.rooms?.[name.value.trim()]
    );
    options.replaceChildren(
      ...[
        ['door', 'Door', ['Open', 'Closed', 'None']],
        ['lamp', 'Light', ['On', 'Off']],
        ['table', 'Table', ['None', 'Left', 'Centre', 'Right']],
      ].map(([key, title, list]) => choose(title, list, draft[key], (v) => (draft[key] = v)))
    );
  }
  name.onchange = refresh;
  refresh();
  popup(
    'Room layout',
    box(
      field('Room name', name),
      node(
        'p',
        'Use the same name when you return to this room. Its layout is shared across scenes.'
      ),
      options,
      button('Save layout', () => {
        if (!name.value.trim()) return;
        scene.room = name.value.trim();
        scene.custom = true;
        film.rooms = { ...film.rooms, [scene.room]: draft };
        modal().close();
        done();
      })
    )
  );
}
export function stageForm(film, index, done) {
  const shot = film.shots[index],
    names = film.cast.map((c) => c.name);
  const controls = box(),
    checks = new Map();
  for (const name of names) {
    const tick = check(name, shot.members.includes(name));
    checks.set(name, tick.firstChild);
    controls.append(tick);
  }
  controls.classList.add('cast-grid');
  const companions = new Map();
  const group = node('details');
  const count = shot.withActors?.length || 0;
  group.append(
    node('summary', count ? 'Act together · ' + shot.withActors.join(', ') : 'Act together')
  );
  for (const name of names.filter((n) => n !== shot.actor)) {
    const option = check(name, shot.withActors?.includes(name));
    companions.set(name, option.firstChild);
    option.firstChild.onchange = () => {
      if (option.firstChild.checked) checks.get(name).checked = true;
    };
    group.append(option);
  }
  group.hidden = shot.dialogue || !shot.actor || !companions.size;
  const pin = check('Keep this frame through the scene'),
    message = node('p', null, 'warning');
  const draft = { ...shot };
  const other = [['Automatic', ''], ...names.filter((n) => n !== shot.actor)];
  const select = (label, key, list, defaultValue = '') =>
    choose(label, list, draft[key] || defaultValue, (v) => (draft[key] = v));
  const canvas = node('canvas');
  canvas.width = 500;
  canvas.height = 200;
  canvas.className = 'floor';
  const route = {
    actor: shot.actor || names[0],
    x: -0.96,
    z: -0.8,
    endX: 0.96,
    endZ: 0,
    yaw: 0,
    ...shot.path,
  };
  const move = check('Direct a movement', !!shot.path);
  function draw() {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d141e';
    ctx.fillRect(0, 0, 500, 200);
    ctx.strokeStyle = '#273443';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 500; i += 50) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 200);
      ctx.moveTo(0, i);
      ctx.lineTo(500, i);
      ctx.stroke();
    }
    ctx.strokeStyle = '#aedcef';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(250 + route.x * 91, 130 + route.z * 58);
    ctx.lineTo(250 + route.endX * 91, 130 + route.endZ * 58);
    ctx.stroke();
    for (const [prefix, title, color] of [
      ['', 'A', '#a7e9ff'],
      ['end', 'B', '#ffcc85'],
    ]) {
      const x = 250 + (prefix ? route.endX : route.x) * 91,
        y = 130 + (prefix ? route.endZ : route.z) * 58;
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09131d';
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px system-ui';
      ctx.fillText(title, x, y + 5);
    }
    ctx.fillStyle = '#aebed3';
    ctx.fillText('Camera', 250, 194);
  }
  draw();
  let start = false;
  function coords(e) {
    const rect = canvas.getBoundingClientRect();
    return [
      Math.max(-2.5, Math.min(2.5, ((500 * (e.clientX - rect.left)) / rect.width - 250) / 91)),
      Math.max(-1.95, Math.min(0.65, ((200 * (e.clientY - rect.top)) / rect.height - 130) / 58)),
    ];
  }
  canvas.onpointerdown = (e) => {
    const [x, z] = coords(e);
    start = Math.hypot(x - route.x, z - route.z) < Math.hypot(x - route.endX, z - route.endZ);
    canvas.setPointerCapture(e.pointerId);
    move.firstChild.checked = true;
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    if (start) [route.x, route.z] = coords(e);
    else [route.endX, route.endZ] = coords(e);
    draw();
  };
  const reset = button('Automatic cast', () => {
    delete shot.frame;
    delete shot.offscreen;
    modal().close();
    done();
  });
  const save = button('Apply staging', () => {
    const frame = [...checks].filter(([, el]) => el.checked).map(([name]) => name);
    if (frame.length > 4) {
      message.textContent = 'Select up to four people.';
      return;
    }
    if (move.firstChild.checked && !frame.includes(route.actor)) {
      message.textContent = 'Include the moving actor in the frame.';
      return;
    }
    const withActors = [...companions]
      .filter(([name, el]) => el.checked && frame.includes(name))
      .map(([name]) => name);
    Object.assign(shot, draft, {
      withActors: !group.hidden && withActors.length ? withActors : undefined,
      offscreen: shot.dialogue && !frame.includes(shot.actor),
      frame,
      path: move.firstChild.checked ? route : undefined,
    });
    if (pin.firstChild.checked)
      for (const s of film.shots.slice(index + 1)) {
        if (s.scene !== shot.scene) break;
        s.frame = [...frame];
      }
    modal().close();
    done();
  });
  save.className = 'primary';
  popup(
    'Stage shot ' + (index + 1),
    box(
      node('strong', 'In frame · up to four'),
      controls,
      node('small', 'Untick a speaker for an off-screen line.'),
      pin,
      group,
      row(
        select(shot.dialogue ? 'Listener' : 'Face or approach', 'listener', other),
        select(
          'Reaction',
          'reaction',
          ['Automatic', 'Glance', 'Nod', 'Flinch', 'Listen', 'Think', 'Sigh', 'Laugh', 'Still'],
          'Automatic'
        )
      ),
      row(
        select('Opponent', 'partner', other),
        select('Defence', 'defence', ['Block', 'Dodge', 'Counter'], 'Block')
      ),
      row(
        select('Story prop', 'prop', [['Automatic', ''], 'None', 'Datapad', 'Crystal', 'Canister']),
        select('Give to', 'holder', [['Keep owner', ''], ['Table', '@table'], ...names])
      ),
      ...(shot.stage
        ? [
            node(
              'small',
              shot.stage.kind +
                ' · ' +
                [...new Set([shot.stage.from, shot.stage.holder])]
                  .map((s) => (s === '@table' ? 'Table' : s))
                  .join(' → ')
            ),
          ]
        : []),
      move,
      canvas,
      node('small', 'Drag A and B to set start and finish. The actor stays at B after the cut.'),
      row(
        choose('Move', names, route.actor, (v) => (route.actor = v)),
        choose(
          'Face',
          [
            ['Camera', '0'],
            ['Left', '-1.57'],
            ['Right', '1.57'],
            ['Away', '3.14'],
          ],
          String(route.yaw),
          (v) => (route.yaw = Number(v))
        )
      ),
      message,
      row(reset, save)
    )
  );
}
