import { createImpactEffects } from '../../combat/impact-effects.js';
import { cinematicRenderer } from '../../world/environment/cinematic-renderer.js';
import { poseHunterGrapple } from '../../characters/models/grapple-hunter-model.js';
import { createAmbientLife } from '../../world/life/frontlines-life.js';
import { hasContinuousPrimary } from '../../characters/runtime/hero-runtime.js';
import { createBladeDuelPresentation } from '../../combat/blade-duel-presentation.js';
import { createKaijuAudio } from '../kaiju/kaiju-audio.js';
import { createKaijuSoundObserver } from '../kaiju/kaiju-sound-events.js';
import { bossArenaProfile } from '../boss-battle/boss-arena-rules.js';
import { createBossArenaVisual } from '../boss-battle/boss-arena-art.js';
import { drawKaijuAttack } from '../kaiju/kaiju-attack-effects.js';
import { createKaijuEffectPool } from '../kaiju/kaiju-effect-pool.js';
import { createWorld } from '../../world/locations/geonosis-world.js';
import { createLayout } from '../../world/layouts/level-layouts.js';
import { planets } from '../../world/catalog/planet-catalog.js';
import { arenaWorlds } from '../arena/arena-content.js';
import {
  duelWindup,
  stepDuelWindup,
  dressDuelArena,
} from '../boss-battle/boss-battle-presentation.js';
import { createContactShadows } from '../../world/environment/contact-shadows.js';
import { createLightningStream, poseLightningChannel } from '../../combat/lightning-stream.js';
import { arenaProfiles } from '../arena/arena-content.js';
import { createHeroAbilityVisuals } from '../../characters/effects/hero-ability-visuals.js';
import { poseJumpFlip } from '../../input/jump-flip.js';
import { hasGuardSaber } from '../../characters/runtime/hero-guard.js';
import { setVizslaWeapon } from '../../characters/runtime/vizsla-weapons.js';
import { createSniperScope } from '../../ui/sniper-scope.js';
import { poseSaber } from '../../combat/saber-combat.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import {
  buildSurvivalArenaWorld,
  animateSurvivalArenaWorld,
} from '../arena/survival-arena-world.js';
import { createActor, animateActor } from '../../characters/models/shared-character-actors.js';
import { animateLocomotion } from '../../combat/frontlines-motion.js';
import { finishCombatMotion } from '../../combat/combat-motion.js';
import { updateCharacterSkin } from '../../characters/models/character-skin.js';
import { characterAbilityGesture } from '../../characters/animation/character-presentation.js';
import { poseCharacterDefeat } from '../../characters/animation/character-defeat-motion.js';
import {
  poseCharacterDance,
  clearCharacterDance,
} from '../../characters/animation/character-dances.js';
import { releaseCharacterArtIn } from '../../characters/models/character-assets.js';
import { createOnlineArenaLayout as createSurvivalArenaLayout } from './online-arena-layouts.js';
import {
  onlineSolids,
  onlineProfile,
  onlineSupportPoints,
  moveOnline,
  segmentBox,
} from './online-rules.js';
import { kaijus } from '../kaiju/kaiju-content.js';
import { buildKaiju, animateKaiju } from '../kaiju/kaiju-models.js';
import { createCodyRocket } from '../../combat/cody-rocket.js';
import { createKaiju } from '../kaiju/kaiju-simulation.js';
const palettes = {
  geonosis: ['#8e725c', '#a58259'],
  christophsis: ['#8ca5ba', '#617d8a'],
  ryloth: ['#b19b81', '#89765f'],
  anaxes: ['#899da7', '#64747a'],
  mandalore: ['#708e9c', '#63747e'],
  'dantooine-outpost': ['#93aaa0', '#788a63'],
  'geonosis-spire-court': ['#997760', '#9b794e'],
  felucia: ['#8fa8a1', '#637862'],
};
export function createOnlineWorld(canvas, map, config = { mode: 'coop' }) {
  const sniperScope = createSniperScope();
  const arena = config.mode !== 'duel',
    planet =
      planets.find((p) => p.id === map) ||
      arenaWorlds.find((p) => p.id === map) ||
      planets.find((p) => p.id === 'geonosis'),
    layout = arena ? createSurvivalArenaLayout(map) : createLayout(map);
  const world = createWorld(canvas, { planet, layout, arena, duel: config.mode === 'duel' }),
    { renderer, scene, camera } = world;
  const cinema = cinematicRenderer(renderer, 0.86),
    impacts = createImpactEffects(scene);
  const ambient =
    planet.frontierPack || planet.chroniclePack
      ? createAmbientLife(scene, planet, world.terrain, world.obstacles, layout, {
          wildlifeOnly: true,
        })
      : null;
  const ambientPosition = new THREE.Vector3();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
  renderer.shadowMap.enabled = false;
  world.relays.forEach((r) => (r.group.visible = false));
  world.uplink.visible = world.extraction.visible = false;
  if (!arena) dressDuelArena(scene, planet, world.obstacles, layout, world.terrain);
  const solids = onlineSolids(map, config.mode);
  const contactShadows = createContactShadows(scene);
  const zones = new Map(),
    zoneProfile = bossArenaProfile(planet);
  const streams = new Map();
  const signatures = new Map(),
    abilityEvents = new Map();
  const actors = new Map(),
    giants = new Map(),
    labels = new Map(),
    effects = [],
    rockets = new Map(),
    helpers = new Map(),
    seen = new Set(),
    bolts = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.6, 6),
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      128
    ),
    hazards = new THREE.Group();
  bolts.frustumCulled = false;
  bolts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(bolts, hazards);
  const shotPools = { bolt: bolts };
  for (const [name, geometry] of Object.entries({
    ring: new THREE.TorusGeometry(0.32, 0.06, 6, 20).rotateX(Math.PI / 2),
    orb: new THREE.SphereGeometry(0.2, 10, 8),
    flame: new THREE.SphereGeometry(0.2, 8, 6),
    thorn: new THREE.OctahedronGeometry(0.2),
    slug: new THREE.CylinderGeometry(0.035, 0.055, 1.8, 8),
  })) {
    const pool = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      128
    );
    pool.name = 'online-' + name + '-projectiles';
    pool.frustumCulled = false;
    pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(pool);
    shotPools[name] = pool;
  }
  const dummy = new THREE.Object3D(),
    labelHost = document.getElementById('unit-labels');
  let latest = null,
    previous = null,
    received = 0,
    endTime = 0,
    disposed = false,
    localId = null,
    roundKey = '',
    renderEnabled = true;
  const bladeDuelView = createBladeDuelPresentation(scene, camera, { beat: config.onDuelBeat });
  function actorFor(p) {
    let a = actors.get(p.id);
    const kind = p.hero || p.kind;
    if (a && a.onlineKind !== kind) {
      releaseCharacterArtIn(a.root);
      disposeObject(a.root);
      actors.delete(p.id);
      a = null;
    }
    if (!a) {
      a = createActor(kind, scene);
      a.onlineKind = kind;
      a.root.name = 'online-unit-' + p.id;
      a.onlinePosition = new THREE.Vector3(p.x, p.y, p.z);
      actors.set(p.id, a);
    }
    return a;
  }
  function labelFor(id) {
    if (!labels.has(id)) {
      const div = document.createElement('div');
      div.className = 'unit-tag';
      const span = document.createElement('span'),
        meter = document.createElement('meter');
      meter.min = 0;
      div.append(span, meter);
      labelHost.append(div);
      labels.set(id, div);
    }
    return labels.get(id);
  }
  function effect(e) {
    if (seen.has(e.id)) return;
    seen.add(e.id);
    if (seen.size > 400) seen.delete(seen.values().next().value);
    if (e.type === 'hit' || e.type === 'shot' || e.type === 'blast') {
      const point = new THREE.Vector3(e.x, e.y + (e.type === 'blast' ? 0.15 : 1.35), e.z);
      if (e.type === 'hit') impacts.hit(point, e.color || '#ffb16e');
      else if (e.type === 'shot') impacts.muzzle(point, e.color || '#8adfff');
      else impacts.blast(point, THREE.MathUtils.clamp((e.radius || 4) / 4, 0.45, 1.4));
    }
    if (e.type === 'ability') {
      abilityEvents.set(e.owner, { ...e });
      const a = actors.get(e.owner);
      if (a) characterAbilityGesture(a, latest.time, 1);
      if (e.typeName === 'ricochet') return;
    }
    if (
      [
        'shot',
        'hit',
        'down',
        'defeat',
        'result',
        'swing',
        'rocket',
        'wave-clear',
        'bleedout',
      ].includes(e.type)
    )
      return;
    let obj,
      life = e.type === 'arrival' ? 2 : e.type === 'warning' ? e.life || 1 : 0.6;
    if (
      e.type === 'beam' ||
      (e.type === 'ability' && ['pull', 'push', 'choke', 'lightning'].includes(e.typeName))
    ) {
      const from = new THREE.Vector3(e.x, e.y + 1.5, e.z),
        to = new THREE.Vector3(e.tx ?? e.x, e.ty ?? e.y + 2, e.tz ?? e.z),
        d = to.clone().sub(from);
      obj = mesh(
        new THREE.CylinderGeometry(e.typeName === 'choke' ? 0.15 : 0.07, 0.07, d.length(), 6),
        new THREE.MeshBasicMaterial({
          color: e.color || '#99e9ff',
          transparent: true,
          opacity: 0.8,
        }),
        scene
      );
      obj.position.copy(from.add(to).multiplyScalar(0.5));
      obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      if (e.ricochet) {
        obj.userData.tracer = {
          from: new THREE.Vector3(e.x, e.y + 1.5, e.z),
          to: new THREE.Vector3(e.tx, e.ty, e.tz),
          length: d.length(),
          delay: e.delay || 0,
        };
        obj.visible = false;
      }
      life = e.typeName === 'choke' ? 0.8 : 0.4;
    } else {
      obj = mesh(
        new THREE.TorusGeometry(1, 0.08, 6, 32),
        new THREE.MeshBasicMaterial({
          color: e.color || '#83dced',
          transparent: true,
          opacity: 0.9,
        }),
        scene,
        e.x,
        0.25,
        e.z
      );
      obj.rotation.x = -Math.PI / 2;
      obj.userData.radius = e.radius || 3;
    }
    if (obj.userData.tracer)
      life = obj.userData.tracer.delay + obj.userData.tracer.length / 150 + 0.04;
    effects.push({ obj, left: life, life });
    while (effects.length > 48) {
      const old = effects.shift();
      old.obj.removeFromParent();
      old.obj.geometry.dispose();
      old.obj.material.dispose();
    }
  }
  function giantFor(e) {
    let g = giants.get(e.id);
    if (!g) {
      const beast = kaijus.find((b) => b.id === e.kind);
      if (!beast) return null;
      const rig = buildKaiju(beast, scene),
        state = createKaiju({ beast: e.kind, saber: 'anakin', blaster: 'rex' });
      state.arena = true;
      state.targets = [];

      const hazardRoot = new THREE.Group();
      scene.add(hazardRoot);
      const audio = createKaijuAudio();
      audio.unlock();
      g = {
        rig,
        state,
        hazardRoot,
        pool: createKaijuEffectPool(hazardRoot),
        audio,
        sounds: createKaijuSoundObserver(audio),
      };
      giants.set(e.id, g);
    }
    return g;
  }
  function disposeObject(root) {
    const gs = new Set(),
      ms = new Set();
    root.traverse((o) => {
      if (o.geometry) gs.add(o.geometry);
      if (o.material)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) ms.add(m);
    });
    root.removeFromParent();
    gs.forEach((g) => g.dispose());
    ms.forEach((m) => m.dispose());
  }
  function cleanup() {
    releaseCharacterArtIn(scene);
    const geometries = new Set(),
      materials = new Set(),
      textures = new Set();
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          materials.add(m);
          for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
        }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    for (const div of labels.values()) div.remove();
    actors.clear();
    giants.clear();
    labels.clear();
    helpers.clear();
    rockets.clear();
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  return {
    scene,
    camera,
    renderer,
    solids,
    setQuality(level) {
      const low = level === true || level === 'low',
        high = level === 'high';
      renderer.setPixelRatio(low ? 0.75 : Math.min(devicePixelRatio, high ? 1.25 : 1));
      renderer.shadowMap.enabled = high;
      resize();
    },
    snapshot(s, id) {
      localId = id;
      previous = latest;
      latest = s;
      received = performance.now();
      const key = s.round + ':' + s.config.mode;
      if (roundKey && roundKey !== key) {
        impacts.reset();
        ambient?.reset();
        for (const a of actors.values()) {
          if (a.onlineWindup) disposeObject(a.onlineWindup.mesh);
          releaseCharacterArtIn(a.root);
          disposeObject(a.root);
        }
        actors.clear();
      }
      roundKey = key;
      for (const e of s.events) effect(e);
    },
    frame(dt, input, pending = [], paused = false) {
      if (!latest || disposed) return;
      const s = latest,
        p = s.players.find((p) => p.id === localId);
      if (!p) return;
      if (!paused) impacts.update(dt);
      if (ambient && !paused && !s.bladeDuel && s.stage === 'combat') {
        const anchor = s.players[0] || p;
        ambientPosition.set(anchor.x, anchor.y || 0, anchor.z);
        if (s.bolts.length) {
          const b = s.bolts[0];
          ambient.gunfire(ambientPosition.clone().set(b.x, b.y || 0, b.z));
        }
        ambient.update(dt, ambientPosition, [], s.bolts.length > 0);
      }
      if (s.bladeDuel) {
        const units = [...s.players, ...s.enemies];
        for (const f of s.bladeDuel.fighters) {
          const u = units.find((u) => u.id === f.id);
          if (u) {
            const a = actorFor({ ...u, hero: f.hero });
            a.root.position.set(u.x, u.y, u.z);
          }
        }
        for (const stream of streams.values()) stream.update(false);
        bladeDuelView.update(s.bladeDuel, (id) => actors.get(id), dt, paused);
        if (renderEnabled) cinema.render(scene, camera, renderer.shadowMap.enabled);
        return;
      }
      bladeDuelView.reset();
      if (!paused && s.stage === 'ended') endTime += dt;
      else if (s.stage !== 'ended') endTime = 0;
      const zoneIds = new Set((s.duelZones || []).map((z) => z.id));
      for (const [id, v] of zones)
        if (!zoneIds.has(id)) {
          v.dispose();
          zones.delete(id);
        }
      for (const z of s.duelZones || []) {
        if (!zones.has(z.id)) zones.set(z.id, createBossArenaVisual(scene, zoneProfile, z));
        zones.get(z.id).update(z);
      }
      const elapsed = Math.min(0.1, (performance.now() - received) / 1000),
        ids = new Set([...s.players, ...s.enemies, ...(s.companions || [])].map((p) => p.id)),
        renderTime = s.time + (paused ? 0 : elapsed),
        prevTime = previous?.time || s.time,
        alpha = Math.min(1, elapsed / Math.max(0.05, s.time - prevTime));
      for (const [id, a] of actors)
        if (!ids.has(id)) {
          if (a.onlineWindup) disposeObject(a.onlineWindup.mesh);
          releaseCharacterArtIn(a.root);
          disposeObject(a.root);
          actors.delete(id);
          labels.get(id)?.remove();
          labels.delete(id);
        }
      for (const [id, g] of giants)
        if (!ids.has(id)) {
          g.pool.dispose();
          g.audio.dispose();
          g.hazardRoot.removeFromParent();
          disposeObject(g.rig.root);
          giants.delete(id);
          labels.get(id)?.remove();
          labels.delete(id);
        }
      contactShadows.update(
        [...s.players, ...s.enemies, ...(s.companions || [])],
        !renderer.shadowMap.enabled
      );
      for (const u of s.players)
        if (hasContinuousPrimary(u.hero)) {
          let stream = streams.get(u.id);
          if (!stream) {
            stream = createLightningStream(scene);
            streams.set(u.id, stream);
          }
          const f = {
            x: -Math.sin(u.yaw) * Math.cos(u.pitch),
            y: Math.sin(u.pitch),
            z: -Math.cos(u.yaw) * Math.cos(u.pitch),
          };
          const origin = { x: u.x, y: u.y + 1.5, z: u.z },
            reach = onlineProfile(u.hero).primaryRange,
            end = {
              x: origin.x + f.x * reach,
              y: origin.y + f.y * reach,
              z: origin.z + f.z * reach,
            };
          const obstruction = solids
            .map((c) => segmentBox(origin, end, { ...c, y: c.h / 2 }, 0.05))
            .filter((t) => t !== null)
            .sort((a, b) => a - b)[0];
          if (obstruction !== undefined) {
            end.x = origin.x + (end.x - origin.x) * obstruction;
            end.y = origin.y + (end.y - origin.y) * obstruction;
            end.z = origin.z + (end.z - origin.z) * obstruction;
          }
          const contacts = (u.lightningTargets || [])
            .map((id) =>
              [...s.enemies, ...s.players, ...(s.companions || [])].find(
                (t) => t.id === id && !t.dead && t.hp > 0
              )
            )
            .filter(Boolean)
            .map((t) => ({ x: t.x, y: t.y + 1.3, z: t.z }));
          for (const point of contacts) {
            const wall = solids
              .map((c) => segmentBox(origin, point, c, 0.05))
              .filter((t) => t !== null)
              .sort((a, b) => a - b)[0];
            if (wall !== undefined) {
              point.x = origin.x + (point.x - origin.x) * wall;
              point.y = origin.y + (point.y - origin.y) * wall;
              point.z = origin.z + (point.z - origin.z) * wall;
            }
          }
          stream.update(
            u.channel && !u.dead && !u.down && s.stage === 'combat' && !paused,
            origin,
            contacts.length ? contacts : end,
            renderTime,
            onlineProfile(u.hero).color
          );
        }
      for (const u of [...s.players, ...s.enemies, ...(s.companions || [])]) {
        if (u.type === 'kaiju') {
          const g = giantFor(u);
          if (!g) continue;
          const st = g.state;
          if (u.kaiju) {
            // Stable identities prevent the shared sound observer replaying a wind-up on every network packet.
            const attack = st.attack,
              hazards = new Map(st.hazards.map((h) => [h.id, h]));
            Object.assign(st, u.kaiju);
            st.attack = u.kaiju.attack
              ? Object.assign(attack?.id === u.kaiju.attack.id ? attack : {}, u.kaiju.attack)
              : null;
            if (st.attack) st.attack.age = u.kaiju.attack.age + (paused ? 0 : elapsed);
            st.hazards = u.kaiju.hazards.map((h) =>
              Object.assign(hazards.get(h.id) || {}, h, { age: h.age + (paused ? 0 : elapsed) })
            );
          }
          st.phaseHp = u.hp;
          st.maxPhaseHp = u.maxHp;
          st.status = u.dead ? 'won' : 'playing';
          st.time = (u.kaiju?.time ?? s.time) + (paused ? 0 : elapsed);
          st.phase = u.phase;
          st.boss = { x: u.x, z: u.z };
          if (!u.kaiju) {
            st.bossYaw = u.yaw + Math.PI;
            st.recovery = u.attack;
            st.attackIndex = 0;
            st.attack =
              u.windup > 0 || u.attack > 0
                ? {
                    id: 1,
                    name: 'fist',
                    age: u.attackAge + (paused ? 0 : elapsed),
                    duration: 1.7,
                    from: st.boss,
                    to: { x: u.x, z: u.z + 5 },
                  }
                : null;
            st.hazards = st.attack
              ? [
                  {
                    attackId: 1,
                    shape: 'circle',
                    x: u.x,
                    z: u.z + 5,
                    radius: 4,
                    age: u.attackAge + (paused ? 0 : elapsed),
                    warning: 1.3,
                    duration: 0.4,
                    damage: 30,
                  },
                ]
              : [];
          }
          g.audio.setListener(camera.position, camera.getWorldDirection(new THREE.Vector3()));
          g.audio.setActive(!paused && s.stage === 'combat');
          if (!paused) g.sounds.update(st);
          animateKaiju(g.rig, st, paused ? 0 : dt);
          g.pool.begin(g.hazardRoot);
          st.hazards.forEach((h) => drawKaijuAttack(st, h, g.hazardRoot, g.pool.tools));
          g.pool.end();
        } else {
          const a = actorFor(u),
            old =
              previous?.players.find((p) => p.id === u.id) ||
              previous?.enemies.find((p) => p.id === u.id) ||
              u;
          let at = {
            x: old.x + (u.x - old.x) * alpha,
            y: old.y + (u.y - old.y) * alpha,
            z: old.z + (u.z - old.z) * alpha,
          };
          if (u.id === localId) {
            at = { x: u.x, y: u.y, z: u.z };
            if (!paused && s.stage === 'combat' && !u.down && !u.dead && !u.stun && !input.revive) {
              for (const item of pending.filter((i) => i.seq > (u.ack ?? -1))) {
                const speed =
                  onlineProfile(u.hero).speed *
                  (item.guard ? (onlineProfile(u.hero).saber ? 0.55 : 0.7) : 1);
                moveOnline(at, (item.x * speed) / 30, (item.z * speed) / 30, solids);
              }
            }
          }
          const pos = new THREE.Vector3(at.x, at.y + (u.choked > 0 ? 2 : 0), at.z),
            moved = a.onlinePosition.distanceTo(pos);
          a.onlinePosition.lerp(pos, 1 - Math.exp(-dt * 20));
          a.root.position.copy(a.onlinePosition);
          const yaw = u.id === localId ? input.yaw : u.yaw;
          a.root.rotation.set(0, yaw, 0);
          if (a.kind === 'vizsla') setVizslaWeapon(a, !!u.blasterMode);
          if (hasGuardSaber(a.kind)) a.weapon.visible = !!u.guard;
          a.blasterMode = !!u.blasterMode;
          a.jetting = !!u.jetting;
          a.rolling = !!u.rolling;
          if (a.kind === 'droideka' && a.root.userData.shield)
            a.root.userData.shield.visible = u.shield > 0 && !u.rolling;
          a.defending = !!u.guard || u.signature?.kind === 'spin';
          a.dead = u.dead;
          a.down = u.down;
          if (!u.down && !u.dead && a.presentationDefeat) {
            const d = a.presentationDefeat;
            d.pivot.position.copy(d.position);
            d.pivot.rotation.copy(d.rotation);
            a.body.rotation.copy(d.body);
            a.body.position.y = d.bodyY;
            a.presentationDefeat = null;
          }
          const attack = u.attack > 0 ? u.attack / onlineProfile(u.hero).cadence : 0;
          animateActor(
            a,
            renderTime,
            Math.min(1, moved * 8),
            attack,
            u.guard || u.soresu > 0,
            u.reload > 0 ? 1 - u.reload / 2 : -1
          );
          if (a.grappleCable && (u.dead || u.down)) a.grappleCable.visible = false;
          if (u.dead || u.down) poseCharacterDefeat(a, paused ? 0 : dt, u.down);
          else {
            animateLocomotion(a, paused ? 0 : dt, {
              moving: Math.min(1, moved * 8),
              sprinting: false,
              vertical: u.vy || 0,
              grounded: u.y < 0.1,
              landing: false,
              yaw,
            });
            if (s.stage === 'countdown' && s.round === 1)
              poseCharacterDance(a, u.hero, 'arrival', 3 - s.clock + (paused ? 0 : elapsed));
            else if (
              s.stage === 'ended' &&
              (s.winner === u.id || (s.config.mode === 'coop' && s.winner))
            )
              poseCharacterDance(a, u.hero, 'victory', Math.min(3.5, endTime));
            else clearCharacterDance(a);
          }
          if (a.flipPivot && !u.dead && !u.down)
            poseJumpFlip(
              a.flipPivot,
              u.flipElapsed === null || u.flipElapsed === undefined
                ? null
                : u.flipElapsed + (paused ? 0 : elapsed),
              u.flipAxis
            );
          poseSaber(
            a,
            u.attack,
            { duration: onlineProfile(u.hero).cadence, chain: u.attackChain || 1 },
            !!u.guard || u.soresu > 0
          );
          if (u.type === 'hero') {
            Object.assign(a, {
              duelHero: u.hero,
              duelCycle: u.duelCycle,
              castTime: u.windup,
              castKind: u.castKind,
            });
            const progress = u.windup > 0 ? Math.max(0, 1 - u.windup / (u.castDuration || 1)) : 0;
            finishCombatMotion(a, renderTime, {
              attack,
              guard: u.guard,
              castKind: u.windup > 0 ? u.castKind : null,
              castProgress: progress,
            });
            if (
              a.onlineWindup &&
              (a.onlineWindup.cycle !== u.duelCycle || u.windup <= 0 || u.dead)
            ) {
              disposeObject(a.onlineWindup.mesh);
              a.onlineWindup = null;
            }
            if (u.windup > 0 && !u.dead && !a.onlineWindup && u.castTarget)
              a.onlineWindup = duelWindup(
                scene,
                a,
                new THREE.Vector3(u.castTarget.x, u.castTarget.y, u.castTarget.z),
                u.castRadius || 3,
                u.castDuration || u.windup,
                onlineProfile(u.hero).color,
                u.castKind
              );
            if (a.onlineWindup) stepDuelWindup(a.onlineWindup);
          }
          if (a.grappleCable) {
            a.dead = u.dead;
            a.grappleCast = u.grappleCast;
            a.grappleTime = u.grappleTime;
            a.castTime = u.windup;
            if (u.castTarget) {
              a.castTarget ||= new THREE.Vector3();
              a.castTarget.set(u.castTarget.x, u.castTarget.y, u.castTarget.z);
            }
            poseHunterGrapple(a);
          }
          updateCharacterSkin(a);
          poseLightningChannel(a, u.channel && s.stage === 'combat' && !paused);
        }
        const div = labelFor(u.id);
        div.hidden = u.id === localId || u.dead;
        div.className =
          'unit-tag ' +
          (s.players.includes(u) || u.owner ? 'ally' : 'enemy') +
          (u.down ? ' down' : '');
        div.firstChild.textContent = u.down ? 'HOLD F · REVIVE ' + u.name : u.name || u.kind;
        div.lastChild.max = u.maxHp;
        div.lastChild.value = u.hp;
      }
      for (const player of s.players) {
        let fx = signatures.get(player.id);
        if (!fx) {
          fx = createHeroAbilityVisuals(scene);
          signatures.set(player.id, fx);
        }
        const e = abilityEvents.get(player.id),
          duration = onlineProfile(player.hero).power.duration || 1.5;
        const v =
          e && player.abilityFx > 0 && !player.dead && !player.down
            ? {
                hero: player.hero,
                origin: player.field || player.decoy || { x: player.x, y: player.y, z: player.z },
                yaw: player.yaw,
                elapsed: Math.max(0, duration - player.abilityFx),
                duration,
                target: { x: e.tx, y: 1.4, z: e.tz },
                shots: player.salvo?.left,
                protection: player.soresu > 0 || player.shield > 0,
              }
            : null;
        if (v && player.hero === 'wrecker') {
          const t = Math.min(1, v.elapsed / 1.75);
          v.rockPoint = {
            x: player.x + (e.tx - player.x) * t,
            y: 2 + Math.sin(t * Math.PI) * 4,
            z: player.z + (e.tz - player.z) * t,
          };
          v.rockAge = v.elapsed;
        }
        if (v && player.marked) {
          const target = [...s.players, ...s.enemies].find(
            (t) => t.id === player.marked && !t.dead
          );
          v.targetVisible = !!target;
          if (target) v.target = { x: target.x, y: target.y + 1.4, z: target.z };
        }
        fx.update(v);
      }
      for (const player of s.players) {
        const show =
          player.hero === 'echo' &&
          player.support > 0 &&
          !player.down &&
          !player.dead &&
          s.stage === 'combat';
        let squad = helpers.get(player.id);
        if (!show && squad) {
          for (const a of squad) {
            releaseCharacterArtIn(a.root);
            disposeObject(a.root);
          }
          helpers.delete(player.id);
          continue;
        }
        if (show) {
          if (!squad) {
            squad = ['hunter', 'wrecker', 'tech', 'crosshair'].map((id) => {
              const a = createActor(id, scene);
              a.root.name = 'online-bad-batch-' + id;
              return a;
            });
            helpers.set(player.id, squad);
          }
          const points = onlineSupportPoints(player, solids);
          squad.forEach((a, i) => {
            a.root.position.set(points[i].x, points[i].y, points[i].z);
            a.root.rotation.set(0, player.yaw, 0);
            animateActor(a, renderTime, 0.3, player.supportClock < 0.12 ? 0.5 : 0);
            updateCharacterSkin(a);
          });
        }
      }
      const ordinaryBolts = s.bolts.filter((b) => b.kind !== 'rocket');
      for (const [id, effect] of rockets)
        if (!s.bolts.some((b) => b.id === id)) {
          disposeObject(effect.mesh);
          rockets.delete(id);
        }
      for (const b of s.bolts.filter((b) => b.kind === 'rocket')) {
        let effect = rockets.get(b.id);
        if (!effect) {
          effect = createCodyRocket(
            scene,
            new THREE.Vector3(b.x, b.y, b.z),
            new THREE.Vector3(b.x + b.vx, b.y + b.vy, b.z + b.vz),
            1,
            false
          );
          rockets.set(b.id, effect);
        }
        effect.mesh.position.set(b.x, b.y, b.z);
        effect.mesh.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(b.vx, b.vy, b.vz).normalize()
        );
      }
      for (const pool of Object.values(shotPools)) pool.count = 0;
      for (const b of ordinaryBolts.slice(0, 128)) {
        const pool = shotPools[b.style] || bolts,
          index = pool.count++;
        dummy.position.set(b.x, b.y, b.z);
        dummy.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(b.vx, b.vy, b.vz).normalize()
        );
        dummy.scale.set(
          b.kind === 'ichor' ? 3 : b.style === 'flame' ? 0.9 : b.style === 'thorn' ? 0.65 : 1,
          b.kind === 'ichor' ? 0.5 : b.style === 'flame' ? 2.2 : b.style === 'thorn' ? 2.5 : 1,
          b.kind === 'ichor' ? 3 : b.style === 'flame' ? 0.9 : b.style === 'thorn' ? 0.65 : 1
        );
        dummy.updateMatrix();
        pool.setMatrixAt(index, dummy.matrix);
        pool.setColorAt(index, new THREE.Color(b.color));
      }
      for (const pool of Object.values(shotPools)) {
        pool.instanceMatrix.needsUpdate = true;
        if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
      }
      // Reuse a bounded set of warning meshes; the simulation owns their continuous radius.
      while (hazards.children.length < s.hazards.length) {
        const ring = mesh(
          new THREE.RingGeometry(0.8, 1.2, 64),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }),
          hazards
        );
        ring.rotation.x = -Math.PI / 2;
        const positions = ring.geometry.attributes.position;
        ring.userData.angles = Array.from({ length: positions.count }, (_, i) =>
          Math.atan2(positions.getY(i), positions.getX(i))
        );
        ring.userData.inner = Array.from(
          { length: positions.count },
          (_, i) => Math.hypot(positions.getX(i), positions.getY(i)) < 1
        );
      }
      hazards.children.forEach((o, i) => {
        const h = s.hazards[i];
        o.visible = !!h;
        if (!h) return;
        o.position.set(h.x, 0.15, h.z);
        const radius = Math.max(0.4, h.radius + (h.type === 'wave' && !paused ? elapsed * 12 : 0)),
          positions = o.geometry.attributes.position;
        for (let n = 0; n < positions.count; n++) {
          const r = radius + (o.userData.inner[n] ? -0.3 : 0.3),
            angle = o.userData.angles[n];
          positions.setXYZ(n, Math.cos(angle) * r, Math.sin(angle) * r, 0);
        }
        positions.needsUpdate = true;
        o.geometry.computeBoundingSphere();
        o.material.color.set(h.color);
        o.material.opacity = h.type === 'wave' ? 1 : 0.45 + Math.sin(s.time * 9) * 0.3;
      });
      for (let i = effects.length - 1; i >= 0; i--) {
        const e = effects[i];
        if (!paused) e.left -= dt;
        e.obj.material.opacity = Math.max(0, e.left / e.life);
        if (e.obj.userData.tracer) {
          const t = e.obj.userData.tracer,
            age = e.life - e.left - t.delay,
            head = Math.min(t.length, Math.max(0, age * 150)),
            tail = Math.min(t.length, Math.max(0, age * 150 - 5));
          e.obj.visible = age >= 0 && head > tail;
          e.obj.material.opacity = 1;
          e.obj.scale.y = (head - tail) / Math.max(0.001, t.length);
          e.obj.position.copy(t.from).lerp(t.to, (head + tail) / 2 / Math.max(0.001, t.length));
        }
        if (e.obj.userData.radius)
          e.obj.scale.setScalar((1 - e.left / e.life) * e.obj.userData.radius + 0.2);
        if (e.left <= 0) {
          e.obj.removeFromParent();
          e.obj.geometry.dispose();
          e.obj.material.dispose();
          effects.splice(i, 1);
        }
      }
      const a = actors.get(localId),
        focus = p.dead ? s.players.find((t) => !t.dead && !t.down) || p : p,
        center =
          a && focus === p ? a.root.position.clone() : new THREE.Vector3(focus.x, focus.y, focus.z);
      const yaw = input.yaw,
        pitch = input.pitch,
        d = input.guard ? 4.5 : 6.5,
        target = center.clone().add(new THREE.Vector3(0, 1.7, 0)),
        desired = target
          .clone()
          .add(
            new THREE.Vector3(
              Math.sin(yaw) * Math.cos(pitch) * d,
              1.1 - Math.sin(pitch) * d,
              Math.cos(yaw) * Math.cos(pitch) * d
            )
          );
      const lightning = onlineProfile(p.hero).weapon === 'lightning';
      if (lightning) desired.add(new THREE.Vector3(Math.cos(yaw) * 0.95, 0, -Math.sin(yaw) * 0.95));
      let fraction = 1;
      for (const wall of solids) {
        const hit = segmentBox(target, desired, wall, 0.25);
        if (hit !== null) fraction = Math.min(fraction, Math.max(0.1, hit - 0.05));
      }
      const scoped =
        p.hero === 'crosshair' &&
        input.guard &&
        !input.interact &&
        !p.dead &&
        !p.down &&
        s.stage === 'combat';
      sniperScope.update(scoped);
      camera.fov = scoped ? 24 : 65;
      camera.updateProjectionMatrix();
      if (scoped) desired.copy(target);
      else desired.lerpVectors(target, desired, fraction);
      if (scoped) camera.position.copy(desired);
      else camera.position.lerp(desired, 1 - Math.exp(-dt * 16));
      const aim = target
        .clone()
        .add(new THREE.Vector3(-Math.sin(yaw) * 50, Math.tan(pitch) * 50, -Math.cos(yaw) * 50));
      camera.lookAt(aim);
      camera.updateMatrixWorld(true);
      const reticle = document.getElementById('crosshair');
      if (lightning) {
        const reach = onlineProfile(p.hero).primaryRange;
        const point = center
          .clone()
          .add(
            new THREE.Vector3(
              -Math.sin(yaw) * Math.cos(pitch) * reach,
              1.5 + Math.sin(pitch) * reach,
              -Math.cos(yaw) * Math.cos(pitch) * reach
            )
          )
          .project(camera);
        reticle.style.left = (point.x + 1) * 50 + '%';
        reticle.style.top = (1 - point.y) * 50 + '%';
      } else {
        reticle.style.left = '50%';
        reticle.style.top = '50%';
      }
      for (const [id, div] of labels) {
        if (div.hidden) continue;
        const u = [...s.players, ...s.enemies, ...(s.companions || [])].find((u) => u.id === id);
        if (!u) continue;
        const v = new THREE.Vector3(u.x, u.y + (u.type === 'kaiju' ? 7 : 3), u.z).project(camera);
        div.hidden = v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1;
        div.style.left = (v.x * 0.5 + 0.5) * innerWidth + 'px';
        div.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px';
      }
      if (!paused) animateSurvivalArenaWorld(scene, s.time);
      const shown = a?.root.visible;
      if (scoped && a) a.root.visible = false;
      if (renderEnabled) cinema.render(scene, camera, renderer.shadowMap.enabled);
      if (a) a.root.visible = shown;
    },
    setRenderEnabled(value) {
      renderEnabled = value;
    },
    dispose() {
      bladeDuelView.dispose();
      disposed = true;
      for (const g of giants.values()) {
        g.pool.dispose();
        g.audio.dispose();
      }
      for (const v of zones.values()) v.dispose();
      for (const fx of signatures.values()) fx.dispose();
      signatures.clear();
      abilityEvents.clear();
      removeEventListener('resize', resize);
      impacts.dispose();
      cinema.dispose();
      contactShadows.dispose();
      for (const stream of streams.values()) stream.dispose();
      sniperScope.dispose();
      cleanup();
      world.stopResize();
      world.disposeProbe();
      renderer.dispose();
    },
  };
}
