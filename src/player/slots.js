// «اسلات»‌های پخش: هر اسلات یه عنصر ویدیو/صدای مرورگره که الان یه کلیپ رو پخش می‌کنه یا برای شروعش آماده‌ست.
// ویدیوها دو اسلات تصویر دارن (برای برش‌های بدون وقفه) و صداها تا ۶ اسلات.
import { gainAt, isHold, speedOf, srcTime } from '../core/timeline.js';

const MAX_AUDIO = 6;
const DRIFT = 0.25;     // اختلاف مجاز عنصر با زمان تایم‌لاین (ثانیه)
const HANDOFF = 0.15;   // برای تحویل بدون وقفه به کلیپ بعدیِ همون ویدیو

const waitFor = (el, event, ms, env) => new Promise((resolve) => {
  const timer = env.setTimeout(done, ms);
  function done() {
    env.clearTimeout(timer);
    el.removeEventListener(event, done);
    resolve();
  }
  el.addEventListener(event, done);
});

export function createSlots({ videoEls, media, mixer, getMedia, makeAudio, onError, onChange, env }) {
  const make = (el, kind) => ({ el, kind, clipId: null, mediaId: null, loaded: false, ready: false, seeking: false, wantPos: null, token: 0, failedFor: null, attached: false, node: null });
  // با تغییر سرعت، صدا هم مثل اکسپورت کلفت/نازک می‌شه (حفظ صدا خاموشه)
  const raw = (el) => { el.preservesPitch = false; el.webkitPreservesPitch = false; el.mozPreservesPitch = false; return el; };
  videoEls.forEach(raw);
  const slots = videoEls.map((el) => make(el, 'video'));

  const posOf = (clip, t) => srcTime(clip, t);
  const startPos = (clip) => (isHold(clip) ? clip.at : clip.in);

  async function seekNow(slot, pos) {
    slot.wantPos = pos;
    if (slot.seeking) return;
    const mine = slot.token;
    slot.seeking = true;
    slot.ready = false;
    while (slot.wantPos !== null && mine === slot.token) {
      const target = slot.wantPos;
      slot.wantPos = null;
      const done = waitFor(slot.el, 'seeked', 1500, env);
      slot.el.currentTime = target;
      await done;
    }
    if (mine === slot.token) { slot.seeking = false; slot.ready = true; onChange(); } else slot.seeking = false;
  }

  async function load(slot, clip, pos) {
    const mine = ++slot.token;
    slot.ready = false;
    slot.loaded = false;
    slot.seeking = false;
    slot.wantPos = null;
    try {
      const info = getMedia(clip.mediaId);
      const url = await media.urlFor(info);
      if (mine !== slot.token) return;
      slot.mediaId = info.id;
      const loaded = waitFor(slot.el, 'loadeddata', 4000, env);
      slot.el.src = url;
      await loaded;
      if (mine !== slot.token) return;
      slot.loaded = true;
      await seekNow(slot, pos);
    } catch (err) {
      if (mine === slot.token) { slot.failedFor = clip.id; onError(err); }
    }
  }

  function prepare(slot, clip, pos) {
    slot.clipId = clip.id;
    slot.failedFor = null;
    if (slot.mediaId === clip.mediaId && slot.loaded) seekNow(slot, pos);
    else load(slot, clip, pos);
  }

  function release(slot) {
    slot.el.pause();
    slot.clipId = null;
    mixer.setGain(slot, 0);
  }

  function audioSlot() {
    if (slots.filter((s) => s.kind === 'audio').length >= MAX_AUDIO) return null;
    const slot = make(raw(makeAudio()), 'audio');
    slot.el.preload = 'auto';
    slots.push(slot);
    return slot;
  }

  // wants: [{ clip, need: 'video'|'audio', active }] ؛ t: زمان تایم‌لاین ؛ playing: در حال پخش؟
  function plan(wants, t, playing) {
    const byId = new Map(wants.map((w) => [w.clip.id, w]));
    const kept = new Map(); // شناسه‌ی کلیپ ← اسلاتش
    for (const s of slots) if (s.clipId && byId.has(s.clipId) && byId.get(s.clipId).need === s.kind && !kept.has(s.clipId)) kept.set(s.clipId, s);
    const isKept = (s) => s.clipId && kept.get(s.clipId) === s;

    for (const w of wants) {
      if (kept.has(w.clip.id)) continue;
      const pos = posOf(w.clip, t);
      // تحویل بدون وقفه: همون ویدیو داره پخش می‌شه و کلیپ بعدی از همین نقطه ادامه می‌ده
      let slot = slots.find((s) => s.kind === w.need && !isKept(s) && s.loaded && s.mediaId === w.clip.mediaId && s.clipId && !s.el.paused && Math.abs(s.el.currentTime - pos) < HANDOFF);
      if (slot) { slot.clipId = w.clip.id; kept.set(w.clip.id, slot); continue; }
      const free = slots.filter((s) => s.kind === w.need && !isKept(s));
      slot = free.find((s) => s.mediaId === w.clip.mediaId && s.loaded) || free[0] || (w.need === 'audio' ? audioSlot() : null);
      if (!slot) continue;
      if (slot.clipId) release(slot);
      kept.set(w.clip.id, slot);
      prepare(slot, w.clip, pos);
    }
    for (const s of slots) if (s.clipId && !isKept(s)) release(s);

    const talking = playing && mixer.voiceLevel ? mixer.voiceLevel() : 0;
    for (const w of wants) {
      const s = kept.get(w.clip.id);
      if (!s || !s.ready) { if (s) mixer.setGain(s, 0); continue; }
      const { el } = s;
      if (w.active) {
        const pos = posOf(w.clip, t);
        const off = Math.abs(el.currentTime - pos);
        if (isHold(w.clip)) { // فریم ثابت: هیچ‌وقت پخش نمی‌شه
          if (!el.paused) el.pause();
          if (off > 0.04) seekNow(s, pos);
          mixer.setGain(s, 0);
        } else if (playing) {
          const rate = speedOf(w.clip);
          const keep = !!w.clip.keepPitch;
          if (el.preservesPitch !== keep) el.preservesPitch = el.webkitPreservesPitch = el.mozPreservesPitch = keep;
          if (el.playbackRate !== rate) el.playbackRate = rate;
          if (off > DRIFT) seekNow(s, pos);
          else if (el.paused) el.play().catch((err) => { onError(err); });
          mixer.setGain(s, gainAt(w.clip, t) * (1 - (w.clip.duck || 0) * talking), !w.clip.duck);
        } else {
          if (off > 0.04) seekNow(s, pos);
          if (!el.paused) el.pause();
          mixer.setGain(s, 0);
        }
      } else { // آماده‌ی شروع: ایستاده سر نقطه‌ی شروع
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - startPos(w.clip)) > 0.1) seekNow(s, startPos(w.clip));
        mixer.setGain(s, 0);
      }
    }
  }

  const slotOf = (clipId) => slots.find((s) => s.clipId === clipId) || null;

  return {
    plan, slotOf,
    all: () => slots,
    videoEls: () => slots.filter((s) => s.kind === 'video').map((s) => s.el),
    // فایل رسانه عوض شده (مثلاً پروکسی آماده شد): اسلات‌هاش دوباره از آدرس تازه بارگذاری می‌شن
    reloadMedia(mediaId) {
      for (const s of slots) {
        if (s.mediaId !== mediaId) continue;
        s.token++;
        s.el.pause();
        s.clipId = null;
        s.loaded = false;
        s.ready = false;
        s.seeking = false;
        s.mediaId = null;
      }
    },
    pauseAll() {
      for (const s of slots) { s.el.pause(); mixer.setGain(s, 0); }
    },
    clearAll() {
      for (const s of slots) { s.token++; release(s); }
    },
    // آیا اسلات این کلیپ (که الان باید دیده/شنیده بشه) آماده‌ست؟
    isReady: (clipId) => { const s = slotOf(clipId); return !s || s.ready || s.failedFor === clipId; }
  };
}
