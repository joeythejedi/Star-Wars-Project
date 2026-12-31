import { saberRhythm } from '../../combat/saber-rhythms.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
import { hasFloatJump, jumpLimit } from '../../characters/runtime/hero-traversal.js';
export function heroActions(id, { kaiju = false, blasterMode = false } = {}) {
  const h = heroes[id];
  if (!h) return null;
  const saber = canSaberGuard(id, blasterMode) && !['sidious', 'plagueis'].includes(id);
  const primary =
    id === 'durge'
      ? 'Living tendril lashes'
      : id === 'talzin'
        ? 'Aimed green magic'
        : h.weapon === 'lightning'
          ? 'Force lightning'
          : saber
            ? saberRhythm(id).label
            : id === 'crosshair'
              ? 'Scoped sniper rifle'
              : id === 'commandos'
                ? 'Squad blasters; living teammates fire with you'
                : ['rex', 'jango', 'cadbane', 'bokatan'].includes(id)
                  ? 'Paired blasters'
                  : ['tarfful', 'embo'].includes(id)
                    ? 'Heavy bowcaster'
                    : h.weapon === 'sniper'
                      ? 'Precision rifle'
                      : h.weapon === 'rifle'
                        ? 'Blaster rifle'
                        : 'Blaster fire';
  const secondary =
    id === 'durge'
      ? 'Brace and parry with armoured tendrils'
      : id === 'crosshair'
        ? 'Magnified first-person sniper scope'
        : id === 'talzin'
          ? 'Weak green lightning'
          : id === 'embo'
            ? 'Aim and protect yourself with your hat'
            : canSaberGuard(id, blasterMode)
              ? 'Lightsaber guard and parry'
              : kaiju
                ? 'Aim with the reticle; no saber guard'
                : id === 'crosshair'
                  ? 'Magnified, steady sniper aim'
                  : 'Aim your blaster';
  const movement = ['sabine', 'jango'].includes(id)
    ? 'Hold Space to fly using energy'
    : jumpLimit(id, h.force) > 1
      ? hasFloatJump(id)
        ? 'Jump again to rise high and descend slowly'
        : 'Jump again in the air'
      : 'Single jump';
  return { primary, secondary, movement };
}
export function heroLoadout(id, { kaiju = false, blasterMode = false } = {}) {
  const h = heroes[id];
  if (!h) return [];
  const { primary, secondary, movement } = heroActions(id, { kaiju, blasterMode });
  return [
    `LMB · ${primary}`,
    `${kaiju && id !== 'crosshair' && !canSaberGuard(id, blasterMode) && !['talzin', 'embo'].includes(id) ? 'Aiming' : 'RMB'} · ${secondary}`,
    `E · ${h.ability}: ${h.abilityDescription.replace(/^E:\s*/i, '')}`,
    `Space · ${movement}`,
  ];
}
export function renderHeroLoadout(parent, id, options) {
  parent.replaceChildren();
  for (const line of heroLoadout(id, options)) {
    const text = document.createElement('span');
    text.style.cssText = 'display:block;margin:6px 0;line-height:1.45';
    text.textContent = line;
    parent.append(text);
  }
}
