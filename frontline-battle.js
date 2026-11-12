import { frontlineById, frontlineRules } from './frontline-content.js';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = ([x, z]) => ({ x, z });
const stages = [
  'Capture the forward post',
  'Escort the supply carrier',
  'Break the command position',
  'Operation complete',
];
// No rendering or storage here. The coordinator owns actors, HP callbacks and the run lease.
export function createFrontlineBattle(config, world, api) {
  const operation = frontlineById(config.operation),
    rules = frontlineRules[config.difficulty];
  let stage = 0,
    capture = 0,
    leg = 1,
    flank = rules.interval,
    repair = 240,
    saveClock = 8,
    captain = null,
    ended = false,
    clock = 0,
    flanksSent = 0,
    repairSound = 0;
  const carrier = world.carrier;
  const alive = () => api.enemies().filter((e) => !e.dead);
  const contest = (p) => alive().some((e) => distance(e.root.position, p) < 9);
  const capPoint = () => (stage === 0 ? point(operation.post) : point(operation.command));
  function squadAt(p, count) {
    for (let i = 0; i < count && alive().length < rules.cap; i++)
      api.spawn(p.x + Math.sin(i * 2.4) * 8, p.z + Math.cos(i * 2.4) * 8, stage);
  }
  function begin() {
    capture = 0;
    flank = rules.interval;
    leg = 1;
    repair = 240;
    flanksSent = 0;
    repairSound = 0;
    world.stage(stage);
    world.capture(0, stage > 0);
    if (stage === 0) squadAt(point(operation.post), rules.guards);
    if (stage === 1) {
      carrier.hp = carrier.maxHp;
      carrier.down = false;
      world.moveCarrier(point(operation.path[0]), 0);
      squadAt(point(operation.path[1]), rules.guards);
    }
    if (stage === 2) {
      squadAt(point(operation.command), rules.guards);
      captain = api.captain(operation.command, config.operation);
    }
  }
  function advance() {
    if (!api.save(stage + 1)) return;
    stage++;
    api.notice(
      stage === 1
        ? 'POST SECURED · FIELD RESUPPLY · ESCORT THE CARRIER'
        : stage === 2
          ? 'SUPPLIES DELIVERED · FIELD RESUPPLY · DEFEAT THE COMMANDER'
          : 'FRONT SECURED'
    );
    if (stage < 3) api.resupply();
    if (stage === 3) {
      ended = true;
      world.stage(3);
      api.complete();
    } else begin();
  }
  return {
    get stage() {
      return stage;
    },
    get title() {
      return stages[stage];
    },
    get progress() {
      return capture;
    },
    get escort() {
      return stage === 1 && !ended ? carrier : null;
    },
    get signals() {
      return stage === 1
        ? [{ position: carrier.root.position, name: 'ESCORT SUPPLY CARRIER', height: 3.5 }]
        : stage === 2 && captain && !captain.dead
          ? [{ position: captain.root.position, name: 'DEFEAT THE COMMANDER', height: 3.5 }]
          : stage < 3
            ? [
                {
                  position: world.posts[stage === 0 ? 0 : 1].position,
                  name: stage === 0 ? 'CAPTURE THE FORWARD POST' : 'SECURE THE COMMAND POST',
                  height: 4.8,
                },
              ]
            : [];
    },
    get status() {
      if (stage === 1)
        return carrier.hp < carrier.maxHp
          ? `Carrier ${Math.ceil(carrier.hp)} / ${carrier.maxHp} HP · ${Math.ceil(repair)} field repair remaining`
          : 'Stay beside the carrier · clear nearby enemies';
      if (stage === 2 && captain && !captain.dead)
        return 'Defeat the enemy commander and clear the command post';
      return `Stand in the marked zone · ${Math.ceil(capture)} / ${stage === 0 ? 12 : 3}s secured`;
    },
    start(saved) {
      stage = saved.stage;
      ended = false;
      saveClock = 8;
      clock = 0;
      captain = null;
      begin();
    },
    save() {
      return !ended && api.save(stage);
    },
    stop() {
      ended = true;
      world.repair(false, clock);
    },
    damageCarrier(amount) {
      if (stage !== 1 || ended || !(amount > 0) || !Number.isFinite(amount)) return;
      carrier.hp = Math.max(0, carrier.hp - amount);
      if (carrier.hp === 0) {
        carrier.down = true;
        world.disableCarrier?.();
        ended = true;
        api.fail('The supply carrier was disabled. Your secured sectors are preserved.');
      }
    },
    repairWithProbe(p, clear) {
      if (
        stage !== 1 ||
        carrier.hp >= carrier.maxHp ||
        repair <= 0 ||
        distance(p, carrier.root.position) > 10 ||
        !clear(p, carrier.root.position)
      )
        return null;
      const amount = Math.min(50, repair, carrier.maxHp - carrier.hp);
      carrier.hp += amount;
      repair -= amount;
      world.repair(true, clock);
      return carrier.root.position.clone().add({ x: 0, y: 1.2, z: 0 });
    },
    update(dt, working) {
      if (ended || stage === 3 || !(dt > 0) || !Number.isFinite(dt)) return;
      clock += dt;
      saveClock -= dt;
      if (saveClock <= 0) {
        saveClock = 8;
        if (!api.save(stage)) return;
      }
      const player = api.player();
      world.repair(false, clock);
      if (stage === 0 || stage === 2) {
        const p = capPoint(),
          ready = stage === 0 || captain?.dead;
        if (ready && distance(player, p) < 6 && Math.abs(player.y || 0) < 2.5 && !contest(p))
          capture += dt;
        else if (distance(player, p) >= 6) capture = Math.max(0, capture - dt * 0.3);
        world.capture(capture / (stage === 0 ? 12 : 3), stage > 0);
        if (capture >= (stage === 0 ? 12 : 3)) advance();
        return;
      }
      const p = carrier.root.position,
        near = distance(player, p) < 12 && Math.abs((player.y || 0) - p.y) < 8;
      if (
        near &&
        working &&
        distance(player, p) < 4.8 &&
        carrier.hp < carrier.maxHp &&
        repair > 0
      ) {
        const wanted = Math.min(dt * 8, repair / 3, (carrier.maxHp - carrier.hp) / 3),
          spent = api.repairEnergy(wanted),
          healed = spent * 3;
        carrier.hp = Math.min(carrier.maxHp, carrier.hp + healed);
        repair -= healed;
        world.repair(healed > 0, clock);
        repairSound -= dt;
        if (healed > 0 && repairSound <= 0) {
          repairSound = 0.8;
          api.repairCue?.();
        }
      }
      if (near && distance(player, p) > 3 && !working && !contest(p)) {
        const target = point(operation.path[leg]),
          dx = target.x - p.x,
          dz = target.z - p.z,
          d = Math.hypot(dx, dz),
          step = Math.min(d, dt * 2.2);
        const next = { x: p.x + (dx / (d || 1)) * step, z: p.z + (dz / (d || 1)) * step };
        world.moveCarrier(next, Math.atan2(-dx, -dz), dt);
        if (d < 0.15) {
          if (leg < operation.path.length - 1) leg++;
          else advance();
        }
      }
      if (stage !== 1) return;
      flank -= dt;
      if (flank <= 0 && flanksSent < 4) {
        flanksSent++;
        flank = rules.interval;
        const p = carrier.root.position;
        squadAt({ x: p.x + (leg % 2 ? 14 : -14), z: p.z - 5 }, rules.flank);
        api.notice('ENEMY FLANK · PROTECT THE CARRIER');
      }
    },
    prompt(p, working) {
      if (stage !== 1 || distance(p, carrier.root.position) > 4.8) return '';
      if (carrier.hp < carrier.maxHp && repair > 0) {
        const missing = carrier.maxHp - carrier.hp;
        return `Hold F · Repair supply carrier · ${(Math.min(missing, repair) / 24).toFixed(1)}s · ${Math.round((carrier.hp / carrier.maxHp) * 100)}%`;
      }
      if (carrier.hp < carrier.maxHp)
        return 'FIELD REPAIR SUPPLIES EXHAUSTED · PROTECT THE CARRIER';
      return working
        ? 'Release F · stay alongside the carrier'
        : distance(p, carrier.root.position) <= 3
          ? 'Give the carrier room · stand alongside it'
          : 'Stay alongside the carrier';
    },
  };
}
