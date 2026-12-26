// زیرنویس خودکار: از تیکه‌های گفتارِ مدل، زیرنویس‌های کوتاه و بدون هم‌پوشانی روی تایم‌لاین می‌سازه
import { clipEnd, speedOf } from './timeline.js';
import { quietShare } from './silence.js';

export const CUE = { maxChars: 42, maxDur: 5, minDur: 0.5, readRate: 14 }; // readRate: حرف تو ثانیه، برای حدس زدن طول وقتی مدل پایان نمی‌ده

// chunks: [{ text, start, end }] (زمان منبع، ثانیه؛ end ممکنه null باشه). جواب: [{ text, start, end }]
export function buildCues(chunks, opts = {}) {
  const { maxChars, maxDur, minDur, readRate } = { ...CUE, ...opts };
  const items = chunks
    .map((c) => ({ ...c, text: String(c.text || '').replace(/\s+/g, ' ').trim() }))
    .filter((c) => c.text && Number.isFinite(c.start))
    .sort((a, b) => a.start - b.start);
  const out = [];
  items.forEach((c, i) => {
    const next = items[i + 1];
    let end = Number.isFinite(c.end) && c.end > c.start ? c.end : c.start + Math.max(minDur, c.text.length / readRate);
    if (next && end > next.start && next.start > c.start) end = next.start;
    const words = c.text.split(' ');
    const pieces = Math.max(Math.ceil(c.text.length / maxChars), Math.ceil((end - c.start) / maxDur), 1);
    const target = c.text.length / pieces;
    const groups = [];
    let line = [];
    for (const w of words) {
      line.push(w);
      if (line.join(' ').length >= target && groups.length < pieces - 1) { groups.push(line); line = []; }
    }
    if (line.length) groups.push(line);
    const total = groups.reduce((s, g) => s + g.join(' ').length, 0);
    let at = c.start;
    for (const g of groups) {
      const text = g.join(' ');
      const to = at + ((end - c.start) * text.length) / total;
      out.push({ text, start: at, end: to });
      at = to;
    }
  });
  // هم‌پوشانی نباشه
  let prevEnd = -Infinity;
  return out.filter((c) => {
    c.start = Math.max(c.start, prevEnd);
    if (c.end - c.start < 0.1) return false;
    prevEnd = c.end;
    return true;
  });
}

// مدل رو سکوت گاهی چیزای الکی می‌گه: جمله‌ی روی سکوت و تکرارِ پشت‌سرهم رو حذف می‌کنه
export function dropJunk(cues, peaks, { quiet = 0.85, repeats = 2 } = {}) {
  let last = '';
  let run = 0;
  return cues.filter((c) => {
    run = c.text === last ? run + 1 : 0;
    last = c.text;
    if (run >= repeats) return false;
    return !(peaks && quietShare(peaks, c.start, c.end) > quiet);
  });
}

// زمان منبع ← زمان تایم‌لاین (سرعت و برش کلیپ حساب می‌شه). جواب: [{ text, start, dur }]
export function mapToTimeline(cues, clip) {
  const speed = speedOf(clip);
  const lo = clip.start;
  const hi = clipEnd(clip);
  return cues
    .map((c) => ({ text: c.text, start: lo + (c.start - clip.in) / speed, end: lo + (c.end - clip.in) / speed }))
    .map((c) => ({ ...c, start: Math.max(lo, c.start), end: Math.min(hi, c.end) }))
    .filter((c) => c.end - c.start >= 0.2)
    .map((c) => ({ text: c.text, start: c.start, dur: c.end - c.start }));
}
