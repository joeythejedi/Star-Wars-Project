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
  let set,
    people = [],
    animate,
    signature;
  // Keep only the current set and the performers in the frame on the GPU.
  function render(film, shot, t, seconds, playing) {
    adapt(playing);
    const setting = film.scenes[shot.scene];
    if (set !== setting) {
      release(scene);
      set = setting;
      animate = setStage(scene, set);
      signature = null;
      people = [];
    }
    const names = shot.members;
    const who = shot.actor || names[0];
    const visible = names.slice(0, 4);
    if (who && !visible.includes(who)) visible[visible.length - 1] = who;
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
    const fight = ['Strike', 'Guard', 'Shoot'].includes(shot.action);
    const watch = shot.action === 'Watch';
    const walk = ['Walk', 'Run'].includes(shot.action);
    const ease = t * t * (3 - 2 * t);
    const lunge =
      shot.action === 'Strike'
        ? Math.sin(Math.PI * THREE.MathUtils.clamp((t - 0.16) * 1.39, 0, 1))
        : 0;
    for (const [i, person] of people.entries()) {
      const main = i === index,
        sign = i % 2 === 0 ? 1 : -1;
      const toward = alone ? 0 : sign;
      let x = -toward * (i < 2 ? 0.96 : 1.91),
        z = i < 2 ? 0 : -0.88;
      let yaw = watch ? Math.PI - sign * 0.21 : toward * (fight ? 1.46 : 0.86);
      if (main && walk) {
        z -= 2.12 * (1 - ease);
        yaw = toward * 0.85 * ease;
      }
      if (main && fight) x += sign * 0.67 * lunge;
      if (main && shot.camera === 'Close-up') yaw *= 0.82;
      person.root.position.set(x, 0, z);
      person.root.rotation.y = yaw;
      const held = Object.hasOwn(shot.held, visible[i]) ? shot.held[visible[i]] : null;
      const reacts = !main && fight && i === (index === 0 ? 1 : 0);
      person.pose(
        reacts ? 'Guard' : held || (main ? shot.action : 'Stand'),
        main ? shot.mood : 'Calm',
        seconds + i * 0.27,
        t,
        main && shot.dialogue && playing,
        playing
      );
      if (reacts) person.root.position.x -= sign * 0.14 * lunge;
    }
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
    renderer.render(scene, camera);
  }
  return {
    render,
    reset() {
      set = null;
    },
  };
}
