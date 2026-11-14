import { readQol, writeQol, displayQol } from './qol-preferences.js';
let installed = false;
export function applyQolDisplay() {
  if (!document.getElementById('qol-styles')) {
    const link = document.createElement('link');
    link.id = 'qol-styles';
    link.rel = 'stylesheet';
    link.href = new URL('../../styles/qol.css', import.meta.url).href;
    document.head.append(link);
  }
  for (const el of document.querySelectorAll(
    '#interact-prompt,#prompt,#return-copy,.qol-summary,.qol-status,.qol-display,.qol-directory,.duel-hint,.duel-status,.duel-score,#objective-direction,#ability-label,#ability-state,#weapon-label'
  )) {
    if (!el.style.getPropertyValue('--qol-font-base'))
      el.style.setProperty(
        '--qol-font-base',
        `${parseFloat(getComputedStyle(el).fontSize) / (parseFloat(document.documentElement.style.getPropertyValue('--qol-text-scale')) || 1)}px`
      );
  }
  const p = displayQol(
    readQol(),
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  document.documentElement.style.setProperty('--qol-text-scale', p.text);
  document.documentElement.style.setProperty('--qol-caption-scale', p.captions);
  document.documentElement.classList.toggle('qol-high-contrast', p.contrast);
  document.documentElement.classList.toggle('qol-reduced-motion', p.motion);
  document.documentElement.dataset.qolMotion = p.motion ? 'reduced' : 'full';
  if (!installed) {
    installed = true;
    addEventListener('storage', applyQolDisplay);
  }
  return p;
}
export function installQolDisplay(parent) {
  const p = applyQolDisplay();
  if (parent.querySelector('.qol-display')) return;
  const section = document.createElement('details');
  section.className = 'qol-display';
  const summary = document.createElement('summary');
  summary.textContent = 'Readability';
  section.append(summary);
  function field(key, title, values) {
    const label = document.createElement('label');
    label.textContent = title;
    const select = document.createElement('select');
    select.setAttribute('aria-label', title);
    for (const [value, text] of values) select.add(new Option(text, String(value)));
    select.value = String(p[key]);
    select.onchange = () => {
      writeQol({
        [key]:
          key === 'contrast' || key === 'motion' ? select.value === 'true' : Number(select.value),
      });
      applyQolDisplay();
    };
    label.append(select);
    section.append(label);
  }
  field('text', 'Interface text', [
    [0.9, 'Small'],
    [1, 'Standard'],
    [1.15, 'Large'],
    [1.3, 'Largest'],
  ]);
  field('captions', 'Subtitle size', [
    [1, 'Standard'],
    [1.25, 'Large'],
    [1.6, 'Largest'],
  ]);
  field('contrast', 'Interface contrast', [
    [false, 'Standard'],
    [true, 'High contrast'],
  ]);
  field('motion', 'Menu and ship motion', [
    [false, 'Full motion'],
    [true, 'Reduced motion'],
  ]);
  parent.append(section);
}
