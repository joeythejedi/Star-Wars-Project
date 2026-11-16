import {
  createSlicingBoard,
  traceSlicingCircuit,
  circuitPorts,
  slicingRules,
} from '../legacy/slicing-circuit.js';
import { fieldChallengeKinds as kinds } from './field-challenge-content.js';
import {
  createLightGrid,
  toggleLightGrid,
  lightGridHint,
  createTerminalPuzzle,
  terminalPuzzleInput,
  stepTerminalPuzzle,
} from './field-puzzle-rules.js';
import { drawLightGrid, drawTerminalPuzzle } from './field-puzzle-view.js';
const terminalKinds = new Set([
  'memory',
  'frequency',
  'timing',
  'cargo',
  'valves',
  'signal',
  'cipher',
  'breaker',
  'manifest',
  'patrol',
  'reactor',
]);
let holoModules;
function loadHoloBattle() {
  return (holoModules ||= Promise.all([
    import('../legacy/holo-battle.js'),
    import('../legacy/holo-battle-view.js'),
  ]).catch((error) => {
    holoModules = null;
    throw error;
  }));
}
export function createFieldChallenges(onResult) {
  const panel = document.createElement('section');
  panel.className = 'field-challenge';
  panel.hidden = true;
  panel.innerHTML =
    '<div class="field-challenge-card" role="dialog" aria-modal="true" aria-labelledby="field-title"><p class="eyebrow">FIELD OBJECTIVE / BATTLE PAUSED</p><h2 id="field-title"></h2><p id="field-instructions"></p><canvas width="800" height="440" tabindex="0" aria-label="Interactive field challenge"></canvas><p id="field-progress" role="status"></p><button class="primary" id="field-begin">Begin challenge</button><button id="field-bypass">Stay in 3D · defend this position</button><div id="field-grid-tools" hidden><button id="field-hint">Hint · H</button><button id="field-undo">Undo · U</button><button id="field-reset">Reset grid · R</button><p id="field-hint-copy" role="status"></p></div><button id="field-pause" hidden>Pause · P</button><button id="field-abort">Return to battle · objective unfinished</button></div>';
  document.body.append(panel);
  const canvas = panel.querySelector('canvas'),
    ctx = canvas.getContext('2d'),
    keys = new Set();
  let active = false,
    running = false,
    kind = 'splice',
    elapsed = 0,
    previous = 0,
    raf = 0,
    seed = 1,
    data = {},
    generation = 0,
    paused = false,
    holoEngine,
    holoView;
  const status = panel.querySelector('#field-progress');
  const hintCopy = panel.querySelector('#field-hint-copy');
  function gridAction(action) {
    if (!active || kind !== 'puzzle') return;
    if (action === 'hint') {
      const hint = lightGridHint(data.lights, ++data.hints);
      hintCopy.textContent = hint.text;
      data.hintIndex = hint.index;
    } else if (running && !paused) {
      if (action === 'undo' && data.history.length) data.lights = data.history.pop();
      if (action === 'reset') {
        data.history = [];
        data.lights = [...data.initial];
      }
      data.hintIndex = undefined;
      if (data.hints >= 3)
        hintCopy.textContent = 'Grid changed · press H for a hint for this board.';
    }
    ctx.fillStyle = '#0c1722';
    ctx.fillRect(0, 0, 800, 440);
    drawLightGrid(ctx, data.lights, data.hintIndex);
    text(`${Math.max(0, Math.ceil(65 - elapsed))}s`, 740, 28, 18);
    panel.querySelector('#field-undo').disabled = !data.history.length;
  }
  panel.querySelector('#field-hint').onclick = () => gridAction('hint');
  panel.querySelector('#field-undo').onclick = () => gridAction('undo');
  panel.querySelector('#field-reset').onclick = () => gridAction('reset');
  function togglePause() {
    if (!active || !running) return;
    paused = !paused;
    keys.clear();
    panel.querySelector('#field-pause').textContent = paused ? 'Resume · P' : 'Pause · P';
    status.textContent = paused
      ? 'PAUSED · P or Resume continues; Escape leaves the objective unfinished.'
      : 'Challenge resumed';
    previous = performance.now();
    if (paused) cancelAnimationFrame(raf);
    else {
      canvas.focus();
      raf = requestAnimationFrame(frame);
    }
  }
  panel.querySelector('#field-pause').onclick = togglePause;
  window.addEventListener('blur', () => {
    if (active && running && !paused) togglePause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active && running && !paused) togglePause();
  });

  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let slicingOptions = {};
  function slicingLayout() {
    const size = Math.min(90, 280 / data.board.height);
    return { size, left: (800 - data.board.width * size) / 2, top: 70 };
  }
  function submitSlicing() {
    if (elapsed >= data.rules.seconds) {
      finish(false);
      return;
    }
    if (!traceSlicingCircuit(data.board).complete) {
      elapsed += data.rules.penalty;
      data.feedback = `Broken circuit · ${data.rules.penalty}s security feedback`;
      if (elapsed >= data.rules.seconds) finish(false);
      return;
    }
    data.layer++;
    if (data.layer >= data.rules.layers) {
      finish(true);
      return;
    }
    data.board = createSlicingBoard(random, data.rules.width, data.rules.height);
    data.selection = data.board.inputRow * data.board.width;
    data.feedback = 'Access layer cleared · reroute the next circuit';
  }
  function finish(won, reason = won ? 'complete' : 'failed') {
    if (!active) return;
    active = running = false;
    cancelAnimationFrame(raf);
    panel.hidden = true;
    keys.clear();
    onResult(won, reason);
  }
  function click(event) {
    if (!active || !running || paused) return;
    const bounds = canvas.getBoundingClientRect(),
      x = ((event.clientX - bounds.left) * 800) / bounds.width,
      y = ((event.clientY - bounds.top) * 440) / bounds.height;
    if (kind === 'splice') {
      const { size, left, top } = slicingLayout();
      const col = Math.floor((x - left) / size),
        row = Math.floor((y - top) / size);
      if (col >= 0 && col < data.board.width && row >= 0 && row < data.board.height) {
        data.selection = row * data.board.width + col;
        const tile = data.board.tiles[data.selection];
        tile.rotation = (tile.rotation + 1) % 4;
        data.feedback = '';
      }
    }
    if (kind === 'puzzle') {
      const col = Math.floor((x - 250) / 100),
        row = Math.floor((y - 70) / 100);
      if (col >= 0 && col < 3 && row >= 0 && row < 3) toggle(row * 3 + col);
    }
    if (kind === 'duel') keys.add('Mouse0');
    if (kind === 'holo-battle') keys.add(event.button === 2 ? 'Mouse2' : 'Mouse0');
    if (terminalKinds.has(kind)) {
      if (
        ['signal', 'cipher', 'breaker', 'manifest', 'patrol', 'reactor'].includes(kind) &&
        x >= 170 &&
        x < 775 &&
        y >= 140 &&
        y < 360
      ) {
        const col = Math.floor((x - 170) / 155),
          row = Math.floor((y - 140) / 125);
        if ((x - 170) % 155 < 140 && (y - 140) % 125 < 95)
          terminalPuzzleInput(data.terminal, row * 4 + col);
      }
      if (kind === 'memory' && x >= 210 && x < 590 && y >= 55 && y < 345) {
        const col = Math.floor((x - 210) / 200),
          row = Math.floor((y - 55) / 155);
        if ((x - 210) % 200 < 180 && (y - 55) % 155 < 135)
          terminalPuzzleInput(data.terminal, row * 2 + col);
      }
      if (kind === 'valves' && x >= 160 && x < 640 && y >= 65 && y <= 320) {
        const i = Math.floor((x - 160) / 200);
        if ((x - 160) % 200 <= 80) {
          data.terminal.selected = i;
          data.terminal.values[i] = Math.max(0, Math.min(1, 1 - (y - 65) / 255));
        }
      }
      if (kind === 'cargo') {
        const c = Math.floor((x - 172) / 65),
          r = Math.floor((y - 45) / 65),
          d = data.terminal;
        if (c === d.x && Math.abs(r - d.y) === 1) terminalPuzzleInput(d, r < d.y ? 'up' : 'down');
        else if (r === d.y && Math.abs(c - d.x) === 1)
          terminalPuzzleInput(d, c < d.x ? 'left' : 'right');
      }
      if (kind === 'timing') terminalPuzzleInput(data.terminal, 'submit');
      if (kind === 'frequency') {
        data.terminal.needle = Math.max(0, Math.min(1, (x - 80) / 640));
        keys.add('Mouse0');
      }
    }
  }
  function toggle(index) {
    data.history.push([...data.lights]);
    if (data.history.length > 128) data.history.shift();
    data.lights = toggleLightGrid(data.lights, index);
    data.hintIndex = undefined;
    if (data.hints >= 3) hintCopy.textContent = 'Grid changed · press H for a hint for this board.';
    panel.querySelector('#field-undo').disabled = false;
  }
  function key(event, down) {
    if (!active) return;
    if (event.ctrlKey || event.metaKey || event.code === 'F5') return;
    if (event.code === 'Tab') {
      if (down) {
        const stops = [...panel.querySelectorAll('button, canvas')].filter(
          (el) => !el.hidden && !el.disabled && !el.closest('[hidden]')
        );
        const i = stops.indexOf(document.activeElement);
        stops[(i + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    // Focused buttons own their native activation; Enter must not force the Begin action.
    if (['Enter', 'Space'].includes(event.code) && event.target?.closest?.('button')) {
      if (!down) keys.delete(event.code);
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.code === 'Escape' && down) {
      finish(false, 'abort');
      return;
    }
    if (down && !event.repeat && event.code === 'KeyP') {
      togglePause();
      return;
    }
    if (
      down &&
      !event.repeat &&
      kind === 'puzzle' &&
      ['KeyH', 'KeyU', 'KeyR'].includes(event.code)
    ) {
      gridAction({ KeyH: 'hint', KeyU: 'undo', KeyR: 'reset' }[event.code]);
      return;
    }
    if (paused) return;
    down ? keys.add(event.code) : keys.delete(event.code);
    if (down && !running && (event.code === 'Enter' || event.code === 'Space')) {
      panel.querySelector('#field-begin').click();
      return;
    }
    if (down && !event.repeat && running) {
      if (kind === 'splice') {
        const { width, height } = data.board;
        let row = Math.floor(data.selection / width),
          col = data.selection % width;
        if (event.code === 'ArrowLeft') col = Math.max(0, col - 1);
        if (event.code === 'ArrowRight') col = Math.min(width - 1, col + 1);
        if (event.code === 'ArrowUp') row = Math.max(0, row - 1);
        if (event.code === 'ArrowDown') row = Math.min(height - 1, row + 1);
        data.selection = row * width + col;
        if (event.code === 'Space') {
          const tile = data.board.tiles[data.selection];
          tile.rotation = (tile.rotation + 1) % 4;
          data.feedback = '';
        }
        if (event.code === 'Enter') submitSlicing();
      }
      if (terminalKinds.has(kind)) {
        const dir = {
          KeyA: 'left',
          ArrowLeft: 'left',
          KeyD: 'right',
          ArrowRight: 'right',
          KeyW: 'up',
          ArrowUp: 'up',
          KeyS: 'down',
          ArrowDown: 'down',
        }[event.code];
        if (
          [
            'cargo',
            'valves',
            'signal',
            'cipher',
            'breaker',
            'manifest',
            'patrol',
            'reactor',
          ].includes(kind) &&
          dir
        )
          terminalPuzzleInput(data.terminal, dir);
        if (['cargo', 'signal', 'patrol', 'reactor'].includes(kind) && event.code === 'KeyR')
          terminalPuzzleInput(data.terminal, 'reset');
        if (
          ['signal', 'cipher', 'breaker', 'manifest', 'patrol', 'reactor'].includes(kind) &&
          /^Digit[1-8]$/.test(event.code)
        )
          terminalPuzzleInput(data.terminal, Number(event.code.slice(5)) - 1);
        if (kind === 'memory' && /^Digit[1-4]$/.test(event.code))
          terminalPuzzleInput(data.terminal, Number(event.code.slice(5)) - 1);
        if (['Space', 'Enter'].includes(event.code)) terminalPuzzleInput(data.terminal, 'submit');
      }
      if (kind === 'puzzle' && /^Digit[1-9]$/.test(event.code))
        toggle(Number(event.code.slice(5)) - 1);
    }
  }
  window.addEventListener('keydown', (e) => key(e, true), true);
  window.addEventListener('keyup', (e) => key(e, false), true);
  canvas.addEventListener('pointerdown', click);
  canvas.addEventListener('contextmenu', (e) => {
    if (active) e.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!active || kind !== 'holo-battle') return;
    const bounds = canvas.getBoundingClientRect();
    data.aim = {
      x: ((event.clientX - bounds.left) * canvas.width) / bounds.width,
      y: ((event.clientY - bounds.top) * canvas.height) / bounds.height,
    };
  });
  window.addEventListener('pointerup', (event) =>
    keys.delete(event.button === 2 ? 'Mouse2' : 'Mouse0')
  );
  window.addEventListener('pointercancel', () => {
    keys.delete('Mouse0');
    keys.delete('Mouse2');
  });
  panel.querySelector('#field-bypass').onclick = () => {
    if (active && !running && slicingOptions.allowBypass) finish(false, 'field-bypass');
  };
  panel.querySelector('#field-abort').onclick = () => finish(false, 'abort');
  panel.querySelector('#field-begin').onclick = () => {
    if (!active || running || panel.querySelector('#field-begin').disabled) return;
    running = true;
    panel.querySelector('#field-pause').hidden = false;
    panel.querySelector('#field-bypass').hidden = true;
    panel.querySelector('#field-begin').hidden = true;
    canvas.focus();
    previous = performance.now();
    raf = requestAnimationFrame(frame);
  };
  function initialize() {
    data = {};
    elapsed = 0;
    if (kind === 'splice') {
      data.rules = slicingRules(slicingOptions.difficulty, slicingOptions.training);
      data.board = createSlicingBoard(random, data.rules.width, data.rules.height);
      data.selection = data.board.inputRow * data.board.width;
      data.layer = 0;
      data.feedback = '';
    }
    if (kind === 'precision') {
      data.needle = 0.5;
      data.stable = 0;
    }
    if (kind === 'puzzle') {
      data.lights = createLightGrid(random);
      data.initial = [...data.lights];
      data.history = [];
      data.hints = 0;
    }
    if (terminalKinds.has(kind))
      data.terminal = createTerminalPuzzle(kind, random, slicingOptions.difficulty);
    if (kind === 'holo-battle' && holoEngine)
      data.battle = holoEngine.createHoloBattle({ ...slicingOptions, token: seed });
    if (kind === 'maze') {
      data.x = 0;
      data.y = 0;
      data.tick = 0;
      data.cells = Array.from({ length: 77 }, () => [true, true, true, true]);
      const seen = new Set([0]),
        stack = [0];
      while (stack.length) {
        const n = stack.at(-1),
          x = n % 11,
          y = Math.floor(n / 11),
          moves = [
            [1, 0, 1, 3],
            [-1, 0, 3, 1],
            [0, 1, 2, 0],
            [0, -1, 0, 2],
          ].filter(
            ([dx, dy]) =>
              x + dx >= 0 &&
              x + dx < 11 &&
              y + dy >= 0 &&
              y + dy < 7 &&
              !seen.has((y + dy) * 11 + x + dx)
          );
        if (!moves.length) {
          stack.pop();
          continue;
        }
        const [dx, dy, a, b] = moves[Math.floor(random() * moves.length)],
          next = (y + dy) * 11 + x + dx;
        data.cells[n][a] = false;
        data.cells[next][b] = false;
        seen.add(next);
        stack.push(next);
      }
    }
    if (kind === 'flight') {
      Object.assign(data, {
        x: 400,
        shots: [],
        incoming: [],
        kills: 0,
        lives: 3,
        fire: 0,
        spawn: 1,
        invulnerable: 0,
        targetX: 400,
        respawn: 0,
        lastKillX: 400,
      });
    }
    if (kind === 'duel')
      Object.assign(data, {
        x: 220,
        enemyX: 580,
        hp: 60,
        enemyHP: 100,
        attack: 0,
        enemyClock: 2,
        warning: 0,
        flash: 0,
      });
  }
  function text(message, x, y, size = 18, color = '#e3ecf3') {
    ctx.fillStyle = color;
    ctx.font = `${size}px system-ui`;
    ctx.textAlign = 'center';
    ctx.fillText(message, x, y);
  }
  function frame(now) {
    if (!active || !running || paused) return;
    const dt = Math.min(0.04, (now - previous) / 1000);
    previous = now;
    elapsed += dt;
    ctx.fillStyle = '#0c1722';
    ctx.fillRect(0, 0, 800, 440);
    ctx.strokeStyle = '#344957';
    ctx.lineWidth = 2;
    const left = keys.has('KeyA') || keys.has('ArrowLeft'),
      right = keys.has('KeyD') || keys.has('ArrowRight');
    let progress = '',
      limit =
        kind === 'holo-battle'
          ? 100
          : ['memory', 'cargo', 'valves'].includes(kind)
            ? 75
            : kind === 'maze' || kind === 'puzzle'
              ? 65
              : kind === 'flight'
                ? 55
                : 40;
    if (kind === 'splice') {
      limit = data.rules.seconds;
      const { size, left, top } = slicingLayout(),
        trace = traceSlicingCircuit(data.board);
      text(`ACCESS LAYER ${data.layer + 1} / ${data.rules.layers}`, 400, 30, 18, '#9ed6ff');
      text('IN', left - 35, top + (data.board.inputRow + 0.5) * size, 16, '#85e7bc');
      text(
        'OUT',
        left + data.board.width * size + 35,
        top + (data.board.outputRow + 0.5) * size,
        16,
        trace.complete ? '#85e7bc' : '#a8bdd0'
      );
      data.board.tiles.forEach((tile, id) => {
        const x = left + (id % data.board.width) * size,
          y = top + Math.floor(id / data.board.width) * size;
        ctx.fillStyle = id === data.selection ? '#263e54' : '#14232f';
        ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
        ctx.strokeStyle = id === data.selection ? '#f2cd83' : '#496174';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, size - 6, size - 6);
        ctx.strokeStyle = trace.lit.includes(id) ? '#83e4c3' : '#d7af67';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        for (const port of circuitPorts(tile)) {
          const [dx, dy] = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0],
          ][port];
          ctx.beginPath();
          ctx.moveTo(x + size / 2, y + size / 2);
          ctx.lineTo(x + size / 2 + dx * (size / 2 - 7), y + size / 2 + dy * (size / 2 - 7));
          ctx.stroke();
        }
      });
      ctx.lineCap = 'butt';
      text(
        trace.complete
          ? 'CONNECTED · ENTER TO SUBMIT'
          : data.feedback || 'Connect IN to OUT · arrows select · Space / click rotates',
        400,
        405,
        14,
        trace.complete ? '#85e7bc' : '#e4c58c'
      );
      progress = `${data.layer}/${data.rules.layers} access layers cleared · ${data.board.width}×${data.board.height} circuit`;
    }
    if (kind === 'precision') {
      data.needle = Math.max(
        0,
        Math.min(1, data.needle + (Number(right) - Number(left)) * dt * 0.63)
      );
      const target =
        0.5 +
        Math.sin(elapsed * 2.1) * 0.21 +
        Math.sin(elapsed * 5.2) * 0.08 +
        Math.sin(elapsed * 1.13 + 2) * 0.12;
      const good = Math.abs(data.needle - target) < 0.065;
      data.stable = Math.max(0, data.stable + dt * (good ? 1 : -0.23));
      ctx.fillStyle = '#263d50';
      ctx.fillRect(80, 180, 640, 70);
      ctx.fillStyle = '#60adc0';
      ctx.fillRect(80 + (target - 0.065) * 640, 180, 0.13 * 640, 70);
      ctx.fillStyle = '#edc975';
      ctx.fillRect(80 + data.needle * 640 - 3, 165, 6, 100);
      ctx.fillStyle = '#8bcea5';
      ctx.fillRect(80, 310, 640 * Math.min(1, data.stable / 6), 12);
      progress = `Stable ${data.stable.toFixed(1)} / 6 seconds`;
      if (data.stable >= 6) return finish(true);
    }
    if (kind === 'puzzle') {
      drawLightGrid(ctx, data.lights, data.hintIndex);
      progress = `${data.lights.filter(Boolean).length} lights remaining · H hint · U undo · R reset`;
      if (data.lights.every((v) => !v)) return finish(true);
    }
    if (terminalKinds.has(kind)) {
      stepTerminalPuzzle(data.terminal, dt, {
        direction: Number(right) - Number(left),
        vertical:
          Number(keys.has('KeyW') || keys.has('ArrowUp')) -
          Number(keys.has('KeyS') || keys.has('ArrowDown')),
        submit: keys.has('Space') || keys.has('Mouse0'),
      });
      drawTerminalPuzzle(ctx, data.terminal);
      progress = ['signal', 'cipher', 'breaker', 'manifest', 'patrol', 'reactor'].includes(kind)
        ? kind === 'patrol'
          ? `${data.terminal.key ? 'Key secured' : 'Find key'} · ${data.terminal.turn} steps`
          : kind === 'reactor'
            ? `Matched ${data.terminal.values.filter((v, i) => v === data.terminal.target[i]).length}/3`
            : kind === 'signal'
              ? `Route ${data.terminal.visited.map((i) => i + 1).join(' → ')}`
              : kind === 'breaker'
                ? 'Enter to test the load'
                : `Decoded ${data.terminal.round}/${kind === 'manifest' ? 4 : 3}`
        : kind === 'cargo'
          ? `Cargo bays ${Math.min(2, data.terminal.round)}/2`
          : kind === 'valves'
            ? `Balanced ${data.terminal.stable.toFixed(1)}/2s`
            : kind === 'memory'
              ? `Channels restored ${data.terminal.round}/${data.terminal.rounds}`
              : `${kind === 'frequency' ? 'Signals locked' : 'Pins secured'} ${data.terminal.round}/3`;
      if (data.terminal.won) return finish(true);
    }
    if (kind === 'holo-battle') {
      holoEngine.stepHoloBattle(
        data.battle,
        {
          x: Number(right) - Number(left),
          y:
            Number(keys.has('KeyS') || keys.has('ArrowDown')) -
            Number(keys.has('KeyW') || keys.has('ArrowUp')),
          aim: data.aim,
          attack: keys.has('Mouse0') || keys.has('Space') || keys.has('KeyJ'),
          block: keys.has('Mouse2') || keys.has('KeyK'),
          special: keys.has('KeyE'),
        },
        dt
      );
      holoView.drawHoloBattle(ctx, data.battle);
      const s = data.battle.state;
      progress = `Archive simulation · ${data.battle.hero.name} · ${s.kills}/${data.battle.chapter.count} defenders`;
      if (s.status !== 'active') return finish(s.status === 'won');
    }
    if (kind === 'maze') {
      data.tick -= dt;
      if (data.tick <= 0) {
        const dx = Number(right) - Number(left),
          dy =
            Number(keys.has('KeyS') || keys.has('ArrowDown')) -
            Number(keys.has('KeyW') || keys.has('ArrowUp')),
          n = data.y * 11 + data.x;
        let dir = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : dy === -1 ? 0 : -1;
        if (dir >= 0 && !data.cells[n][dir]) {
          data.x += [0, 1, 0, -1][dir];
          data.y += [-1, 0, 1, 0][dir];
        }
        data.tick = 0.12;
      }
      ctx.strokeStyle = '#a2b8c6';
      for (let i = 0; i < 77; i++) {
        const x = 125 + (i % 11) * 50,
          y = 35 + Math.floor(i / 11) * 50;
        ctx.beginPath();
        if (data.cells[i][0]) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + 50, y);
        }
        if (data.cells[i][1]) {
          ctx.moveTo(x + 50, y);
          ctx.lineTo(x + 50, y + 50);
        }
        if (data.cells[i][2]) {
          ctx.moveTo(x, y + 50);
          ctx.lineTo(x + 50, y + 50);
        }
        if (data.cells[i][3]) {
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 50);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#6edda4';
      ctx.fillRect(630, 340, 35, 35);
      ctx.fillStyle = '#f2c875';
      ctx.beginPath();
      ctx.arc(150 + data.x * 50, 60 + data.y * 50, 12, 0, Math.PI * 2);
      ctx.fill();
      progress = 'Reach the green service exit';
      if (data.x === 10 && data.y === 6) return finish(true);
    }
    if (kind === 'flight') {
      data.x = Math.max(35, Math.min(765, data.x + (Number(right) - Number(left)) * dt * 390));
      data.fire -= dt;
      data.spawn -= dt;
      data.respawn = Math.max(0, data.respawn - dt);
      data.invulnerable = Math.max(0, data.invulnerable - dt);
      data.targetX = 400 + Math.sin(elapsed * 1.35 + data.kills * 1.7) * 260;
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = '#829aa3';
        ctx.fillRect((i * 131) % 800, (i * 53 + elapsed * 45) % 440, 2, 2);
      }
      if (keys.has('Space') && data.fire <= 0) {
        data.fire = 0.16;
        data.shots.push({ x: data.x, y: 350 });
      }
      if (data.spawn <= 0 && data.respawn <= 0) {
        data.spawn = 0.85;
        data.incoming.push({ x: data.targetX, y: 75, vx: (data.x - data.targetX) / 1.3 });
      }
      ctx.fillStyle = '#dd7869';
      if (data.respawn <= 0) {
        ctx.fillRect(data.targetX - 22, 55, 44, 18);
        ctx.fillRect(data.targetX - 32, 45, 7, 38);
        ctx.fillRect(data.targetX + 25, 45, 7, 38);
      } else {
        ctx.fillStyle = '#e8bd72';
        ctx.beginPath();
        ctx.arc(data.lastKillX, 65, 35 * (1 - data.respawn / 0.55) + 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const shot of data.shots) {
        shot.y -= dt * 600;
        ctx.fillStyle = '#85d5ff';
        ctx.fillRect(shot.x - 2, shot.y, 4, 16);
        if (
          data.respawn <= 0 &&
          Math.abs(shot.x - data.targetX) < 34 &&
          Math.abs(shot.y - 65) < 24
        ) {
          shot.y = -100;
          data.kills++;
          data.lastKillX = data.targetX;
          data.respawn = 0.55;
        }
      }
      for (const shot of data.incoming) {
        shot.y += dt * 260;
        shot.x += shot.vx * dt;
        ctx.fillStyle = '#ff8271';
        ctx.fillRect(shot.x, shot.y, 4, 15);
        if (
          Math.abs(shot.x - data.x) < 25 &&
          Math.abs(shot.y - 365) < 25 &&
          data.invulnerable <= 0
        ) {
          data.lives--;
          data.invulnerable = 1;
          shot.y = 500;
        }
      }
      data.shots = data.shots.filter((s) => s.y > -30);
      data.incoming = data.incoming.filter((s) => s.y < 470);
      ctx.fillStyle = data.invulnerable > 0 ? '#ffd691' : '#a4d1df';
      ctx.beginPath();
      ctx.moveTo(data.x, 335);
      ctx.lineTo(data.x - 26, 390);
      ctx.lineTo(data.x, 376);
      ctx.lineTo(data.x + 26, 390);
      ctx.closePath();
      ctx.fill();
      progress = `Fighters ${Math.min(8, data.kills)}/8 · Shields ${data.lives}/3`;
      if (data.kills >= 8) return finish(true);
      if (data.lives <= 0) return finish(false);
    }
    if (kind === 'duel') {
      data.attack = Math.max(0, data.attack - dt);
      data.flash = Math.max(0, data.flash - dt);
      data.x = Math.max(60, Math.min(740, data.x + (Number(right) - Number(left)) * dt * 200));
      data.enemyClock -= dt;
      if (Math.abs(data.enemyX - data.x) > 70)
        data.enemyX += Math.sign(data.x - data.enemyX) * dt * 95;
      if ((keys.has('KeyJ') || keys.has('Mouse0')) && data.attack <= 0) {
        data.attack = 0.35;
        data.flash = 0.15;
        if (Math.abs(data.enemyX - data.x) < 110) data.enemyHP -= 15;
      }
      if (data.enemyClock < 0.7) data.warning = Math.max(0.01, data.enemyClock);
      if (data.enemyClock <= 0) {
        if (Math.abs(data.enemyX - data.x) < 115 && !keys.has('KeyK')) data.hp -= 15;
        data.enemyClock = 1.9;
        data.warning = 0;
      }
      ctx.fillStyle = '#344654';
      ctx.fillRect(0, 360, 800, 80);
      for (const [x, color] of [
        [data.x, '#8dc6e7'],
        [data.enemyX, data.warning ? '#ffc36b' : '#ce796d'],
      ]) {
        ctx.fillStyle = color;
        ctx.fillRect(x - 16, 240, 32, 110);
        ctx.beginPath();
        ctx.arc(x, 220, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      if (keys.has('KeyK')) {
        ctx.strokeStyle = '#85d7e5';
        ctx.beginPath();
        ctx.arc(data.x, 280, 45, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      if (data.flash > 0) {
        ctx.strokeStyle = '#d7f8ff';
        ctx.beginPath();
        ctx.moveTo(data.x, 280);
        ctx.lineTo(data.enemyX, 260);
        ctx.stroke();
      }
      progress = `Your health ${Math.max(0, data.hp)} · Guard ${Math.max(0, data.enemyHP)}`;
      if (data.warning) text('INCOMING STRIKE — BLOCK OR MOVE', 400, 90, 20, '#ffd18c');
      if (data.enemyHP <= 0) return finish(true);
      if (data.hp <= 0) return finish(false);
    }
    if (kind !== 'holo-battle') text(`${Math.max(0, Math.ceil(limit - elapsed))}s`, 740, 28, 18);
    status.textContent = progress;
    if (elapsed >= limit) return finish(false);
    raf = requestAnimationFrame(frame);
  }
  return {
    async open(type, token = 1, options = {}) {
      const request = ++generation;
      cancelAnimationFrame(raf);
      paused = false;
      slicingOptions = options;
      kind = kinds[type] ? type : 'splice';
      seed = token || 1;
      active = true;
      running = false;
      keys.clear();
      canvas.width = 800;
      canvas.height = 440;
      hintCopy.textContent = '';
      panel.querySelector('#field-grid-tools').hidden = kind !== 'puzzle';
      panel.querySelector('#field-pause').hidden = true;
      panel.querySelector('#field-pause').textContent = 'Pause · P';
      panel.querySelector('#field-begin').disabled = false;
      panel.dataset.kind = kind;
      if (kind === 'holo-battle') data = {};
      else initialize();
      panel.querySelector('#field-title').textContent = kinds[kind][0];
      panel.querySelector('#field-instructions').textContent =
        kinds[kind][1] +
        (kind === 'splice'
          ? ` ${data.rules.layers} layers · ${data.rules.seconds}s total · ${data.rules.penalty}s penalty per broken submission.`
          : '');
      panel.querySelector('#field-begin').hidden = false;
      panel.querySelector('#field-bypass').hidden = !options.allowBypass;
      status.textContent =
        'Complete this objective to resume battle. Failure costs half your current health and calls a large ambush (except in training). Escape leaves the objective unfinished without a penalty.';
      ctx.fillStyle = '#0c1722';
      ctx.fillRect(0, 0, 800, 440);
      panel.hidden = false;
      panel.querySelector('#field-begin').focus();
      if (kind === 'puzzle') {
        panel.querySelector('#field-undo').disabled = true;
        drawLightGrid(ctx, data.lights);
      }
      if (kind === 'holo-battle') {
        panel.querySelector('#field-begin').disabled = true;
        status.textContent = 'Loading the archived combat simulation…';
        try {
          const modules = await loadHoloBattle();
          if (!active || request !== generation) return;
          [holoEngine, holoView] = modules;
          initialize();
          canvas.width = data.battle.width;
          canvas.height = data.battle.height;
          holoView.drawHoloBattle(ctx, data.battle);
          panel.querySelector('#field-begin').disabled = false;
          status.textContent = `Archive pilot: ${data.battle.hero.name}. This simulation does not change classic saves. ${options.training ? 'Safe training: no failure penalty.' : 'Failure costs half your current health and calls an ambush. Escape leaves without a penalty.'}`;
          panel.querySelector('#field-begin').focus();
        } catch {
          if (!active || request !== generation) return;
          status.textContent =
            'The archive could not load. Return to battle and try again, or choose the 3D defence option. No penalty has been applied.';
          panel.querySelector('#field-abort').focus();
        }
      }
    },
    get active() {
      return active;
    },
  };
}
