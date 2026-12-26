// کارهای پس‌زمینه‌ی رسانه (بدون وابستگی به Worker، قابل تست): اطلاعات، شکل موج، تصاویر ریز
import { isOldIos } from '../compat/oldIos.js';

export const PEAK_RATE = 50;        // هر ثانیه ۵۰ نقطه برای شکل موج
export const THUMB_W = 96;
export const THUMB_H = 54;

async function withInput(lib, file, action) {
  const input = new lib.Input({ source: new lib.BlobSource(file), formats: lib.ALL_FORMATS });
  try { return await action(input); } finally { input.dispose(); }
}

// آیا صدا داره؟ فریم‌ریتش چنده؟
export const computeInfo = (lib, file) => withInput(lib, file, async (input) => {
  const video = await input.getPrimaryVideoTrack();
  const audio = await input.getPrimaryAudioTrack();
  // آیا خود مرورگر می‌تونه بازشون کنه؟ (اگه نه، مبدل داخلی وارد می‌شه)
  const videoOk = !video || typeof VideoDecoder === 'undefined' || (await video.canDecode());
  const audioOk = !audio || (await audio.canDecode());
  return { hasAudio: !!audio, hasVideo: !!video, videoOk, readable: videoOk && audioOk && !!(video || audio) };
});

// شکل موج: بیشترین دامنه‌ی هر ۲۰ هزارم ثانیه، به شکل ۰ تا ۲۵۵ (با جذر، تا صدای آروم هم دیده بشه)
export const computePeaks = (lib, file, duration) => withInput(lib, file, async (input) => {
  const track = await input.getPrimaryAudioTrack();
  if (!track) return new Uint8Array(0);
  const count = Math.ceil(duration * PEAK_RATE) + 2;
  const peak = new Float32Array(count);
  const sink = new lib.AudioSampleSink(track);
  for await (const sample of sink.samples()) {
    const n = sample.numberOfFrames;
    const rate = sample.sampleRate;
    const base = sample.timestamp;
    const plane = new Float32Array(n);
    for (let c = 0; c < Math.min(sample.numberOfChannels, 2); c++) {
      sample.copyTo(plane, { planeIndex: c, format: 'f32-planar' });
      for (let i = 0; i < n; i++) {
        const idx = Math.floor((base + i / rate) * PEAK_RATE);
        const v = plane[i] < 0 ? -plane[i] : plane[i];
        if (idx >= 0 && idx < count && v > peak[idx]) peak[idx] = v;
      }
    }
    sample.close();
  }
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) out[i] = Math.round(Math.sqrt(Math.min(1, peak[i])) * 255);
  return out;
});

// تصاویر ریز: هر interval ثانیه یه عکس کوچیک JPEG. نتیجه دسته‌دسته با onItems(items, done) می‌رسه
export const computeThumbs = (lib, file, duration, interval, onItems) => withInput(lib, file, async (input) => {
  const track = await input.getPrimaryVideoTrack();
  if (!track) { onItems([], true); return; }
  const times = [];
  for (let t = interval / 2; t < duration; t += interval) times.push(t);
  if (!times.length) times.push(0);
  const canvas = new OffscreenCanvas(THUMB_W, THUMB_H);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'medium';
  const sink = new lib.VideoSampleSink(track);
  let batch = [];
  let i = 0;
  for await (const sample of sink.samplesAtTimestamps(times)) {
    const t = times[i++];
    if (!sample) continue;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, THUMB_W, THUMB_H);
    sample.drawWithFit(ctx, { fit: 'cover' });
    sample.close();
    batch.push({ t, blob: await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.6 }) });
    if (batch.length >= 8) { onItems(batch, false); batch = []; }
  }
  onItems(batch, true);
});

// فاصله‌ی تصاویر ریز: کوتاه‌ها ریزتر، بلندها کمتر (حداکثر حدود ۷۰۰ عکس)
// رو iOS قدیمی عکس‌ها خیلی کمترن تا رم پر نشه
export const thumbInterval = (duration, lowRam = isOldIos()) => (lowRam
  ? Math.min(15, Math.max(1, duration / 60))
  : Math.min(5, Math.max(0.5, duration / 150)));
