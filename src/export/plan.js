// حساب‌های اکسپورت (اندازه، بیتریت، حجم، فریم‌ها). وابسته به مرورگر نیست.

export const RESOLUTIONS = [720, 1080];
export const FPS_LIST = [24, 30, 60];
export const QUALITIES = { low: 0.35, mid: 1, high: 1.5 };
export const AUDIO_BITRATE = 128000;

// بیتریت پایه‌ی کیفیت متوسط (مگابیت بر ثانیه): [۳۰ فریم و کمتر، ۶۰ فریم]
const BASE_MBPS = { 720: [4, 6], 1080: [8, 12] };

// اندازه‌ی خروجی: ضلع کوتاه = رزولوشن. ۱۶:۹ افقی، ۹:۱۶ عمودی
export function outputSize(aspect, res) {
  const long = Math.round((res * 16) / 9);
  return aspect === '9:16' ? { w: res, h: long } : { w: long, h: res };
}

// بیتریت متوسط تصویرِ ویدیوهای اصلی (از حجم و مدت). list: [{ size, duration, w, h }]. صفر یعنی معلوم نیست
export function sourceInfo(list) {
  const videos = list.filter((m) => m.size > 0 && m.duration > 0 && m.w > 0 && !m.still);
  if (!videos.length) return { bitrate: 0, side: 0 };
  const bits = videos.reduce((n, m) => n + m.size * 8, 0);
  const secs = videos.reduce((n, m) => n + m.duration, 0);
  return { bitrate: Math.max(0, bits / secs - AUDIO_BITRATE), side: Math.max(...videos.map((m) => Math.min(m.w, m.h))) };
}

const MIN_BITRATE = 250000;

// same = «هم‌حجم فایل اصلی»؛ کیفیت «کم» هم هیچ‌وقت از اون بیشتر نمی‌شه
export function videoBitrate(res, fps, quality, source = null) {
  const [normal, high] = BASE_MBPS[res];
  const base = (fps > 30 ? high : normal) * 1e6;
  let same = 0;
  if (source && source.bitrate > 0) {
    // خروجی کوچیک‌تر از اصلی = بیت کمتر
    same = source.bitrate * Math.min(1, res / source.side) ** 1.5;
    same = Math.min(base * QUALITIES.high, Math.max(MIN_BITRATE, same));
  }
  if (quality === 'same') return Math.round(same || base);
  const q = Math.round(base * QUALITIES[quality]);
  return quality === 'low' && same ? Math.round(Math.min(q, same * 0.7)) : q;
}

// حجم تقریبی فایل نهایی (بایت) = (بیتریت تصویر + صدا) × مدت ÷ ۸
export function estimateBytes(seconds, res, fps, quality, source = null) {
  return Math.round(((videoBitrate(res, fps, quality, source) + AUDIO_BITRATE) * seconds) / 8);
}

// فقط فریم‌ریت‌های کمتر یا مساوی فریم‌ریت ویدیوی اصلی (با کمی تلورانس برای ۲۹.۹۷)
export function allowedFps(sourceFps) {
  const ok = FPS_LIST.filter((f) => f <= sourceFps + 0.5);
  return ok.length ? ok : [FPS_LIST[0]];
}

// پیش‌فرض: بالاترین فریم‌ریت مجاز تا ۳۰
export const defaultFps = (allowed) => [...allowed].filter((f) => f <= 30).pop() || allowed[0];

// شماره‌ی فریم‌های خروجی که تو بازه‌ی [start, end) ثانیه‌ی تایم‌لاین می‌افتن.
// مرز کلیپ‌ها یکیه، پس هیچ فریمی دو بار یا هیچ‌بار حساب نمی‌شه.
export function frameRange(start, end, fps) {
  const eps = 1e-9;
  return { first: Math.max(0, Math.ceil(start * fps - eps)), end: Math.max(0, Math.ceil(end * fps - eps)) };
}

export const totalFrames = (seconds, fps) => frameRange(0, seconds, fps).end;
