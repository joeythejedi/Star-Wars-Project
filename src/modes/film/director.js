import { clearView, facePartner, props } from './performance.js';
import { gameModel } from './game-cast.js';
import { gamePerformer } from './game-performer.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { setStage } from './sets.js';
import { performer } from './players.js';

function release(scene) {
  const resources = new Set();
  scene.traverse((item) => {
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
  const overlay = document.createElement('canvas');
  overlay.className = 'transition';
  overlay.width = 1280;
  overlay.height = 720;
  canvas.after(overlay);
  let placeProps,
    previousCut,
    overlayAlpha = 0;
  let set,
    people = [],
    animate,
    signature;
  // Keep only the current set and the performers in the frame on the GPU.
  function render(film, shot, t, seconds, playing, level, fixed = false) {
    if (fixed && canvas.width !== 1280) renderer.setSize(1280, 720, false);
    if (!fixed) adapt(playing);
    const part = shot.beats?.length
      ? Math.min(shot.beats.length - 1, Math.floor(t * shot.beats.length))
      : 0;
    const action = shot.beats?.[part] || shot.action;
    const local = shot.beats?.length ? t * shot.beats.length - part : t;
    const roomKey =
      film.scenes[shot.scene].room || film.scenes[shot.scene].label.split(/\s+[—–-]/)[0];
    const room = Object.hasOwn(film.rooms || {}, roomKey) ? film.rooms[roomKey] : undefined;
    const setting = film.scenes[shot.scene];
    const elapsed = seconds - shot.start;
    const cut = shot.camera === 'Portrait' ? -1 : shot.ordinal;
    const prior = film.shots[cut - 1];
    overlayAlpha = 0;
    if (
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
    if (set !== setting) {
      release(scene);
      set = setting;
      animate = setStage(scene, { ...set, roomLayout: room });
      placeProps = props(scene);
      signature = null;
      people = [];
    }
    const names = shot.members;
    const who = names.includes(shot.actor) ? shot.actor : names[0];
    const visible = names.slice(0, 4);

    const key = JSON.stringify(visible);
    if (signature !== key) {
      signature = key;
      for (const old of people) {
        scene.remove(old.root);
        release(old.root);
      }
      people = visible.map((name) => {
        const profile = film.cast.find((c) => c.name === name) || film.cast[0];
        const person = gameModel(profile.gameModel) ? gamePerformer(profile) : performer(profile);
        scene.add(person.root);
        return person;
      });
    }
    animate(seconds);
    const index = visible.indexOf(who),
      side = index % 2 === 0 ? 1 : -1;
    const alone = people.length === 1;
    const partner = visible.indexOf(shot.partner);
    const opponent = partner >= 0 && partner !== index ? partner : index === 0 ? 1 : 0;
    const listener = visible.indexOf(shot.listener);
    const listening = listener >= 0 && listener !== index ? listener : opponent;
    const fight = ['Strike', 'Guard', 'Shoot'].includes(action);
    const ease = t * t * (3 - 2 * t);
    const lunge =
      action === 'Strike'
        ? Math.sin(Math.PI * THREE.MathUtils.clamp((local - 0.16) * 1.39, 0, 1))
        : 0;
    for (const [i, person] of people.entries()) {
      const main = i === index && who === shot.actor,
        sign = i % 2 === 0 ? 1 : -1;
      const name = visible[i],
        reacts = fight && i === opponent;
      const path = shot.path?.actor === name ? shot.path : null;
      const priorPosition = Object.hasOwn(shot.blocking || {}, name) ? shot.blocking[name] : null;
      let x = alone ? 0 : -sign * (i < 2 ? 0.96 : 1.91),
        z = i < 2 ? 0 : -0.88,
        yaw = action === 'Watch' ? Math.PI - sign * 0.21 : alone ? 0 : sign * (fight ? 1.46 : 0.86);
      if (priorPosition) ({ x, z, yaw } = priorPosition);

      if (main && ['Walk', 'Run'].includes(action)) z -= 2.12 * (1 - local);

      if (path) {
        x = path.x + (path.endX - path.x) * ease;
        z = path.z + (path.endZ - path.z) * ease;
        yaw = path.yaw;
      }
      if (main && fight) x += sign * 0.67 * lunge;
      if (main && shot.camera === 'Close-up') yaw *= 0.82;
      const counter = reacts && shot.defence === 'Counter' && local > 0.54;
      const dodge = reacts && shot.defence === 'Dodge';
      const motion =
        shot.stage &&
        shot.stage.holder !== shot.stage.from &&
        [shot.stage.from, shot.stage.holder].includes(name);
      const reply = i === listening && !fight && (shot.dialogue || shot.reaction);
      let response = shot.reaction || 'Automatic';
      if (response === 'Automatic')
        response = shot.mood === 'Angry' ? 'Flinch' : shot.mood === 'Sad' ? 'Nod' : 'Glance';
      let pose = main ? action : shot.held[name] || 'Stand';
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
      else if (reply && response === 'Nod') {
        pose = 'Nod';
        progress = THREE.MathUtils.smoothstep(t, 0.42, 0.9);
      }
      if (motion && !fight) pose = 'Reach';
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
      if (reply && response === 'Flinch')
        person.root.position.z -=
          0.34 * Math.sin(Math.PI * THREE.MathUtils.smoothstep(t, 0.28, 0.63));
      if (reply && response === 'Glance')
        person.head.rotation.y += sign * 0.21 * Math.sin(t * Math.PI);
    }
    if (action !== 'Watch' && !alone)
      people.forEach((p, i) =>
        facePartner(p, people[i === index ? (fight ? opponent : listening) : index])
      );
    placeProps(shot.stage, people, visible, t, room);
    const lead = people[index] || { root: { position: { x: 0, z: 0 } }, height: 1, crown: 0 },
      { x, z } = lead.root.position;
    const eye =
      1.72 * lead.height -
      (shot.action === 'Kneel' ? 0.37 : shot.action === 'Fall' ? 1.39 : 0) * Math.min(1, 2 * t);
    let focus = [0, 1.24, 0],
      position = [0.41 - 0.82 * ease, 1.48 + 0.28 * ease, 4.74 - 0.62 * ease];
    switch (shot.camera) {
      case 'Portrait':
        position = [0.27, eye, 2.12 + lead.crown];
        focus = [0, eye - 0.18 + lead.crown * 0.6, 0];
        break;
      case 'Close-up':
        position = [x + side * (alone ? 0.21 : 0.88), eye + 0.05, z + 1.49 - 0.22 * ease];
        focus = [x + side * 0.12, eye - 0.122, z];
        break;
      case 'Shoulder':
        position = [x + side * (alone ? 0.74 : 2.87), eye + 0.12, z + 1.65 - 0.16 * ease];
        focus = [x + side * 0.36, eye - 0.21, z + 0.24];
        break;
      case 'Tracking':
        position = [x + 1.1 - 1.8 * ease, 1.37, z + 3.47];
        focus = [x, 1.14, z];
        break;
      case 'Low angle':
        position = [-side * 0.51, 0.42, 3.94 - 0.4 * ease];
        focus = [0, 1.06, 0];
        break;
      case 'Two shot':
        position = [0.5 * side * (ease - 0.5), 1.56, 3.41 - 0.24 * ease];
        focus = [0, 1.31, 0];
        break;
    }
    if (lead.height < 0.75 && !['Portrait', 'Close-up', 'Shoulder'].includes(shot.camera)) {
      focus[1] -= alone ? 0.53 : 0.24;
      position[1] -= 0.26;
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
    camera.position.set(...position);
    camera.lookAt(...focus);
    sight(shot, camera, scene, people[index], people);
    renderer.render(scene, camera);
  }
  return {
    render,
    composite(ctx) {
      if (overlayAlpha) {
        ctx.save();
        ctx.globalAlpha = overlayAlpha;
        ctx.drawImage(overlay, 0, 0);
        ctx.restore();
      }
    },
    reset() {
      previousCut = null;
      set = null;
    },
  };
}
