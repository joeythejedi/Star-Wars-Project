import { missionThumb, setDialogArt } from '../ui/image-ui.js';
import { getMission } from './campaign.js';
import { createArena } from '../legacy/arena.js';
export function installChronicleTools({ getProgress, getView }) {
  const photo = document.createElement('dialog');
  photo.id = 'photo-studio';
  photo.innerHTML = `<form method="dialog"><button class="close" aria-label="Close photo mode">×</button></form><p class="eyebrow">PHOTO MODE / BATTLE FROZEN</p><h2>A moment from the front.</h2><canvas id="photo-canvas" width="900" height="560" aria-label="Photo preview"></canvas><div class="strategy-grid"><label>Grade<select id="photo-grade"><option value="none">Original</option><option value="sepia(.65) saturate(.8)">Warm chronicle</option><option value="grayscale(1) contrast(1.2)">Monochrome</option><option value="hue-rotate(20deg) saturate(.7) contrast(1.1)">Cold transmission</option></select></label><label>Zoom<input id="photo-zoom" type="range" min="1" max="2" value="1" step=".1"></label><label>Pan horizontally<input id="photo-pan" type="range" min="0" max="1" value=".5" step=".05"></label></div><label><input id="photo-caption" type="checkbox" checked> Include chapter caption</label><button id="photo-save" class="primary">Download PNG</button><p>The battle stays paused when you close this window. Resume when ready. Photos do not change the campaign.</p>`;
  document.body.append(photo);
  let source = null,
    photoTitle = '';
  const pc = photo.querySelector('canvas'),
    ctx = pc.getContext('2d');
  const paint = () => {
    if (!source) return;
    const zoom = Number(photo.querySelector('#photo-zoom').value),
      pan = Number(photo.querySelector('#photo-pan').value),
      w = 900 / zoom,
      h = 560 / zoom;
    ctx.filter = photo.querySelector('#photo-grade').value;
    ctx.drawImage(source, (900 - w) * pan, (560 - h) / 2, w, h, 0, 0, 900, 560);
    ctx.filter = 'none';
    if (photo.querySelector('#photo-caption').checked) {
      ctx.fillStyle = '#07111d';
      ctx.fillRect(0, 485, 900, 75);
      ctx.fillStyle = '#e9d2a1';
      ctx.font = '18px monospace';
      ctx.fillText(photoTitle, 25, 521);
      ctx.fillStyle = '#bbcbd7';
      ctx.font = '10px monospace';
      ctx.fillText('Battlefront 3 / ORIGINAL GAMEPLAY CAPTURE', 25, 544);
    }
  };
  photo.querySelectorAll('input,select').forEach((el) => (el.oninput = paint));
  photo.querySelector('#photo-save').onclick = () => {
    pc.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = 'outer-rim-photo.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  };
  const openPhoto = () => {
    const view = getView();
    if (!view) return;
    view.setPaused(true);
    view.draw();
    source = document.createElement('canvas');
    source.width = 900;
    source.height = 560;
    source.getContext('2d').drawImage(view.canvas, 0, 0, 900, 560);
    photoTitle = getMission(view.state.chapterId).title;
    paint();
    photo.showModal();
  };
  const archive = document.createElement('dialog');
  archive.id = 'chronicle-archive';
  archive.innerHTML = `<form method="dialog"><button class="close" aria-label="Close chronicle archive">×</button></form><p class="eyebrow">RECOVERED FRAGMENTS + MISSION RECONSTRUCTIONS</p><h2>The things you brought back.</h2><p id="archive-count"></p><div id="archive-fragments"></div><h3>Mission timeline theatre</h3><p>Saved positions, health and neutralizations reconstruct victories on a simplified map. This is a debrief, not a replayable mission or video. It awards nothing.</p><label>Recorded chapter<select id="timeline-mission"></select></label><canvas id="timeline-canvas" width="900" height="560" aria-label="Recorded mission timeline"></canvas><label>Timeline<input id="timeline-scrub" type="range" min="0" max="0" value="0"></label><button class="secondary" id="timeline-play">Play reconstruction</button><p id="timeline-detail" role="status"></p>`;
  document.body.append(archive);
  let frames = [],
    mission = null,
    interval = null;
  const tc = archive.querySelector('canvas'),
    tctx = tc.getContext('2d'),
    scrub = archive.querySelector('#timeline-scrub');
  const stop = () => {
    clearInterval(interval);
    interval = null;
    archive.querySelector('#timeline-play').textContent = 'Play reconstruction';
  };
  archive.addEventListener('close', stop);
  function renderTimeline() {
    const i = Number(scrub.value),
      f = frames[i];
    tctx.fillStyle = '#0a1826';
    tctx.fillRect(0, 0, 900, 560);
    if (!f) {
      tctx.fillStyle = '#c5d5e0';
      tctx.font = '20px monospace';
      tctx.fillText('Complete a chapter to record a reconstruction.', 150, 280);
      archive.querySelector('#timeline-detail').textContent = 'No position data in earlier saves.';
      return;
    }
    if (mission && !['special', 'flight', 'minigame', 'operation'].includes(mission.mode)) {
      const arena = createArena(mission.hero, mission.id);
      tctx.fillStyle = '#2c4558';
      for (const w of arena.obstacles) tctx.fillRect(w.x, w.y, w.w, w.h);
    }
    tctx.strokeStyle = '#83c8d8';
    tctx.lineWidth = 2;
    tctx.beginPath();
    frames
      .slice(0, i + 1)
      .forEach((p, n) => (n ? tctx.lineTo(p[1], p[2]) : tctx.moveTo(p[1], p[2])));
    tctx.stroke();
    tctx.fillStyle = '#f3d6a0';
    tctx.beginPath();
    tctx.arc(f[1], f[2], 10, 0, Math.PI * 2);
    tctx.fill();
    archive.querySelector('#timeline-detail').textContent =
      `${f[0]} seconds · ${f[3]}% vitality · ${f[4]} opponents neutralized`;
  }
  archive.querySelector('#timeline-mission').onchange = (e) => {
    stop();
    mission = e.target.value ? getMission(e.target.value) : null;
    if (mission) setDialogArt(archive, mission, 'timeline-image');
    else archive.querySelector('[data-scene-image]')?.remove();
    frames = getProgress().strategy.timelines[e.target.value] || [];
    scrub.max = Math.max(0, frames.length - 1);
    scrub.value = 0;
    renderTimeline();
  };
  scrub.oninput = () => {
    stop();
    renderTimeline();
  };
  archive.querySelector('#timeline-play').onclick = () => {
    if (interval) {
      stop();
      return;
    }
    if (!frames.length) return;
    if (Number(scrub.value) >= frames.length - 1) scrub.value = 0;
    archive.querySelector('#timeline-play').textContent = 'Pause reconstruction';
    interval = setInterval(() => {
      if (Number(scrub.value) >= frames.length - 1) {
        stop();
        return;
      }
      scrub.value = Number(scrub.value) + 1;
      renderTimeline();
    }, 220);
  };
  const openArchive = () => {
    const p = getProgress(),
      u = p.hero === 'plagueis' ? 'plagueis' : 'canon',
      ids = p.strategy.archive.filter((id) => {
        try {
          return (getMission(id).hero === 'plagueis' ? 'plagueis' : 'canon') === u;
        } catch {
          return false;
        }
      });
    archive.querySelector('#archive-count').textContent =
      `${ids.length} fragments recovered in this universe. Find violet field diamonds and win the chapter to preserve them.`;
    const target = archive.querySelector('#archive-fragments');
    target.replaceChildren();
    for (const id of ids) {
      const m = getMission(id),
        el = document.createElement('article');
      el.className = 'archive-fragment';
      const h = document.createElement('h3'),
        note = document.createElement('p');
      h.textContent = m.location + ' / ' + m.title;
      note.textContent =
        (m.source ? m.source + '. ' : 'Original field record. ') +
        (m.context || m.victory || 'Recovered local logistics observations.');
      el.insertAdjacentHTML('afterbegin', missionThumb(m, 'fragment-image'));
      el.append(h, note);
      target.append(el);
    }
    const select = archive.querySelector('#timeline-mission');
    select.replaceChildren();
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = 'Choose a recorded chapter';
    select.append(blank);
    for (const id of p.completed.filter((id) => p.strategy.timelines[id]?.length)) {
      const m = getMission(id);
      if ((m.hero === 'plagueis' ? 'plagueis' : 'canon') !== u) continue;
      const o = document.createElement('option');
      o.value = id;
      o.textContent = m.title;
      select.append(o);
    }
    frames = [];
    mission = null;
    archive.querySelector('[data-scene-image]')?.remove();
    scrub.max = 0;
    scrub.value = 0;
    renderTimeline();
    archive.showModal();
  };
  return { openPhoto, openArchive };
}
