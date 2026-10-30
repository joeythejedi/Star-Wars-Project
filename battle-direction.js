export function createBattleDirection(
  camera,
  renderer,
  planet,
  reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
) {
  let hitStop = 0,
    kick = 0,
    bannerTime = 0,
    lastStage = '';
  const banner = document.createElement('div');
  banner.className = 'chapter-banner';
  banner.hidden = true;
  document.getElementById('hud').append(banner);
  const vignette = document.createElement('div');
  vignette.className = 'battle-vignette';
  vignette.setAttribute('aria-hidden', 'true');
  document.body.append(vignette);
  const progress = document.createElement('ol');
  progress.className = 'operation-progress';
  progress.setAttribute('aria-label', 'Operation stages');
  progress.hidden = true;
  const steps = [
    'Loading yard',
    'Assembly line',
    'Service catwalk',
    'Furnace guardian',
    'Extraction',
  ];
  const stageIds = ['assault', 'assembly', 'crossing', 'guardian', 'escape'];
  for (const label of steps) {
    const item = document.createElement('li');
    item.textContent = label;
    progress.append(item);
  }
  document.getElementById('hud').append(progress);
  function announce(title, detail) {
    banner.replaceChildren();
    const heading = document.createElement('strong'),
      copy = document.createElement('small');
    heading.textContent = title;
    copy.textContent = detail;
    banner.append(heading, copy);
    bannerTime = 4;
    banner.hidden = false;
  }
  return {
    announce,
    operation(labels, current) {
      const key = labels.join('|');
      if (progress.dataset.labels !== key) {
        progress.replaceChildren();
        for (const label of labels) {
          const item = document.createElement('li');
          item.textContent = label;
          progress.append(item);
        }
        progress.dataset.labels = key;
      }
      progress.hidden = false;
      [...progress.children].forEach((item, i) => {
        item.dataset.state = i < current ? 'complete' : i === current ? 'active' : 'pending';
        if (i === current) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
    },
    strike(heavy, guardBroken) {
      hitStop = Math.max(hitStop, guardBroken ? 0.065 : heavy ? 0.045 : 0.025);
      if (!reducedMotion()) kick = Math.min(0.2, kick + (heavy ? 0.09 : 0.035));
    },
    simulationDelta(dt) {
      const slowed = Math.min(hitStop, dt);
      hitStop = Math.max(0, hitStop - dt);
      return dt - slowed * 0.82;
    },
    impact(strength = 1) {
      if (!reducedMotion()) kick = Math.min(0.3, kick + strength * 0.12);
    },
    reset() {
      hitStop = kick = bannerTime = 0;
      lastStage = '';
      banner.hidden = true;
      progress.hidden = true;
    },
    update(dt, stage, health) {
      bannerTime = Math.max(0, bannerTime - dt);
      banner.hidden = bannerTime <= 0;
      banner.style.opacity = String(Math.min(1, bannerTime));
      kick = reducedMotion() ? 0 : Math.max(0, kick - dt);
      if (kick > 0) camera.rotation.z += Math.sin(kick * 85) * kick * 0.035;
      vignette.style.opacity = String(0.25 + Math.max(0, 0.4 - health) * 0.7);
      if (planet === 'geonosis-foundry') {
        renderer.toneMappingExposure +=
          ((['assembly', 'guardian'].includes(stage) ? 0.95 : 1.08) -
            renderer.toneMappingExposure) *
          Math.min(1, dt * 2);
        if (stage !== lastStage && stage !== 'intro') {
          lastStage = stage;
          progress.hidden = false;
          const current = stageIds.indexOf(stage);
          [...progress.children].forEach((item, i) => {
            item.dataset.state = i < current ? 'complete' : i === current ? 'active' : 'pending';
            if (i === current) item.setAttribute('aria-current', 'step');
            else item.removeAttribute('aria-current');
          });
          const titles = {
            assault: 'I / LOADING YARD',
            assembly: 'II / THE ASSEMBLY LINE',
            crossing: 'III / FAILING GANTRIES',
            guardian: 'IV / THE FURNACE GUARDIAN',
            escape: 'V / EXTRACTION',
          };
          announce(titles[stage] || stage, 'FURNACE NINE · GEONOSIS');
        }
      }
    },
  };
}
