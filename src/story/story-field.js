import { validShieldAssault, updateShieldAssault } from './shield-assault.js';
import {
  supplyNames,
  supplyDefenseStatus,
  validSupplyDefense,
  positionSupplyTarget,
  updateSupplyDefense,
} from './supply-defense.js';
import { updatePilotRecorder } from './pilot-rescue.js';
import {
  updateFactoryShutdown,
  validFactoryShutdown,
  factoryConsolePosition,
} from './factory-shutdown.js';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = ([x, z]) => ({ x, y: 0, z });
export function validStoryField(value) {
  return (
    value === undefined ||
    value === null ||
    (Number.isInteger(value.wave) &&
      value.wave >= 0 &&
      value.wave <= 12 &&
      Number.isInteger(value.carrying) &&
      value.carrying >= -1 &&
      value.carrying < 3 &&
      ['clock', 'progress', 'escortHp'].every((k) => Number.isFinite(value[k]) && value[k] >= 0) &&
      value.progress <= 6 &&
      value.clock <= 30 &&
      value.escortHp <= 600 &&
      typeof value.started === 'boolean' &&
      typeof value.complete === 'boolean' &&
      Array.isArray(value.captured) &&
      value.captured.length === 3 &&
      value.captured.every((x) => typeof x === 'boolean') &&
      Array.isArray(value.escort) &&
      value.escort.length === 3 &&
      value.escort.every(Number.isFinite) &&
      Math.abs(value.escort[0]) <= 49 &&
      value.escort[1] >= 0 &&
      value.escort[1] <= 25 &&
      value.escort[2] >= -54 &&
      value.escort[2] <= 43 &&
      (value.supplyHp === undefined ||
        (Array.isArray(value.supplyHp) &&
          value.supplyHp.length === 3 &&
          value.supplyHp.every((hp) => Number.isFinite(hp) && hp >= 0 && hp <= 600))))
  );
}
// The coordinator owns combat, actors, saves and outcomes; this director owns finite objective rules.
export function validTempleAssault(s) {
  return (
    validStoryField(s) &&
    s.carrying === -1 &&
    !s.started &&
    s.captured.every((v, i) => v === (s.wave >= (i + 1) * 4 && (s.wave > (i + 1) * 4 || v))) &&
    (!s.complete || (s.wave === 12 && s.captured.every(Boolean)))
  );
}
export function createStoryField(definition, layout, api) {
  if (
    !definition ||
    !['waves', 'escort', 'flag', 'capture', 'assault', 'factory', 'supplies'].includes(
      definition.kind
    )
  )
    return null;
  const kind = definition.kind,
    sites = (
      kind === 'flag' && definition.flags === 1
        ? [layout.nodes[2], layout.nodes[0], layout.nodes[1]]
        : layout.nodes
    ).map(point),
    base = point(layout.spawn),
    exit = point(layout.exit);
  let state = {
    wave: 0,
    clock: kind === 'factory' ? 9 : 2,
    progress: 0,
    carrying: -1,
    captured: [false, false, false],
    started: false,
    complete: false,
    escort: [sites[2].x, 0, sites[2].z],
    escortHp: 300,
    ...(kind === 'supplies' ? { supplyHp: Array(3).fill(api.escort?.maxHp || 300) } : {}),
  };
  const alive = () => api.enemies().filter((e) => !e.dead);
  const contested = (p, radius = 7) => alive().some((e) => distance(p, e.root.position) < radius);
  const spawn = (count, center = sites[state.wave % sites.length]) =>
    api.spawn(count, center, state.wave);
  function reset(saved) {
    state = {
      wave: 0,
      clock: kind === 'factory' ? 9 : 2,
      progress: 0,
      carrying: -1,
      captured: [false, false, false],
      started: false,
      complete: false,
      escort: [sites[2].x, 0, sites[2].z],
      escortHp: api.escort?.maxHp || 240,
      ...(kind === 'supplies' ? { supplyHp: Array(3).fill(api.escort.maxHp) } : {}),
    };
    if (
      saved &&
      validStoryField(saved) &&
      (kind !== 'assault' || validTempleAssault(saved)) &&
      (kind !== 'factory' || validFactoryShutdown(saved)) &&
      (kind !== 'supplies' || validSupplyDefense(saved, api.escort.maxHp)) &&
      (!definition.shieldAssault || validShieldAssault(saved))
    )
      state = structuredClone(saved);
    if (kind === 'supplies') positionSupplyTarget(state, sites, api.escort);
    if (api.escort && kind === 'escort') {
      api.escort.root.position.set(...state.escort);
      api.escort.hp = state.escortHp;
      api.escort.down = false;
    }
    if (!saved && !['waves', 'assault', 'supplies'].includes(kind))
      spawn(
        kind === 'factory' ? 3 : kind === 'escort' ? 4 : 6,
        kind === 'escort' ? sites[2] : sites[0]
      );
    api.present?.(state);
  }
  function signal() {
    if (state.complete)
      return {
        position: exit,
        name: kind === 'assault' ? 'SECURE THE INNER SANCTUM' : 'RETURN TO THE GUNSHIP',
        height: 4,
      };
    if (kind === 'assault') {
      const enemy = alive()[0];
      return {
        position: enemy?.root.position || sites[Math.min(2, Math.floor(state.wave / 4))],
        name: enemy ? 'BREAK THE JEDI DEFENCE' : 'ADVANCE THROUGH THE TEMPLE',
        height: 4,
      };
    }
    if (kind === 'supplies')
      return {
        position: sites[Math.min(2, state.wave)],
        name: `${state.started ? 'DEFEND' : 'REACH'} ${supplyNames[Math.min(2, state.wave)].toUpperCase()}`,
        height: 3.7,
      };
    if (definition.shieldAssault) {
      const index = !state.captured[0] ? 0 : !state.captured[1] ? 1 : 2;
      return {
        position: sites[index],
        name:
          index === 2
            ? 'OVERLOAD THE EXPOSED GENERATOR · HOLD F'
            : 'ISOLATE A SHIELD RELAY · HOLD F',
        height: 5,
      };
    }
    if (definition.pilotRescue && !state.captured[0])
      return { position: sites[0], name: 'RECOVER THE FLIGHT RECORDER', height: 3.5 };
    if (kind === 'escort')
      return {
        position: api.escort.root.position,
        name: definition.pilotRescue
          ? state.started
            ? 'ESCORT BLUE SEVEN'
            : 'HELP THE PILOT · HOLD F'
          : state.started
            ? 'ESCORT THE CARETAKER'
            : 'HOLD F · BEGIN ESCORT',
        height: 3.5,
      };
    if (kind === 'flag' && state.carrying >= 0)
      return { position: base, name: 'RETURN THE CARGO · HOLD F', height: 4 };
    if (kind === 'flag' || kind === 'capture' || kind === 'factory') {
      const index = state.captured.findIndex((v, i) => !v && i < (definition.flags || 3));
      return {
        position:
          kind === 'factory'
            ? factoryConsolePosition(sites[Math.max(0, index)])
            : sites[Math.max(0, index)],
        name:
          kind === 'factory'
            ? 'SHUT DOWN AN ACTIVE FABRICATOR'
            : kind === 'flag'
              ? 'RECOVER THE MARKED CARGO'
              : 'CAPTURE A SIGNAL COURT',
        height: 4,
      };
    }
    const enemy = alive()[0];
    return {
      position: enemy?.root.position || base,
      name: `SURVIVE WAVE ${Math.min(definition.waves, state.wave + 1)} / ${definition.waves}`,
      height: 4,
    };
  }
  function update(dt, player, working) {
    let prompt = '';
    if (state.complete) {
      if (distance(player, exit) < 5)
        api.finish(
          true,
          kind === 'assault'
            ? 'The Jedi Temple defence is broken. The inner sanctum is secured.'
            : 'The field assignment is complete.'
        );
    } else if (kind === 'supplies') {
      prompt = updateSupplyDefense(state, dt, player, working, sites, api);
    } else if (kind === 'factory') {
      prompt = updateFactoryShutdown(state, dt, player, working, sites, api.enemies(), api);
    } else if (kind === 'assault') {
      if (!alive().length) {
        if (state.wave > 0 && state.wave % 4 === 0 && !state.captured[state.wave / 4 - 1]) {
          state.captured[state.wave / 4 - 1] = true;
          api.objective?.();
        }
        if (state.wave >= 12) state.complete = true;
        else {
          const hall = Math.floor(state.wave / 4);
          if (distance(player, sites[hall]) < 18) {
            state.clock = Math.max(0, state.clock - dt);
            if (state.clock === 0) {
              spawn(5 + (state.wave % 4), sites[hall]);
              state.wave++;
              state.clock = 1.5;
            }
          }
        }
      }
    } else if (kind === 'waves') {
      if (!alive().length) {
        state.clock = Math.max(0, state.clock - dt);
        if (state.clock === 0) {
          if (state.wave >= definition.waves) state.complete = true;
          else {
            spawn(3 + state.wave * 2);
            state.wave++;
            state.clock = 4;
            api.objective?.();
          }
        }
      }
    } else if (kind === 'escort') {
      const escort = api.escort,
        p = escort.root.position;
      state.escortHp = Math.max(0, escort.hp);
      if (escort.hp <= 0) {
        api.finish(
          false,
          definition.pilotRescue
            ? 'Blue Seven was lost. Regroup and retry the rescue.'
            : 'The caretaker was lost. Regroup and retry the assignment.'
        );
        return;
      }
      if (definition.pilotRescue && !state.captured[0]) {
        prompt = updatePilotRecorder(
          state,
          dt,
          player,
          working,
          sites[0],
          api.enemies(),
          api
        ).prompt;
      } else if (!state.started) {
        if (distance(player, p) < 3.5) {
          if (definition.pilotRescue && contested(p)) {
            prompt = 'Clear the rescue area';
            state.progress = 0;
          } else {
            prompt = `Hold F · ${definition.pilotRescue ? 'Stabilise Blue Seven' : 'Help the caretaker'} · ${Math.max(0, 3 - state.progress).toFixed(1)}s · ${Math.round((state.progress / 3) * 100)}%`;
            state.progress = working
              ? Math.min(3, state.progress + dt)
              : definition.pilotRescue
                ? 0
                : state.progress;
            if (state.progress >= 3) {
              state.started = true;
              state.progress = 0;
              spawn(3, sites[1]);
              api.objective?.();
              if (definition.pilotRescue) api.checkpoint?.();
            }
          }
        } else if (definition.pilotRescue) state.progress = 0;
      } else if (distance(player, p) < 14 && !contested(p)) {
        const direction = api.direction(p, exit);
        api.move(escort.root, direction.x * dt * 2.7, direction.z * dt * 2.7);
        escort.root.rotation.y = Math.atan2(-direction.x, -direction.z);
        if (distance(p, exit) < 4) {
          state.complete = true;
          api.objective?.();
        }
      }
      if (
        definition.pilotRescue &&
        state.started &&
        !state.complete &&
        !state.captured[1] &&
        distance(p, exit) < 22
      ) {
        state.captured[1] = true;
        spawn(3, sites[1]);
        api.checkpoint?.();
      }
      state.escort = [p.x, p.y, p.z];
    } else if (kind === 'flag') {
      if (state.carrying < 0) {
        const index = sites.findIndex(
          (p, i) => i < (definition.flags || 1) && !state.captured[i] && distance(player, p) < 3.5
        );
        if (index >= 0) {
          prompt = contested(sites[index])
            ? 'Clear the cargo guards'
            : `Hold F · Recover cargo · ${Math.max(0, 2 - state.progress).toFixed(1)}s · ${Math.round((state.progress / 2) * 100)}%`;
          if (working && !contested(sites[index]))
            state.progress = Math.min(2, state.progress + dt);
          if (state.progress >= 2) {
            state.carrying = index;
            state.progress = 0;
            spawn(3, sites[1]);
            api.objective?.();
          }
        } else state.progress = 0;
      } else if (distance(player, base) < 4) {
        prompt = `Hold F · Secure cargo · ${Math.max(0, 3 - state.progress).toFixed(1)}s · ${Math.round((state.progress / 3) * 100)}%`;
        if (working) state.progress = Math.min(3, state.progress + dt);
        if (state.progress >= 3) {
          state.captured[state.carrying] = true;
          state.carrying = -1;
          state.progress = 0;
          api.objective?.();
          state.complete = state.captured.slice(0, definition.flags || 1).every(Boolean);
        }
      } else state.progress = 0;
    } else if (definition.shieldAssault) {
      prompt = updateShieldAssault(state, dt, player, working, sites, api.enemies(), api);
    } else if (kind === 'capture') {
      const index = sites.findIndex((p, i) => !state.captured[i] && distance(player, p) < 5);
      if (index >= 0 && !contested(sites[index])) {
        state.progress = Math.min(6, state.progress + dt);
        prompt = `Raising banner · ${Math.ceil(state.progress)} / 6s`;
        if (state.progress >= 6) {
          state.captured[index] = true;
          state.progress = 0;
          spawn(2, sites[(index + 1) % 3]);
          api.objective?.();
        }
      } else {
        state.progress = 0;
        if (index >= 0) prompt = 'Clear the signal court';
      }
      state.complete = state.captured.every(Boolean);
    }
    api.present?.(state);
    const title = state.complete
      ? kind === 'assault'
        ? 'Temple secured · enter the inner sanctum'
        : 'Assignment complete · reach the gunship'
      : definition.shieldAssault
        ? state.captured[0] && state.captured[1]
          ? 'Shield down · overload the generator'
          : `Shield links isolated · ${state.captured.slice(0, 2).filter(Boolean).length} / 2`
        : kind === 'supplies'
          ? `${supplyNames[Math.min(2, state.wave)]} · defence ${Math.min(3, state.wave + 1)} / 3`
          : definition.pilotRescue
            ? !state.captured[0]
              ? 'Recover the flight recorder'
              : state.started
                ? 'Escort Blue Seven'
                : 'Stabilise Blue Seven'
            : kind === 'factory'
              ? `Fabricators offline · ${state.captured.filter(Boolean).length} / 3`
              : kind === 'assault'
                ? `Temple assault · hall ${Math.min(3, state.captured.filter(Boolean).length + 1)} / 3 · ${alive().length} defenders`
                : kind === 'waves'
                  ? `Hold the line · wave ${state.wave} / ${definition.waves}`
                  : kind === 'escort'
                    ? state.started
                      ? 'Escort the caretaker'
                      : 'Find the caretaker'
                    : kind === 'flag'
                      ? `Cargo secured · ${state.captured.filter(Boolean).length} / ${definition.flags || 1}`
                      : `Signal courts · ${state.captured.filter(Boolean).length} / 3`;
    return {
      title,
      prompt,
      status:
        kind === 'assault'
          ? state.complete
            ? 'Temple defence broken · secure the inner sanctum'
            : 'Overwhelming power · defeat each hall’s defenders to open the next gate'
          : state.complete
            ? 'Return to your transport'
            : kind === 'waves' && !alive().length
              ? `Next attack in ${Math.ceil(state.clock)}s`
              : kind === 'supplies'
                ? supplyDefenseStatus(state, api.escort.maxHp)
                : definition.pilotRescue
                  ? !state.captured[0]
                    ? 'Find the ejected recorder before helping the pilot'
                    : state.captured[1] && alive().length
                      ? 'Interception patrol · protect Blue Seven'
                      : 'Stay nearby and bring the pilot to the gunship'
                  : kind === 'escort'
                    ? 'Stay nearby and clear the route'
                    : kind === 'factory'
                      ? `Active production · next droid in ${Math.ceil(state.clock)}s · shut down the consoles in any order`
                      : definition.shieldAssault
                        ? state.captured[0] && state.captured[1]
                          ? 'Clear the generator guards, then hold F beside the core'
                          : 'Isolate both installations in any order; the generator is shielded'
                        : kind === 'capture'
                          ? 'Capture the cleared courts in any order'
                          : 'Follow the cargo marker; bring each item back to the departure transmitter',
    };
  }
  return {
    reset,
    update,
    signal,
    snapshot: () => structuredClone(state),
    get complete() {
      return state?.complete || false;
    },
    get carrying() {
      return state?.carrying >= 0;
    },
    get escort() {
      if (kind === 'supplies' && !state.complete) return api.escort;
      return kind === 'escort' && !state?.complete && (!definition.pilotRescue || state.started)
        ? api.escort
        : null;
    },
  };
}
