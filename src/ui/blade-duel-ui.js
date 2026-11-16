import {
  duelTargetHint,
  duelProgress,
  duelDefenceFeedback,
  duelResultLabel,
} from './blade-duel-readout.js';
import { bladeDuelNames } from '../combat/blade-duel-rules.js';
const hints = {
  sequence: 'Guard twice: match the first arrow on beat one, then the second on beat two',
  tempo: 'Click / Space in each of the three gold beat windows',
  sidestep: 'A / S / D into the blue lane, then click / Space in the gold counter window',
  clash: 'Break the saber lock · click repeatedly for five seconds',
  targets: 'Place three strikes, then defend · targets grow smaller each exchange',
  parry: 'Click when the moving blade reaches the gold centre',
  guard: 'Match the incoming strike · W ↑ · D → · S ↓ · A ←',
  footwork: 'Dodge into the blue opening · wait out amber feints before moving',
  riposte: 'Click / Space twice: first parry in gold, then counter in blue',
  feint: 'Ignore the amber false strike. Match the final blue arrow with WASD or arrows',
};
export function createBladeDuelUI({ action, pause = () => {} }) {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('../../styles/blade-duel.css', import.meta.url).href;
  document.head.append(style);
  const root = document.createElement('section');
  root.className = 'blade-duel';
  root.hidden = true;
  root.setAttribute('aria-label', 'Cinematic blade duel');
  root.innerHTML =
    '<header><h2 aria-live="polite"></h2><p class="duel-hint"></p><p class="duel-status" aria-live="off"></p></header><button class="duel-pause">Pause / Esc</button><div class="duel-area"><svg viewBox="0 0 1600 900" aria-hidden="true"></svg></div><div class="duel-options"></div><div class="duel-score"></div>';
  document.body.append(root);
  const area = root.querySelector('.duel-area'),
    svg = root.querySelector('svg'),
    options = root.querySelector('.duel-options');
  let state = null,
    localId,
    seq = 0,
    key = '',
    focusBefore,
    cursor = { x: 0.5, y: 0.5 };
  root.querySelector('.duel-pause').onclick = pause;
  const send = (a) => {
    if (state && !root.hidden) action(state.id, { seq: ++seq, ...a });
  };
  function click(e) {
    if (root.hidden || e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const r = area.getBoundingClientRect();
    send({ type: 'click', x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  }
  root.addEventListener('pointerdown', click);
  function keys(e) {
    if (root.hidden || e.code === 'Escape' || e.code === 'Tab') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.target?.tagName === 'BUTTON' && ['Enter', 'Space'].includes(e.code)) {
      e.target.click();
      return;
    }
    const dirs = {
      KeyW: 'up',
      ArrowUp: 'up',
      KeyD: 'right',
      ArrowRight: 'right',
      KeyS: 'down',
      ArrowDown: 'down',
      KeyA: 'left',
      ArrowLeft: 'left',
    };
    if (state?.kind === 'targets' && dirs[e.code]) {
      cursor.x = Math.max(
        0.07,
        Math.min(
          0.93,
          cursor.x + (dirs[e.code] === 'right' ? 0.05 : dirs[e.code] === 'left' ? -0.05 : 0)
        )
      );
      cursor.y = Math.max(
        0.08,
        Math.min(
          0.92,
          cursor.y + (dirs[e.code] === 'down' ? 0.05 : dirs[e.code] === 'up' ? -0.05 : 0)
        )
      );
    } else if (['guard', 'feint', 'sequence'].includes(state?.kind) && dirs[e.code])
      send({ type: 'guard', direction: dirs[e.code] });
    else if (
      ['footwork', 'sidestep'].includes(state?.kind) &&
      ['KeyA', 'KeyS', 'KeyD'].includes(e.code)
    )
      send({ type: 'lane', lane: ['KeyA', 'KeyS', 'KeyD'].indexOf(e.code) });
    else if (e.code === 'Space' || e.code === 'Enter') send({ type: 'click', ...cursor });
  }
  window.addEventListener('keydown', keys, true);
  function mouse(e) {
    if (root.hidden) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.gamepad && e.button === 0) send({ type: 'click', ...cursor });
  }
  window.addEventListener('mousedown', mouse, true);
  function node(tag, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  }
  return {
    root,
    setSequence(value) {
      if (Number.isSafeInteger(value)) seq = Math.max(seq, value);
    },
    update(d, id, paused = false) {
      const active = d && !d.done && !paused;
      const opening = active && root.hidden;
      if (active && root.hidden) {
        if (state?.id !== d.id) focusBefore = document.activeElement;
        document.exitPointerLock?.();
      }
      const ended = !active && !paused && (!d || d.done) && !root.hidden;
      root.hidden = !active;
      if (opening) {
        area.tabIndex = 0;
        area.focus({ preventScroll: true });
      }
      if (ended) {
        const panel = document.querySelector(
          '#result:not([hidden]),#online-panel:not([hidden]),dialog[open]'
        );
        const choices = [...(panel?.querySelectorAll('button,a,input') || [])].filter(
          (el) => !el.disabled && el.getClientRects().length && !el.closest('[hidden]')
        );
        const target =
          choices.find((el) => ['retry', 'rematch'].includes(el.id)) ||
          choices[0] ||
          document.querySelector('canvas') ||
          focusBefore;
        if (target) {
          if (target.tagName === 'CANVAS' && !target.hasAttribute('tabindex')) target.tabIndex = 0;
          target.focus?.({ preventScroll: true });
        }
      }
      document.body.classList.toggle('blade-dueling', !!d && !d.done);
      state = d;
      localId = id;
      if (!active) {
        key = '';
        return;
      }
      const me = d.fighters.findIndex((f) => f.id === id),
        observer = me < 0;
      if (root.querySelector('h2').textContent !== bladeDuelNames[d.kind])
        root.querySelector('h2').textContent = bladeDuelNames[d.kind];
      root.querySelector('.duel-hint').textContent =
        d.kind === 'targets' ? duelTargetHint(d) : hints[d.kind];
      let status = 'Battle frozen · get ready';
      if (d.phase === 'clash')
        status = `${d.overtime ? 'OVERTIME · ' : ''}${Math.max(0, 5 - d.phaseTime).toFixed(1)}s · CLICK / SPACE`;
      if (d.phase === 'place')
        status = `${d.fighters[d.attacker].name || d.fighters[d.attacker].hero} attacks · ${d.circles.length}/${d.count} marks · ${Math.max(0, 5 - d.phaseTime).toFixed(1)}s`;
      if (d.phase === 'defend')
        status = `${d.fighters[1 - d.attacker].name || d.fighters[1 - d.attacker].hero} defends · ${d.circles.filter((c) => !c.hit).length} left · ${Math.max(0, Math.max(2.4, 5 - d.turn * 0.18) - d.phaseTime).toFixed(1)}s`;
      if (d.phase === 'exchange')
        status =
          (observer ? 'Watch the exchange' : d.defender === me ? 'YOUR DEFENCE' : 'YOUR ATTACK') +
          ' · ' +
          (d.kind === 'riposte'
            ? d.riposteReady
              ? 'COUNTER · BLUE WINDOW'
              : 'PARRY · GOLD WINDOW'
            : d.kind === 'feint'
              ? d.phaseTime < 0.8
                ? 'FEINT · WAIT'
                : 'GUARD ' + { up: '↑', right: '→', down: '↓', left: '←' }[d.direction]
              : d.kind === 'parry'
                ? 'Time your parry'
                : d.kind === 'guard'
                  ? { up: '↑', right: '→', down: '↓', left: '←' }[d.direction]
                  : d.feint && d.phaseTime < 0.75
                    ? 'FEINT · HOLD'
                    : 'MOVE TO THE BLUE GAP');
      if (d.phase === 'exchange' && ['tempo', 'sequence', 'sidestep'].includes(d.kind))
        status =
          (d.defender === me ? 'YOUR DEFENCE' : 'YOUR ATTACK') +
          ' · ' +
          (d.kind === 'tempo'
            ? `BEAT ${d.beats + 1}/3`
            : d.kind === 'sequence'
              ? `GUARD ${d.beats + 1}/2 · ` +
                { up: '↑', right: '→', down: '↓', left: '←' }[
                  d.beats === 0 ? d.direction : d.secondDirection
                ]
              : d.riposteReady
                ? 'COUNTER · CLICK IN GOLD'
                : 'STEP INTO THE BLUE LANE');
      if (d.phase === 'exchange')
        status = (duelDefenceFeedback(d, me) || status) + ' · ' + duelProgress(d);
      if (d.phase === 'finish') status = duelResultLabel(d, me);
      root.querySelector('.duel-status').textContent = status;
      root.querySelector('.duel-score').textContent =
        d.fighters
          .map(
            (f, i) => (f.name || f.hero) + ': ' + (d.kind === 'clash' ? d.clicks[i] : d.scores[i])
          )
          .join('  ·  ') + (observer ? ' · SPECTATING' : '');
      svg.replaceChildren();
      if (['feint', 'sequence'].includes(d.kind) && d.phase === 'exchange') {
        const n = node('text', {
          x: 800,
          y: 460,
          'text-anchor': 'middle',
          fill: d.phaseTime < 0.8 ? '#e7b873' : '#75dbff',
          'font-size': 100,
        });
        n.textContent = { up: '↑', right: '→', down: '↓', left: '←' }[
          d.kind === 'sequence'
            ? d.beats === 0
              ? d.direction
              : d.secondDirection
            : d.phaseTime < 0.8
              ? d.falseDirection
              : d.direction
        ];
      }
      if (d.kind === 'targets')
        for (const [i, c] of d.circles.entries()) {
          node('circle', {
            cx: c.x * 1600,
            cy: c.y * 900,
            r: d.radius * 900,
            fill: c.hit ? '#36c99466' : '#127caf66',
            stroke: c.hit ? '#9affc8' : '#c3f2ff',
            'stroke-width': 5,
          });
          const label = node('text', {
            x: c.x * 1600,
            y: c.y * 900 + 8,
            'text-anchor': 'middle',
            fill: '#fff',
            'font-size': 28,
          });
          label.textContent = c.hit ? '✓' : i + 1;
        }
      if (
        ['parry', 'riposte', 'tempo', 'sidestep', 'sequence'].includes(d.kind) &&
        d.phase === 'exchange'
      ) {
        node('rect', {
          x: 180,
          y: 420,
          width: 1240,
          height: 50,
          fill: '#102637',
          stroke: '#85cce9',
          'stroke-width': 3,
        });
        node('rect', {
          x:
            180 +
            (1240 *
              ((d.kind === 'tempo'
                ? [0.4, 0.85, 1.3][Math.min(2, d.beats)]
                : d.kind === 'sequence'
                  ? d.beats === 0
                    ? 0.5
                    : 1.15
                  : d.kind === 'sidestep'
                    ? 1.25
                    : d.kind === 'riposte'
                      ? d.riposteReady
                        ? 1.25
                        : 0.65
                      : 0.95) -
                d.skill.window)) /
              1.7,
          y: 415,
          width: (1240 * d.skill.window * 2) / 1.7,
          height: 60,
          fill: d.riposteReady ? '#62c7ed' : '#d3a340',
        });
        node('rect', {
          x: 180 + 1240 * Math.min(1, d.phaseTime / 1.7) - 5,
          y: 395,
          width: 10,
          height: 100,
          fill: '#e7f8ff',
        });
      }
      if (d.kind === 'targets') {
        node('circle', {
          cx: cursor.x * 1600,
          cy: cursor.y * 900,
          r: 9,
          fill: 'none',
          stroke: '#ffd66c',
          'stroke-width': 3,
        });
      }
      const nextKey = d.id + ':' + d.serial + ':' + (d.responded ? 'answered' : 'waiting');
      if (key !== nextKey) {
        key = nextKey;
        options.replaceChildren();
        if (d.phase === 'exchange' && me === d.defender && !d.responded) {
          const labels = ['guard', 'feint', 'sequence'].includes(d.kind)
            ? ['↑ W', '→ D', '↓ S', '← A']
            : ['footwork', 'sidestep'].includes(d.kind)
              ? ['LEFT · A', 'CENTRE · S', 'RIGHT · D']
              : [];
          labels.forEach((label, i) => {
            const b = document.createElement('button');
            b.textContent = label;
            if (['footwork', 'sidestep'].includes(d.kind))
              b.className = i === d.safeLane ? 'safe' : 'danger';
            b.onclick = (e) => {
              e.preventDefault();
              send(
                ['guard', 'feint', 'sequence'].includes(d.kind)
                  ? { type: 'guard', direction: ['up', 'right', 'down', 'left'][i] }
                  : { type: 'lane', lane: i }
              );
            };
            options.append(b);
          });
        }
      }
    },
    dispose() {
      window.removeEventListener('keydown', keys, true);
      window.removeEventListener('mousedown', mouse, true);
      document.body.classList.remove('blade-dueling');
      root.remove();
      style.remove();
      focusBefore?.focus?.();
    },
  };
}
