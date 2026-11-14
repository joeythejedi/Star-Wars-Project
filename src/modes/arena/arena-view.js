import { drawLegacyCinema } from '../../legacy/legacy-mission-cinema.js';
import { drawHero } from '../../characters/hero-renderer.js';
import { drawTerrain, drawSpecialistWarnings } from '../../combat/battlefield.js';
import { drawSignature } from '../../characters/hero-abilities.js';
import { drawLocationBackdrop } from '../../ui/location-art.js';
import { drawScenery } from '../../world/scenery.js';
import { drawShowcase } from '../../legacy/showcase.js';
import { drawBossArena } from '../../legacy/boss-arenas.js';
import { drawTeamTactics } from '../../combat/tactics.js';
import { drawHeroSystems } from '../../characters/hero-combat.js';
import { drawBattleOverlay } from '../../ui/battle-overlay.js';
import { drawEnemyTorso } from '../../characters/character-art.js';
import { drawInteraction } from '../../input/interactions.js';
import { STEP, capturePoses, interpolateScene, attachAnalogPad } from '../../combat/game-feel.js';
import {
  CombatPresentation,
  drawLighting,
  drawMaterials,
  drawGroundDepth,
} from '../../ui/presentation.js';
import { drawLivingWorld } from '../../world/living-world.js';
import { drawSpecial } from '../../legacy/special-view.js';
import { normalizeKey, defaultBindings } from '../../input/bindings.js';
import { drawField, drawHolomap } from '../../combat/field-systems.js';
import { drawBossTelegraph, drawBossHazards } from '../../legacy/bosses.js';
import { drawMinigame } from '../../legacy/minigames.js';
import { getDiscipline } from '../../story/mastery.js';
import { heroes, getMission, getDifficulty } from '../../story/campaign.js';
import { WIDTH, HEIGHT, stepArena } from '../../legacy/arena.js';
import { drawFlight } from '../../legacy/flight.js';
const palettes = {
  desert: ['#30242a', '#a4774f', '#725a43'],
  crystal: ['#142936', '#5da6b3', '#365364'],
  jungle: ['#192829', '#6f9a63', '#355847'],
  witch: ['#24182c', '#b25c8f', '#57344d'],
  city: ['#182536', '#7398c0', '#3d536b'],
  foundry: ['#27232a', '#e6a15e', '#66574b'],
  prison: ['#18242e', '#8babc2', '#3e5265'],
  temple: ['#221a31', '#b391da', '#55476b'],
  flagship: ['#1a2333', '#a2bdd8', '#40516a'],
  venator: ['#1a2730', '#9ab8cb', '#3f5663'],
  frigate: ['#152332', '#7fa9bb', '#3d5266'],
  canyon: ['#342826', '#d19462', '#7f5b44'],
  throne: ['#1c2638', '#9cbfdd', '#465d79'],
  village: ['#23342c', '#a0b27a', '#50644a'],
  vault: ['#29263a', '#c2a4e0', '#564a70'],
  undercity: ['#1a2232', '#b27ca6', '#4f435d'],
};
export class ArenaView {
  constructor(
    canvas,
    state,
    {
      update,
      finish,
      pause,
      simulate = stepArena,
      effectsEnabled = true,
      bindings = defaultBindings,
      contrast = false,
      shakeScale = 1,
      assistSpeed = 1,
      toggleGuard = false,
      aimAssist = false,
    }
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = state;
    this.simulate = simulate;
    this.effectsEnabled = effectsEnabled;
    this.bindings = bindings;
    this.contrast = contrast;
    this.shakeScale = shakeScale;
    this.assistSpeed = assistSpeed;
    this.toggleGuard = toggleGuard;
    this.aimAssist = aimAssist;
    this.guardLatched = false;
    this.hitStop = 0;
    this.shake = 0;
    this.visualClock = 0;
    this.introRemaining = state.practice ? 0 : 2;
    this.update = update;
    this.finish = finish;
    this.onPause = pause;
    this.keys = new Set();
    this.taps = new Set();
    this.aim = null;
    this.paused = false;
    this.stopped = false;
    this.last = null;
    this.abort = new AbortController();
    const signal = this.abort.signal;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = WIDTH * this.dpr;
    canvas.height = HEIGHT * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.accumulator = 0;
    this.uiClock = 0;
    this.presentation = new CombatPresentation();
    this.previousPoses = capturePoses(state);
    this.lastFrameCost = 0;
    this.quality = 'high';
    attachAnalogPad(this, signal);
    const active = () =>
      !this.stopped &&
      !document.querySelector('dialog[open]') &&
      !document.getElementById('campaign-view').hidden;
    window.addEventListener(
      'keydown',
      (event) => {
        if (
          !active() ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)
        )
          return;
        if (event.code === 'Enter' && this.introRemaining > 0 && !this.paused) {
          event.preventDefault();
          this.introRemaining = 0;
          return;
        }
        const key = normalizeKey(event.key.toLowerCase(), this.bindings);
        if (key === 'p' || key === 'escape') {
          event.preventDefault();
          if (!event.repeat) this.setPaused(!this.paused);
          return;
        }
        if (
          [
            'w',
            'a',
            's',
            'd',
            'arrowup',
            'arrowdown',
            'arrowleft',
            'arrowright',
            ' ',
            'shift',
            'q',
            'e',
            'f',
            'r',
            'c',
            '1',
            '2',
            '3',
            '4',
            'g',
            'z',
            'm',
            'b',
            'h',
          ].includes(key)
        ) {
          event.preventDefault();
          this.keys.add(key);
          if (!event.repeat) this.taps.add(key);
        }
      },
      { signal }
    );
    window.addEventListener(
      'keyup',
      (event) => this.keys.delete(normalizeKey(event.key.toLowerCase(), this.bindings)),
      { signal }
    );
    window.addEventListener('blur', () => this.setPaused(true), { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.setPaused(true);
      },
      { signal }
    );
    document.addEventListener(
      'outer-rim-view',
      (event) => {
        if (event.detail !== 'campaign') this.setPaused(true);
      },
      { signal }
    );
    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch' && event.buttons === 0) return;
        const rect = canvas.getBoundingClientRect();
        this.aim = {
          x: ((event.clientX - rect.left) / rect.width) * WIDTH,
          y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
        };
      },
      { signal }
    );
    canvas.addEventListener(
      'pointerleave',
      () => {
        this.keys.delete('mouse');
        this.keys.delete('right');
      },
      { signal }
    );
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        if (!active() || this.paused) return;
        event.preventDefault();
        if (this.introRemaining > 0) {
          this.introRemaining = 0;
          return;
        }
        if (event.pointerType !== 'touch') {
          const key = event.button === 2 ? 'right' : 'mouse';
          this.keys.add(key);
          this.taps.add(key);
        } else {
          const rect = canvas.getBoundingClientRect();
          this.aim = {
            x: ((event.clientX - rect.left) / rect.width) * WIDTH,
            y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
          };
        }
        canvas.setPointerCapture(event.pointerId);
      },
      { signal }
    );
    canvas.addEventListener(
      'pointerup',
      (event) => {
        this.keys.delete(event.button === 2 ? 'right' : 'mouse');
      },
      { signal }
    );
    canvas.addEventListener(
      'pointercancel',
      () => {
        this.keys.delete('mouse');
        this.keys.delete('right');
      },
      { signal }
    );
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    document.querySelectorAll('[data-control]').forEach((button) => {
      const key = button.dataset.control;
      button.addEventListener(
        'pointerdown',
        (event) => {
          if (event.pointerType === 'touch' && button.closest('.direction-pad')) return;
          event.preventDefault();
          button.setPointerCapture(event.pointerId);
          this.keys.add(key);
          this.taps.add(key);
          button.classList.add('held');
        },
        { signal }
      );
      const release = () => {
        this.keys.delete(key);
        button.classList.remove('held');
      };
      button.addEventListener('pointerup', release, { signal });
      button.addEventListener('pointercancel', release, { signal });
      button.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.keys.add(key);
            if (!event.repeat) this.taps.add(key);
          }
        },
        { signal }
      );
      button.addEventListener(
        'keyup',
        (event) => {
          if (event.key === 'Enter' || event.key === ' ') this.keys.delete(key);
        },
        { signal }
      );
      button.addEventListener('blur', release, { signal });
    });
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
    this.update(state);
  }
  setPaused(value) {
    if (this.stopped) return;
    this.paused = value;
    this.guardLatched = false;
    this.keys.clear();
    this.taps.clear();
    document.querySelectorAll('[data-control]').forEach((b) => b.classList.remove('held'));
    this.last = null;
    this.accumulator = 0;
    this.state.dashQueue = 0;
    this.state.heavyQueue = 0;
    this.releaseAnalog?.();
    this.onPause(value);
  }
  destroy() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.keys.clear();
    this.taps.clear();
  }
  frame(timestamp) {
    if (this.stopped) return;
    const started = performance.now(),
      dt = this.last === null ? 0 : Math.min(0.1, Math.max(0, (timestamp - this.last) / 1000));
    this.last = timestamp;
    if (document.querySelector('dialog[open]') && !this.paused) this.setPaused(true);
    if (!this.paused && this.introRemaining > 0) {
      this.introRemaining = Math.max(0, this.introRemaining - dt);
      this.keys.clear();
      this.taps.clear();
      drawLegacyCinema(
        this.ctx,
        getMission(this.state.chapterId, this.state.routeId),
        'intro',
        2 - this.introRemaining,
        this.state.kind
      );
      this.raf = requestAnimationFrame(this.frame);
      return;
    }
    this.visualClock += dt;
    this.shake = Math.max(0, this.shake - dt * 25);
    this.hitStop = Math.max(0, this.hitStop - dt);
    this.uiClock += dt;
    const frameEvents = [];
    let stepped = false;
    if (!this.paused) {
      this.accumulator = Math.min(0.1, this.accumulator + dt);
    }
    if (this.hitStop > 0) this.accumulator = 0;
    let ticks = 0;
    while (!this.paused && this.hitStop === 0 && this.accumulator + 1e-9 >= STEP && ticks++ < 6) {
      const has = (key) => this.keys.has(key) || this.taps.has(key);
      const input = {
        x: Number(has('d') || has('arrowright')) - Number(has('a') || has('arrowleft')),
        y: Number(has('s') || has('arrowdown')) - Number(has('w') || has('arrowup')),
        aim: this.aim,
        attack: has(' ') || has('mouse'),
        block: has('shift') || has('right'),
        dash: has('q'),
        special: has('e'),
        interact: has('f'),
        grab: has('r'),
        heavy: has('g'),
        crouch: has('z'),
        map: has('m'),
        boost: has('b'),
        flare: has('h'),
        command: this.taps.has('1')
          ? 'advance'
          : this.taps.has('2')
            ? 'defend'
            : this.taps.has('3')
              ? 'focus'
              : this.taps.has('4')
                ? 'suppress'
                : this.taps.has('c')
                  ? 'cycle'
                  : null,
      };
      if (this.touchMove) {
        input.x = this.touchMove.x;
        input.y = this.touchMove.y;
      }
      if (this.toggleGuard && !this.state.kind) {
        if (this.taps.has('shift') || this.taps.has('right'))
          this.guardLatched = !this.guardLatched;
        if (input.interact) this.guardLatched = false;
        input.block = this.guardLatched;
      }
      if (
        this.aimAssist &&
        this.aim &&
        !this.state.kind &&
        ['rex', 'padme'].includes(this.state.heroId)
      ) {
        const nearest = this.state.enemies
          .filter((e) => !e.dead)
          .sort(
            (a, b) =>
              Math.hypot(a.x - this.aim.x, a.y - this.aim.y) -
              Math.hypot(b.x - this.aim.x, b.y - this.aim.y)
          )[0];
        if (nearest && Math.hypot(nearest.x - this.aim.x, nearest.y - this.aim.y) < 45)
          input.aim = {
            x: this.aim.x + (nearest.x - this.aim.x) * 0.4,
            y: this.aim.y + (nearest.y - this.aim.y) * 0.4,
          };
      }
      this.previousPoses = capturePoses(this.state);
      const previousAbility = this.state.specialCooldown || 0;
      this.simulate(this.state, input, STEP * this.assistSpeed);
      if (this.state.specialCooldown > previousAbility)
        this.state.specialCooldown *= this.state.fleetCooldown || 1;
      this.accumulator = Math.max(0, this.accumulator - STEP);
      stepped = true;
      this.taps.clear();
      frameEvents.push(...this.state.events);
      if (this.state.status !== 'active') break;
    }
    this.pendingEvents ??= [];
    this.pendingEvents.push(...frameEvents);
    this.state.events = [...new Set(this.pendingEvents)];
    if (
      stepped &&
      (this.uiClock >= 1 / 30 ||
        this.state.status !== 'active' ||
        this.state.conversation?.requested)
    ) {
      this.uiClock = 0;
      this.update(this.state);
      this.pendingEvents = [];
    }
    if (this.effectsEnabled) {
      if (frameEvents.includes('hit') || frameEvents.includes('explosion')) this.shake = 3;
      if (frameEvents.includes('enemy-down') || frameEvents.includes('perfect-parry'))
        this.hitStop = 0.025;
    }
    this.presentation.update(
      this.state,
      frameEvents,
      dt,
      this.effectsEnabled && this.quality === 'high'
    );
    if (this.state.status !== 'active') {
      this.drawWithFeedback();
      this.finish(this.state);
      return;
    }
    this.drawWithFeedback();
    const cost = performance.now() - started;
    this.lastFrameCost = this.lastFrameCost * 0.96 + cost * 0.04;
    if (this.visualClock > 3 && this.lastFrameCost > 20 && this.quality === 'high') {
      this.quality = 'balanced';
      this.canvas.dataset.quality = 'balanced';
      if (this.dpr > 1.25) {
        this.dpr = 1.25;
        this.canvas.width = WIDTH * this.dpr;
        this.canvas.height = HEIGHT * this.dpr;
      }
    }
    this.raf = requestAnimationFrame(this.frame);
  }
  drawWithFeedback() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.save();
    if (this.effectsEnabled && this.shake > 0)
      ctx.translate(
        Math.sin(this.visualClock * 99) * this.shake * this.shakeScale,
        Math.cos(this.visualClock * 87) * this.shake * this.shakeScale
      );
    const alpha = this.paused ? 1 : Math.min(1, this.accumulator / STEP);
    interpolateScene(this.state, this.previousPoses, alpha, () => this.draw());
    ctx.restore();
  }

  draw() {
    const ctx = this.ctx,
      s = this.state,
      chapter = getMission(s.chapterId, s.routeId),
      hero = heroes.find((h) => h.id === s.heroId),
      palette = palettes[chapter.backdrop] || palettes.city;
    if (s.kind === 'special') {
      drawSpecial(ctx, s, { effects: this.effectsEnabled });
      return;
    }
    if (s.kind === 'minigame') {
      drawMinigame(ctx, s);
      return;
    }
    if (s.kind === 'flight') {
      drawFlight(ctx, s, this.aim, { effects: this.effectsEnabled });
      return;
    }
    if (!this.backdrop) {
      this.backdrop = document.createElement('canvas');
      this.backdrop.width = WIDTH;
      this.backdrop.height = HEIGHT;
      paintBackdrop(this.backdrop.getContext('2d'), chapter, palette);
    }
    ctx.drawImage(this.backdrop, 0, 0);
    drawLocationBackdrop(ctx, chapter);
    drawScenery(ctx, s, chapter);
    drawTerrain(ctx, s);
    drawShowcase(ctx, s);
    drawGroundDepth(ctx, s, chapter, this.visualClock, this.quality !== 'high');
    if (this.effectsEnabled && this.quality === 'high') {
      ctx.save();
      for (let i = 0; i < 20; i++) {
        const t = s.time,
          x = (i * 193 + t * (chapter.backdrop === 'desert' ? 8 : 2)) % WIDTH,
          y = (i * 79 - t * 4 + HEIGHT * 10) % HEIGHT;
        ctx.globalAlpha = 0.09 + (i % 3) * 0.035;
        ctx.fillStyle = ['foundry', 'witch'].includes(chapter.backdrop) ? '#f4bd91' : '#d1e5da';
        ctx.beginPath();
        ctx.arc(x, y, 0.8 + (i % 3) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (['sabotage', 'decrypt'].includes(chapter.mode)) {
      const ready =
        chapter.mode === 'decrypt'
          ? s.console.segments >= 3
          : s.relays.every((r) => r.progress >= 1);
      ctx.strokeStyle = ready ? '#94e3b5' : '#94e3b533';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(s.extraction.x - 40, s.extraction.y - 30, 80, 60);
      ctx.setLineDash([]);
      ctx.fillStyle = ready ? '#94e3b5' : '#94e3b566';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EXTRACT', s.extraction.x, s.extraction.y + 46);
      ctx.textAlign = 'left';
    }
    for (const [index, turret] of s.turrets.entries()) {
      const mounted = s.mountedTurret === index;
      ctx.save();
      ctx.translate(turret.x, turret.y);
      ctx.fillStyle = '#0007';
      ctx.beginPath();
      ctx.ellipse(5, 8, 32, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6a8799';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29);
        ctx.stroke();
      }
      ctx.rotate(mounted ? s.angle : -Math.PI / 2);
      ctx.fillStyle = '#617d8d';
      ctx.fillRect(-16, -15, 32, 30);
      ctx.fillStyle = '#293e51';
      ctx.fillRect(10, -8, 37, 16);
      ctx.fillStyle = turret.overheated ? '#fa9978' : '#e9c995';
      ctx.fillRect(45, -7, 5, 14);
      ctx.restore();
      ctx.fillStyle = mounted ? '#f0cd92' : '#a4c8dc';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        mounted
          ? turret.overheated
            ? 'OVERHEATED — LET COOL'
            : 'CANNON · Q TO DISMOUNT'
          : 'HEAVY TURRET · TAP F',
        turret.x,
        turret.y + 47
      );
      if (mounted) {
        ctx.fillStyle = '#2c3747';
        ctx.fillRect(turret.x - 40, turret.y + 55, 80, 4);
        ctx.fillStyle = turret.overheated ? '#fa9978' : '#e9c995';
        ctx.fillRect(turret.x - 40, turret.y + 55, (80 * turret.heat) / 100, 4);
      }
      ctx.textAlign = 'left';
    }
    if (chapter.shieldZone) {
      ctx.fillStyle = '#8bcfff12';
      ctx.strokeStyle = '#8bcfff66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(450, 420, 85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (chapter.hazard === 'breach') {
      ctx.fillStyle = s.breachActive ? '#ee9e7544' : '#667f9a22';
      ctx.fillRect(WIDTH - 28, 60, 28, HEIGHT - 120);
      if (s.breachActive) {
        ctx.strokeStyle = '#c5e0f066';
        for (let i = 0; i < 12; i++) {
          const y = 70 + i * 35,
            x = (s.time * 230 + i * 75) % WIDTH;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 40, y);
          ctx.stroke();
        }
      }
    }
    for (const strike of s.strikes) {
      ctx.strokeStyle = strike.exploded ? '#ffe0a2' : '#f7986d';
      ctx.fillStyle = strike.exploded ? '#ffbc7944' : '#ed764c18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(strike.x, strike.y, strike.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(strike.x - 12, strike.y);
      ctx.lineTo(strike.x + 12, strike.y);
      ctx.moveTo(strike.x, strike.y - 12);
      ctx.lineTo(strike.x, strike.y + 12);
      ctx.stroke();
    }
    if (chapter.hazard === 'security-sweep') {
      ctx.strokeStyle = s.sweepActive ? '#fa9b83' : '#8ba8be55';
      ctx.lineWidth = s.sweepActive ? 5 : 1;
      ctx.setLineDash(s.sweepActive ? [] : [8, 8]);
      ctx.beginPath();
      ctx.moveTo(s.sweepX, 25);
      ctx.lineTo(s.sweepX, HEIGHT - 25);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (chapter.mode === 'escort' && s.setpiece?.type !== 'evac') {
      ctx.strokeStyle = '#a8dfb266';
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(110, 470);
      for (const point of chapter.escortWaypoints || [
        { x: 110, y: 300 },
        { x: 790, y: 300 },
        { x: 790, y: 75 },
      ])
        ctx.lineTo(point.x, point.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#b6efbc';
      ctx.strokeRect(750, 40, 80, 60);
      ctx.fillStyle = '#b6efbc';
      ctx.font = '9px monospace';
      ctx.fillText('SAFE EXIT', 757, 31);
    }
    drawField(ctx, s);
    drawBossHazards(ctx, s);
    for (const rect of s.obstacles) drawMaterials(ctx, rect, chapter.backdrop, this.visualClock);

    for (const relay of s.relays) {
      const done = relay.progress >= 1;
      ctx.save();
      ctx.translate(relay.x, relay.y);
      const signal = relay.contested ? '#ee7565' : done ? '#75e8a3' : '#e9b872';
      ctx.globalAlpha = done ? 0.72 + Math.sin(this.visualClock * 6) ** 2 * 0.28 : 1;
      ctx.strokeStyle = signal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = relay.contested ? '#612f32' : done ? '#254b3a' : '#584731';
      ctx.fillRect(-13, -13, 26, 26);
      ctx.fillStyle = signal;
      ctx.fillRect(-6, -6, 12, 12);
      if (!done && relay.progress > 0) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 33, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * relay.progress);
        ctx.stroke();
      }
      ctx.fillStyle = done ? '#9fe0b6' : '#e9b872';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        chapter.mode === 'control'
          ? done
            ? 'ALLY SUPPORT GUN'
            : relay.contested
              ? 'CONTESTED — CLEAR HOSTILES'
              : 'HOLD F TO CAPTURE'
          : done
            ? 'SECURED'
            : 'HOLD F / USE',
        0,
        48
      );
      ctx.restore();
    }
    for (const bomb of s.enemyBombs) {
      ctx.strokeStyle = '#f4a085';
      ctx.fillStyle = bomb.exploded ? '#ef976555' : '#e5a17611';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bomb.x, bomb.y, bomb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!bomb.exploded) {
        ctx.fillStyle = '#ffdab1';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Math.max(0, bomb.timer).toFixed(1) + 's', bomb.x, bomb.y - 12);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = '#f4b896';
      ctx.beginPath();
      ctx.arc(bomb.x, bomb.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s.courier) {
      const c = s.courier;
      ctx.fillStyle = c.slow > 0 ? '#c7b7ea' : '#bd91a8';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b59b6f';
      ctx.fillRect(c.x - 11, c.y + 7, 22, 16);
      ctx.strokeStyle = '#eac994';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#eac994';
      ctx.fillText('COURIER · TAP USE TO CATCH', c.x, c.y - 24);
      ctx.textAlign = 'left';
    }
    if (s.console) {
      const t = s.console;
      ctx.fillStyle = '#274f67';
      ctx.fillRect(t.x - 24, t.y - 16, 48, 32);
      ctx.strokeStyle = '#a3daf2';
      ctx.strokeRect(t.x - 24, t.y - 16, 48, 32);
      ctx.font = '9px monospace';
      ctx.fillStyle = '#b9dced';
      ctx.textAlign = 'center';
      ctx.fillText('ARCHIVE CONSOLE', t.x, t.y - 28);
      ctx.textAlign = 'left';
      const x = 230,
        y = HEIGHT - 65,
        w = 440;
      ctx.fillStyle = '#091521ee';
      ctx.fillRect(x - 12, y - 27, w + 24, 63);
      if (t.segments < 3) {
        const center = [0.5, 0.25, 0.75][t.segments],
          window = getDifficulty(s.difficultyId).decryptWindow;
        ctx.fillStyle = '#182d41';
        ctx.fillRect(x, y, w, 12);
        ctx.fillStyle = '#7daacb';
        ctx.fillRect(x + (center - window) * w, y, window * 2 * w, 12);
        ctx.fillStyle = '#f1cd95';
        ctx.fillRect(x + ((s.time * 0.45) % 1) * w - 2, y - 5, 4, 22);
        ctx.fillStyle = '#abc9dc';
        ctx.font = '9px monospace';
        ctx.fillText('TAP USE IN THE BLUE WINDOW · ' + t.segments + '/3', x, y - 10);
      } else {
        ctx.fillStyle = '#b7e1bf';
        ctx.font = '11px monospace';
        ctx.fillText('DECODE COMPLETE · REACH EXTRACTION', x + 50, y + 8);
      }
    }
    for (const barrel of s.barrels) {
      if (barrel.dead) continue;
      ctx.save();
      ctx.translate(barrel.x, barrel.y);
      if (barrel.held) {
        ctx.strokeStyle = hero.color;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = barrel.emp ? '#426d87' : '#85563b';
      ctx.fillRect(-12, -15, 24, 30);
      ctx.strokeStyle = barrel.emp ? '#a7e4f2' : '#e6ae73';
      ctx.strokeRect(-12, -15, 24, 30);
      ctx.fillStyle = '#f7c17c';
      ctx.fillRect(-6, -4, 12, 8);
      ctx.restore();
    }
    for (const ally of s.allies) {
      if (!ally.hp) continue;
      if (ally.name) {
        ctx.fillStyle = '#d8e6ef';
        ctx.font = '8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ally.name, ally.x, ally.y - 28);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = ally.safe ? '#b8edc0' : '#a9c9d8';
      ctx.beginPath();
      ctx.arc(ally.x, ally.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c798b';
      ctx.fillRect(ally.x - 10, ally.y + 7, 20, 14);
      ctx.fillStyle = '#314c60';
      ctx.fillRect(ally.x - 16, ally.y - 21, 32, 4);
      ctx.fillStyle = '#a8e4ba';
      ctx.fillRect(ally.x - 16, ally.y - 21, (32 * ally.hp) / ally.maxHp, 4);
    }
    if (s.beacon) {
      const b = s.beacon;
      ctx.fillStyle = '#243e56';
      ctx.fillRect(b.x - 21, b.y - 21, 42, 42);
      ctx.strokeStyle = b.hp > 80 ? '#9fd8f0' : '#f0a88d';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x - 21, b.y - 21, 42, 42);
      ctx.beginPath();
      ctx.arc(b.x, b.y, 34 + Math.sin(s.time * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#a6d9ef';
      ctx.fillRect(b.x - 30, b.y - 38, (60 * b.hp) / b.maxHp, 4);
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BEACON · HOLD USE TO REPAIR', b.x, b.y + 50);
      ctx.textAlign = 'left';
    }
    for (const decoy of s.decoys) {
      ctx.fillStyle = '#7fcdff55';
      ctx.beginPath();
      ctx.arc(decoy.x, decoy.y - 7, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(decoy.x - 12, decoy.y + 2, 24, 24);
      ctx.strokeStyle = '#7fcdff66';
      ctx.beginPath();
      ctx.arc(decoy.x, decoy.y, 25, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const g of s.grenades) {
      ctx.fillStyle = '#b9deed';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s.saber) {
      const saber = s.saber;
      ctx.save();
      ctx.translate(saber.x, saber.y);
      ctx.rotate(s.time * 24);
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#f47774';
      ctx.strokeStyle = '#ffb2a1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(chapter.doubleBlade ? -40 : 0, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#5f6876';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of s.pickups) {
      ctx.fillStyle = '#a7e8bc';
      ctx.shadowColor = '#87ec9e';
      ctx.shadowBlur = 12;
      ctx.fillRect(p.x - 9, p.y - 3, 18, 6);
      ctx.fillRect(p.x - 3, p.y - 9, 6, 18);
      ctx.shadowBlur = 0;
    }
    drawTeamTactics(ctx, s);
    drawSpecialistWarnings(ctx, s);
    for (const enemy of s.enemies) if (enemy.boss) drawBossTelegraph(ctx, enemy, this.contrast);
    for (const enemy of s.enemies) {
      if (enemy.dead) continue;
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      if (enemy.kind === 'repair' && enemy.repairTarget) {
        ctx.strokeStyle = '#8cdbaf66';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(enemy.repairTarget.x - enemy.x, enemy.repairTarget.y - enemy.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (
        enemy.kind === 'commando' &&
        !enemy.windup &&
        enemy.stun <= 0 &&
        Math.floor(s.time / 2) % 2 === 1
      )
        ctx.globalAlpha = 0.45;
      if (chapter.stealth && !s.alarm) {
        ctx.fillStyle = '#e7c88618';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 205, enemy.angle - 0.65, enemy.angle + 0.65);
        ctx.closePath();
        ctx.fill();
      }
      if (enemy.kind === 'sniper' && enemy.windup > 0) {
        ctx.strokeStyle = '#ee9b9555';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(enemy.angle) * 500, Math.sin(enemy.angle) * 500);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (enemy.windup > 0 && !enemy.bossAction) {
        ctx.strokeStyle = this.contrast ? '#fff4a8' : '#f08a7488';
        ctx.fillStyle = this.contrast ? '#fff4a825' : '#f08a7420';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.boss ? 115 : enemy.melee ? 80 : 29, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const progress = 1 - enemy.windup / (enemy.windupMax || 1);
        ctx.strokeStyle = '#ffd3a5';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          enemy.boss ? 115 : enemy.melee ? 80 : 29,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * progress
        );
        ctx.stroke();
      }
      if (enemy.climbing) {
        ctx.globalAlpha = 0.65;
        ctx.translate(0, -15);
      }
      ctx.fillStyle = '#0006';
      ctx.beginPath();
      ctx.ellipse(3, 10, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      if (enemy.jetTrail > 0) {
        ctx.fillStyle = '#ffb46c99';
        ctx.beginPath();
        ctx.arc(-Math.cos(enemy.angle) * 23, -Math.sin(enemy.angle) * 23, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      if (enemy.kind === 'droideka' && enemy.guarding) {
        ctx.fillStyle = '#84b8dd22';
        ctx.strokeStyle = '#9ed3fa99';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (enemy.guarding) {
        ctx.strokeStyle = '#c6d8eb';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (enemy.phase === 2) {
        ctx.strokeStyle = '#ed937966';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.rotate(enemy.angle);
      const isClone = ['siege', 'venator', 'ahsoka-verdict', 'ahsoka-tribunal'].includes(
          chapter.id
        ),
        isPirate = chapter.id === 'florrum';
      drawEnemyTorso(ctx, enemy, chapter, s.time);
      if (
        enemy.boss &&
        [
          'dooku',
          'plagueis-throne',
          'ahsoka',
          'mandalore',
          'dooku-hand',
          'obiwan-utapau',
          'ahsoka-maul-duel',
        ].includes(chapter.id)
      ) {
        ctx.fillStyle = '#503939';
        ctx.beginPath();
        ctx.moveTo(-12, -15);
        ctx.lineTo(-29, -23);
        ctx.lineTo(-29, 23);
        ctx.lineTo(-12, 15);
        ctx.fill();
        ctx.strokeStyle = ['ahsoka', 'dooku-hand'].includes(chapter.id)
          ? '#9cd8ff'
          : chapter.id === 'obiwan-utapau'
            ? '#a8e6b1'
            : chapter.id === 'mandalore'
              ? '#e7edf3'
              : '#ff7377';
        ctx.lineWidth = 4;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(10, 14);
        ctx.lineTo(64, 14);
        ctx.stroke();
        if (chapter.id === 'ahsoka') {
          ctx.beginPath();
          ctx.moveTo(9, -14);
          ctx.lineTo(50, -14);
          ctx.stroke();
        }
        if (chapter.id === 'ahsoka-maul-duel') {
          ctx.beginPath();
          ctx.moveTo(-7, 14);
          ctx.lineTo(-61, 14);
          ctx.stroke();
        }
        if (chapter.id === 'obiwan-utapau') {
          for (const blade of [-1, 0, 1]) {
            ctx.strokeStyle = blade < 0 ? '#91caff' : '#a8e6b1';
            ctx.beginPath();
            ctx.moveTo(8, blade * 20);
            ctx.lineTo(62, blade * 35);
            ctx.stroke();
          }
        }
        if (chapter.id === 'mandalore') {
          ctx.strokeStyle = '#15171c';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } else if (!['spider', 'mortar', 'magnaguard'].includes(enemy.kind)) {
        ctx.fillStyle =
          enemy.kind === 'heavy' ? '#35536c' : enemy.kind === 'melee' ? '#9f86bb' : '#18252e';
        ctx.fillRect(9, -4, enemy.melee ? 26 : 20, 8);
      }
      if (['commando', 'repair', 'disruptor', 'commander'].includes(enemy.kind)) {
        ctx.strokeStyle =
          enemy.kind === 'repair' ? '#8ee6ae' : enemy.kind === 'disruptor' ? '#94d9ef' : '#c4a4ec';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (enemy.kind === 'repair') {
          ctx.moveTo(-5, 0);
          ctx.lineTo(5, 0);
          ctx.moveTo(0, -5);
          ctx.lineTo(0, 5);
        } else {
          ctx.moveTo(-15, -16);
          ctx.lineTo(-21, -23);
          ctx.moveTo(-15, 16);
          ctx.lineTo(-21, 23);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (
        !enemy.boss &&
        [
          'sniper',
          'droideka',
          'grenadier',
          'jetpack',
          'heavy',
          'commando',
          'repair',
          'disruptor',
          'commander',
        ].includes(enemy.kind)
      ) {
        ctx.fillStyle = '#a0b5c9';
        ctx.font = '6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(enemy.kind.toUpperCase(), enemy.x, enemy.y + 36);
        ctx.textAlign = 'left';
      }
      if (enemy.boss) {
        ctx.fillStyle = '#d2ba88';
        ctx.fillRect(enemy.x - 25, enemy.y - 36, (50 * (enemy.posture || 0)) / 100, 3);
        if (enemy.plates > 0) {
          ctx.fillStyle = '#bdd2e5';
          ctx.font = '8px monospace';
          ctx.fillText('ARMOR ' + enemy.plates, enemy.x - 24, enemy.y - 43);
        }
        if (enemy.saberOut || enemy.exposed > 0) {
          ctx.fillStyle = '#d5b7ee';
          ctx.font = '8px monospace';
          ctx.fillText('EXPOSED', enemy.x - 22, enemy.y - 43);
        }
      }
      ctx.fillStyle = '#14202c';
      ctx.fillRect(enemy.x - 22, enemy.y - 27, 44, 4);
      ctx.fillStyle = '#e58c83';
      ctx.fillRect(enemy.x - 22, enemy.y - 27, 44 * Math.max(0, enemy.hp / enemy.maxHp), 4);
    }
    for (const unit of s.squad) {
      if (unit.hp <= 0) continue;
      ctx.save();
      ctx.translate(unit.x, unit.y);
      ctx.rotate(unit.angle);
      ctx.fillStyle = '#aabed2';
      ctx.fillRect(-11, -12, 22, 24);
      ctx.fillStyle = '#d5e1eb';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#416e9c';
      ctx.fillRect(-3, -9, 6, 18);
      ctx.fillStyle = '#14283d';
      ctx.fillRect(7, -4, 20, 8);
      ctx.restore();
      ctx.fillStyle = '#9fc4e5';
      ctx.font = '7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(unit.name, unit.x, unit.y - 21);
      ctx.fillStyle = '#74b3aa';
      ctx.fillRect(unit.x - 15, unit.y - 17, (30 * unit.hp) / unit.maxHp, 2);
      ctx.textAlign = 'left';
    }

    this.presentation.draw(ctx);
    drawHero(ctx, s, hero, chapter, { effects: this.effectsEnabled });
    if (s.muzzle > 0) {
      const length = s.mountedTurret !== null ? 56 : 40;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = '#ffeac1';
      ctx.shadowColor = '#ffc47b';
      ctx.shadowBlur = 13;
      ctx.beginPath();
      ctx.moveTo(length, -7);
      ctx.lineTo(length + 16, 0);
      ctx.lineTo(length, 7);
      ctx.fill();
      ctx.restore();
    }
    if (this.aim) {
      ctx.strokeStyle = hero.color + 'aa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.aim.x, this.aim.y, 10, 0, Math.PI * 2);
      ctx.moveTo(this.aim.x - 17, this.aim.y);
      ctx.lineTo(this.aim.x - 6, this.aim.y);
      ctx.moveTo(this.aim.x + 6, this.aim.y);
      ctx.lineTo(this.aim.x + 17, this.aim.y);
      ctx.moveTo(this.aim.x, this.aim.y - 17);
      ctx.lineTo(this.aim.x, this.aim.y - 6);
      ctx.moveTo(this.aim.x, this.aim.y + 6);
      ctx.lineTo(this.aim.x, this.aim.y + 17);
      ctx.stroke();
    }
    if (s.lightning > 0) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = '#dbbaff';
      ctx.shadowColor = '#ae77ff';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2;
      for (let branch = -1; branch <= 1; branch++) {
        ctx.beginPath();
        ctx.moveTo(20, branch * 5);
        for (let j = 1; j <= 7; j++)
          ctx.lineTo(
            20 +
              j *
                (s.heroId === 'dooku'
                  ? (getDiscipline(s.heroId, s.disciplineId)?.lightningReach || 230) / 7
                  : 18),
            branch * j * 6 + Math.sin(s.time * 80 + j * 5 + branch) * 9
          );
        ctx.stroke();
      }
      ctx.restore();
    }
    if (s.push > 0) {
      ctx.strokeStyle = hero.color + '88';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        s.x,
        s.y,
        (1 - s.push / 0.45) * (getDiscipline(s.heroId, s.disciplineId)?.siphonRadius || 230),
        hero.combatStyle === 'power'
          ? s.angle - (getDiscipline(s.heroId, s.disciplineId)?.pushArc || 1.1)
          : 0,
        hero.combatStyle === 'power'
          ? s.angle + (getDiscipline(s.heroId, s.disciplineId)?.pushArc || 1.1)
          : Math.PI * 2
      );
      ctx.stroke();
    }
    for (const bullet of s.bullets) {
      if (bullet.bossSaber) {
        ctx.save();
        ctx.translate(bullet.x, bullet.y);
        ctx.rotate(s.time * 22);
        ctx.shadowColor = '#f4696f';
        ctx.shadowBlur = 13;
        ctx.strokeStyle = '#ffb0a7';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-31, 0);
        ctx.lineTo(31, 0);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#a0a9b1';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = bullet.friendly
        ? bullet.color || '#b3eaff'
        : bullet.ion
          ? '#8cdfff'
          : bullet.lightning
            ? '#c9a1ff'
            : '#ff9c73';
      ctx.lineWidth = 3;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(bullet.x, bullet.y);
      ctx.lineTo(bullet.x - bullet.vx * 0.04, bullet.y - bullet.vy * 0.04);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    for (const p of s.particles) {
      ctx.globalAlpha = Math.min(1, p.life * 3);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    }
    ctx.globalAlpha = 1;
    for (const text of s.texts) {
      ctx.globalAlpha = Math.min(1, text.life * 2);
      ctx.fillStyle = text.color;
      ctx.font = text.text.length > 4 ? 'bold 10px monospace' : 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text.text, text.x, text.y);
      ctx.textAlign = 'left';
    }
    ctx.globalAlpha = 1;
    if (s.streak > 1) {
      ctx.fillStyle = '#e4bf85';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(s.streak + ' TAKEDOWN STREAK', WIDTH - 205, HEIGHT - 30);
      ctx.fillStyle = '#5a4932';
      ctx.fillRect(WIDTH - 205, HEIGHT - 22, 150, 3);
      ctx.fillStyle = '#e4bf85';
      ctx.fillRect(WIDTH - 205, HEIGHT - 22, (150 * s.streakClock) / 4, 3);
    }
    if (s.hit > 0) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.damageAngle || 0);
      ctx.strokeStyle = '#ff9d8a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 47, -0.4, 0.4);
      ctx.stroke();
      ctx.fillStyle = '#ff9d8a';
      ctx.beginPath();
      ctx.moveTo(58, 0);
      ctx.lineTo(49, -5);
      ctx.lineTo(49, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (s.heavy > 0) {
      ctx.strokeStyle = '#f1d094';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 33, -Math.PI / 2, -Math.PI / 2 + (1 - s.heavy / 0.45) * Math.PI * 2);
      ctx.stroke();
    }
    if (s.crouching) {
      ctx.strokeStyle = '#9ac7b980';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (s.practice && s.markers)
      for (const m of s.markers.filter((m) => !m.hidden)) {
        ctx.strokeStyle = m.done ? '#8ed3b2' : '#efce91';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    drawLivingWorld(ctx, s, this.effectsEnabled);
    if (s.scanTime > 0) {
      ctx.strokeStyle = '#9ad5df99';
      ctx.fillStyle = '#bce4e9';
      ctx.font = '8px monospace';
      for (const e of s.enemies)
        if (!e.dead) {
          ctx.strokeRect(e.x - 22, e.y - 25, 44, 48);
          ctx.fillText(
            Math.ceil(e.hp) +
              ' HP / ' +
              (e.windup > 0 ? 'ATTACK' : e.cooldown > 0 ? 'RECOVER' : 'READY'),
            e.x - 35,
            e.y + 35
          );
        }
    }
    drawSignature(ctx, s, hero.color);
    drawHeroSystems(ctx, s);
    drawBossArena(ctx, s);
    drawLighting(ctx, s, hero, this.quality !== 'high');
    drawInteraction(ctx, s);
    if (s.holomap) drawHolomap(ctx, s);
    if (s.hit > 0) {
      ctx.strokeStyle = '#ef7777';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, WIDTH, HEIGHT);
    }
    drawBattleOverlay(ctx, s, chapter, hero, this.visualClock, this.effectsEnabled);
  }
}

function paintBackdrop(ctx, chapter, palette) {
  const terrain = chapter.backdrop,
    sand = ['desert', 'canyon'].includes(terrain),
    forest = ['witch', 'jungle', 'village', 'swamp'].includes(terrain),
    ice = terrain === 'crystal';
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const light = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  light.addColorStop(0, palette[1] + '38');
  light.addColorStop(0.5, palette[0]);
  light.addColorStop(1, sand ? '#30272b' : '#101c29');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Deterministic surface detail stays cached, outside the animation loop.
  for (let i = 0; i < 1500; i++) {
    const x = (i * 173 + 37) % WIDTH,
      y = (i * 97 + 59) % HEIGHT;
    ctx.fillStyle = i % 3 ? '#d8e5dc06' : '#01040b18';
    ctx.fillRect(x, y, 1 + (i % 4), 1 + (i % 2));
  }
  if (sand) {
    for (let band = 0; band < 18; band++) {
      ctx.beginPath();
      for (let x = 0; x <= WIDTH; x += 15) {
        const y = band * 38 - 45 + Math.sin(x / 170 + band * 0.7) * 28;
        if (!x) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = band % 2 ? '#d5ad7b16' : '#130f1c25';
      ctx.lineWidth = band % 2 ? 1 : 7;
      ctx.stroke();
    }
    for (let i = 0; i < 65; i++) {
      const x = (i * 137 + 41) % WIDTH,
        y = (i * 83 + 59) % HEIGHT;
      ctx.fillStyle = '#130e112b';
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + (i % 7), 2 + (i % 3), 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9b58b19';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (const [x, y] of [
      [110, 175],
      [755, 385],
    ]) {
      const crater = ctx.createRadialGradient(x, y, 8, x, y, 42);
      crater.addColorStop(0, '#100f194d');
      crater.addColorStop(0.7, '#18152230');
      crater.addColorStop(1, '#d1ab7610');
      ctx.fillStyle = crater;
      ctx.beginPath();
      ctx.ellipse(x, y, 44, 30, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (forest) {
    for (let i = 0; i < 50; i++) {
      const x = (i * 193 + 45) % WIDTH,
        y = (i * 139 + 28) % HEIGHT;
      ctx.fillStyle = i % 2 ? '#77946d0c' : '#061b2530';
      ctx.beginPath();
      ctx.ellipse(x, y, 25 + (i % 35), 12 + (i % 20), 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let side = 0; side < 2; side++)
      for (let i = 0; i < 12; i++) {
        const x = side ? WIDTH - 12 - (i % 3) * 10 : 12 + (i % 3) * 10,
          y = i * 52;
        ctx.strokeStyle = '#0b201c66';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(
          x + (side ? -38 : 38),
          y + 20,
          x + (side ? -14 : 14),
          y + 60,
          x + (side ? -55 : 55),
          y + 85
        );
        ctx.stroke();
        for (let leaf = 0; leaf < 5; leaf++) {
          ctx.fillStyle = leaf % 2 ? '#5d88674d' : '#1d483f99';
          ctx.beginPath();
          ctx.ellipse(
            x + (side ? -1 : 1) * leaf * 12,
            y + leaf * 12,
            17,
            6,
            (side ? -1 : 1) * 0.7,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
  } else if (ice) {
    ctx.strokeStyle = '#98d6dd13';
    ctx.lineWidth = 1;
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 13; col++) {
        const x = col * 78 + (row % 2) * 39,
          y = row * 72;
        ctx.beginPath();
        for (let n = 0; n < 6; n++) {
          const a = (n * Math.PI) / 3;
          ctx.lineTo(x + 45 * Math.cos(a), y + 45 * Math.sin(a));
        }
        ctx.closePath();
        ctx.stroke();
      }
    for (let side = 0; side < 2; side++)
      for (let i = 0; i < 7; i++) {
        const x = side ? WIDTH - 18 : 18,
          y = 80 + i * 65;
        ctx.fillStyle = i % 2 ? '#517f9166' : '#81b6bf44';
        ctx.beginPath();
        ctx.moveTo(x, y - 25);
        ctx.lineTo(x + (side ? -16 : 16), y);
        ctx.lineTo(x, y + 25);
        ctx.lineTo(x + (side ? 12 : -12), y);
        ctx.closePath();
        ctx.fill();
      }
  } else {
    const tile = terrain === 'city' || terrain === 'undercity' ? 90 : 112;
    for (let y = 0; y < HEIGHT; y += 70)
      for (let x = 0; x < WIDTH; x += tile) {
        ctx.fillStyle = (x / tile + y / 70) % 2 ? '#c4d8e504' : '#000a1510';
        ctx.fillRect(x + 2, y + 2, tile - 4, 66);
        ctx.strokeStyle = '#9bb9ce10';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 2, tile - 4, 66);
      }
    for (const y of [62, HEIGHT - 62]) {
      ctx.fillStyle = '#080e1c55';
      ctx.fillRect(45, y - 9, WIDTH - 90, 18);
      ctx.fillStyle = terrain === 'foundry' ? '#dc985455' : '#86d5ed40';
      ctx.fillRect(50, y, WIDTH - 100, 2);
      for (let x = 55; x < WIDTH - 50; x += 50) {
        ctx.fillStyle = '#01091566';
        ctx.fillRect(x, y - 7, 12, 14);
      }
    }
    for (let i = 0; i < 8; i++) {
      const y = 100 + i * 51;
      ctx.fillStyle = '#07121d66';
      ctx.fillRect(24, y, 9, 30);
      ctx.fillRect(WIDTH - 33, y, 9, 30);
      ctx.fillStyle = terrain === 'foundry' ? '#e9aa6777' : '#97d2e777';
      ctx.fillRect(25, y + 3, 2, 24);
      ctx.fillRect(WIDTH - 28, y + 3, 2, 24);
    }
  }
  const shade = ctx.createRadialGradient(410, 250, 150, 450, 280, 560);
  shade.addColorStop(0, '#00000000');
  shade.addColorStop(1, '#02061088');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = palette[1] + '33';
  ctx.lineWidth = 1;
  ctx.strokeRect(17, 17, WIDTH - 34, HEIGHT - 34);
  for (const [x, y, dx, dy] of [
    [17, 17, 1, 1],
    [WIDTH - 17, 17, -1, 1],
    [17, HEIGHT - 17, 1, -1],
    [WIDTH - 17, HEIGHT - 17, -1, -1],
  ]) {
    ctx.strokeStyle = palette[1] + '88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + dx * 28, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * 28);
    ctx.stroke();
  }
  ctx.fillStyle = palette[1] + '80';
  ctx.font = '9px monospace';
  ctx.fillText(chapter.location + ' / ' + chapter.era.split(' · ')[0], 34, 39);
}
