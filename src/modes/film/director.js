import { cinematicRenderer } from '../../world/environment/cinematic-renderer.js';
import { createNoise2D } from '../../../vendor/simplex-noise/simplex-noise.js';
import { noiseSeed } from '../../world/environment/seeded-noise.js';
import { practicals } from './practicals.js';
import { act } from './acting.js';
import { motionAt } from './blocking.js';
import { contact, beatActor, crossing, stepsOf } from './movement.js';
import { roomFor } from './spaces.js';
import { hash } from './screenplay.js';
import { attend, clearView, facePartner, props } from './performance.js';
import { gameModel } from './game-cast.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { setStage } from './sets.js';
import { performer } from './players.js';

// Most original scripts never use a battle rig.
let rigs, loading;
export function prepareRigs(film) {
  if (!film?.cast.some((c) => gameModel(c.gameModel))) return;
  return (loading ??= import('./game-performer.js')
    .then((module) => {
      rigs = module;
    })
    .catch((error) => {
      loading = null;
      throw error;
    }));
}
function release(scene) {
  rigs?.releaseCharacterArtIn(scene);
  const resources = new Set();
  scene.traverse((item) => {
    if (item.shadow?.dispose) resources.add(item.shadow);
    if (item.skeleton) resources.add(item.skeleton);
    if (item.isInstancedMesh) resources.add(item);
    if (item.geometry) resources.add(item.geometry);
    if (item.material?.map?.isCanvasTexture) resources.add(item.material.map);
    if (item.material) resources.add(item.material);
  });
  resources.forEach((resource) => resource.dispose());
  scene.clear();
}

export function createDirector(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(1280, 720, false);
  const cinema = cinematicRenderer(renderer, 0.86, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let lastFrame,
    slowFrames = 0;
  function adapt(playing) {
    const now = performance.now();
    if (playing && lastFrame && now - lastFrame > 112 && canvas.width > 640) {
      if (++slowFrames >= 2) {
        renderer.setSize(640, 360, false);
        slowFrames = 0;
      }
    } else slowFrames = 0;
    lastFrame = playing ? now : 0;
  }
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.045, 145);
  const scene = new THREE.Scene();
  const sight = clearView();
  const sway = createNoise2D(noiseSeed(1123));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const overlay = document.createElement('canvas');
  overlay.className = 'transition';
  overlay.width = 1280;
  overlay.height = 720;
  canvas.after(overlay);
  let paused;
  function refresh() {
    if (paused) render(...paused);
  }
  let placeProps,
    previousCut,
    overlayAlpha = 0;
  let set,
    lighting,
    sky,
    light,
    people = [],
    animate,
    signature;
  // Keep only the current set and the performers in the frame on the GPU.
  function render(film, shot, t, seconds, playing, level, fixed = false, preview = false) {
    if (fixed && canvas.width !== 1280) renderer.setSize(1280, 720, false);
    if (!fixed && !preview) adapt(playing);
    renderer.shadowMap.enabled = !preview && canvas.width > 640;
    const part = shot.beats?.length
      ? Math.min(shot.beats.length - 1, Math.floor(t * shot.beats.length))
      : 0;
    const action = shot.beats?.[part] || shot.action;
    const local = shot.beats?.length ? t * shot.beats.length - part : t;
    const room = roomFor(film.scenes[shot.scene], film.rooms);
    const setting = film.scenes[shot.scene];
    const elapsed = seconds - shot.start;
    const cut = shot.camera === 'Portrait' ? -1 : shot.ordinal;
    const prior = film.shots[cut - 1];
    overlayAlpha = 0;
    if (
      !preview &&
      prior &&
      prior.scene !== shot.scene &&
      setting.transition &&
      setting.transition !== 'Cut' &&
      elapsed < 0.8
    ) {
      if (previousCut !== shot) {
        const ctx = overlay.getContext('2d');
        if (setting.transition === 'Dissolve') {
          render(film, prior, 1, prior.start + prior.length, false, 0, fixed);
          ctx.drawImage(canvas, 0, 0, 1280, 720);
        } else {
          ctx.fillStyle = 'black';
          ctx.fillRect(0, 0, 1280, 720);
        }
        previousCut = shot;
      }
      overlayAlpha = 1 - elapsed / 0.8;
    }
    overlay.style.opacity = overlayAlpha;
    const skyNow = shot.skyCue || setting.sky;
    const lightNow = shot.lightCue || setting.light;
    if (set !== setting || skyNow !== sky || lightNow !== light) {
      sky = skyNow;
      light = lightNow;
      release(scene);
      set = setting;
      animate = setStage(scene, { ...set, sky, light, roomLayout: room }, refresh);
      lighting = practicals(scene, setting.members?.length === 1 ? 0.83 : 0);
      placeProps = props(scene);
      signature = null;
      people = [];
    }
    paused = playing || fixed || preview ? null : [film, shot, t, seconds, playing, level];
    const names = shot.members;
    const active = beatActor(shot, part);
    const who = names.includes(active) ? active : names[0];
    // Cut to the active pair without moving background performers between
    // marks. Explicit Stage framing takes priority over automatic coverage.
    const pair =
      shot.camera === 'Two shot' &&
      !shot.frame &&
      !shot.beats &&
      !shot.withActors?.length &&
      names.includes(shot.listener);
    const visible = pair
      ? names.filter((n) => n === who || n === shot.listener)
      : names.slice(0, 4);

    const key = JSON.stringify(visible) + (rigs ? 'rigged' : '');
    if (!rigs && signature !== key)
      prepareRigs(film)?.then(refresh, () =>
        console.warn('Game rigs unavailable, using film actors.')
      );
    if (signature !== key) {
      signature = key;
      for (const old of people) {
        scene.remove(old.root);
        release(old.root);
      }
      people = visible.map((name) => {
        const profile = film.cast.find((c) => c.name === name) || film.cast[0];
        const person =
          rigs && gameModel(profile.gameModel)
            ? rigs.gamePerformer(profile, refresh)
            : performer(profile);
        person.seed = hash(name) % 101;
        scene.add(person.root);
        return person;
      });
    }
    animate(seconds, shot, local, part);
    const { projected, impact } = lighting(shot, seconds, t);
    const index = visible.indexOf(who),
      side = index % 2 === 0 ? 1 : -1;
    const alone = people.length === 1;
    const partner = visible.indexOf(shot.partner);
    const opponent = partner >= 0 && partner !== index ? partner : index === 0 ? 1 : 0;
    const listener = visible.indexOf(shot.listener);
    const listening = shot.offscreen
      ? listener >= 0
        ? listener
        : index
      : listener >= 0 && listener !== index
        ? listener
        : opponent;
    const fight = ['Strike', 'Guard', 'Shoot'].includes(action);
    const ease = t * t * (3 - 2 * t);
    const lunge =
      action === 'Strike'
        ? Math.sin(Math.PI * THREE.MathUtils.clamp((local - 0.16) * 1.39, 0, 1))
        : 0;
    for (const [i, person] of people.entries()) {
      const main = i === index && who === active,
        sign = i % 2 === 0 ? 1 : -1;
      const name = visible[i],
        reacts = fight && i === opponent;
      const run = shot.blocking?.[name]?.[part] ?? {
        from: { x: 0, z: 0, yaw: 0, stance: 'Stand' },
        to: { x: 0, z: 0, yaw: 0, stance: 'Stand' },
        action: 'Stand',
      };
      const movement = motionAt(run, local, shot.contentLength / (shot.beats?.length || 1));
      let { x, z, yaw } = movement;
      if (fight && (main || reacts)) yaw = sign * 1.4;
      if (main && fight) x += sign * 0.67 * lunge;
      if (main && shot.camera === 'Close-up' && !movement.walking && Math.abs(yaw) < 1) yaw *= 0.82;
      const counter = reacts && shot.defence === 'Counter' && local > 0.54;
      const dodge = reacts && shot.defence === 'Dodge';
      const motion =
        shot.stage &&
        shot.stage.holder !== shot.stage.from &&
        [shot.stage.from, shot.stage.holder].includes(name);
      const reply =
        movement.from !== 'Sleep' && i === listening && !fight && (shot.dialogue || shot.reaction);
      let response = shot.reaction || 'Automatic';
      if (response === 'Automatic')
        response =
          shot.mood === 'Angry'
            ? 'Flinch'
            : shot.mood === 'Sad'
              ? 'Nod'
              : /[?]$/.test(shot.text)
                ? 'Think'
                : shot.mood === 'Quiet' || /\b(?:listen|wait|hear)\b/i.test(shot.text)
                  ? 'Listen'
                  : 'Glance';
      let pose = main
        ? action
        : run.action !== 'Hold pose'
          ? run.action
          : shot.held[name] || 'Stand';
      if (pose === 'Run out') pose = 'Run';
      let progress = local;
      if (reacts) {
        pose = counter ? 'Strike' : dodge ? 'Stand' : 'Guard';
        if (counter) {
          progress = (local - 0.54) / 0.46;
          x += sign * 0.48 * Math.sin(progress * Math.PI);
        }
        x -= sign * (dodge ? 0.63 : 0.14) * lunge;
        if (dodge) z -= 0.45 * lunge;
      } else if (main && fight && shot.defence === 'Counter' && local > 0.54) pose = 'Guard';
      else if (reply && ['Nod', 'Flinch', 'Think', 'Listen', 'Sigh', 'Laugh'].includes(response)) {
        pose = response === 'Flinch' ? 'Recoil' : response;
        progress = THREE.MathUtils.smoothstep(t, response === 'Flinch' ? 0.08 : 0.2, 0.97);
      }
      if (motion && !fight) pose = 'Reach';
      if (
        shot.fx?.effect === 'Impact' &&
        movement.from === 'Stand' &&
        !fight &&
        !shot.dialogue &&
        !movement.walking
      ) {
        pose = 'Recoil';
        progress = Math.min(1, t * 1.6);
      }
      person.root.position.set(x, 0, z);
      person.root.rotation.y = yaw;
      person.pose(
        pose,
        main ? shot.mood : 'Calm',
        seconds + i * 0.27,
        progress,
        main && shot.dialogue && playing && level !== 0,
        playing,
        level
      );
      const speaking = main && shot.dialogue && playing;
      act(
        person,
        movement,
        pose,
        seconds,
        progress,
        speaking,
        main ? shot.mood : 'Calm',
        person.seed,
        speaking && /[?]$/.test(shot.text)
      );
      // Bend the carrying arm independently of the speaking gesture.
      // Both hands extend towards the exchange, then settle at the new owner.
      const stage = shot.stage;
      if (stage && !fight && !person.down && (stage.holder === name || stage.from === name)) {
        const { arm, elbow } = person.limbs[0];
        const transfer = THREE.MathUtils.smoothstep(t, 0.32, 0.69);
        const amount = motion ? (stage.from === name ? 1 - transfer : transfer) : 1;
        const extend = motion ? Math.sin(Math.PI * t) ** 2 : 0;
        const weight = Math.max(extend, amount);
        arm.rotation.x = THREE.MathUtils.lerp(
          arm.rotation.x,
          -person.pitchSign * (0.52 + 0.87 * extend),
          weight
        );
        elbow.rotation.x = THREE.MathUtils.lerp(
          elbow.rotation.x,
          -person.pitchSign * (1.24 - 0.94 * extend),
          weight
        );
        arm.rotation.z *= 1 - weight;
        elbow.rotation.z *= 1 - weight;
      }
      person.eye = person.head.getWorldPosition(new THREE.Vector3());
      if (reply && response === 'Glance')
        person.head.rotation.y += sign * 0.21 * Math.sin(t * Math.PI);
    }
    if (contact.has(action) && listener >= 0) {
      attend(people[index], people[listener], action, local, shot.blocking?.[who]?.[part]?.settle);
    }
    const prop = placeProps(shot.stage, people, visible, t, room);
    const look = projected
      ? new THREE.Vector3(setting.members?.length === 1 ? 0.83 : 0, 1.43, 0.16)
      : shot.camera === 'Insert'
        ? prop
        : null;
    people.forEach((p, i) => {
      if (look && !shot.dialogue && !fight) facePartner(p, { root: { position: look }, eye: look });
      else if (!alone) facePartner(p, people[i === index ? (fight ? opponent : listening) : index]);
    });
    for (const [i, person] of people.entries()) {
      person.finishPose?.();
      // A foreground shoulder can hide the subject even when the centre
      // ray is clear. Reserve solo coverage for an automatic close-up.
      person.root.visible = !!shot.frame || shot.camera !== 'Close-up' || i === index;
    }
    const lead = people[index] || { root: { position: { x: 0, z: 0 } }, height: 1, crown: 0 },
      { x, z } = lead.root.position;
    const eye = lead.eye?.y ?? 1.72 * lead.height;
    let focus = [0, 1.24, 0],
      position = [0.41 - 0.82 * ease, 1.48 + 0.28 * ease, 4.74 - 0.62 * ease];
    switch (shot.camera) {
      case 'Portrait':
        position = [0.27, eye, 2.12 + lead.crown];
        focus = [0, eye - 0.18 + lead.crown * 0.6, 0];
        break;
      case 'Handheld':
      case 'Tracking':
        position = [x + 1.1 - 1.8 * ease, 1.37, z + 3.47];
        focus = [x, 1.14, z];
        break;
      case 'Low angle':
        position = [-side * 0.51, 0.42, 3.94 - 0.4 * ease];
        focus = [0, 1.06, 0];
        break;
      case 'Two shot':
        position = [0.5 * (shot.beatActors ? 1 : side) * (ease - 0.5), 1.56, 3.41 - 0.24 * ease];
        focus = [0, 1.31, 0];
        break;
    }
    // Follow the hip and the head separately. A reclining actor's face is
    // almost a metre from the pivot, and needs a higher viewing angle.
    if (lead.eye && shot.camera !== 'Portrait') {
      const down = lead.down,
        close = shot.camera === 'Close-up' || shot.camera === 'Shoulder';
      if (close) {
        const shoulder = shot.camera === 'Shoulder';
        const offset = shoulder
          ? side * (alone ? 0.74 : 2.35)
          : Math.sin(lead.root.rotation.y) * 0.98;
        position = [
          lead.eye.x + offset * (1 - 0.73 * down),
          eye + 0.12 + down * 1.54,
          lead.eye.z + (shoulder ? 1.65 : 1.49) - 0.16 * ease - down * 0.74,
        ];
        focus = [
          lead.eye.x + side * (shoulder ? 0.2 : 0.06) * (1 - down),
          eye - 0.063,
          lead.eye.z + 0.05,
        ];
      } else {
        const group = people.length > 1 && ['Wide', 'Two shot'].includes(shot.camera);
        const height = group ? Math.max(...people.map((p) => p.eye.y)) : eye;
        const drop = THREE.MathUtils.clamp(1.64 - height, -0.45, 1.31);
        const low = group ? Math.max(...people.map((p) => p.low)) : lead.low;
        const groupDown = group ? Math.max(...people.map((p) => p.down)) : down;
        focus[1] = Math.max(0.24, focus[1] - 0.65 * drop - 0.27 * low);
        position[1] = Math.max(0.39, position[1] - 0.32 * drop) + groupDown * 1.52;
        if (shot.camera === 'Two shot' || shot.camera === 'Wide') {
          const middle = people.reduce((n, p) => n + p.root.position.x, 0) / people.length;
          position[0] += middle * 0.68;
          focus[0] = middle;
          const span = Math.max(...people.map((p) => Math.abs(p.root.position.x - middle)));
          position[2] += Math.max(0, span - 1.21) * 1.55 + groupDown * 0.72;
        }
        if (action === 'Jump') {
          focus[1] += 0.29;
          position[2] += 0.58;
        }
        if (shot.camera === 'Two shot' && !group) position[2] += 0.44;
        if (shot.camera === 'Low angle') position[1] += 0.46 * low;
      }
    }
    // Leave headroom for crests, horns and tall performers.
    const extra =
      shot.camera === 'Close-up'
        ? lead.crown * lead.height
        : Math.max(0, ...people.map((p) => p.height * (2 + p.crown) - 2.11));
    if (shot.camera === 'Close-up') {
      position[2] += extra * 1.46;
      focus[1] += extra * 0.49;
    } else {
      position[2] += extra * 1.23;
      focus[1] += extra * 0.46;
    }
    // Hold the framing at the threshold, even when the performer is off screen.
    if (['Wide', 'Two shot'].includes(shot.camera) && stepsOf(shot).some(crossing)) {
      focus = [0, 1.18, -0.6];
      position = [0.26 - 0.52 * ease, 1.54, 4.32 + extra - 0.34 * ease];
    }
    if (shot.camera === 'Insert' && look) {
      // Follow the transfer, keeping both wrists and the object in frame.
      focus = [look.x, look.y - 0.025, look.z];
      const distance = projected ? 2.17 : 1.54;
      position = [look.x + 0.31 - 0.62 * ease, look.y + 0.32, look.z + distance - 0.19 * ease];
    }
    if (shot.camera === 'Reaction' && lead.eye) {
      const listener = people[listening];
      const pan = !listener ? 0 : shot.offscreen ? 1 : THREE.MathUtils.smoothstep(t, 0.32, 0.88);
      const gaze = lead.eye.clone().lerp(listener?.eye || lead.eye, pan);
      focus = [gaze.x, gaze.y - 0.13, gaze.z];
      position = [
        gaze.x + 0.34 * side * (1 - 2 * pan),
        gaze.y + 0.13,
        gaze.z + 2.03 + extra + 0.62 * Math.sin(Math.PI * pan),
      ];
    }
    if (shot.camera === 'Push in' && lead.eye) {
      const distance = 3.18 - 1.48 * ease + extra;
      position = [
        lead.eye.x + 0.32 * side,
        eye + 0.17 + lead.down * 1.55,
        lead.eye.z + distance - lead.down * 0.53,
      ];
      focus = [lead.eye.x, eye - 0.27 + 0.19 * ease + extra * 0.3, lead.eye.z];
    }
    // Phase is derived from the shot clock, never from frame count.
    if (
      shot.camera === 'Handheld' &&
      !reduced.matches &&
      !document.documentElement.classList.contains('qol-reduced-motion')
    ) {
      const phase = elapsed * 0.87;
      position[0] += 0.064 * sway(phase, cut);
      position[1] += 0.045 * sway(phase, cut + 51);
      focus[0] += 0.022 * sway(phase, cut + 104);
      focus[1] += 0.016 * sway(phase, cut + 159);
    }
    if (shot.camera === 'Arc') {
      const angle = 0.39 * (2 * ease - 1);
      const cx = people.reduce((n, p) => n + p.root.position.x, 0) / (people.length || 1);
      const distance = 4.24 + extra + (people.length > 2 ? 0.8 : 0);
      position = [cx + Math.sin(angle) * distance, 1.76 - 0.28 * ease, Math.cos(angle) * distance];
      focus = [cx, focus[1], 0];
    }
    if (contact.has(action) && shot.camera === 'Two shot' && lead.eye && people[listener]?.eye) {
      const other = people[listener];
      const center = lead.eye.clone().lerp(other.eye, 0.5);
      const distance = 2.18 + 0.65 * lead.eye.distanceTo(other.eye);
      focus = [center.x, Math.max(0.38, center.y - 0.19), center.z];
      position = [
        center.x + 0.32 * side,
        center.y + 0.54 + other.down * 1.06,
        center.z + distance - 0.21 * ease,
      ];
    }
    if (impact) {
      position[0] += 0.094 * impact * Math.sin(elapsed * 47);
      position[1] += 0.062 * impact * Math.sin(elapsed * 29);
    }
    camera.position.set(...position);
    camera.lookAt(...focus);
    sight(shot, camera, scene, people[index], people);
    if (preview) renderer.render(scene, camera);
    else cinema.render(scene, camera, canvas.width > 640);
  }
  return {
    render,
    storyboardFrame(film, shot, target) {
      // Reuse the preview context and the current set. Only draw thumbnail pixels.
      const { width, height } = target;
      const fraction = shot.camera === 'Reaction' ? 0.86 : 0.56;
      renderer.setViewport(0, 0, width, height);
      try {
        render(
          film,
          shot,
          fraction,
          shot.start + shot.contentLength * fraction,
          false,
          0,
          false,
          true
        );
        target
          .getContext('2d')
          .drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
      } finally {
        renderer.setViewport(0, 0, canvas.width, canvas.height);
      }
    },
    composite(ctx) {
      if (overlayAlpha) {
        ctx.save();
        ctx.globalAlpha = overlayAlpha;
        ctx.drawImage(overlay, 0, 0);
        ctx.restore();
      }
    },
    reset() {
      paused = null;
      previousCut = null;
      set = null;
    },
  };
}
