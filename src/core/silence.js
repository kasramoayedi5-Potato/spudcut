// حذف سکوت: از روی شکل موج، تیکه‌هایی که باید «بمونن» رو پیدا می‌کنه (به زمان فایل منبع)
import { PEAK_RATE } from '../export/assetJobs.js';
import { MIN_LEN } from './project.js';

export const SILENCE_DEFAULT = { level: 30, gap: 0.7 }; // level: ۰ تا ۱۰۰ ، gap: کوتاه‌ترین مکثی که حذف می‌شه (ثانیه)
const PAD = 0.15; // این‌قدر دو طرف هر حرف نگه داشته می‌شه تا اول و آخر کلمه نپره

export const silenceLimit = (level) => 0.004 + (level / 100) ** 2 * 0.15;

// چند درصد از این بازه سکوته (۰ تا ۱)
export function quietShare(peaks, from, to, level = SILENCE_DEFAULT.level) {
  const limit = silenceLimit(level);
  const a = Math.max(0, Math.floor(from * PEAK_RATE));
  const b = Math.min(peaks.length, Math.ceil(to * PEAK_RATE));
  if (b <= a) return 0;
  let quiet = 0;
  for (let i = a; i < b; i++) if ((peaks[i] / 255) ** 2 < limit) quiet++;
  return quiet / (b - a);
}

// peaks: ۰ تا ۲۵۵ (جذرِ دامنه). جواب: [[از، تا], ...]
export function speechRanges(peaks, { from, to, level, gap, speed = 1 }) {
  const limit = silenceLimit(level);
  const loud = [];
  const last = Math.min(peaks.length, Math.ceil(to * PEAK_RATE));
  for (let i = Math.floor(from * PEAK_RATE); i < last; i++) {
    if ((peaks[i] / 255) ** 2 < limit) continue;
    const a = Math.max(from, i / PEAK_RATE - PAD * speed);
    const b = Math.min(to, (i + 1) / PEAK_RATE + PAD * speed);
    const prev = loud[loud.length - 1];
    // مکث کوتاه‌تر از gap (روی تایم‌لاین) حذف نمی‌شه
    if (prev && a - prev[1] < Math.max(0, gap - 2 * PAD) * speed) prev[1] = b; else loud.push([a, b]);
  }
  if (!loud.length) return [];
  // سکوت کوتاه اول و آخر هم دست نمی‌خوره
  if (loud[0][0] - from < gap * speed) loud[0][0] = from;
  if (to - loud[loud.length - 1][1] < gap * speed) loud[loud.length - 1][1] = to;
  return loud.filter(([a, b]) => (b - a) / speed >= MIN_LEN);
}

export const removedSeconds = (ranges, from, to, speed = 1) => (to - from - ranges.reduce((s, [a, b]) => s + b - a, 0)) / speed;
