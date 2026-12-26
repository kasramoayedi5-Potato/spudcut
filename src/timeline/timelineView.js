// تایم‌لاین چندترکه: ردیف ترک‌ها، کلیپ‌ها (با تصاویر ریز و شکل موج)، سر پخش، انتخاب، زوم
import { clipLen, isHold, isText, projectLength, speedOf, trackType } from '../core/timeline.js';
import { trackLabel } from '../core/project.js';
import { renderRuler } from './ruler.js';
import { drawClipArt } from './clipArt.js';
import { attachDrag } from './drag.js';

const MIN_ZOOM = 1;
const MAX_ZOOM = 400;
const ART_MARGIN = 300; // چند پیکسل بیشتر از بخش دیده‌شده هم کشیده می‌شه

export function createTimeline({ root, state, player, assets }) {
  const scroll = root.querySelector('#tlScroll');
  const inner = root.querySelector('#tlInner');
  const ruler = root.querySelector('#ruler');
  const tracksBox = root.querySelector('#tracks');
  const labels = root.querySelector('#tlLabels');
  const head = root.querySelector('#playhead');
  const clipEls = new Map(); // شناسه‌ی کلیپ ← { el, art, lbl, key, drawn }
  const rowEls = new Map();  // شناسه‌ی ترک ← عنصر ردیف
  const selListeners = new Set();
  let zoom = 40;           // پیکسل به ازای هر ثانیه
  let selectedId = null;
  let artQueued = false;

  const project = () => state.getProject();

  function geometry() {
    const cs = getComputedStyle(document.documentElement);
    const num = (name, fallback) => parseFloat(cs.getPropertyValue(name)) || fallback;
    return { ruler: num('--ruler', 26), h: num('--track-h', 52), gap: num('--track-gap', 4) };
  }

  const makeHandle = (side) => {
    const h = document.createElement('i');
    h.className = `handle ${side}`;
    return h;
  };

  function createClipRecord(clip) {
    const el = document.createElement('div');
    el.dataset.id = clip.id;
    const art = document.createElement('canvas');
    art.className = 'art';
    const lbl = document.createElement('span');
    lbl.className = 'lbl';
    el.append(art, makeHandle('left'), lbl, makeHandle('right'));
    return { el, art, lbl, key: null, drawn: null };
  }

  function labelFor(p, clip) {
    if (isText(clip)) return clip.text;
    const info = p.media[clip.mediaId];
    const speed = speedOf(clip) !== 1 ? ` ×${+speedOf(clip).toFixed(2)}` : '';
    return `${clip.mute ? '🔇 ' : ''}${isHold(clip) ? '❄ ' : ''}${info ? info.name : '؟'}${speed}`;
  }

  function updateClip(p, clip) {
    let rec = clipEls.get(clip.id);
    if (!rec) { rec = createClipRecord(clip); clipEls.set(clip.id, rec); }
    const type = trackType(p, clip);
    rec.el.className = `clip ${type}${clip.id === selectedId ? ' selected' : ''}${clip.mute ? ' muted' : ''}${isHold(clip) ? ' hold' : ''}`;
    rec.el.style.left = `${clip.start * zoom}px`;
    rec.el.style.width = `${clipLen(clip) * zoom}px`;
    const row = rowEls.get(clip.track);
    if (row && rec.el.parentNode !== row) row.appendChild(rec.el);
    rec.lbl.textContent = labelFor(p, clip);
    if (isText(clip)) return;
    const entry = assets.get(clip.mediaId);
    const key = [clip.in, clip.out, clip.speed, clip.hold, clip.at, zoom, clip.vol, clip.fadeIn, clip.fadeOut, clip.mute, entry.peaks ? entry.peaks.length : 0, entry.thumbs ? entry.thumbs.items.length : 0].join('|');
    if (key !== rec.key) { rec.key = key; rec.drawn = null; }
  }

  function drawArt() {
    artQueued = false;
    const p = project();
    const g = geometry();
    const viewL = scroll.scrollLeft - ART_MARGIN;
    const viewR = scroll.scrollLeft + scroll.clientWidth + ART_MARGIN;
    for (const clip of p.clips) {
      const rec = clipEls.get(clip.id);
      if (!rec || isText(clip)) continue;
      const left = clip.start * zoom;
      const from = Math.max(0, viewL - left);
      const to = Math.min(clipLen(clip) * zoom, viewR - left);
      if (to - from < 1) continue;
      if (rec.drawn && rec.drawn.from <= from + 1 && rec.drawn.to >= to - 1) continue;
      rec.drawn = { from, to };
      drawClipArt(rec.art, {
        clip, info: p.media[clip.mediaId], entry: assets.get(clip.mediaId), zoom,
        h: g.h - 4, from, to, audioTrack: trackType(p, clip) === 'audio'
      });
    }
  }

  function scheduleArt() {
    if (artQueued) return;
    artQueued = true;
    requestAnimationFrame(drawArt);
  }

  function renderLabels(p) {
    labels.replaceChildren(...p.tracks.map((track) => {
      const div = document.createElement('div');
      div.className = 'trk-label';
      div.append(trackLabel(p, track));
      const sameType = p.tracks.filter((t) => t.type === track.type).length;
      if (sameType > 1 && !p.clips.some((c) => c.track === track.id)) {
        const x = document.createElement('button');
        x.className = 'x';
        x.textContent = '×';
        x.title = 'حذف این ترک خالی';
        x.onclick = () => state.removeTrack(track.id);
        div.append(x);
      }
      return div;
    }));
  }

  function render() {
    const p = project();
    const g = geometry();
    const rowH = g.h + g.gap;
    if (selectedId && !p.clips.some((c) => c.id === selectedId)) setSelected(null);
    const total = projectLength(p);
    const width = Math.max(total * zoom + 240, scroll.clientWidth);
    inner.style.width = `${width}px`;
    inner.style.height = `${g.ruler + p.tracks.length * rowH}px`;
    renderRuler(ruler, total, zoom, width);
    renderLabels(p);

    const seenRows = new Set();
    p.tracks.forEach((track, i) => {
      let row = rowEls.get(track.id);
      if (!row) {
        row = document.createElement('div');
        row.className = 'trk';
        row.dataset.id = track.id;
        tracksBox.appendChild(row);
        rowEls.set(track.id, row);
      }
      row.dataset.type = track.type;
      row.style.top = `${i * rowH}px`;
      seenRows.add(track.id);
    });
    for (const [id, row] of rowEls) if (!seenRows.has(id)) { row.remove(); rowEls.delete(id); }

    const seen = new Set();
    for (const clip of p.clips) { seen.add(clip.id); updateClip(p, clip); }
    for (const [id, rec] of clipEls) if (!seen.has(id)) { rec.el.remove(); clipEls.delete(id); }
    scheduleArt();
  }

  function setSelected(id) {
    if (selectedId === id) return;
    selectedId = id;
    selListeners.forEach((fn) => fn(id));
  }

  function select(id) {
    setSelected(id);
    render();
  }

  function setTime(t) {
    const x = t * zoom;
    head.style.transform = `translateX(${x}px)`;
    if (player.isPlaying() && (x > scroll.scrollLeft + scroll.clientWidth - 40 || x < scroll.scrollLeft)) {
      scroll.scrollLeft = Math.max(0, x - 60);
    }
  }

  function setZoom(value) {
    zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    render();
    setTime(player.getTime());
    syncSlider();
  }

  // نوار کشویی زوم (لگاریتمی، تا همه‌جاش یه‌جور حس بشه)
  const slider = inner.ownerDocument.getElementById('zoomRange');
  const RANGE = Math.log(MAX_ZOOM / MIN_ZOOM);
  function syncSlider() { if (slider) slider.value = String(Math.round((100 * Math.log(zoom / MIN_ZOOM)) / RANGE)); }
  if (slider) slider.oninput = () => setZoom(MIN_ZOOM * Math.exp((Number(slider.value) / 100) * RANGE));
  syncSlider();

  attachDrag({
    inner, scroll, state, player, geometry, rowEls, clipEls, rerender: render,
    setZoom, getZoom: () => zoom, getSelected: () => selectedId, select
  });

  scroll.addEventListener('scroll', scheduleArt);
  state.subscribe(render);
  assets.onChange(render);
  window.addEventListener('resize', render);
  render();

  return {
    setTime, select,
    getSelected: () => selectedId,
    onSelect: (fn) => selListeners.add(fn),
    zoomBy: (factor) => setZoom(zoom * factor)
  };
}
