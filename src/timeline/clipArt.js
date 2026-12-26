// نقاشی روی کلیپ: تصاویر ریز (ویدیو)، شکل موج (صدا) و خط فید. فقط بخش دیده‌شده کشیده می‌شه.
import { PEAK_RATE } from '../export/assetJobs.js';

// نزدیک‌ترین تصویر ریز به زمان t (items بر اساس t مرتبه)
export function nearestThumb(items, t) {
  let lo = 0;
  let hi = items.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid].t < t) lo = mid + 1; else hi = mid;
  }
  if (lo > 0 && Math.abs(items[lo - 1].t - t) <= Math.abs(items[lo].t - t)) lo--;
  return items[lo];
}

// بیشترین مقدار شکل موج بین دو زمان (ثانیه، روی خود رسانه)
export function peakBetween(peaks, t0, t1) {
  const a = Math.max(0, Math.floor(t0 * PEAK_RATE));
  const b = Math.min(peaks.length - 1, Math.max(a, Math.ceil(t1 * PEAK_RATE)));
  let m = 0;
  for (let i = a; i <= b; i++) if (peaks[i] > m) m = peaks[i];
  return m / 255;
}

// from و to: بازه‌ی پیکسلی (نسبت به شروع کلیپ) که باید کشیده بشه
export function drawClipArt(canvas, { clip, info, entry, zoom, h, from, to, audioTrack }) {
  const w = Math.max(1, Math.ceil(to - from));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${from}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const speed = clip.speed > 0 ? clip.speed : 1;
  if (!audioTrack && entry.thumbs && entry.thumbs.items.length) {
    const tile = (h * 16) / 9;
    for (let x = Math.floor(from / tile) * tile; x < to; x += tile) {
      const t = clip.hold ? clip.at : Math.min(clip.out, Math.max(clip.in, clip.in + ((x + tile / 2) / zoom) * speed));
      const thumb = nearestThumb(entry.thumbs.items, t);
      ctx.drawImage(thumb.bitmap, x - from, 0, tile + 1, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, w, h);
  }

  if (entry.peaks && entry.peaks.length && info && info.hasAudio !== false && !clip.mute && !clip.hold) {
    const strip = audioTrack ? h * 0.9 : h * 0.34;
    ctx.fillStyle = audioTrack ? 'rgba(215,215,255,0.85)' : 'rgba(255,255,255,0.6)';
    for (let i = 0; i < w; i++) {
      const t0 = clip.in + ((from + i) / zoom) * speed;
      const amp = Math.max(0.03, peakBetween(entry.peaks, t0, t0 + speed / zoom));
      const bar = Math.max(1, amp * strip);
      if (audioTrack) ctx.fillRect(i, (h - bar) / 2, 1, bar);
      else ctx.fillRect(i, h - bar, 1, bar);
    }
  }

  // خط فید: از پایین (بی‌صدا) تا بالا (کامل)
  if (clip.hold) return;
  const len = (clip.out - clip.in) / speed;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.5;
  if (clip.fadeIn > 0) {
    ctx.beginPath();
    ctx.moveTo(-from, h);
    ctx.lineTo(Math.min(clip.fadeIn, len) * zoom - from, 3);
    ctx.stroke();
  }
  if (clip.fadeOut > 0) {
    const end = len * zoom;
    ctx.beginPath();
    ctx.moveTo(end - Math.min(clip.fadeOut, len) * zoom - from, 3);
    ctx.lineTo(end - from, h);
    ctx.stroke();
  }
}
