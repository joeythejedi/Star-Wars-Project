import { THREE } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { identifyFriendly } from '../ui/friendly-identification.js';
import { holdPrompt } from '../ui/interaction-prompt.js';
import { storyTrailFor } from './story-trails.js';
// Only primitive relay flags/progress enter the checkpoint. Actors are reconstructed locally.
export function createStoryTrailMission(scene, relays, id, api) {
  const spec = storyTrailFor(id),
    last = relays[2];
  let clock = 0,
    boss = null,
    npc = null,
    escaped = 0;
  if (spec && spec.finish !== 'bounty') {
    npc = createActor('clone-trooper', scene, { authored: false });
    npc.name = spec.person;
    npc.maxHp = 100;
    npc.hp = 20;
    npc.dead = false;
    npc.down = false;
    npc.root.position.copy(last.group.position).add(new THREE.Vector3(0, 0, -2));
    npc.root.visible = false;
    npc.friendlyTag = identifyFriendly(npc, spec.person);
  }
  const begun = () => !!spec && !!last.challengeComplete;
  function summon() {
    if (!spec || !last.active || !begun()) return;
    if (spec.finish === 'bounty') {
      boss = api.enemies().find((e) => e.variant === 'boss-security' && !e.dead) || null;
      if (!boss) {
        boss = api.spawn(last.group.position.x, last.group.position.z - 7, 'boss-security');
        boss.hp = last.progress > 0 ? Math.min(650, last.progress) : 650;
        boss.maxHp = 650;
      }
      boss.name = spec.person;
      boss.objectiveBoss = true;
      last.progress = boss.hp;
    } else {
      npc.root.visible = true;
      npc.hp = spec.finish === 'medical' ? Math.max(20, Math.min(100, last.progress || 20)) : 20;
    }
  }
  function restored() {
    if (!spec) return;
    clock = escaped = 0;
    boss = null;
    if (npc) {
      npc.root.visible = false;
      npc.root.position.copy(last.group.position).add(new THREE.Vector3(0, 0, -2));
    }
    if (begun() && last.active) {
      if (spec.finish === 'bounty' && last.progress <= 0) api.complete(last);
      else summon();
    }
  }
  function complete() {
    api.complete(last);
    api.notice(
      spec.finish === 'medical'
        ? 'MEDIC STABILISED · PROCEED TO EXTRACTION'
        : spec.finish === 'bounty'
          ? 'QUARRY SECURED · EXTRACT WITH THE EVIDENCE'
          : 'SCOUT FREED · RETURN TO THE GUNSHIP'
    );
    api.sound('order');
    escaped = 3;
  }
  return {
    enabled: !!spec,
    target() {
      if (!begun() || !last.active) return null;
      const unit = spec.finish === 'bounty' ? boss : npc;
      return unit && !unit.dead
        ? {
            position: unit.root.position,
            name:
              spec.finish === 'bounty'
                ? 'DEFEAT THE POACHER CAPTAIN'
                : spec.finish === 'medical'
                  ? 'STABILISE THE MEDIC'
                  : 'FREE THE SCOUT',
            height: 3,
          }
        : null;
    },
    get patients() {
      return spec?.finish === 'medical' && begun() && last.active ? [npc] : [];
    },
    reset() {
      if (!spec) return;
      boss = null;
      clock = escaped = 0;
      if (npc) {
        npc.root.visible = false;
        npc.root.position.copy(last.group.position).add(new THREE.Vector3(0, 0, -2));
        npc.hp = 20;
      }
    },
    restored,
    checkpoint() {
      if (spec?.finish === 'bounty' && begun() && last.active && boss)
        last.progress = Math.max(0, boss.hp);
      if (spec?.finish === 'medical' && begun() && last.active) last.progress = npc.hp;
    },
    tap(relay) {
      if (!spec || !relay.active || !api.available(relay)) return;
      if (relay !== last) {
        api.complete(relay);
        return;
      }
      if (!begun()) {
        last.challengeComplete = true;
        last.progress = spec.finish === 'medical' ? 20 : spec.finish === 'bounty' ? 650 : 0;
        summon();
        api.notice(spec.findings[2]);
        if (spec.finish !== 'bounty')
          for (const side of [-1, 1])
            api.spawn(last.group.position.x + side * 7, last.group.position.z + 8, 'commando');
      }
    },
    prompt(relay) {
      if (relay !== last || !begun()) return 'F · Examine ' + relay.name;
      return spec.finish === 'bounty'
        ? 'Defeat the poacher captain'
        : spec.finish === 'medical'
          ? holdPrompt('Stabilise medic', (npc.hp - 20) / 12, 5, 'E medical triage also works')
          : holdPrompt('Free the pinned scout', last.progress, 2.5);
    },
    update(dt, position, working) {
      if (!spec || dt <= 0) return;
      clock += dt;
      if (begun() && last.active) {
        if (spec.finish === 'bounty') {
          if (boss?.dead || boss?.hp <= 0) complete();
        } else if (position.distanceTo(last.group.position) < 5 && working) {
          if (spec.finish === 'medical') npc.hp = Math.min(100, npc.hp + 12 * dt);
          else last.progress = Math.min(2.5, last.progress + dt);
        }
        if (spec.finish === 'medical') {
          last.progress = npc.hp;
          if (npc.hp >= 80) complete();
        }
        if (spec.finish === 'rescue' && last.progress >= 2.5) complete();
      }
      if (npc && npc.root.visible) {
        animateActor(npc, clock, escaped > 0 ? 1 : 0);
        if (escaped > 0) {
          escaped = Math.max(0, escaped - dt);
          const next = npc.root.position.clone();
          next.z += dt * 3.5;
          if (!api.safe || api.safe(next)) npc.root.position.copy(next);
        } else if (last.active) {
          npc.body.rotation.x = -0.35;
          npc.arms?.forEach((a) => (a.rotation.x = 0.6));
        }
        updateCharacterSkin(npc);
        npc.friendlyTag?.update?.(position);
        if (!last.active && position.distanceTo(npc.root.position) > 30) npc.root.visible = false;
      }
    },
    dispose() {
      if (npc) {
        npc.friendlyTag?.dispose();
        api.release(npc);
        npc = null;
      }
    },
  };
}
