// پیش‌نمایش چندترکه: ساعت اصلی تایم‌لاین + اسلات‌های پخش (تصویر، صدا) + متن
import { activeAt, clipEnd, isHold, isText, projectLength, speedOf } from '../core/timeline.js';
import { layersAt } from '../core/layout.js';
import { buildScene } from '../core/scene.js';
import { createSlots } from './slots.js';

// بدون صحنه‌ی واقعی (مثلاً تو تست): فقط دیده/پنهان کردن عنصرها
const noStage = {
  apply({ layers, elOf, all }) {
    const shown = new Set(layers.map((l) => elOf(l.clip.id)).filter(Boolean));
    for (const el of all) el.style.visibility = shown.has(el) ? 'visible' : 'hidden';
  }
};

const PRELOAD = 1;      // کلیپ‌هایی که تا یه ثانیه‌ی دیگه شروع می‌شن از قبل آماده می‌شن
const MAX_HOLD = 4;     // بیشترین صبر برای آماده شدن تصویر (ثانیه)

const defaultEnv = () => ({
  now: () => performance.now() / 1000,
  raf: (fn) => requestAnimationFrame(fn),
  caf: (id) => cancelAnimationFrame(id),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id),
  makeAudio: () => new Audio(),
  makeVideo: () => document.createElement('video')
});

export function createPlayer({ video, state, media, mixer, textOverlay, stageView = noStage, onTime, onState, onError, env = defaultEnv() }) {
  let time = 0;
  let playing = false;
  let raf = 0;
  let anchorT = 0;
  let anchorAt = 0;
  let holdSince = 0;
  let waiters = [];

  // دو عنصر تصویر: یکی برای کلیپ الان، یکی برای آماده شدن کلیپ بعدی (برش بدون وقفه)
  const video2 = env.makeVideo();
  video2.className = video.className;
  video.after(video2);
  for (const el of [video, video2]) { el.preload = 'auto'; el.playsInline = true; }

  const slots = createSlots({
    videoEls: [video, video2], media, mixer, makeAudio: env.makeAudio, env, onError,
    getMedia: (id) => state.getProject().media[id],
    onChange: () => { waiters = waiters.filter((w) => !w.check()); if (!playing) sync(); }
  });

  const project = () => state.getProject();
  let sceneCache = null; // صحنه‌ی تصویر؛ با هر تغییر پروژه دوباره ساخته می‌شه
  const scene = () => sceneCache || (sceneCache = buildScene(project()));
  state.subscribe(() => { sceneCache = null; });

  // کلیپ‌های رسانه‌ای که باید الان پخش بشن یا کم‌کم آماده بشن. layers: لایه‌های دیده‌شده (از پایین به بالا)
  function wantsAt(t) {
    const p = project();
    const sc = scene();
    const byId = new Map(p.clips.map((c) => [c.id, c]));
    const layers = layersAt(sc, t);
    const visible = layers.map((l) => byId.get(l.clip.id)).filter(Boolean).reverse(); // بالایی اول
    if (!playing) return { layers, wants: visible.map((clip) => ({ clip, need: 'video', active: true })) };
    const isMedia = (c) => !isText(c);
    const active = activeAt(p, t).filter(isMedia);
    // ادامه‌ی همون ویدیو بعد از برش (پیوسته) نیاز به آماده‌سازی نداره؛ همون عنصر ادامه می‌ده
    const continues = (c) => active.some((a) => !isHold(a) && !isHold(c) && a.mediaId === c.mediaId && speedOf(a) === speedOf(c) && Math.abs(clipEnd(a) - c.start) < 0.05 && Math.abs(a.out - c.in) < 0.05);
    const upcoming = p.clips.filter((c) => isMedia(c) && c.start > t && c.start <= t + PRELOAD && !continues(c));
    // اسلات تصویر (دو تا): لایه‌های دیده‌شده، و اگه جا موند کلیپ بعدی که بالا می‌یاد
    const nextTop = upcoming
      .filter((c) => scene().video.some((v) => v.id === c.id) && (layersAt(sc, c.start + 1e-6).slice(-1)[0] || {}).clip?.id === c.id)
      .sort((a, b) => a.start - b.start)[0];
    const videoSet = new Set([...visible, nextTop].filter(Boolean).slice(0, 2));
    const wants = [];
    const seen = new Set();
    const add = (clip, isActive) => {
      if (seen.has(clip.id)) return;
      const video = videoSet.has(clip);
      if (!video && (isHold(clip) || clip.mute)) return; // صدای لازم نداره
      seen.add(clip.id);
      wants.push({ clip, need: video ? 'video' : 'audio', active: isActive });
    };
    visible.forEach((c) => add(c, true));
    active.forEach((c) => add(c, true));
    upcoming.forEach((c) => add(c, false));
    return { layers, wants };
  }

  function renderText(t) {
    const p = project();
    const order = new Map(p.tracks.map((tr, i) => [tr.id, i]));
    textOverlay.render(
      activeAt(p, t).filter(isText).sort((a, b) => order.get(a.track) - order.get(b.track))
    );
  }

  // صدا زدن این تابع هر چند بار هم که لازم باشه مشکلی نداره
  function sync() {
    const { layers, wants } = wantsAt(time);
    slots.plan(wants, time, playing);
    stageView.apply({ layers, elOf: (id) => (slots.slotOf(id) || {}).el || null, all: slots.videoEls(), playing });
    renderText(time);
    return layers;
  }

  // وقتی همه‌ی اسلات‌های لازم آماده شدن (یا مهلت تموم شد) جواب می‌ده
  function whenReady(ms = MAX_HOLD * 1000) {
    return new Promise((resolve) => {
      const check = () => {
        const { wants } = wantsAt(time);
        const ready = wants.filter((w) => w.active).every((w) => slots.isReady(w.clip.id));
        if (ready) { env.clearTimeout(timer); resolve(); }
        return ready;
      };
      const timer = env.setTimeout(() => { waiters = waiters.filter((w) => w.check !== check); resolve(); }, ms);
      if (!check()) waiters.push({ check });
    });
  }

  function refresh() {
    const total = projectLength(project());
    time = Math.min(time, total);
    sync();
    onTime(time);
    return whenReady();
  }

  function pause() {
    const was = playing;
    playing = false;
    env.caf(raf);
    slots.pauseAll();
    if (was) onState();
  }

  function tick() {
    if (!playing) return;
    const now = env.now();
    const total = projectLength(project());
    const layers = sync();
    // اگه تصویر هنوز آماده نیست، ساعت صبر می‌کنه (صدا و تصویر از هم جدا نشن)
    const waiting = layers.some((l) => !slots.isReady(l.clip.id));
    if (waiting && (!holdSince || now - holdSince < MAX_HOLD)) {
      if (!holdSince) holdSince = now;
      anchorT = time;
      anchorAt = now;
    } else {
      holdSince = 0;
      time = anchorT + (now - anchorAt);
    }
    if (time >= total) {
      time = total;
      pause();
      onTime(time);
      return;
    }
    onTime(time);
    raf = env.raf(tick);
  }

  async function play() {
    const total = projectLength(project());
    if (!total) return;
    if (time >= total - 0.05) time = 0;
    mixer.unlock();
    playing = true;
    onState();
    sync();
    await whenReady();
    if (!playing) return;
    holdSince = 0;
    anchorT = time;
    anchorAt = env.now();
    raf = env.raf(tick);
  }

  function seek(t) {
    time = Math.max(0, Math.min(t, projectLength(project())));
    if (playing) pause();
    sync();
    onTime(time);
  }

  state.subscribe(() => {
    if (playing) pause();
    refresh();
  });

  return {
    play, pause, seek, refresh,
    // فایل این رسانه عوض شده (پروکسی آماده یا پاک شد)
    reloadMedia(id) { slots.reloadMedia(id); return refresh(); },
    toggle: () => (playing ? pause() : play()),
    isPlaying: () => playing,
    getTime: () => time,
    slots
  };
}
