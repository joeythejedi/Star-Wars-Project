import { heroThumb } from '../ui/image-ui.js';
import {
  equipment,
  contracts,
  modifiers,
  dispatches,
  sectors,
  sectorFor,
  universeFor,
  balance,
  resolveDispatch,
} from './strategy.js';
const option = (items, chosen) =>
  Object.entries(items)
    .map(
      ([id, e]) =>
        `<option value="${id}" ${id === chosen ? 'selected' : ''}>${e.name}${e.cost ? ` · ${e.cost} supplies` : ''}</option>`
    )
    .join('');
export function renderStrategy(root, p, m, chapters, onChange) {
  const a = p.strategy.accounts[universeFor(p.hero)],
    count = p.completed.filter(
      (id) => universeFor(chapters.find((c) => c.id === id)?.hero) === universeFor(p.hero)
    ).length,
    sector = m ? sectorFor(m) : 0;
  root.innerHTML = `<div class="strategy-heading"><div><p class="eyebrow">OPERATIONS DESK / ${p.hero === 'plagueis' ? 'SEPARATE WHAT IF RESERVES' : 'CANON CAMPAIGN'}</p><h2>Plan beyond the next battle.</h2>${heroThumb(p.hero, 'desk-portrait')}</div><strong>${balance(p, p.hero, chapters)} <small>SUPPLIES</small></strong></div><p>First victories earn 25 supplies. Equipment is spent only when you deploy, including retries and each adventure stage. No equipment is needed to win.</p><div class="strategy-grid"><label>Deployment equipment<select id="loadout-choice" ${!p.resolve ? 'disabled' : ''}>${option(equipment, p.strategy.loadouts[p.hero])}</select><small>${equipment[p.strategy.loadouts[p.hero]].text} Ground / flight only; survey gear is ground-only. ${equipment[p.strategy.loadouts[p.hero]].cost > balance(p, p.hero, chapters) ? 'INSUFFICIENT SUPPLIES: travel light on deployment.' : ''}</small></label><label>Optional contract<select id="contract-choice" ${!p.resolve ? 'disabled' : ''}>${option(contracts, p.strategy.contract)}</select><small>${contracts[p.strategy.contract].text} Incompatible contracts are skipped; adventures evaluate the final stage.</small></label><label>Optional modifier<select id="modifier-choice" ${!p.resolve ? 'disabled' : ''}>${option(modifiers, p.strategy.modifier)}</select><small>${modifiers[p.strategy.modifier].text} Garrison and drought apply to ordinary ground missions.</small></label></div><details class="sector-network"><summary>Sector support network · ${sectors[sector]}</summary><p>Two victories in a sector unlock its passive support. Choose one role per sector. These original logistics effects do not change canonical territorial outcomes.</p><div class="sector-map">${sectors
    .map((name, i) => {
      const clears = p.completed.filter((id) => {
        const ch = chapters.find((c) => c.id === id);
        return ch && sectorFor(ch) === i;
      }).length;
      return `<label class="sector-node ${i === sector ? 'current' : ''}"><strong>${name}</strong><span>${clears} victories · ${clears >= 2 ? 'SUPPORT ONLINE' : '2 NEEDED'}</span><select data-sector="${i}" ${clears < 2 || !p.resolve || (i === 3) !== (p.hero === 'plagueis') ? 'disabled' : ''}><option value="medical" ${p.strategy.support[i] === 'medical' ? 'selected' : ''}>Medical · +10 vitality</option><option value="recon" ${p.strategy.support[i] === 'recon' ? 'selected' : ''}>Recon · continuous ground scan</option><option value="logistics" ${p.strategy.support[i] === 'logistics' ? 'selected' : ''}>Logistics · slower ground reinforcements</option></select></label>`;
    })
    .join(
      ''
    )}</div></details><details class="dispatch-inbox"><summary>Dispatch inbox · ${dispatches.filter((d) => count >= d.at && !Object.hasOwn(a.dispatch, d.id)).length} awaiting orders</summary>${dispatches
    .map((d) => {
      const choice = a.dispatch[d.id];
      return `<article><h3>${d.title}</h3><p>${count < d.at ? `Available after ${d.at} victories in this universe.` : d.text}</p>${Object.hasOwn(a.dispatch, d.id) ? `<p class="dispatch-result">ORDER RECORDED: ${d.choices[choice].name}. ${d.choices[choice].text}</p>` : count >= d.at ? d.choices.map((c, i) => `<button class="secondary" data-dispatch="${d.id}" data-choice="${i}" ${!p.resolve ? 'disabled' : ''}>${c.name} · +${c.reward} supplies</button>`).join('') : ''}</article>`;
    })
    .join('')}</details>`;
  root.querySelector('#loadout-choice').onchange = (e) => {
    p.strategy.loadouts[p.hero] = e.target.value;
    onChange();
  };
  for (const [id, key] of [
    ['contract-choice', 'contract'],
    ['modifier-choice', 'modifier'],
  ])
    root.querySelector('#' + id).onchange = (e) => {
      p.strategy[key] = e.target.value;
      onChange();
    };
  root.querySelectorAll('[data-sector]').forEach(
    (el) =>
      (el.onchange = () => {
        p.strategy.support[el.dataset.sector] = el.value;
        onChange();
      })
  );
  root.querySelectorAll('[data-dispatch]').forEach(
    (el) =>
      (el.onclick = () => {
        if (resolveDispatch(p, el.dataset.dispatch, Number(el.dataset.choice), chapters))
          onChange();
      })
  );
}
