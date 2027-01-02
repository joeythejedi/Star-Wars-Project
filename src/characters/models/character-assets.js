import { bindArtPresentation, artGripCorrection } from './character-art-retarget.js';
import { hasGuardSaber } from '../runtime/hero-guard.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { inspectCharacterArt, inspectGLBContainer } from './character-art-contract.js';
let manifest;
const templates = new Map();
const readManifest = () =>
  (manifest ||= fetch('assets/models/manifest.json?v=showcase1')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null));
function trimTemplates() {
  for (const [file, entry] of templates) {
    if (templates.size <= 4) break;
    if (entry.value && entry.value.users === 0) {
      disposeCharacterArt(entry.value.gltf.scene);
      templates.delete(file);
    }
  }
}
function templateFor(file, revision) {
  const identity = file + (revision ? `?v=${revision}` : '');
  if (!templates.has(identity)) {
    const entry = { value: null };
    entry.promise = (async () => {
      const { GLTFLoader } = await import('../../../vendor/three/addons/GLTFLoader.js');
      const response = await fetch(identity);
      if (!response.ok) throw new Error(`Unable to load ${file}`);
      const bytes = await response.arrayBuffer();
      inspectGLBContainer(bytes);
      const gltf = await new GLTFLoader().parseAsync(bytes, '');
      const report = inspectCharacterArt(gltf);
      if (!report.valid) {
        disposeCharacterArt(gltf.scene);
        throw new Error(report.errors.join(' '));
      }
      entry.value = { gltf, users: 0 };
      return entry.value;
    })().catch((error) => {
      templates.delete(identity);
      throw error;
    });
    templates.set(identity, entry);
  }
  return templates.get(identity).promise.then((value) => {
    value.users++;
    return value;
  });
}
export function loadCharacterArt(actor, artManifest) {
  if (!actor.skin) return;
  actor.root.userData.releaseArt = () => {
    actor.artDisposed = true;
    actor.authoredArt?.release();
  };
  actor.artReady = Promise.resolve(artManifest ?? readManifest())
    .then(async (data) => {
      const entry = data?.version === 1 && data.characters?.[actor.kind];
      if (!entry || actor.artDisposed) return false;
      if (!/^assets\/models\/[\w-]+\.glb$/.test(entry.file))
        throw new Error('Character art must be a local GLB under assets/models.');
      const { clone } = await import('../../../vendor/three/addons/SkeletonUtils.js');
      if (actor.artDisposed) return false;
      const template = await templateFor(entry.file, entry.sha256);
      if (actor.artDisposed) {
        template.users--;
        trimTemplates();
        return false;
      }
      const root = clone(template.gltf.scene);
      const instanceMaterials = new Map();
      const surface = (m) => {
        if (!instanceMaterials.has(m)) instanceMaterials.set(m, m.clone());
        return instanceMaterials.get(m);
      };
      root.traverse((o) => {
        if (o.isMesh) {
          o.userData.sharedArt = true;
          o.userData.instanceMaterial = true;
          o.material = Array.isArray(o.material) ? o.material.map(surface) : surface(o.material);
          o.castShadow = o.receiveShadow = true;
          o.frustumCulled = false;
        }
      });
      root.getObjectByName('ContactShadow')?.removeFromParent();
      for (const name of ['Weapon_R', 'Weapon_L']) root.getObjectByName(name)?.removeFromParent();
      const joints = new Map();
      root.traverse((o) => {
        if (o.isBone) joints.set(o.name, o);
      });
      const presentation = bindArtPresentation(actor, root, joints);
      if (Number.isFinite(entry.scale) && entry.scale >= 0.8 && entry.scale <= 1.4)
        root.scale.setScalar(entry.scale);
      root.position.y = -1.1;
      actor.flipPivot.add(root);
      for (const [weapon, side] of [
        [actor.weapon, 'R'],
        [actor.offhand, 'L'],
      ])
        if (weapon) {
          weapon.name = `Weapon_${side}`;
          const grip = new THREE.Group();
          grip.name = `GameplayGrip_${side}`;
          grip.quaternion.copy(artGripCorrection(presentation, side));
          joints.get(`Hand_${side}`).add(grip);
          grip.add(weapon);
        }
      actor.skin.meshes.forEach((m) => (m.visible = false));
      if (actor.face) actor.face.root.visible = false;
      const mixer = new THREE.AnimationMixer(root);
      actor.authoredArt = {
        root,
        presentation,
        mixer,
        clips: template.gltf.animations,
        action: null,
        name: '',
        time: null,
        release() {
          if (actor.authoredArt?.root !== root) return;
          for (const [weapon, index] of [
            [actor.offhand, 0],
            [actor.weapon, 1],
          ])
            if (weapon && actor.wrists?.[index]) actor.wrists[index].attach(weapon);
          root.removeFromParent();
          actor.authoredArt = null;
          instanceMaterials.forEach((m) => m.dispose());
          mixer.stopAllAction();
          mixer.uncacheRoot(root);
          const skeletons = new Set();
          root.traverse((o) => {
            if (o.skeleton) skeletons.add(o.skeleton);
          });
          skeletons.forEach((s) => s.dispose());
          template.users--;
          trimTemplates();
        },
      };
      trimTemplates();
      return true;
    })
    .catch((error) => {
      console.warn(`Character art fallback (${actor.kind}): ${error.message}`);
      return false;
    });
}
export function animateCharacterArt(actor, time, moving, attacking, guarding, reload) {
  const art = actor.authoredArt;
  if (!art) return;
  const name =
    actor.reaction?.remaining > 0 || actor.impactPose > 0
      ? 'Hit'
      : reload >= 0
        ? 'Reload'
        : attacking
          ? actor.blade && !hasGuardSaber(actor.kind)
            ? actor.artHeavy
              ? 'Heavy'
              : `Light${actor.artChain || 1}`
            : 'Fire'
          : actor.artAirborne
            ? 'Jump'
            : guarding
              ? 'Guard'
              : moving > 1
                ? 'Run'
                : moving > 0.1
                  ? 'Walk'
                  : 'Idle';
  const progress = Math.max(0, Math.min(1, 1 - (attacking || 0)));
  const repeat = attacking && art.attacking && progress + 0.25 < art.progress;
  const jump = name === 'Jump' && art.jump !== actor.artJump;
  if (name !== art.name || repeat || jump) {
    const next = art.mixer.clipAction(art.clips.find((c) => c.name === name));
    next.reset().play();
    const loop = ['Idle', 'Walk', 'Run', 'Guard'].includes(name);
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    if (art.action && art.action !== next) next.crossFadeFrom(art.action, 0.12, false);
    art.action = next;
    art.name = name;
  }
  art.attacking = !!attacking;
  art.progress = progress;
  art.jump = actor.artJump;
  const dt = art.time === null ? 0 : Math.max(0, Math.min(0.05, time - art.time));
  art.time = time;
  art.mixer.update(dt);
  if (attacking || reload >= 0) {
    art.action.time =
      art.action.getClip().duration * (reload >= 0 ? Math.max(0, Math.min(1, reload)) : progress);
    art.mixer.update(0);
  }
}
export function disposeCharacterArt(root) {
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set(),
    skeletons = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.skeleton) skeletons.add(o.skeleton);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) materials.add(m);
  });
  skeletons.forEach((s) => s.dispose());
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    for (const t of Object.values(m)) if (t?.isTexture) textures.add(t);
    m.dispose();
  });
  textures.forEach((t) => t.dispose());
  root.removeFromParent();
}

export function releaseCharacterArtIn(root) {
  const releases = [];
  root.traverse((o) => {
    if (o.userData.releaseArt) releases.push(o.userData.releaseArt);
  });
  releases.forEach((release) => release());
}
