export function modelPreview(type, id, name) {
  const image = document.createElement('img');
  image.className = 'mode-model-preview';
  image.src = `assets/previews/${type}-${id}.webp`;
  image.alt = name;
  image.decoding = 'async';
  return image;
}
export function drawLayoutPreview(parent, layout, label) {
  parent.replaceChildren();
  parent.classList.add('layout-preview');
  const ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-58 -66 116 132');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label + ' tactical layout');
  const add = (tag, attrs) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.append(e);
    return e;
  };
  add('rect', {
    x: -55,
    y: -63,
    width: 110,
    height: 126,
    rx: 8,
    fill: '#122e3b',
    stroke: '#557b8b',
    'stroke-width': 0.6,
  });
  for (let i = -50; i <= 50; i += 10) {
    add('path', {
      d: `M${i} -60 V60 M-50 ${i} H50`,
      stroke: '#294854',
      'stroke-width': 0.25,
      fill: 'none',
    });
  }
  for (const w of layout.walls || [])
    add('rect', {
      x: w.x - w.w / 2,
      y: w.z - w.d / 2,
      width: w.w,
      height: w.d,
      rx: 0.6,
      fill: '#809b9e',
      stroke: '#bfd0c5',
      'stroke-width': 0.35,
    });
  for (const [x, z, w, d] of layout.covers || [])
    add('rect', { x: x - w / 2, y: z - d / 2, width: w, height: d, rx: 0.5, fill: '#c5ac78' });
  for (const [i, p] of (layout.nodes || []).entries()) {
    add('circle', { cx: p[0], cy: p[1], r: 2.5, fill: '#77cbdc' });
    const t = add('text', {
      x: p[0],
      y: p[1] + 1,
      'font-size': 3,
      'text-anchor': 'middle',
      fill: '#10212e',
    });
    t.textContent = i + 1;
  }
  if (layout.spawn)
    add('path', { d: `M${layout.spawn[0]} ${layout.spawn[1] - 3} l-2 5 h4 z`, fill: '#c5e3a6' });
  const copy = document.createElement('figcaption');
  copy.textContent = label + ' · tactical layout';
  parent.append(svg, copy);
}
