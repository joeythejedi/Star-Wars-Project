import { modifyArenaWave, soloArenaIntroduction } from './arena-modifiers.js';
import { createArenaReport } from './arena-report.js';
import {
  firstRewardWave,
  rewardAfterPick,
  extraWaveShield,
  arenaWave,
  arenaOffers,
  arenaBonuses,
  recordArena,
  arenaFamilyNames,
} from './survival-arena-rules.js';
export function createSurvivalArena(api) {
  let wave = 0,
    cleared = 0,
    phase = 'idle',
    clock = 0,
    spawnClock = 0,
    queue = [],
    arrivals = [],
    plan = null,
    stacks = {},
    bonuses = arenaBonuses(),
    offered = [],
    rewards = { regular: firstRewardWave, next: firstRewardWave },
    shield = 0,
    counterTime = 0,
    finished = false,
    safeguardUsed = false,
    salvageKills = 0,
    hudClock = 0;
  let report = createArenaReport();
  const status = document.createElement('section');
  status.className = 'arena-run';
  status.hidden = true;
  status.setAttribute('aria-label', 'Arena survival status');
  document.body.append(status);
  const opponents = document.createElement('section');
  opponents.className = 'arena-opponents';
  opponents.hidden = true;
  opponents.setAttribute('aria-label', 'Rival and Kaiju health');
  document.body.append(opponents);
  const dialog = document.createElement('dialog');
  dialog.className = 'arena-rewards';
  dialog.setAttribute('aria-labelledby', 'arena-upgrade-title');
  document.body.append(dialog);
  const style = document.createElement('style');
  style.textContent = `.arena-run p:last-child{display:none}.arena-run{max-width:440px;padding:8px!important}.arena-run h2{font-size:16px!important}.arena-opponents{position:fixed;top:115px;right:18px;width:min(270px,30vw);background:#10202eea;border:1px solid #637c8c;padding:10px;z-index:7;pointer-events:none}.arena-opponents p{margin:5px 0;font-size:12px}.arena-opponents progress{accent-color:#aacebf;width:100%;height:8px}.game-paused .arena-opponents{display:none}.arena-run{position:fixed;top:12px;left:50%;transform:translateX(-50%);width:min(620px,calc(100vw - 36px));background:#10202eea;border:1px solid #c8a66e;padding:12px;z-index:8;pointer-events:none}.game-paused .arena-run{display:none}.arena-run h2{margin:0;font-size:18px;color:#ebc68b}.arena-run p{margin:6px 0;font-size:13px}.arena-run meter{width:100%;height:8px}.arena-rewards{width:min(1000px,94vw);max-height:90vh;overflow:auto;background:#112332;color:#edf3f8;border:1px solid #c8a66e;padding:24px;border-radius:12px}.arena-rewards::backdrop{background:#000a}.arena-rewards .perk-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.arena-rewards button{font:inherit;text-align:left;background:#183344;color:#f0f5fa;border:1px solid #6e96a6;border-radius:7px;padding:18px;cursor:pointer}.arena-rewards strong,.arena-rewards span{display:block;margin-bottom:8px}.arena-rewards button:focus-visible{outline:3px solid #e9c478;outline-offset:3px}.arena-mode #hud .mission,.arena-mode .operation-progress{display:none!important}.arena-mode #boss-status,.arena-mode #encounter-health{display:none!important}.arena-mode #unstuck-hint{top:auto;bottom:120px}.arena-mode #briefing h1{font-size:64px}@media(max-width:700px){.arena-rewards .perk-grid{grid-template-columns:1fr}.arena-run{width:calc(100vw - 28px)}}`;
  document.head.append(style);
  dialog.addEventListener('cancel', (e) => e.preventDefault());
  function save() {
    try {
      api.assertSession();
      recordArena(localStorage, api.key(), {
        waves: cleared,
        kills: api.kills(),
        seconds: Math.round(api.time()),
        upgrades: { ...stacks },
      });
    } catch {}
  }
  function next(picked) {
    wave++;
    safeguardUsed = false;
    salvageKills = 0;
    clock = 0;
    spawnClock = 0;
    phase = 'countdown';
    plan = modifyArenaWave(
      arenaWave(wave, api.rosters, Math.random, api.difficulty?.()),
      api.modifier?.(),
      api.rosters
    );
    plan = soloArenaIntroduction(plan, api.difficulty?.(), api.modifier?.());
    queue = [...plan.members];
    arrivals = [];
    shield = bonuses.shield + extraWaveShield(picked);
    api.clearRound();
    const giant = queue.find((member) => member.type === 'kaiju');
    if (giant) api.prepareGiant?.(giant.id);
    api.notice(`WAVE ${wave} · ${plan.label}`);
  }
  function pick(id) {
    if (phase !== 'upgrade' || !offered.some((p) => p.id === id)) return false;
    const before = bonuses;
    stacks[id] = (stacks[id] || 0) + 1;
    bonuses = arenaBonuses(stacks);
    const after = bonuses;
    api.apply(after, before, id);
    dialog.close();
    api.resume();
    rewards = rewardAfterPick(wave, rewards.regular, stacks, id);
    next(id);
    return true;
  }
  function upgrade(restored = null) {
    cleared = wave;
    save();
    if (!restored) api.recover(18 + bonuses.between, 25);
    if (!restored && wave < rewards.next) {
      next();
      return;
    }
    phase = 'upgrade';
    api.suspend();
    const bonus = wave < rewards.regular;
    offered = arenaOffers(
      stacks,
      Math.random,
      api.allowed,
      api.family?.(),
      bonus,
      restored?.offered
    );
    dialog.replaceChildren();
    const title = document.createElement('h2');
    title.id = 'arena-upgrade-title';
    title.textContent = `Wave ${wave} cleared · ${arenaFamilyNames[api.family?.()] || 'Build your hero'}`;
    const copy = document.createElement('p');
    copy.textContent = bonus
      ? 'Bonus pick · Legendary guaranteed. Your next regular pick is after wave ' +
        rewards.regular +
        '.'
      : 'Choose one of three perks. Your build resets when the run ends.';
    const grid = document.createElement('div');
    grid.className = 'perk-grid';
    offered.forEach((perk) => {
      const b = document.createElement('button');
      b.dataset.perk = perk.id;
      b.dataset.rarity = perk.rarity;
      b.style.borderColor = perk.color;
      b.style.borderTopWidth = '4px';
      const name = document.createElement('strong'),
        text = document.createElement('span'),
        count = document.createElement('small');
      name.textContent = perk.name;
      text.textContent = perk.text;
      count.textContent = `Taken ${stacks[perk.id] || 0}${perk.cap < 100 ? ' / ' + perk.cap : ''}`;
      const family = document.createElement('small');
      family.style.color = perk.color;
      family.textContent = perk.rarity + ' · ' + (arenaFamilyNames[perk.family] || 'Universal');
      b.append(family, name, text, count);
      b.onclick = () => pick(perk.id);
      grid.append(b);
    });
    const build = document.createElement('p');
    build.textContent = `Your build: ${Object.values(stacks).reduce((total, n) => total + n, 0)} upgrades collected. Choose one reward to continue.`;
    dialog.append(title, copy, build, grid);
    if (api.suspendRun) {
      const suspend = document.createElement('button');
      suspend.type = 'button';
      suspend.className = 'arena-suspend';
      suspend.textContent = 'Save run & back to menu';
      const detail = document.createElement('p');
      detail.textContent =
        'Resume this reward choice later. Your build, health and resources are saved. Temporary power effects end.';
      suspend.onclick = () => {
        try {
          api.suspendRun({
            cleared,
            regularWave: rewards.regular,
            stacks: { ...stacks },
            offered: offered.map((p) => p.id),
            report: report.snapshot({ wave, cleared, stacks }),
          });
          phase = 'suspended';
          finished = true;
          dialog.close();
          api.suspendExit();
        } catch {
          detail.textContent =
            'Unable to save this run. Browser storage may be full or unavailable. You can keep playing.';
        }
      };
      dialog.append(detail, suspend);
    }
    dialog.showModal();
    grid.querySelector('button')?.focus();
  }
  const controller = {
    reset(saved = null) {
      status.hidden = false;
      opponents.hidden = true;
      dialog.close();
      wave = cleared = 0;
      stacks = {};
      bonuses = arenaBonuses();
      rewards = { regular: firstRewardWave, next: firstRewardWave };
      report = createArenaReport();
      counterTime = 0;
      hudClock = 1;
      finished = false;
      api.apply(arenaBonuses(), arenaBonuses(), 'reset');
      if (saved) {
        stacks = { ...saved.stacks };
        bonuses = arenaBonuses(stacks);
        wave = cleared = saved.cleared;
        rewards = { regular: saved.regularWave || wave, next: wave };
        report = createArenaReport(saved.report);
        plan = arenaWave(wave, api.rosters, Math.random, api.difficulty?.());
        queue = [];
        arrivals = [];
        api.clearRound();
        api.apply(bonuses, arenaBonuses(), 'restore');
        api.restorePlayer(saved.player);
        upgrade(saved);
      } else next();
    },
    update(dt) {
      if (phase === 'idle' || phase === 'upgrade' || finished) return;
      clock += dt;
      counterTime = Math.max(0, counterTime - dt);
      if (phase === 'countdown' && clock >= 3) {
        phase = 'combat';
        clock = 0;
      }
      if (phase === 'combat') {
        spawnClock -= dt;
        if (queue.length && spawnClock <= 0) {
          const member = queue.shift(),
            point = api.arrival(member);
          arrivals.push({ member, point, left: 2 });
          api.warn(point);
          spawnClock = plan.delay;
        }
        for (const arrival of [...arrivals]) {
          arrival.left -= dt;
          if (arrival.left <= 0) {
            api.spawn(arrival.member, arrival.point, plan);
            arrivals.splice(arrivals.indexOf(arrival), 1);
          }
        }
        if (!queue.length && !arrivals.length && !api.living().length) upgrade();
      }
      hudClock += dt;
      if (hudClock < 0.1) return;
      hudClock = 0;
      status.replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = `ARENA · WAVE ${wave} · ${phase === 'countdown' ? `STARTS IN ${Math.ceil(3 - clock)}` : plan.label}`;
      const detail = document.createElement('p');
      detail.textContent = `${api.living().length} active · ${queue.length + arrivals.length} incoming · ${cleared} cleared · ${rewards.next < rewards.regular ? 'Legendary' : 'Perk'} after wave ${rewards.next}`;
      const tactics = document.createElement('p');
      tactics.textContent = `${plan.doctrine} · ${plan.advice}`;
      status.append(heading, detail, tactics);
      opponents.replaceChildren();
      for (const e of api
        .living()
        .filter((e) => e.arenaGiant || e.duelHero)
        .slice(0, 6)) {
        const line = document.createElement('p'),
          bar = document.createElement('progress');
        line.textContent = e.name || 'Colossus';
        if (e.arenaGiant) {
          const s = e.arenaGiant.state;
          line.textContent += ` · PHASE ${s.phase + 1}${s.attack ? ' · ' + s.attack.name.replaceAll('-', ' ').toUpperCase() : ''}`;
        }
        bar.min = 0;
        bar.max = e.maxHp;
        bar.value = e.hp;
        bar.setAttribute('aria-label', line.textContent + ' health');
        opponents.append(line, bar);
      }
      opponents.hidden = !opponents.childElementCount;
    },
    safeguard(amount, hp) {
      if (bonuses.laststand && !safeguardUsed && amount >= hp && hp > 1) {
        safeguardUsed = true;
        api.notice('EMERGENCY SAFEGUARD · FIND COVER');
        return hp - 1;
      }
      return amount;
    },
    defeated() {
      if (bonuses.killreload && ++salvageKills % 3 === 0) api.reload();
    },
    recordHit(enemy, amount) {
      report.hit(enemy, amount);
    },
    summary() {
      return report.snapshot({ wave, cleared, stacks });
    },
    reapply() {
      api.apply(bonuses, bonuses, 'refresh');
    },
    get bonuses() {
      return bonuses;
    },
    get phase() {
      return phase;
    },
    get wave() {
      return wave;
    },
    get cleared() {
      return cleared;
    },
    get elapsed() {
      return clock;
    },
    parry() {
      counterTime = 3;
    },
    outgoing(enemy) {
      const b = bonuses;
      return (
        b.damage *
        (counterTime > 0 ? 1 + b.riposte : 1) *
        (clock < 6 ? 1 + b.opening : 1) *
        (enemy.hp / enemy.maxHp < 0.25 ? 1 + b.execution : 1)
      );
    },
    incoming(amount) {
      const absorbed = Math.min(shield, amount);
      shield -= absorbed;
      return (amount - absorbed) * bonuses.incoming * (plan?.damage || 1);
    },
    finish() {
      if (finished) return;
      finished = true;
      phase = 'ended';
      save();
      dialog.close();
      status.textContent = `ARENA COMPLETE · ${cleared} waves cleared · ${api.kills()} enemies defeated`;
      return cleared;
    },
    dispose() {
      save();
      dialog.remove();
      status.remove();
      opponents.remove();
      style.remove();
    },
  };
  addEventListener('pagehide', save, { once: true });
  return controller;
}
