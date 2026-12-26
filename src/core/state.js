// داده‌ی پروژه و همه‌ی تغییراتش + آندو/ردو. وابسته به صفحه نیست.
import { MIN_LEN, uid, emptyProject, migrate } from './project.js';
import { clamp } from './mathx.js';
import * as T from './timeline.js';
import { applyProps, fitFades } from './clipProps.js';
import { freezeAt } from './freeze.js';
import { breakAround, canCrossfade, toggleCrossfade } from './crossfade.js';

export { uid, emptyProject };

export function createState() {
  let project = emptyProject();
  let undoStack = [];
  let redoStack = [];
  const listeners = new Set();

  const snapshot = () => JSON.stringify({ tracks: project.tracks, clips: project.clips });
  const emit = () => listeners.forEach((fn) => fn(project));
  const findClip = (id) => project.clips.find((c) => c.id === id);
  const onTrack = (trackId, exceptId) => T.clipsOnTrack(project, trackId).filter((c) => c.id !== exceptId);

  // قبل از هر تغییری که باید آندو بشه صدا زده می‌شه
  function checkpoint() {
    undoStack.push(snapshot());
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
  }

  // اگه بعد از checkpoint چیزی عوض نشده (کشیدن بی‌نتیجه)، اون رو برمی‌داره
  function endEdit() {
    if (undoStack.length && undoStack[undoStack.length - 1] === snapshot()) undoStack.pop();
    emit();
  }

  function restore(json) {
    const data = JSON.parse(json);
    project.tracks = data.tracks;
    project.clips = data.clips;
    emit();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    restore(undoStack.pop());
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    restore(redoStack.pop());
  }

  function addMedia(info) {
    project.media[info.id] = info;
    emit();
  }

  // حذف رسانه و همه‌ی کلیپ‌هاش؛ از تاریخچه‌ی آندو هم پاک می‌شه تا کلیپ بی‌فایل برنگرده
  function removeMedia(mediaId) {
    delete project.media[mediaId];
    project.clips = project.clips.filter((c) => c.mediaId !== mediaId);
    const clean = (json) => { const d = JSON.parse(json); d.clips = d.clips.filter((c) => c.mediaId !== mediaId); return JSON.stringify(d); };
    undoStack = undoStack.map(clean);
    redoStack = redoStack.map(clean);
    emit();
  }

  function addClip(mediaId, opts = {}) {
    const media = project.media[mediaId];
    if (!media) return null;
    const type = media.kind === 'audio' ? 'audio' : 'video';
    let track = opts.track && T.trackById(project, opts.track);
    if (!track || track.type !== type) track = T.mainTrack(project, type);
    if (!track) return null;
    const others = onTrack(track.id);
    const tail = others.length ? Math.max(...others.map(T.clipEnd)) : 0;
    const len = media.clipLen || media.duration;
    const start = T.resolveStart(others, len, opts.start === undefined ? tail : opts.start);
    checkpoint();
    const clip = { id: uid(), track: track.id, mediaId, start, in: 0, out: len, vol: 1, fadeIn: 0, fadeOut: 0, mute: false };
    project.clips.push(clip);
    emit();
    return clip.id;
  }

  function addText(opts = {}) {
    let track = opts.track && T.trackById(project, opts.track);
    if (!track || track.type !== 'text') track = T.mainTrack(project, 'text');
    if (!track) return null;
    const dur = opts.dur || 3;
    const start = T.resolveStart(onTrack(track.id), dur, opts.start || 0);
    checkpoint();
    const clip = { id: uid(), track: track.id, start, dur, text: opts.text || 'متن', style: 'classic', pos: 'bottom', size: 1 };
    project.clips.push(clip);
    emit();
    return clip.id;
  }

  // برش یه کلیپ تو زمان t (بدون آندو). شناسه‌ی تیکه‌ی راست رو برمی‌گردونه یا null
  // صدای ضبط‌شده: تو اولین ترک صدایی که اون‌جا خالیه (وگرنه ترک تازه)، دقیقاً از start
  function placeAudio(mediaId, start) {
    const len = project.media[mediaId]?.duration;
    if (!len) return null;
    checkpoint();
    let track = project.tracks.find((t) => t.type === 'audio' && onTrack(t.id).every((o) => T.clipEnd(o) <= start + 1e-9 || o.start >= start + len - 1e-9));
    if (!track) { track = { id: `a${uid().slice(0, 4)}`, type: 'audio' }; project.tracks.push(track); }
    const clip = { id: uid(), track: track.id, mediaId, start, in: 0, out: len, vol: 1, fadeIn: 0, fadeOut: 0, mute: false };
    project.clips.push(clip);
    emit();
    return clip.id;
  }

  // زیرنویس خودکار: همه‌ی جمله‌ها رو یه ترک متن تازه (یه آندو برمی‌گردونه)
  function addSubtitles(items) {
    if (!items.length) return 0;
    checkpoint();
    const track = { id: `t${uid().slice(0, 4)}`, type: 'text' };
    project.tracks.unshift(track);
    for (const it of items) project.clips.push({ id: uid(), track: track.id, start: it.start, dur: it.dur, text: it.text, style: 'subtitle', pos: 'bottom', size: 1 });
    emit();
    return items.length;
  }

  // ترجمه: متن چند زیرنویس باهم عوض می‌شه (یه آندو)
  function setTexts(items) {
    const found = items.map((it) => [findClip(it.id), it.text]).filter(([c, t]) => c && t);
    if (!found.length) return;
    checkpoint();
    for (const [c, t] of found) c.text = t;
    emit();
  }

  // حذف سکوت: کلیپ می‌شه تیکه‌های ranges پشت‌سرهم، و بعدی‌های همون ترک میان عقب
  function keepRanges(id, ranges) {
    const c = findClip(id);
    if (!c || T.usesDur(c) || !ranges.length) return null;
    checkpoint();
    const speed = T.speedOf(c);
    const end = T.clipEnd(c);
    let at = c.start;
    const pieces = ranges.map(([a, b], i) => {
      const piece = { ...c, id: uid(), in: a, out: b, start: at };
      if (i > 0) { piece.fadeIn = 0; delete piece.vIn; delete piece.xfade; }
      if (i < ranges.length - 1) { piece.fadeOut = 0; delete piece.vOut; }
      at += (b - a) / speed;
      return piece;
    });
    for (const o of onTrack(c.track)) if (o.id !== id && o.start > c.start) o.start -= end - at;
    project.clips.splice(project.clips.indexOf(c), 1, ...pieces);
    emit();
    return pieces[0].id;
  }

  function splitOne(c, t) {
    const pos = t - c.start;
    const len = T.clipLen(c);
    if (pos < MIN_LEN || len - pos < MIN_LEN) return null;
    const right = { ...c, id: uid(), start: t };
    if (T.usesDur(c)) {
      right.dur = len - pos;
      c.dur = pos;
    } else {
      const cut = c.in + pos * T.speedOf(c);
      right.in = cut;
      right.fadeIn = 0;
      c.out = cut;
      c.fadeOut = 0;
      delete right.vIn;
      delete right.xfade;
      delete c.vOut;
    }
    project.clips.splice(project.clips.indexOf(c) + 1, 0, right);
    return right.id;
  }

  // برش تو زمان t. اگه id بدی فقط همون کلیپ، وگرنه همه‌ی کلیپ‌های اون لحظه. شناسه‌ی تیکه‌های راست رو برمی‌گردونه
  function split(t, id) {
    const targets = project.clips.filter((c) => (id ? c.id === id : true) && T.isActive(c, t));
    const rights = [];
    for (const c of targets) {
      const pos = t - c.start;
      const len = T.clipLen(c);
      if (pos < MIN_LEN || len - pos < MIN_LEN) continue;
      if (!rights.length) checkpoint();
      rights.push(splitOne(c, t));
    }
    if (rights.length) emit();
    return rights;
  }

  // فریز فریم: تو زمان t از کلیپ ویدیو یه فریم ثابت (dur ثانیه) می‌ذاره و بقیه‌ی کلیپ‌های اون ترک رو عقب می‌بره
  function addFreeze(id, t, dur = 2) {
    const c = findClip(id);
    if (!c || T.usesDur(c) || T.trackType(project, c) !== 'video' || !T.isActive(c, t)) return null;
    const media = project.media[c.mediaId];
    if (!media || media.kind === 'audio') return null;
    checkpoint();
    const clip = freezeAt({ project, clip: c, t, dur, uid, splitOne, onTrack });
    emit();
    return clip.id;
  }

  // کشیدن لبه‌ی کلیپ (فقط زمان‌بندی؛ آندو رو صدا زننده با checkpoint/endEdit مدیریت می‌کنه)
  // side: 'start' یا 'end'، t: زمان روی تایم‌لاین
  function trimEdge(id, side, t) {
    const c = findClip(id);
    if (!c) return;
    const limits = T.trimLimits(project, c);
    if (side === 'start') {
      const next = clamp(t, limits.minStart, T.clipEnd(c) - MIN_LEN);
      const d = next - c.start;
      c.start = next;
      if (T.usesDur(c)) c.dur -= d; else c.in += d * T.speedOf(c);
    } else {
      const next = clamp(t, c.start + MIN_LEN, limits.maxEnd);
      if (T.usesDur(c)) c.dur = next - c.start; else c.out = c.in + (next - c.start) * T.speedOf(c);
    }
    fitFades(c);
    emit();
  }

  // جابه‌جایی (زمان و/یا ترک هم‌نوع). جای خالی نزدیک انتخاب می‌شه.
  function moveClip(id, { start, track } = {}) {
    const c = findClip(id);
    if (!c) return;
    const target = (track && T.trackById(project, track)) || T.trackById(project, c.track);
    const wanted = T.isText(c) ? 'text' : (project.media[c.mediaId].kind === 'audio' ? 'audio' : 'video');
    const dest = target.type === wanted ? target : T.trackById(project, c.track);
    const next = T.resolveStart(onTrack(dest.id, id), T.clipLen(c), Math.max(0, start === undefined ? c.start : start));
    if (Math.abs(next - c.start) < 1e-9 && dest.id === c.track) return;
    checkpoint();
    breakAround(project, c);
    c.start = next;
    c.track = dest.id;
    emit();
  }

  // ripple = true: کلیپ‌های بعدیِ همون ترک به‌اندازه‌ی طولش میان عقب (جای خالی بسته می‌شه)
  function removeClip(id, ripple = false) {
    const c = findClip(id);
    if (!c) return;
    checkpoint();
    const after = onTrack(c.track, id).filter((o) => o.start > c.start);
    const len = T.clipLen(c) - (c.xfade || 0) - Math.max(0, ...after.map((o) => o.xfade || 0));
    breakAround(project, c);
    project.clips = project.clips.filter((x) => x.id !== id);
    if (ripple) for (const o of after) o.start -= len;
    emit();
  }

  function duplicateClip(id) {
    const c = findClip(id);
    if (!c) return null;
    const copy = { ...c, id: uid() };
    delete copy.xfade;
    copy.start = T.resolveStart(onTrack(c.track), T.clipLen(c), T.clipEnd(c));
    checkpoint();
    project.clips.splice(project.clips.indexOf(c) + 1, 0, copy);
    emit();
    return copy.id;
  }

  // تغییر ویژگی‌ها (آندو رو صدا زننده مدیریت می‌کنه)
  function setClipProps(id, patch) {
    const c = findClip(id);
    if (!c) return;
    const after = onTrack(c.track, id).filter((o) => o.start > c.start);
    applyProps(c, patch, { nextStart: after.length ? Math.min(...after.map((o) => o.start + (o.xfade || 0))) : Infinity });
    emit();
  }

  function crossfade(id) {
    const c = findClip(id);
    if (!c || !canCrossfade(project, c)) return false;
    checkpoint();
    toggleCrossfade(project, c);
    emit();
    return true;
  }

  // جدا کردن صدای یه کلیپ ویدیو: یه کلیپ صدا تو ترک صدا ساخته می‌شه و صدای خود ویدیو بی‌صدا
  function detachAudio(id) {
    const c = findClip(id);
    if (!c || T.usesDur(c) || T.trackType(project, c) !== 'video') return null;
    const media = project.media[c.mediaId];
    if (!media || media.hasAudio === false || c.mute) return null;
    checkpoint();
    const len = T.clipLen(c);
    const free = project.tracks.find((t) => t.type === 'audio' && onTrack(t.id).every((o) => T.clipEnd(o) <= c.start + 1e-9 || o.start >= c.start + len - 1e-9));
    let trackId;
    if (free) trackId = free.id;
    else {
      trackId = `a${uid().slice(0, 4)}`;
      project.tracks.push({ id: trackId, type: 'audio' });
    }
    const audio = { ...c, id: uid(), track: trackId, mute: false };
    c.mute = true;
    project.clips.push(audio);
    emit();
    return audio.id;
  }

  function addTrack(type) {
    if (!['video', 'audio', 'text'].includes(type)) return null;
    checkpoint();
    const id = `${type[0]}${uid().slice(0, 4)}`;
    const track = { id, type };
    if (type === 'text') project.tracks.unshift(track);
    else if (type === 'video') {
      const first = project.tracks.findIndex((t) => t.type === 'video');
      project.tracks.splice(first < 0 ? project.tracks.filter((t) => t.type === 'text').length : first, 0, track);
    } else project.tracks.push(track);
    emit();
    return id;
  }

  // فقط ترک خالی، و از هر نوع حداقل یکی می‌مونه
  function removeTrack(id) {
    const track = T.trackById(project, id);
    if (!track || project.clips.some((c) => c.track === id)) return false;
    if (project.tracks.filter((t) => t.type === track.type).length < 2) return false;
    checkpoint();
    project.tracks = project.tracks.filter((t) => t.id !== id);
    emit();
    return true;
  }

  function setAspect(aspect) {
    project.aspect = aspect;
    emit();
  }

  // جا شدن پیش‌فرض ویدیوها تو کادر (کاربر انتخاب کرده: chosen = true)
  function setFit(fit, chosen = true) {
    if (!['blur', 'cover', 'contain'].includes(fit)) return;
    project.fit = fit;
    if (chosen) project.fitChosen = true;
    emit();
  }

  function setProject(next) {
    project = migrate(next);
    undoStack = [];
    redoStack = [];
    emit();
  }

  // چند تغییر پشت‌سرهم که با یه آندو برمی‌گرده
  function batch(fn) {
    const before = snapshot();
    const past = [...undoStack];
    const future = [...redoStack];
    try { fn(); } finally {
      const changed = snapshot() !== before;
      undoStack = changed ? [...past, before].slice(-100) : past;
      redoStack = changed ? [] : future;
      emit();
    }
  }

  return {
    getProject: () => project,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    checkpoint, endEdit, undo, redo, batch,
    addMedia, removeMedia, addClip, addText, split, addFreeze, crossfade, trimEdge, moveClip, removeClip, duplicateClip,
    setClipProps, placeAudio, keepRanges, addSubtitles, setTexts, detachAudio, addTrack, removeTrack, setAspect, setFit, setProject
  };
}
