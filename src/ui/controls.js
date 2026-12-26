// دکمه‌ها و میان‌برهای صفحه
import { isActive, isHold, isText, trackType } from '../core/timeline.js';
import { toast, hideToast } from './toast.js';

const $ = (id) => document.getElementById(id);

export function createControls({ state, player, timeline, onImport, onNewProject }) {
  const selectedClip = () => {
    const id = timeline.getSelected();
    return id ? state.getProject().clips.find((c) => c.id === id) || null : null;
  };

  // کلیپ انتخاب‌شده (اگه سر پخش روشه) یا همه‌ی کلیپ‌های اون لحظه
  function split() {
    const t = player.getTime();
    const sel = selectedClip();
    const ids = state.split(t, sel && isActive(sel, t) ? sel.id : undefined);
    if (ids.length) timeline.select(ids[0]);
    else toast('اینجا نمی‌شه برش زد (سر پخش رو وسط یه کلیپ بذار، نه خیلی نزدیک لبه)');
  }

  function remove(ripple = false) {
    const clip = selectedClip();
    if (!clip) { toast('اول یه کلیپ رو انتخاب کن'); return; }
    state.removeClip(clip.id, ripple);
  }

  function duplicate() {
    const clip = selectedClip();
    if (!clip) { toast('اول یه کلیپ رو انتخاب کن'); return; }
    const id = state.duplicateClip(clip.id);
    if (id) timeline.select(id);
  }

  function addText() {
    const id = state.addText({ start: player.getTime() });
    if (id) timeline.select(id);
  }

  // فریز: کلیپ ویدیوی انتخاب‌شده (اگه سر پخش روشه) یا بالاترین ویدیوی اون لحظه
  function freeze() {
    const t = player.getTime();
    const p = state.getProject();
    const ok = (c) => c && !isText(c) && !isHold(c) && trackType(p, c) === 'video' && isActive(c, t);
    const sel = selectedClip();
    const clip = ok(sel) ? sel : p.clips.filter((c) => ok(c)).sort((a, b) => p.tracks.findIndex((x) => x.id === a.track) - p.tracks.findIndex((x) => x.id === b.track))[0];
    const id = clip && state.addFreeze(clip.id, t);
    if (id) timeline.select(id); else toast('سر پخش رو روی یه کلیپ ویدیو بذار، بعد فریز رو بزن');
  }

  function refreshButtons() {
    $('btnUndo').disabled = !state.canUndo();
    $('btnRedo').disabled = !state.canRedo();
    $('btnPlay').textContent = player.isPlaying() ? '⏸' : '▶';
  }

  $('btnImport').onclick = onImport;
  $('btnNew').onclick = onNewProject;
  $('btnUndo').onclick = state.undo;
  $('btnRedo').onclick = state.redo;
  $('btnPlay').onclick = player.toggle;
  $('btnStart').onclick = () => player.seek(0);
  $('btnSplit').onclick = split;
  $('btnDelete').onclick = (e) => remove(e.shiftKey);
  $('btnDup').onclick = duplicate;
  $('btnText').onclick = addText;
  $('btnFreeze').onclick = freeze;
  $('selAddTrack').onchange = (e) => {
    if (e.target.value) state.addTrack(e.target.value);
    e.target.value = '';
  };
  $('btnZoomIn').onclick = () => timeline.zoomBy(1.25);
  $('btnZoomOut').onclick = () => timeline.zoomBy(0.8);
  $('aspect').onchange = (e) => state.setAspect(e.target.value);

  // تمام‌صفحه: نوار آدرس و دکمه‌های کروم می‌رن و صفحه روی گوشی افقی قفل می‌شه
  // آیفون تمام‌صفحه‌ی واقعی نداره؛ فقط از روی «صفحه‌ی اصلی» ممکنه
  const iPhone = /iPhone|iPod/.test(navigator.userAgent);
  if (iPhone && navigator.standalone) $('btnFull').hidden = true;
  $('btnFull').onclick = async () => {
    if (iPhone) {
      toast('آیفون از این دکمه تمام‌صفحه نمی‌شه. تو سافاری: دکمه‌ی اشتراک ← «Add to Home Screen»، بعد از آیکن SpudCut بازش کن.', true);
      setTimeout(hideToast, 12000);
      return;
    }
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* نشد */ }
    try { await screen.orientation.lock('landscape'); } catch { /* همه‌جا ممکن نیست */ }
  };
  document.addEventListener('fullscreenchange', () => {
    $('btnFull').textContent = document.fullscreenElement ? '⤢' : '⛶';
    if (!document.fullscreenElement && screen.orientation.unlock) screen.orientation.unlock();
  });

  // بعد از کلیک، دکمه فوکوس نگه نداره (که Space دوباره اون رو نزنه)
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) button.blur();
  });

  document.addEventListener('keydown', (e) => {
    if (['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.code === 'Space') { e.preventDefault(); player.toggle(); }
    else if (ctrl && e.code === 'KeyB') { e.preventDefault(); split(); }
    else if (ctrl && e.code === 'KeyD') { e.preventDefault(); duplicate(); }
    else if (ctrl && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) state.redo(); else state.undo(); }
    else if (ctrl && e.code === 'KeyY') { e.preventDefault(); state.redo(); }
    else if (e.code === 'Delete') { e.preventDefault(); remove(e.shiftKey); }
  });

  state.subscribe(refreshButtons);
  refreshButtons();
  return { refreshButtons };
}
