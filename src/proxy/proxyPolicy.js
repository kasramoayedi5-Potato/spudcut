// تصمیم‌های پروکسی (خالص): کی لازمه، چه اندازه‌ای
// پروکسی = نسخه‌ی سبک ویدیو فقط برای پیش‌نمایش روان. اکسپورت همیشه از فایل اصلی ساخته می‌شه.
import { isOldIos } from '../compat/oldIos.js';
import { currentPlan } from '../core/autoPlan.js';

export const PROXY_SHORT = 480;                  // ضلع کوتاه پروکسی
export const PROXY_BITRATE = 1500000;
export const PROXY_AUDIO_BITRATE = 96000;
export const PROXY_KEYFRAME = 0.5;               // کلید فریم هر نیم ثانیه: پرش و کشیدن سر پخش روون‌تر می‌شه
export const MODES = { auto: 'خودکار (فقط وقتی لازمه)', always: 'همیشه', never: 'هیچ‌وقت' };

export function readDevice(nav = typeof navigator === 'undefined' ? {} : navigator) {
  return { memory: nav.deviceMemory || 8, cores: nav.hardwareConcurrency || 8, oldIos: isOldIos(nav), get slow() { return !!currentPlan()?.weak; } };
}
export const isWeakDevice = (d) => !!d.oldIos || !!d.slow || d.memory <= 4 || d.cores <= 4;

// اندازه‌ی پروکسی (عددهای زوج، ضلع کوتاه ۴۸۰). اگه ویدیو از قبل کوچیکه null
export function proxyDims(w, h) {
  const short = Math.min(w, h);
  if (!(short > PROXY_SHORT * 1.1)) return null;
  const k = PROXY_SHORT / short;
  const even = (v) => Math.max(2, Math.round((v * k) / 2) * 2);
  return { width: even(w), height: even(h) };
}

export function needsProxy(info, mode = 'auto', device = readDevice()) {
  if (!info || info.kind === 'audio' || !(info.w > 0) || !(info.h > 0)) return false;
  if (!proxyDims(info.w, info.h) || mode === 'never') return false;
  if (mode === 'always') return true;
  const bitrate = info.duration > 0 && info.size > 0 ? (info.size * 8) / info.duration : 0;
  const heavy = Math.max(info.w, info.h) >= 2500 || bitrate > 30e6;
  return heavy || (isWeakDevice(device) && info.w * info.h > 1280 * 720 * 1.1);
}
