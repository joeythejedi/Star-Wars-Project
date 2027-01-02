import { arenaBonuses } from '../modes/arena/survival-arena-rules.js';
import { createArenaReport } from '../modes/arena/arena-report.js';
import { practiceTargets, drills, recordPractice } from '../modes/training/practice-drills.js';

export function createCombatPractice(api) {
  const setup = api.practice;
  const rivals = setup.labRivals;
  const target = practiceTargets[setup.target] || practiceTargets.droid;
  const drill = drills[setup.drill] || drills.free;
  const status = document.createElement('section');
  status.className = 'practice-status';
  status.innerHTML = '<strong></strong><progress></progress><span></span><small></small>';
  const [title, progress, statsLine, hint] = status.children;
  title.textContent = drill.name + ' · ' + target.name;
  progress.setAttribute('aria-label', drill.name);
  progress.max = drill.goal || drill.duration || 1;
  progress.hidden = !drill.goal && !drill.duration;
  if (!rivals) document.body.append(status);
  const bonuses = arenaBonuses();
  let report, elapsed, respawn, started, defeats, ended, nextPaint;
  function spawn() {
    if (rivals) {
      rivals.forEach((id, i) =>
        api.spawn({ type: 'hero', id }, api.practicePoint(i ? 2.55 : -2.55), {
          wave: 1,
          health: 0.55,
          damage: 1,
        })
      );
      return;
    }
    api.spawn(target, api.practicePoint(), { wave: 1, health: 1, damage: 1 });
  }
  const summary = () => report.snapshot({ wave: 1, cleared: 0, stacks: {} });
  function paint() {
    if (rivals) return;
    const stats = api.stats();
    const guard = setup.drill === 'guard';
    const count = guard ? stats.parries : defeats;
    progress.value = drill.duration ? elapsed : count;
    const time = drill.duration
      ? Math.ceil(drill.duration - elapsed) + 's left'
      : elapsed.toFixed(1) + 's';
    const objective = drill.goal
      ? `${count} / ${drill.goal} ${guard ? 'parries' : 'defeated'}`
      : defeats + ' defeated';
    statsLine.textContent = `${time} · ${objective} · ${summary().damage} damage · ${guard ? Math.round(stats.damageTaken) + ' taken' : stats.parries + ' parries'}`;
    hint.textContent = !started
      ? 'Hit your target to begin'
      : respawn > 0
        ? 'Target respawning'
        : guard
          ? 'Guard just before impact'
          : (setup.live ? 'Reactive' : 'Passive') + ' · Esc for training options';
  }
  return {
    reset() {
      api.clearRound();
      api.resetStats();
      api.apply(bonuses, bonuses, 'reset');
      api.recover(100000, 100);
      report = createArenaReport();
      elapsed = respawn = defeats = nextPaint = 0;
      ended = false;
      started = !['damage', 'sprint'].includes(setup.drill);
      status.hidden = false;
      spawn();
      paint();
    },
    update(dt) {
      if (ended) return;
      if (rivals) {
        if (!api.living().length) {
          ended = true;
          api.completePractice('Both opponents defeated. Replay to try another approach.');
        }
        return;
      }
      if (started) elapsed += dt;
      const count = setup.drill === 'guard' ? api.stats().parries : defeats;
      if ((drill.goal && count >= drill.goal) || (drill.duration && elapsed >= drill.duration)) {
        ended = true;
        const score = drill.duration
          ? summary().damage
          : Math.max(0.1, Math.round(elapsed * 10) / 10);
        api.completePractice(recordPractice(setup, score));
        return;
      }
      if (!api.living().length) {
        respawn += dt;
        if (respawn >= 1.25) {
          api.clearRound();
          spawn();
          respawn = 0;
        }
      }
      nextPaint -= dt;
      if (nextPaint <= 0) {
        paint();
        nextPaint = 0.1;
      }
    },
    reapply() {
      api.apply(bonuses, bonuses, 'refresh');
    },
    bonuses,
    phase: 'practice',
    wave: 1,
    cleared: 0,
    outgoing() {
      return 1;
    },
    incoming(amount) {
      return amount;
    },
    safeguard(amount, hp) {
      return rivals ? amount : Math.min(amount, Math.max(0, hp - 1));
    },
    defeated() {
      defeats++;
    },
    parry() {},
    recordHit(enemy, amount) {
      if (amount > 0) started = true;
      report.hit(enemy, amount);
    },
    summary,
    finish() {
      status.hidden = true;
      return 0;
    },
    dispose() {
      status.remove();
    },
  };
}
