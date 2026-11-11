export const damageReasons = {
  cover: 'BLOCKED · Cover is in the way',
  armour: 'ARMOURED · Open the weak point first',
  range: 'OUT OF REACH · Move closer',
  guard: 'GUARDED · Bait an attack, then counter',
  shield: 'ABSORBED · Shield took the hit',
  protected: 'RESISTED · Defensive ability active',
  locked: 'LOCKED · Complete the marked counter',
};
export function createDamageFeedback(parent = document.body) {
  const label = document.createElement('div');
  label.className = 'damage-reason';
  label.hidden = true;
  label.style.cssText =
    'position:fixed;top:calc(50% + 42px);left:50%;transform:translateX(-50%);max-width:70vw;padding:6px 10px;border-radius:5px;background:#15212cdd;color:#ffe1a2;font:13px system-ui;text-align:center;pointer-events:none;z-index:4';
  parent.append(label);
  let remaining = 0,
    age = 999,
    last = '';
  return {
    show(reason) {
      if (!damageReasons[reason]) return;
      if (reason === last && age < 0.65) return;
      last = reason;
      age = 0;
      remaining = 1.25;
      label.textContent = damageReasons[reason];
      label.dataset.reason = reason;
      label.hidden = false;
    },
    update(dt, active) {
      if (active) {
        remaining = Math.max(0, remaining - dt);
        age += dt;
      }
      label.hidden = !active || remaining <= 0;
    },
    dispose() {
      label.remove();
    },
  };
}
