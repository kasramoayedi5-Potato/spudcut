import { createDucker } from '../core/duck.js';

// میکسر صدای پیش‌نمایش (Web Audio): هر عنصر پخش یه کنترل صدا داره که تا ۲۰۰٪ هم می‌ره
export function createMixer() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let voice = null; // فقط برای «شنیدن» بلندی حرف‌ها (داکینگ)
  let buf = null;
  let lastAt = 0;
  const ducker = createDucker();

  // باید داخل کلیک کاربر صدا زده بشه (قانون مرورگر برای پخش صدا)
  function unlock() {
    if (!Ctx) return;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function attach(slot) {
    try {
      const source = ctx.createMediaElementSource(slot.el);
      slot.node = ctx.createGain();
      source.connect(slot.node);
      slot.node.connect(ctx.destination);
      slot.el.volume = 1;
    } catch {
      slot.node = null; // نشد؛ با خود عنصر صدا رو کم و زیاد می‌کنیم (تا ۱۰۰٪)
    }
    slot.attached = true;
  }

  function listen(slot, isVoice) {
    if (!slot.node || !!slot.voice === isVoice) return;
    if (!voice) {
      voice = ctx.createAnalyser();
      voice.fftSize = 1024;
      buf = new Float32Array(voice.fftSize);
    }
    if (isVoice) slot.node.connect(voice); else slot.node.disconnect(voice);
    slot.voice = isVoice;
  }

  // ۰ تا ۱: الان چقدر داره حرف زده می‌شه
  function voiceLevel() {
    if (!voice) return 0;
    const now = ctx.currentTime;
    const dt = Math.min(0.1, Math.max(0, now - lastAt));
    lastAt = now;
    voice.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    return ducker.step(Math.sqrt(sum / buf.length), dt);
  }

  function setGain(slot, gain, isVoice = false) {
    if (ctx && !slot.attached) attach(slot);
    if (ctx) listen(slot, isVoice);
    if (slot.node) slot.node.gain.value = gain;
    else slot.el.volume = Math.max(0, Math.min(1, gain));
  }

  return { unlock, setGain, voiceLevel };
}
