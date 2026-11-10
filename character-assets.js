import { hasGuardSaber } from './hero-guard.js';
import { THREE } from './frontlines-primitives.js';
import { inspectCharacterArt, inspectGLBContainer } from './character-art-contract.js';
let manifest;
const templates = new Map();
const readManifest = () =>
  (manifest ||= fetch('assets/models/manifest.json')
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
function templateFor(file) {
  if (!templates.has(file)) {
    const entry = { value: null };
    entry.promise = (async () => {
      const { GLTFLoader } = await import('./vendor/three/addons/GLTFLoader.js');
      const response = await fetch(file);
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
      templates.delete(file);
      throw error;
    });
    templates.set(file, entry);
  }
  return templates.get(file).promise.then((value) => {
    value.users++;
    return value;
  });
}
export function loadCharacterArt(actor) {
  if (!actor.skin) return;
  actor.artReady = readManifest()
    .then(async (data) => {
      const entry = data?.version === 1 && data.characters?.[actor.kind];
      if (!entry || actor.artDisposed) return false;
      if (!/^assets\/models\/[\w-]+\.glb$/.test(entry.file))
        throw new Error('Character art must be a local GLB under assets/models.');
      const { clone } = await import('./vendor/three/addons/SkeletonUtils.js');
      if (actor.artDisposed) return false;
      const template = await templateFor(entry.file);
      if (actor.artDisposed) {
        template.users--;
        trimTemplates();
        return false;
      }
      const root = clone(template.gltf.scene);
      root.traverse((o) => {
        if (o.isMesh) {
          o.userData.sharedArt = true;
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
      root.position.y = -1.1;
      actor.flipPivot.add(root);
      for (const [weapon, side] of [
        [actor.weapon, 'R'],
        [actor.offhand, 'L'],
      ])
        if (weapon) {
          weapon.name = `Weapon_${side}`;
          joints.get(`Hand_${side}`).add(weapon);
          weapon.position.set(0, 0, -0.06);
        }
      actor.skin.meshes.forEach((m) => (m.visible = false));
      const mixer = new THREE.AnimationMixer(root);
      actor.authoredArt = {
        root,
        mixer,
        clips: template.gltf.animations,
        action: null,
        name: '',
        time: null,
        release() {
          mixer.stopAllAction();
          mixer.uncacheRoot(root);
          root.traverse((o) => o.skeleton?.dispose());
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
  if (name !== art.name) {
    const next = art.mixer.clipAction(art.clips.find((c) => c.name === name));
    next.reset().play();
    const loop = ['Idle', 'Walk', 'Run', 'Guard'].includes(name);
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    if (art.action) next.crossFadeFrom(art.action, 0.12, false);
    art.action = next;
    art.name = name;
  }
  const dt = art.time === null ? 0 : Math.max(0, Math.min(0.05, time - art.time));
  art.time = time;
  art.mixer.update(dt);
}
export function disposeCharacterArt(root) {
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    o.skeleton?.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) materials.add(m);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    for (const t of Object.values(m)) if (t?.isTexture) textures.add(t);
    m.dispose();
  });
  textures.forEach((t) => t.dispose());
  root.removeFromParent();
}
