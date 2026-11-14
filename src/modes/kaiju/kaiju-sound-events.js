import { kaijuAttackActions } from './kaiju-choreography.js';
export function kaijuSoundAction(name) {
  return kaijuAttackActions[name] || 'strike';
}
export function createKaijuSoundObserver(audio) {
  let state,
    lastAttack,
    sequence = 0,
    defeated = false,
    lastImpact = -Infinity,
    lastPain = -Infinity,
    lastHealth,
    lastPhase,
    impacts = new WeakSet();
  return {
    update(s) {
      if (state !== s) {
        state = s;
        lastAttack = null;
        sequence = 0;
        defeated = false;
        lastImpact = -Infinity;
        impacts = new WeakSet();
        lastHealth = s.phaseHp;
        lastPhase = s.phase;
        lastPain = -Infinity;
      }
      if (s.status === 'won' && !defeated) {
        defeated = true;
        audio.creature(
          s.beast.id,
          { x: s.boss.x, y: s.beast.height * 0.4, z: s.boss.z },
          { gain: 0.4, rate: 0.68 }
        );
      }
      const injured =
        s.phase === lastPhase && Number.isFinite(lastHealth) && s.phaseHp < lastHealth;
      lastHealth = s.phaseHp;
      lastPhase = s.phase;
      if (s.status !== 'playing' || s.transition) return;
      if (injured && s.time - lastPain >= 3) {
        lastPain = s.time;
        audio.creature(
          s.beast.id,
          { x: s.boss.x, y: s.beast.height * 0.4, z: s.boss.z },
          { gain: 0.4, event: 'pain' }
        );
      }
      if (s.attack && s.attack !== lastAttack) {
        lastAttack = s.attack;
        sequence++;
        const position = { x: s.boss.x, y: s.beast.height * 0.5, z: s.boss.z };
        const action = kaijuSoundAction(s.attack.name);
        audio.caption?.(
          `${s.beast.name} · ${String(s.attack.name || 'attack').replaceAll('-', ' ')} wind-up`,
          position
        );
        audio.attack(action, 'windup', position);
        if (/roar|screech|hiss/.test(s.attack.name) || sequence % 3 === 1)
          audio.creature(s.beast.id, position);
      }
      for (const h of s.hazards) {
        if (h.age < h.warning || impacts.has(h)) continue;
        impacts.add(h);
        if (s.time - lastImpact < 0.12) continue;
        lastImpact = s.time;
        audio.attack(kaijuSoundAction(h.attackName), 'impact', { x: h.x, y: h.y || 0, z: h.z });
      }
    },
  };
}
