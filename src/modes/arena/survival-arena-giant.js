import { installKaijuCutaway } from '../kaiju/kaiju-cutaway.js';
import { THREE } from '../../world/frontlines-primitives.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  setArenaKaijuPhase,
} from '../kaiju/kaiju-simulation.js';
import { buildKaiju, animateKaiju } from '../kaiju/kaiju-models.js';
import { drawKaijuAttack } from '../kaiju/kaiju-attack-effects.js';
import { createKaijuEffectPool } from '../kaiju/kaiju-effect-pool.js';
import { createKaijuAudio } from '../kaiju/kaiju-audio.js';
import { createKaijuSoundObserver } from '../kaiju/kaiju-sound-events.js';
// Arena keeps creature choreography and attacks, but uses direct HP instead of apparatus gates.
export function createArenaGiant(scene, beast, hero, point, api) {
  const state = createKaiju({
    beast: beast.id,
    saber: 'mace',
    blaster: 'rex',
    difficulty: 'standard',
  });
  state.arena = true;
  state.config.saber = state.config.blaster = hero;
  beginKaiju(state);
  state.transition = 0;
  state.boss.x = point.x;
  state.boss.z = point.z;
  const rig = buildKaiju(beast, scene),
    hazards = new THREE.Group();
  rig.root.position.set(point.x, 0, point.z);
  scene.add(hazards);
  const pool = createKaijuEffectPool(hazards),
    audio = createKaijuAudio(),
    sounds = createKaijuSoundObserver(audio);
  audio.unlock(); // The shared audio settings observer still controls actual playback.
  const cutaway = installKaijuCutaway(rig.root, api.camera, api.player().position);
  // A private shadow material prevents the shared renderer depth pass retaining a
  // removed creature's colour map and uploading it again after texture disposal.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  rig.root.traverse((o) => {
    if (o.isMesh) o.customDepthMaterial = depth;
  });
  let deadTime = 0;
  return {
    rig,
    state,
    allowAttack: true,
    radius: beast.bodyRadius,
    update(enemy, dt) {
      const player = api.player();
      cutaway();
      audio.setListener(api.camera.position, api.camera.getWorldDirection(new THREE.Vector3()));
      audio.setActive(!enemy.dead || deadTime < 2);
      if (enemy.dead) {
        deadTime += dt;
        state.status = 'won';
        state.phase = 2;
        state.attack = null;
        state.hazards = [];
      } else {
        const phase = Math.min(2, Math.floor((1 - enemy.hp / enemy.maxHp) * 3));
        if (phase !== state.phase) setArenaKaijuPhase(state, phase);
        state.phaseHp = enemy.hp;
        state.maxPhaseHp = enemy.maxHp;
        state.broodClock = Infinity;
        state.supportTimer = Infinity;
        state.minions = [];
        Object.assign(state.player, {
          x: player.position.x,
          z: player.position.z,
          y: player.position.y,
          vy: player.velocity,
          guarding: player.guard,
        });
        const health = state.team[state.beast.phases[state.phase].role];
        health.hp = 180;
        health.quiet = 0;
        state.arenaDeferAttack = !this.allowAttack;
        stepKaiju(state, { x: 0, z: 0, guard: player.guard }, dt);
        const damage = 180 - health.hp;
        if (damage > 0) api.harm(damage, rig.root.position);
        if (state.status === 'lost') state.status = 'playing';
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
