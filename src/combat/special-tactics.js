import { clamp, distance, damage, say } from '../story/special-operations.js';
const manhattan = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
export function stepFleet(s, input, dt, press, rules) {
  const alive = s.ships.filter((u) => u.hp > 0),
    enemies = s.hostiles.filter((u) => u.hp > 0);
  if (press('dash')) {
    s.groupSelected = !s.groupSelected;
    say(
      s,
      s.groupSelected
        ? 'All escorts selected. F issues a formation move.'
        : 'Single-ship command restored.'
    );
  }
  if (press('attack')) {
    const ship = alive.find((u) => distance(u, s.cursor) < 48);
    if (ship) {
      s.selected = ship.id;
      s.groupSelected = false;
      say(s, 'Escort selected. F: move; R: focus; E: repair.');
    }
  }
  if (!s.ships[s.selected] || s.ships[s.selected].hp <= 0) s.selected = alive[0]?.id ?? 0;
  const selected = s.ships[s.selected];
  if (selected?.hp > 0) {
    if (press('interact')) {
      const units = s.groupSelected ? alive : [selected];
      units.forEach(
        (u, i) =>
          (u.goal = {
            x: clamp(s.cursor.x + (s.groupSelected ? (i - 1) * 60 : 0), 40, 860),
            y: clamp(s.cursor.y + (s.groupSelected && i === 1 ? -50 : 0), 95, 465),
          })
      );
      say(s, s.groupSelected ? 'Formation movement committed.' : 'Movement order committed.');
    }
    if (press('grab')) {
      const target = enemies.find((e) => distance(e, s.cursor) < 60);
      for (const u of s.groupSelected ? alive : [selected]) u.focus = target?.id;
      say(s, target ? 'Focus-fire order confirmed.' : 'Aim at an enemy before issuing focus fire.');
    }
    if (press('special') && s.force >= 35 && selected.hp < selected.maxHp) {
      s.force -= 35;
      selected.hp = Math.min(selected.maxHp, selected.hp + 45);
      s.events.push('heal');
    }
  }
  s.force = Math.min(100, s.force + dt * 3);
  s.transport.x = Math.min(810, s.transport.x + dt * 10);
  s.fleetClock -= dt;
  if (s.fleetClock <= 0 && s.serial < 11) {
    s.hostiles.push({
      id: s.serial++,
      x: 850,
      y: 130 + (s.serial % 3) * 130,
      hp: 70,
      maxHp: 70,
      cooldown: 2,
    });
    s.fleetClock = 12 * rules.pressure;
  }
  const move = (u, p, speed) => {
    const d = distance(u, p);
    if (d > 8) {
      const amount = Math.min(d, speed * dt);
      const heading = Math.atan2(p.y - u.y, p.x - u.x);
      u.heading ??= heading;
      u.heading += Math.max(
        -dt * 3.5,
        Math.min(dt * 3.5, Math.atan2(Math.sin(heading - u.heading), Math.cos(heading - u.heading)))
      );
      u.x += ((p.x - u.x) / d) * amount;
      u.y += ((p.y - u.y) / d) * amount;
    }
  };
  for (const ship of alive) {
    move(ship, ship.goal || { x: s.transport.x + 90, y: 200 + ship.id * 95 }, 65);
    ship.cooldown -= dt;
    const targets = [...enemies].sort((a, b) => distance(ship, a) - distance(ship, b)),
      target = enemies.find((e) => e.id === ship.focus) || targets[0];
    if (target && distance(ship, target) < 255 && ship.cooldown <= 0) {
      target.hp -= 22;
      ship.cooldown = 0.9;
      s.tracers.push({
        x: ship.x,
        y: ship.y,
        tx: target.x,
        ty: target.y,
        life: 0.15,
        friendly: true,
      });
      s.stats.shots++;
      s.stats.hits++;
      s.events.push('swing');
    }
  }
  for (const enemy of enemies) {
    const target = [...alive, s.transport].sort(
      (a, b) => distance(enemy, a) - distance(enemy, b)
    )[0];
    if (!enemy.relay) move(enemy, target, 32 * rules.enemySpeed);
    enemy.cooldown -= dt;
    if (distance(enemy, target) < 260 && enemy.cooldown <= 0) {
      target.hp -= Math.ceil((enemy.relay ? 18 : 13) * rules.incoming);
      enemy.cooldown = enemy.relay ? 2 : 1.5;
      s.tracers.push({ x: enemy.x, y: enemy.y, tx: target.x, ty: target.y, life: 0.15 });
      s.events.push('enemy-shot');
    }
  }
  s.tracers = s.tracers.filter((t) => (t.life -= dt) > 0);
  s.hp = Math.max(0, s.transport.hp);
  s.maxHp = s.transport.maxHp;
  s.kills = s.hostiles.filter((e) => e.hp <= 0).length;
  if (s.transport.hp <= 0 || !alive.length) {
    s.status = 'lost';
    s.failureReason = 'objective';
  } else if (s.transport.x >= 800 && s.hostiles[0].hp <= 0) s.status = 'won';
}
export function stepOverwatch(s, input, dt, press, rules) {
  const reloading = s.reload > 0;
  s.reload = Math.max(0, s.reload - dt);
  if (reloading && !s.reload) s.ammo = 5;
  s.shotCooldown = Math.max(0, s.shotCooldown - dt);
  s.shotFlash = Math.max(0, s.shotFlash - dt);
  s.scope = clamp(s.scope + dt * (input.block && s.force > 0 ? 3 : -3), 0, 1);
  s.force = clamp(s.force + dt * (input.block ? -12 : 16), 0, 100);
  if (press('grab') && !s.reload && s.ammo < 5) {
    s.reload = 1.7;
    say(s, 'Reloading. Keep the lane in sight.');
  }
  s.recoil = Math.max(0, (s.recoil || 0) - dt * 22);
  s.sight ??= { ...s.cursor };
  const follow = 1 - Math.exp(-dt * 45);
  s.sight.x += (s.cursor.x - s.sight.x) * follow;
  s.sight.y += (s.cursor.y - s.sight.y) * follow;
  s.reticle = {
    x: s.sight.x + Math.sin(s.time * 2.3) * (1 - s.scope) * 11,
    y: s.sight.y - s.recoil + Math.cos(s.time * 1.7) * (1 - s.scope) * 9,
  };
  s.emptyClock = s.ammo === 0 && !s.reload ? s.emptyClock + dt : 0;
  if (s.emptyClock > 0.35 && input.attack) {
    s.reload = 1.7;
    s.emptyClock = 0;
    say(s, 'Magazine empty · automatic reload.');
  }
  s.impacts = (s.impacts || []).filter((p) => (p.life -= dt) > 0);
  s.targetClock -= dt;
  if (s.targetClock <= 0 && s.serial < 15) {
    const n = s.serial++;
    s.targets.push({
      id: n,
      x: 130 + ((n * 173) % 650),
      y: 135 + (n % 3) * 95,
      fire: 5,
      phase: n,
      dead: false,
    });
    s.targetClock = 2.6 * rules.pressure;
  }
  for (const civilian of s.evacuees) {
    civilian.x += dt * 28;
    if (civilian.x > 860) civilian.x = 35;
  }
  for (const target of s.targets)
    if (!target.dead) {
      target.x += Math.sin(s.time * 1.2 + target.phase) * dt * 12;
      target.fire -= dt;
      if (target.fire <= 0) {
        damage(s, Math.ceil(12 * rules.incoming));
        target.fire = 4;
        s.events.push('enemy-shot');
      }
    }
  if (input.attack && !s.reload && s.shotCooldown <= 0) {
    if (s.ammo > 0) {
      s.ammo--;
      s.recoil = 4;
      s.stats.shots++;
      s.shotCooldown = 0.38;
      s.shotFlash = 0.1;
      const civilian = s.evacuees.find((c) => distance(c, s.reticle) < 21),
        target = s.targets.find((t) => !t.dead && distance(t, s.reticle) < 24);
      if (civilian) {
        damage(s, 25);
        say(s, 'Civilian hit! Keep green silhouettes clear of your firing lane.');
      } else if (target) {
        target.dead = true;
        s.kills++;
        s.stats.hits++;
        s.events.push('enemy-down');
      }
      s.impacts.push({ x: s.reticle.x, y: s.reticle.y, life: 0.35, hit: !!target && !civilian });
      s.events.push('swing');
    } else if (press('attack')) say(s, 'Magazine empty. Press R to reload.');
  }
  if (s.hp > 0 && s.kills >= 10) s.status = 'won';
}
export function boardPath(s, from, to, max) {
  const occupied = [...s.pieces, ...s.opponents].filter((p) => p.hp > 0 && p !== from),
    blocked = (col, row) =>
      s.rocks.some((p) => p.col === col && p.row === row) ||
      occupied.some((p) => p.col === col && p.row === row);
  const queue = [{ col: from.col, row: from.row, steps: 0 }],
    seen = new Set([from.col + ',' + from.row]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (p.col === to.col && p.row === to.row) return true;
    if (p.steps >= max) continue;
    for (const [x, y] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const col = p.col + x,
        row = p.row + y,
        key = col + ',' + row;
      if (col < 0 || col > 4 || row < 0 || row > 4 || seen.has(key) || blocked(col, row)) continue;
      seen.add(key);
      queue.push({ col, row, steps: p.steps + 1 });
    }
  }
  return false;
}
export function canStrike(s, a, b) {
  if (manhattan(a, b) > a.range) return false;
  if (a.col !== b.col && a.row !== b.row && a.range > 1) return false;
  return !s.rocks.some(
    (r) =>
      (r.col === a.col &&
        r.col === b.col &&
        r.row > Math.min(a.row, b.row) &&
        r.row < Math.max(a.row, b.row)) ||
      (r.row === a.row &&
        r.row === b.row &&
        r.col > Math.min(a.col, b.col) &&
        r.col < Math.max(a.col, b.col))
  );
}
function boardReply(s) {
  const live = s.pieces.filter((p) => p.hp > 0);
  if (!live.length) return;
  const enemies = s.opponents.filter((p) => p.hp > 0);
  let attack = null;
  for (const e of enemies)
    for (const target of live)
      if (canStrike(s, e, target) && (!attack || target.hp < attack.target.hp))
        attack = { e, target };
  if (attack) {
    attack.target.hp -= attack.e.damage;
    s.events.push('hit');
    say(s, `${attack.e.name} hit your ${attack.target.name}.`);
  } else {
    let best = null;
    for (const e of enemies)
      for (let col = 0; col < 5; col++)
        for (let row = 0; row < 5; row++)
          if ((col !== e.col || row !== e.row) && boardPath(s, e, { col, row }, e.move)) {
            const score = Math.min(...live.map((p) => manhattan({ col, row }, p)));
            if (!best || score < best.score) best = { e, col, row, score };
          }
    if (best) {
      best.e.col = best.col;
      best.e.row = best.row;
      say(s, 'Opponent repositions. Your turn.');
    }
  }
  s.turn++;
}
export function stepBoard(s, input, press) {
  if (s.pointerMoved) {
    s.col = clamp(Math.floor((input.aim.x - 220) / 92), 0, 4);
    s.row = clamp(Math.floor((input.aim.y - 90) / 80), 0, 4);
  } else if ((input.x || input.y) && !s.previous.x && !s.previous.y) {
    s.col = clamp(s.col + Math.sign(input.x || 0), 0, 4);
    s.row = clamp(s.row + Math.sign(input.y || 0), 0, 4);
  }
  const cell = { col: s.col, row: s.row };
  if (press('attack')) {
    const own = s.pieces.find((p) => p.hp > 0 && p.col === s.col && p.row === s.row);
    if (own) {
      s.selected = own.id;
      say(s, `${own.name}: move ${own.move}, range ${own.range}, damage ${own.damage}.`);
    }
  }
  const piece = s.pieces[s.selected];
  let acted = false;
  if (piece?.hp > 0 && press('special') && s.repairs > 0 && piece.hp < piece.maxHp) {
    piece.hp++;
    s.repairs--;
    acted = true;
    s.events.push('heal');
  }
  if (piece?.hp > 0 && press('interact')) {
    const enemy = s.opponents.find((p) => p.hp > 0 && p.col === s.col && p.row === s.row);
    if (enemy && canStrike(s, piece, enemy)) {
      enemy.hp -= piece.damage;
      s.events.push('enemy-hit');
      acted = true;
    } else if (
      !enemy &&
      (piece.col !== cell.col || piece.row !== cell.row) &&
      boardPath(s, piece, cell, piece.move)
    ) {
      piece.col = cell.col;
      piece.row = cell.row;
      acted = true;
    } else say(s, 'Invalid action. Check range, occupied cells and cover.');
  }
  if (acted && s.opponents.some((p) => p.hp > 0)) boardReply(s);
  s.hp = Math.max(
    0,
    s.pieces.reduce((sum, p) => sum + Math.max(0, p.hp), 0)
  );
  s.maxHp = 9;
  s.force = s.repairs * 50;
  s.kills = s.opponents.filter((p) => p.hp <= 0).length;
  if (s.opponents.every((p) => p.hp <= 0)) s.status = 'won';
  else if (!s.hp) {
    s.status = 'lost';
    s.failureReason = 'objective';
  }
}
