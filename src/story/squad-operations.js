import { cloneWarsLightIds } from '../characters/definitions/clone-wars-roster.js';
import { holdPrompt } from '../ui/interaction-prompt.js';
import { createOperationFinale } from './squad-operation-finales.js';
import { squadOperations } from './squad-operation-content.js';
export { squadOperations } from './squad-operation-content.js';
import { THREE, material, box, mesh } from '../world/geometry/frontlines-primitives.js';
import { createActor } from '../characters/models/shared-character-actors.js';

const republic = new Set([
  ...cloneWarsLightIds,
  'anakin',
  'rex',
  'ahsoka',
  'obiwan',
  'plo',
  'padme',
  'yoda',
  'tarfful',
]);
export function createSquadOperation(scene, planet, layout, api) {
  const definition = squadOperations[planet];
  const root = new THREE.Group();
  scene.add(root);
  root.userData.dynamic = true;
  const markers = [],
    captives = [],
    colliders = [];
  let active = false,
    stage = 0,
    progress = 0,
    hold = 0,
    rescued = 0,
    pending = false,
    cleared = false,
    guards = [],
    boss = null,
    wave = 0;
  const finale = createOperationFinale(scene, definition, layout, {
    ...api,
    reinforce(point, kinds) {
      const units = spawnWave(point, kinds);
      guards.push(...units);
      return units;
    },
  });
  const cyan = material('#8de3e6', { emissive: '#4eb8cb', emissiveIntensity: 1 });
  const gold = material('#d9b36e', { emissive: '#ad7c35', emissiveIntensity: 0.6 });
  const shell = material('#455861', { metalness: 0.6 });
  if (definition)
    for (let i = 0; i < 3; i++) {
      const group = new THREE.Group();
      root.add(group);
      group.position.set(layout.nodes[i][0], 0, layout.nodes[i][1]);
      // Low consoles sit beyond the interaction centre, leaving the objective accessible.
      box(group, shell, [1.1, 0.55, 0.65], [0, 0.3, -1.2]);
      group.userData.signalCore = box(group, cyan.clone(), [0.8, 0.08, 0.35], [0, 0.62, -1.2]);
      const ring = mesh(
        new THREE.TorusGeometry(1.3, 0.035, 5, 36),
        gold.clone(),
        group,
        0,
        0.08,
        0
      );
      ring.rotation.x = Math.PI / 2;
      group.userData.signalRing = ring;
      group.traverse((o) => (o.userData.noCombatCollision = true));
      const collider = {
        x: group.position.x,
        z: group.position.z - 1.2,
        w: 0.55,
        d: 0.325,
        h: 0.65,
        disabled: true,
      };
      colliders.push(collider);
      api.obstacle(collider);
      markers.push(group);
    }
  root.visible = false;
  function eligible() {
    return !!definition && republic.has(api.hero()) && !api.excluded();
  }
  function clearCaptives() {
    for (const c of captives) if (!c.joined) api.dispose(c);
    captives.length = 0;
  }
  function spawnWave(point, kinds) {
    return kinds.map((kind, i) => {
      const p = api.arrival(
        point.clone().add(new THREE.Vector3((i % 2 ? 1 : -1) * (5 + i), 0, -5 - i * 2))
      );
      const e = api.spawn(p.x, p.z, kind);
      e.operationUnit = true;
      return e;
    });
  }
  function reset() {
    clearCaptives();
    finale.reset();
    active = eligible();
    stage = 0;
    progress = hold = rescued = wave = 0;
    pending = cleared = false;
    boss = null;
    guards = [];
    root.visible = active;
    colliders.forEach((c) => (c.disabled = !active));
    api.routes();
    if (!active) return;
    markers.forEach((m, i) => {
      m.visible = true;
      colliders[i].disabled = false;
    });
    for (let i = 0; i < 2; i++) {
      const c = createActor(definition.survivorKinds?.[i] || 'clone-trooper', scene);
      c.name = definition.survivors?.[i] || (i ? 'CT-5188 “Latch”' : 'CT-2634 “Moss”');
      c.root.position.copy(
        api.arrival(new THREE.Vector3(layout.nodes[0][0] + (i ? 5 : -5), 0, layout.nodes[0][1] + 5))
      );
      const beacon = mesh(
        new THREE.TorusGeometry(0.8, 0.035, 5, 24),
        cyan.clone(),
        c.root,
        0,
        0.09,
        0
      );
      beacon.rotation.x = Math.PI / 2;
      c.rescueBeacon = beacon;
      c.body.rotation.x = 0.65;
      c.joined = false;
      c.rescueProgress = 0;
      c.root.traverse((o) => (o.userData.noCombatCollision = true));
      captives.push(c);
    }
    guards = spawnWave(markers[0].position, ['droid', 'security', 'heavy']);
    api.radio(definition.radio[0]);
    api.notice(definition.title.toUpperCase());
  }
  function setStage(next) {
    stage = next;
    progress = hold = 0;
    markers.forEach((m, i) => {
      m.visible = true;
      colliders[i].disabled = !m.visible;
    });
    api.routes();
    if (stage < 3) api.radio(definition.radio[stage]);
    if (stage === 1)
      guards = spawnWave(
        markers[1].position,
        planet === 'venator' ? ['commando', 'security', 'droid'] : ['droid', 'repair', 'heavy']
      );
    if (stage === 2) {
      const p = api.arrival(markers[2].position.clone().add(new THREE.Vector3(0, 0, -5)));
      boss = api.spawn(p.x, p.z, definition.boss);
      boss.operationUnit = true;
      boss.operationLeader = true;
      boss.hp *= 1.7;
      boss.maxHp = boss.hp;
      guards = [
        boss,
        ...spawnWave(
          markers[2].position,
          definition.finale === 'network' ? ['umbaran', 'assassin'] : ['security', 'droid']
        ),
      ];
      finale.start(boss);
    }
    api.checkpoint();
  }
  function update(dt, position, working) {
    if (!active) return false;
    if (stage === 3 && finale.type) {
      finale.update(dt, position, working, stage);
      if (!api.playing()) return true;
    }
    const captive =
      !(stage === 2 && finale.interactionNear?.(position)) &&
      captives.find((c) => !c.joined && c.root.position.distanceTo(position) < 2.8);
    for (const other of captives) if (other !== captive) other.rescueProgress = 0;
    if (captive) {
      api.prompt(holdPrompt(`rescue ${captive.name}`, captive.rescueProgress, 2));
      captive.rescueProgress = working ? captive.rescueProgress + dt : 0;
      if (captive.rescueProgress >= 2) {
        if (!api.enlist(captive)) {
          if (api.squadLost?.(`rescued:${captive.name}`)) {
            captive.joined = true;
            captive.root.visible = false;
            api.notice(`${captive.name.toUpperCase()} · ALREADY LOST`);
          } else api.notice('SQUAD FULL · RETURN AFTER A SLOT OPENS');
          captive.rescueProgress = 0;
          return true;
        }
        captive.joined = true;
        captive.rescueBeacon.visible = false;
        captive.body.rotation.x = 0;
        rescued++;
        api.checkpoint();
        api.notice(`${captive.name.toUpperCase()} JOINED YOUR SQUAD · 1 RALLY / 2 HOLD / 3 FOCUS`);
      }
      if (working) return true;
    }
    const remaining = guards.filter((e) => !e.dead).length;
    if (stage < 2) {
      const target = markers[stage].position,
        near = position.distanceTo(target) < 3;
      api.text(
        `${stage + 1} / 4 · ${definition.controls[stage]}`,
        `${remaining ? `Clear ${remaining} defenders before accessing the controls. ` : ''}${stage === 0 ? 'Two stranded clones can be rescued to join your squad. ' : ''}${stage === 1 ? 'Hold F to operate the isolation control.' : 'Hold F to open the field challenge.'}`
      );
      if (!captive)
        api.prompt(
          near
            ? remaining
              ? 'Controls contested · clear the defenders'
              : holdPrompt(definition.controls[stage], progress, 2)
            : 'Follow the operation waypoint · M shows the map'
        );
      progress = near && working && !remaining ? progress + dt : 0;
      if (progress >= 2 && !pending) {
        progress = 0;
        if (stage === 0) {
          pending = true;
          api.challenge({ squadOperation: true }, definition.challenge);
        } else setStage(2);
      }
    } else if (stage === 2) {
      const near = position.distanceTo(markers[2].position) < 8;
      if (definition.finale) {
        cleared = finale.update(dt, position, working, stage);
        if (!api.playing()) return true;
      } else if (definition.defence) {
        if (near) hold += dt;
        api.text(
          `3 / 4 · ${definition.controls[2]}`,
          `Stay within 8 m of the beacon: ${Math.floor(hold)} / ${definition.defence}s. Progress pauses when you leave. Rescued clones fight with your squad.`
        );
        const wanted = Math.min(2, Math.floor(hold / (definition.defence / 3)));
        if (wanted > wave) {
          wave = wanted;
          guards.push(...spawnWave(markers[2].position, ['commando', 'droid']));
        }
        cleared = hold >= definition.defence && !guards.some((e) => !e.dead);
        api.prompt(
          near
            ? hold >= definition.defence
              ? 'Clear the remaining boarders to secure evacuation'
              : 'Holding the evacuation beacon'
            : 'Reach the evacuation beacon · progress paused'
        );
      } else {
        cleared = !remaining;
        api.text(
          `3 / 4 · ${definition.controls[2]}`,
          `${remaining} cordon defenders remain. Use your squad to cover the flank; interrupt the crab droid after its charge.`
        );
        api.prompt('Break the cordon · squad orders: 1 rally / 2 hold / 3 focus');
      }
      if (cleared) setStage(3);
    } else {
      const point = new THREE.Vector3(layout.exit[0], 0, layout.exit[1]),
        near = position.distanceTo(point) < 4;
      api.text(
        finale.fuse
          ? `4 / 4 · EXTRACT · ${Math.ceil(finale.fuse)}s remaining`
          : '4 / 4 · Extract the survivors',
        `${rescued} rescued clones joined your squad. ${finale.fuse ? `DETONATION IN ${Math.ceil(finale.fuse)}s. ` : ''}Reach the extraction point and hold F to bring the team home.`
      );
      api.prompt(
        near ? holdPrompt('extract squad', progress, 2) : 'Follow the extraction waypoint'
      );
      progress = near && working ? progress + dt : 0;
      if (progress >= 2)
        api.finish(
          true,
          `${definition.title}: control restored; ${rescued} stranded clones recovered.`
        );
    }
    return true;
  }
  return {
    reset,
    update,
    celebrate: finale.celebrate,
    afterBattle: finale.afterBattle,
    eligible,
    completeChallenge(won, reason) {
      pending = false;
      if (won && stage === 0) setStage(1);
      else if (!won && reason !== 'abort' && stage === 0)
        guards.push(...spawnWave(markers[0].position, ['security', 'droid']));
    },
    snapshot() {
      return active
        ? {
            stage,
            progress,
            hold,
            rescued,
            wave,
            cleared,
            finale: finale.snapshot(),
            captives: captives.map((c) => ({
              joined: c.joined,
              position: c.root.position.toArray(),
            })),
          }
        : null;
    },
    restore(saved) {
      if (!active || !saved || !Number.isInteger(saved.stage) || saved.stage < 0 || saved.stage > 3)
        return;
      stage = saved.stage;
      progress = 0;
      hold = Number.isFinite(saved.hold) ? Math.max(0, Math.min(40, saved.hold)) : 0;
      rescued = Number.isInteger(saved.rescued) ? Math.max(0, Math.min(2, saved.rescued)) : 0;
      wave = Number.isInteger(saved.wave) ? Math.max(0, Math.min(2, saved.wave)) : 0;
      guards = api.enemies().filter((e) => e.operationUnit && !e.dead);
      boss = api.enemies().find((e) => e.operationLeader) || null;
      finale.restore(saved.finale, boss);
      saved.captives?.slice(0, 2).forEach((s, i) => {
        const c = captives[i];
        if (!c) return;
        if (s.joined) {
          c.joined = true;
          api.dispose(c);
        } else if (
          Array.isArray(s.position) &&
          s.position.length === 3 &&
          s.position.every(Number.isFinite)
        )
          c.root.position.fromArray(s.position);
      });
      markers.forEach((m, i) => {
        m.visible = true;
        colliders[i].disabled = !m.visible;
      });
      api.routes();
    },
    target(includeOptional = true) {
      if (!active) return null;
      const nearby =
        includeOptional &&
        captives.find((c) => !c.joined && c.root.position.distanceTo(api.player()) < 14);
      if (nearby)
        return {
          position: nearby.root.position,
          name: `RESCUE ${nearby.name.toUpperCase()} · HOLD F`,
          height: 2.4,
        };
      const special = stage === 2 && finale.target(api.player());
      if (special) return special;
      return {
        position:
          stage < 3
            ? markers[stage].position
            : new THREE.Vector3(layout.exit[0], 0, layout.exit[1]),
        name:
          stage < 3
            ? definition.controls[stage].toUpperCase()
            : finale.fuse
              ? `EXTRACT · ${Math.ceil(finale.fuse)}s · HOLD F`
              : 'EXTRACT SQUAD · HOLD F',
        height: 3,
      };
    },
    get signals() {
      return active
        ? markers.map((group, i) => ({
            group,
            core: group.userData.signalCore,
            ring: group.userData.signalRing,
            status: i < stage ? 'complete' : i === stage ? 'ready' : 'locked',
          }))
        : [];
    },
    get escort() {
      return active && stage >= 2 ? finale.escort : null;
    },
    get finale() {
      return finale;
    },
    get report() {
      return finale.report;
    },
    get meshes() {
      return [
        ...(finale.meshes || []),
        ...markers
          .filter((m) => root.visible && m.visible)
          .flatMap((m) => m.children.filter((o) => o.isMesh && o.geometry.type === 'BoxGeometry')),
      ];
    },
    get active() {
      return active;
    },
    get stage() {
      return stage;
    },
    get rescued() {
      return rescued;
    },
    get captives() {
      return captives;
    },
    get title() {
      return definition?.title;
    },
  };
}
