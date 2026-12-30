import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { buildGrievous } from '../../characters/models/frontlines-grievous.js';
import {
  installCharacterSkin,
  updateCharacterSkin,
} from '../../characters/models/character-skin.js';
import { loadCharacterArt } from '../../characters/models/character-assets.js';
import { buildHero } from '../../characters/models/frontlines-models.js';
import { animateCharacterFace } from '../../characters/models/character-face.js';

// The battle models face -Z. The director places all performers looking down +Z.
// Drive the existing joints from the shot clock so scrubbing works without a combat simulation.
const showcase = new Set(['maul', 'anakin', 'ahsoka', 'obiwan']);
export function gamePerformer(person, refresh) {
  const root = new THREE.Group();
  const rig =
    person.gameModel === 'grievous' ? buildGrievous(root) : buildHero(person.gameModel, root);
  // Keep film poses in control even when the higher detail mesh arrives.
  if (showcase.has(person.gameModel)) {
    installCharacterSkin(rig);
    rig.performanceActive = true;
    loadCharacterArt(rig);
    rig.artReady.then((ready) => {
      if (ready && !rig.artDisposed) refresh?.();
    });
  }
  // Match the shoulder order to the legs for the shared two-handed pose solver.
  if (rig.sabers) {
    for (const arm of [rig.arms, rig.elbows, rig.sabers]) [arm[0], arm[1]] = [arm[1], arm[0]];
    rig.sabers.forEach((saber, i) => rig.elbows[i].attach(saber));
  }
  const { head, body, arms, elbows, legs, knees, weapon, offhand } = rig;
  const scale = 0.78 * (person.stature || 1);
  rig.root.scale.setScalar(scale);
  rig.root.rotation.y = Math.PI;
  rig.root.updateMatrixWorld(true);
  const height = head.getWorldPosition(new THREE.Vector3()).y / 1.72;
  const crown = Math.max(0, new THREE.Box3().setFromObject(head).max.y / height - 2);
  const rest = head.rotation.clone();
  const centre = rig.flipPivot.position.y;
  function pose(action, mood, time, t, talking, playing, level) {
    const wave = Math.sin(time * 3.6),
      reach = Math.sin(Math.PI * t);
    const strike =
      action === 'Strike' ? Math.sin(Math.PI * THREE.MathUtils.clamp((t - 0.19) * 2.6, 0, 1)) : 0;
    const armed = ['Strike', 'Guard', 'Ignite', 'Shoot', 'Aim'].includes(action);
    rig.flipPivot.rotation.set(0, 0, 0);
    body.rotation.set(action === 'Run' ? -0.17 : 0, -strike * 0.71, 0);
    head.rotation.copy(rest);
    head.rotation.x += action === 'Nod' ? 0.17 * Math.sin(t * 12) : mood === 'Sad' ? -0.18 : 0;
    if (talking) head.rotation.y += 0.042 * Math.sin(time * 1.9);
    head.rotation.z += talking ? wave * 0.055 : 0;
    arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      arm.rotation.set(0.09, 0, side * 0.13);
      elbows[i].rotation.x = 0.16 + (talking ? 0.28 + wave * side * 0.18 : 0);
    });
    if (action === 'Reach' || action === 'Point') arms[0].rotation.x += reach * 1.28;
    weapon.visible = armed;
    if (offhand) offhand.visible = armed;
    if (rig.sabers) {
      for (const [i, saber] of rig.sabers.entries()) {
        const side = Math.sign(arms[i].position.x);
        const lower = i >= 2;
        saber.visible = armed;
        saber.scale.z = action === 'Ignite' ? Math.max(0.02, Math.min(1, t * 3 - i * 0.18)) : 1;
        if (armed || lower) {
          arms[i].rotation.set(
            armed ? (lower ? 0.5 : 1.16) + strike * 0.68 : -0.15,
            0,
            side * (lower ? 0.44 : 0.85)
          );
          elbows[i].rotation.x = armed ? 0.26 : 0.49;
          saber.rotation.set(lower ? -0.52 : -0.48, -side * (0.57 - strike * 0.91), 0);
        }
      }
    } else if (armed) {
      const blade = !!rig.blade;
      const angle = blade ? (action === 'Strike' ? 1.88 - 1.14 * strike : 0.89) : 1.35;
      arms[1].rotation.set(angle, 0, blade ? -0.32 + 0.82 * strike : 0.08);
      elbows[1].rotation.x = 0.22;
      weapon.rotation.set(blade ? 0.05 - strike * 0.62 : -angle - 0.22, 0, 0);
      weapon.scale.z = action === 'Ignite' ? Math.max(0.02, Math.min(1, t * 3)) : 1;
      if (offhand) {
        arms[0].rotation.x = angle;
        offhand.rotation.x = weapon.rotation.x;
      }
      if (rig.muzzleFlash)
        rig.muzzleFlash.visible = action === 'Shoot' && Math.abs(t - 0.42) < 0.045;
    }
    if (rig.face) {
      if (['vader', 'jango', 'grievous', 'plo', 'tambor'].includes(person.gameModel))
        talking = false;
      rig.face.time = time;
      rig.face.level = 0;
      animateCharacterFace(
        rig,
        0.04,
        talking
          ? { speaker: rig.kind, level: level ?? 0.36 + 0.6 * Math.abs(Math.sin(time * 14)) }
          : null
      );
      if (!playing) for (const lid of rig.face.lids) lid.scale.y = 0.001;
    }
  }
  const limbs = legs.map((leg, i) => ({
    leg,
    knee: knees[i],
    arm: arms[i],
    elbow: elbows[i],
    side: i === 0 ? -1 : 1,
  }));
  return {
    root,
    ready: rig.artReady,
    finishPose() {
      if (rig.skin) updateCharacterSkin(rig);
      if (rig.sabers && !weapon.visible) {
        for (const arm of arms.slice(0, 2)) arm.rotation.z += Math.sign(arm.position.x) * 0.33;
      }
    },
    hand: elbows[0],
    head,
    pitchSign: -1,
    height,
    crown,
    pose,
    pivot: rig.flipPivot,
    hip: centre,
    limbs,
    lids: rig.face?.lids,
  };
}

export { releaseCharacterArtIn } from '../../characters/models/character-assets.js';
