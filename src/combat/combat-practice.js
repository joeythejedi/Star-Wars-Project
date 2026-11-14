import { arenaBonuses } from '../modes/arena/survival-arena-rules.js';
import { createArenaReport } from '../modes/arena/arena-report.js';
export const practiceTargets = {
  droid: { name: 'Training droid', type: 'troop', id: 'droid' },
  shield: { name: 'Shielded droideka', type: 'troop', id: 'droideka' },
  rival: { name: 'Saber rival · Maul', type: 'hero', id: 'maul' },
};
export function createCombatPractice(api) {
  const target = practiceTargets[api.practice.target] || practiceTargets.droid;
  const status = document.createElement('section');
  status.className = 'practice-status';
  status.style.cssText =
    'position:fixed;top:14px;left:50%;transform:translateX(-50%);background:#10202eec;border:1px solid #91bdce;padding:12px 18px;color:#e9f6ff;font:13px/1.6 system-ui;z-index:8;pointer-events:none;max-width:540px';
  document.body.append(status);
  const style = document.createElement('style');
  style.textContent =
    '.game-paused .practice-status{display:none}.arena-mode #hud .mission,.arena-mode .operation-progress{display:none!important}';
  document.head.append(style);
  let report = createArenaReport(),
    elapsed = 0,
    respawn = 0;
  function spawn() {
    api.spawn(target, api.practicePoint(), { wave: 1, health: 1, damage: 1 });
  }
  const controller = {
    reset() {
      api.clearRound();
      api.resetStats();
      api.apply(arenaBonuses(), arenaBonuses(), 'reset');
      api.recover(100000, 100);
      report = createArenaReport();
      elapsed = respawn = 0;
      spawn();
    },
    update(dt) {
      elapsed += dt;
      if (!api.living().length) {
        respawn += dt;
        if (respawn >= 2) {
          api.clearRound();
          spawn();
          respawn = 0;
        }
      }
      const summary = report.snapshot({ wave: 1, cleared: 0, stacks: {} }),
        stats = api.stats();
      status.textContent = `PRACTICE · ${target.name} · ${api.practice.live ? 'REACTIVE' : 'PASSIVE'} · You cannot be defeated\nHealth damage ${summary.damage} · Shots ${stats.shots} · Parries ${stats.parries} · Damage received ${Math.round(stats.damageTaken)} · Esc to reset or leave`;
      status.style.whiteSpace = 'pre-line';
    },
    reapply() {
      api.apply(arenaBonuses(), arenaBonuses(), 'refresh');
    },
    get bonuses() {
      return arenaBonuses();
    },
    get phase() {
      return 'practice';
    },
    get wave() {
      return 1;
    },
    get cleared() {
      return 0;
    },
    outgoing() {
      return 1;
    },
    incoming(amount) {
      return amount;
    },
    safeguard(amount, hp) {
      return Math.min(amount, Math.max(0, hp - 1));
    },
    defeated() {},
    parry() {},
    recordHit(enemy, amount) {
      report.hit(enemy, amount);
    },
    summary() {
      return report.snapshot({ wave: 1, cleared: 0, stacks: {} });
    },
    finish() {
      status.hidden = true;
      return 0;
    },
    dispose() {
      status.remove();
      style.remove();
    },
  };
  return controller;
}
