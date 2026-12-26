// کشیدن‌های تایم‌لاین: تریم لبه‌ها، جابه‌جایی کلیپ (بین زمان‌ها و ترک‌های هم‌نوع)، حرکت دادن سر پخش
import { clipLen, clipsOnTrack, resolveStart, snapMove, snapPoints, snapTime, trackType } from '../core/timeline.js';
import { clamp } from '../core/mathx.js';

const SNAP_PX = 8;    // چسبیدن به لبه‌ها تو فاصله‌ی ۸ پیکسل
const MOVE_PX = 5;    // کمتر از این حرکت یعنی «کلیک»

export function attachDrag({ inner, scroll, state, player, getZoom, setZoom, geometry, getSelected, select, rowEls, clipEls, rerender }) {
  let trim = null;
  let move = null;
  let scrubbing = false;

  const project = () => state.getProject();
  const timeAt = (clientX) => Math.max(0, (clientX - inner.getBoundingClientRect().left) / getZoom());

  function startTrim(e, handle, clipEl) {
    const id = clipEl.dataset.id;
    const clip = project().clips.find((c) => c.id === id);
    const side = handle.classList.contains('left') ? 'start' : 'end';
    const edge = side === 'start' ? clip.start : clip.start + clipLen(clip);
    state.checkpoint();
    select(id);
    trim = { id, side, grab: timeAt(e.clientX) - edge };
    inner.setPointerCapture(e.pointerId);
  }

  function startMove(e, clipEl, seekOnClick) {
    const id = clipEl.dataset.id;
    const clip = project().clips.find((c) => c.id === id);
    move = { id, clip, startX: e.clientX, startY: e.clientY, grab: timeAt(e.clientX) - clip.start, active: false, pending: null, el: clipEl, seekOnClick };
    inner.setPointerCapture(e.pointerId);
  }

  function dragMove(e) {
    const p = project();
    const zoom = getZoom();
    const { clip } = move;
    const len = clipLen(clip);
    let start = timeAt(e.clientX) - move.grab;
    start = snapMove(snapPoints(p, clip.id, player.getTime()), start, len, SNAP_PX / zoom);
    const g = geometry();
    const rowH = g.h + g.gap;
    const y = e.clientY - inner.getBoundingClientRect().top;
    const hover = p.tracks[clamp(Math.floor((y - g.ruler) / rowH), 0, p.tracks.length - 1)];
    const wanted = trackType(p, clip);
    const dest = hover.type === wanted ? hover : p.tracks.find((t) => t.id === clip.track);
    const others = clipsOnTrack(p, dest.id).filter((c) => c.id !== clip.id);
    const resolved = resolveStart(others, len, Math.max(0, start));
    move.el.style.left = `${resolved * zoom}px`;
    move.el.classList.add('dragging');
    const row = rowEls.get(dest.id);
    if (row && move.el.parentNode !== row) row.appendChild(move.el);
    move.pending = { start: resolved, track: dest.id };
    const box = scroll.getBoundingClientRect();
    if (e.clientX > box.right - 40) scroll.scrollLeft += 14;
    else if (e.clientX < box.left + 40) scroll.scrollLeft -= 14;
  }

  let ruling = null; // گرفتن عددهای زمان: کشیدن = زوم، کلیک = پرش

  inner.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#ruler')) {
      ruling = { x: e.clientX, zoom: getZoom(), t: timeAt(e.clientX), at: e.clientX - scroll.getBoundingClientRect().left, moved: false };
      inner.setPointerCapture(e.pointerId);
      return;
    }
    const handle = e.target.closest('.handle');
    const clipEl = e.target.closest('.clip');
    if (handle && clipEl) {
      e.preventDefault();
      startTrim(e, handle, clipEl);
    } else if (clipEl) {
      const was = getSelected() === clipEl.dataset.id;
      select(clipEl.dataset.id);
      // موس: همیشه می‌شه کشید. لمس: فقط کلیپِ از قبل انتخاب‌شده (وگرنه کشیدن یعنی اسکرول)
      if (e.pointerType === 'mouse' || was) startMove(e, clipEl, e.pointerType === 'mouse');
    } else {
      scrubbing = true;
      inner.setPointerCapture(e.pointerId);
      player.seek(timeAt(e.clientX));
    }
  });

  inner.addEventListener('pointermove', (e) => {
    if (ruling) {
      const dx = e.clientX - ruling.x;
      if (!ruling.moved && Math.abs(dx) < MOVE_PX) return;
      ruling.moved = true;
      setZoom(ruling.zoom * Math.pow(1.012, dx));
      scroll.scrollLeft = Math.max(0, ruling.t * getZoom() - ruling.at); // همون لحظه زیر موس می‌مونه
    } else if (trim) {
      const p = project();
      const t = timeAt(e.clientX) - trim.grab;
      state.trimEdge(trim.id, trim.side, snapTime(snapPoints(p, trim.id, player.getTime()), t, SNAP_PX / getZoom()));
    } else if (move) {
      if (!move.active && Math.hypot(e.clientX - move.startX, e.clientY - move.startY) < MOVE_PX) return;
      move.active = true;
      dragMove(e);
    } else if (scrubbing) player.seek(timeAt(e.clientX));
  });

  function end(e, cancelled) {
    if (ruling && !ruling.moved && !cancelled) player.seek(ruling.t);
    ruling = null;
    if (trim) { trim = null; state.endEdit(); }
    if (move) {
      const m = move;
      move = null;
      if (m.active && m.pending && !cancelled) {
        state.moveClip(m.id, m.pending);
        rerender();
      } else if (m.active) rerender();
      else if (m.seekOnClick && !cancelled) player.seek(timeAt(e.clientX));
    }
    scrubbing = false;
  }
  inner.addEventListener('pointerup', (e) => end(e, false));
  inner.addEventListener('pointercancel', (e) => end(e, true));
}
