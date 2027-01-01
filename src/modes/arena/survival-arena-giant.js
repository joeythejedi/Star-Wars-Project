import { createArenaCreature, stepArenaCreature } from './arena-creature.js';
import { installKaijuCutaway } from '../kaiju/kaiju-cutaway.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { buildKaiju, animateKaiju } from '../kaiju/kaiju-models.js';
import { drawKaijuAttack } from '../kaiju/kaiju-attack-effects.js';
import { createKaijuEffectPool } from '../kaiju/kaiju-effect-pool.js';
import { createKaijuAudio } from '../kaiju/kaiju-audio.js';
import { createKaijuSoundObserver } from '../kaiju/kaiju-sound-events.js';
// Build off stage so the warning does not expose a stationary boss or start its audio.
export function prepareArenaGiant(beast, scene, camera, renderer, high = true) {
  const rig = buildKaiju(beast, new THREE.Group(), 128);
  const cutaway = installKaijuCutaway(rig.root, camera, rig.root.position);
  // A private shadow material prevents the shared renderer depth pass retaining a
  // removed creature's colour map and uploading it again after texture disposal.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  const scale = new THREE.Vector3();
  const casters = [];
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    o.customDepthMaterial = depth;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.getWorldScale(scale);
    casters.push({
      mesh: o,
      radius: o.geometry.boundingSphere.radius * Math.max(scale.x, scale.y, scale.z),
    });
  });
  // Use relative size across species. Keep at least two thirds of the silhouette.
  casters.sort((a, b) => a.radius - b.radius);
  for (const part of casters.slice(0, Math.floor(casters.length / 3))) {
    if (part.radius < beast.height * 0.1) part.mesh.castShadow = false;
  }
  if (renderer) warmGiantGraphics(rig, scene, camera, renderer, high);
  return { rig, cutaway, depth };
}
// Compiling against the display alone misses the linear HDR program, and
// leaves geometry uploads until first contact. Use a tiny isolated draw with
// matching lights and fog. Never redraw or modify the live shadow atlas.
export function warmGiantGraphics(rig, scene, camera, renderer, high = true) {
  const stage = new THREE.Scene();
  stage.environment = scene.environment;
  stage.environmentIntensity = scene.environmentIntensity;
  stage.fog = scene.fog;
  scene.traverseVisible((o) => {
    if (o.isLight) stage.add(o.clone(false));
  });
  const view = new THREE.PerspectiveCamera(70, 1, 0.1, 350);
  view.position.set(0, rig.beast.height * 0.42, rig.beast.height * 1.35 + 20);
  stage.add(rig.root);
  const target = new THREE.WebGLRenderTarget(4, 4);
  const previous = renderer.getRenderTarget(),
    shadow = renderer.shadowMap;
  const { autoUpdate, needsUpdate } = shadow;
  try {
    if (!high) renderer.compile(rig.root, camera, scene);
    shadow.autoUpdate = shadow.needsUpdate = false;
    renderer.setRenderTarget(target);
    renderer.render(stage, view);
  } finally {
    shadow.autoUpdate = autoUpdate;
    shadow.needsUpdate = needsUpdate;
    renderer.setRenderTarget(previous);
    target.dispose();
    rig.root.removeFromParent();
  }
}
// Arena keeps creature choreography and attacks, but uses direct HP instead of apparatus gates.
export function createArenaGiant(scene, beast, hero, point, api) {
  const state = createArenaCreature(beast, hero, point);
  const { rig, cutaway, depth } = api.prepared ?? prepareArenaGiant(beast, scene, api.camera);
  const hazards = new THREE.Group(),
    listenerDirection = new THREE.Vector3();
  scene.add(rig.root);
  rig.root.position.set(point.x, 0, point.z);
  scene.add(hazards);
  const pool = createKaijuEffectPool(hazards),
    audio = createKaijuAudio(),
    sounds = createKaijuSoundObserver(audio);
  audio.unlock(); // The shared audio settings observer still controls actual playback.
  let deadTime = 0;
  return {
    rig,
    state,
    allowAttack: true,
    radius: beast.bodyRadius,
    update(enemy, dt) {
      if (deadTime > 4) return;
      const player = api.player();
      cutaway(player.position);
      audio.setListener(api.camera.position, api.camera.getWorldDirection(listenerDirection));
      audio.setActive(!enemy.dead || deadTime < 2);
      if (enemy.dead) {
        deadTime += dt;
        state.status = 'won';
        state.phase = 2;
        state.attack = null;
        state.hazards = [];
      } else {
        const damage = stepArenaCreature(state, enemy, player, dt, {
          allowAttack: this.allowAttack,
          supported: api.supported,
        });
        if (damage > 0) api.harm(damage, rig.root.position);
        if (api.constrain) api.constrain(state.boss);
        else if (state.boss.x > 45 || state.boss.x < -45)
          state.boss.x = THREE.MathUtils.clamp(state.boss.x, -45, 45);
        if (!api.constrain) state.boss.z = THREE.MathUtils.clamp(state.boss.z, -48, 38);
      }
      animateKaiju(rig, state, dt);
      sounds.update(state);
      enemy.root.position.set(state.boss.x, 0, state.boss.z);
      pool.begin(hazards);
      state.hazards.forEach((h) => drawKaijuAttack(state, h, hazards, pool.tools));
      pool.end();
      if (deadTime > 4) rig.root.visible = false;
    },
    setActive(active) {
      audio.setActive(active);
    },
    dispose() {
      depth.dispose();
      audio.dispose();
      pool.dispose();
      hazards.removeFromParent();
    },
  };
}
