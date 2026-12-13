import { identifyFriendly } from '../../ui/friendly-identification.js';
import { dressBadBatchMember, badBatchNames } from '../definitions/bad-batch-members.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { buildHero } from '../models/frontlines-models.js';
import { animateActor } from '../models/shared-character-actors.js';

export function createBadBatchVisuals(scene) {
  const root = new THREE.Group();
  root.name = 'Bad Batch support';
  scene.add(root);
  root.visible = false;
  let team = null;
  const beamGeometry = new THREE.BufferGeometry();
  beamGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
  const beams = new THREE.LineSegments(
    beamGeometry,
    new THREE.LineBasicMaterial({ color: '#8bcaff', transparent: true, opacity: 1 })
  );
  root.add(beams);
  return {
    update(v) {
      root.visible = !!v && v.hero === 'echo' && v.elapsed < v.duration;
      if (!root.visible) return;
      if (!team)
        team = badBatchNames.map((name, i) => {
          const a = buildHero('rex', root);
          a.root.name = name;
          identifyFriendly(a, name);
          dressBadBatchMember(a, i);
          return a;
        });
      root.position.set(v.origin.x, v.origin.y || 0, v.origin.z);
      root.rotation.y = v.yaw || 0;
      const arrival = Math.min(1, v.elapsed / 0.4, (v.duration - v.elapsed) / 0.4);
      root.updateMatrixWorld(true);
      const array = beamGeometry.attributes.position.array;
      team.forEach((a, i) => {
        const x = (i - 1.5) * 1.6,
          z = i % 2 ? 0.8 : 1.6;
        a.root.position.set(x, (1 - arrival) * -0.7, z);
        a.root.scale.setScalar(0.85);
        a.root.rotation.y = 0;
        animateActor(a, v.elapsed, 0, v.shotElapsed < 0.15 ? 0.2 : 0, false, -1);
        const target = v.shotTargets?.[i % Math.max(1, v.shotTargets.length)];
        const start = new THREE.Vector3(x, 1.3, z - 0.6),
          end = target
            ? root.worldToLocal(new THREE.Vector3(target.x, (target.y || 0) + 1, target.z))
            : start;
        if (target) a.root.rotation.y = Math.atan2(x - end.x, z - end.z);
        start.toArray(array, i * 6);
        end.toArray(array, i * 6 + 3);
      });
      beams.visible = !!v.shotTargets?.length && v.shotElapsed < 0.14;
      beamGeometry.attributes.position.needsUpdate = true;
    },
    dispose() {
      const gs = new Set(),
        ms = new Set(),
        ts = new Set();
      root.traverse((o) => {
        if (o.geometry) gs.add(o.geometry);
        if (o.material) ms.add(o.material);
      });
      for (const m of ms) {
        for (const x of Object.values(m)) if (x?.isTexture) ts.add(x);
        m.dispose();
      }
      gs.forEach((g) => g.dispose());
      ts.forEach((t) => t.dispose());
      root.removeFromParent();
    },
  };
}
