import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { animateActor } from './shared-character-actors.js';
import { updateCharacterSkin } from './character-skin.js';
import { poseSaber } from '../../combat/saber-combat.js';
import { characterClips } from './character-art-contract.js';

export function bakeCharacterClips(actor) {
  if (!actor.skin)
    throw new Error(
      'This character uses a specialised rig. Author its skin in Blender before exporting the standard contract.'
    );
  const clips = [];
  actor.weapon.name = 'Weapon_R';
  if (actor.offhand) actor.offhand.name = 'Weapon_L';
  const nodes = [...actor.skin.skeleton.bones, actor.weapon, actor.offhand].filter(Boolean);
  for (const name of characterClips) {
    const duration =
      name === 'Heavy'
        ? 0.72
        : name.startsWith('Light')
          ? 0.38
          : name === 'Reload'
            ? 1.65
            : name === 'Fire'
              ? 0.23
              : name === 'Hit'
                ? 0.36
                : { Idle: 4, Guard: 2, Walk: 1.1, Run: 0.7 }[name] || 1;
    const samples = Math.ceil(duration * 30),
      times = [],
      tracks = new Map();
    nodes.forEach((node) => tracks.set(node, { position: [], quaternion: [] }));
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * duration;
      const moving = name === 'Run' ? 1.4 : name === 'Walk' ? 0.7 : 0;
      actor.gait = {
        phase: (t / duration) * Math.PI * 2,
        weight: moving,
        time: t,
        x: actor.root.position.x,
        z: actor.root.position.z,
      };
      const attacking = name.startsWith('Light') || name === 'Heavy' || name === 'Fire';
      const strike = { duration, heavy: name === 'Heavy', chain: Number(name.at(-1)) || 1 };
      actor.impactPose = name === 'Hit' ? 0.22 * (1 - t / duration) : 0;
      actor.combo = strike.chain;
      animateActor(
        actor,
        t,
        moving,
        attacking ? 1 - t / duration : 0,
        name === 'Guard',
        name === 'Reload' ? t / duration : -1
      );
      if (attacking && actor.blade) poseSaber(actor, duration - t, strike, false);
      if (name === 'Jump')
        actor.knees?.forEach((k) => (k.rotation.x = -0.8 * Math.sin(Math.PI * t)));
      updateCharacterSkin(actor);
      times.push(t);
      for (const node of nodes) {
        const values = tracks.get(node);
        node.position.toArray(values.position, values.position.length);
        node.quaternion.toArray(values.quaternion, values.quaternion.length);
      }
    }
    const channels = [];
    for (const [node, values] of tracks) {
      if (['Idle', 'Walk', 'Run', 'Guard'].includes(name)) {
        values.position.splice(values.position.length - 3, 3, ...values.position.slice(0, 3));
        values.quaternion.splice(values.quaternion.length - 4, 4, ...values.quaternion.slice(0, 4));
      }
      channels.push(
        new THREE.VectorKeyframeTrack(`${node.name}.position`, times, values.position),
        new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values.quaternion)
      );
    }
    clips.push(new THREE.AnimationClip(name, duration, channels));
  }
  actor.impactPose = 0;
  actor.gait = undefined;
  animateActor(actor, 0, 0);
  updateCharacterSkin(actor);
  return clips;
}
