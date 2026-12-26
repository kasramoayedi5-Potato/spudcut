// منطق خالص تایم‌لاین (بدون صفحه): طول، کلیپ‌های فعال، قطعه‌های ویدیو، صدا (حجم و فید)، جای خالی و چسبیدن
import { MIN_LEN } from './project.js';

const EPS = 1e-9;

export const isText = (c) => c.text !== undefined;
export const isHold = (c) => c.hold === true;          // فریم ثابت (فریز)
export const usesDur = (c) => isText(c) || isHold(c);  // کلیپی که طولش مستقیم تو dur نگه‌داری می‌شه
export const speedOf = (c) => (usesDur(c) || !(c.speed > 0) ? 1 : c.speed);
export const clipLen = (c) => (usesDur(c) ? c.dur : (c.out - c.in) / speedOf(c));
// زمان روی خود فایل منبع برای زمان t تایم‌لاین
export const srcTime = (c, t) => (isHold(c) ? c.at : c.in + (t - c.start) * speedOf(c));
export const clipEnd = (c) => c.start + clipLen(c);
export const projectLength = (p) => p.clips.reduce((m, c) => Math.max(m, clipEnd(c)), 0);
export const trackById = (p, id) => p.tracks.find((t) => t.id === id) || null;
export const trackType = (p, clip) => (trackById(p, clip.track) || {}).type;
export const clipsOnTrack = (p, trackId) => p.clips.filter((c) => c.track === trackId).sort((a, b) => a.start - b.start);

// ترکی که کلیپ‌های تازه می‌رن اونجا: ویدیو = پایین‌ترین، صدا = بالاترین، متن = بالاترین
export function mainTrack(p, type) {
  const same = p.tracks.filter((t) => t.type === type);
  return type === 'video' ? same[same.length - 1] : same[0];
}

export const isActive = (c, t) => c.start <= t + EPS && t < clipEnd(c) - EPS;
export const activeAt = (p, t) => p.clips.filter((c) => isActive(c, t));

// صدای کلیپ‌هایی که باید تو میکس باشن (ویدیوی بی‌صدا شده و رسانه‌ی بی‌صدا نه)
export function audibleClips(p) {
  return p.clips.filter((c) => {
    if (usesDur(c) || c.mute) return false;
    const info = p.media[c.mediaId];
    return info && info.hasAudio !== false;
  });
}

// ضریب صدای کلیپ تو زمان t: میزان صدا × فید این/اوت
export function gainAt(c, t) {
  if (usesDur(c) || c.mute) return 0;
  let g = c.vol === undefined ? 1 : c.vol;
  const fadeIn = c.fadeIn || 0;
  const fadeOut = c.fadeOut || 0;
  const into = t - c.start;
  const left = clipEnd(c) - t;
  if (fadeIn > 0 && into < fadeIn) g *= Math.max(0, into / fadeIn);
  if (fadeOut > 0 && left < fadeOut) g *= Math.max(0, left / fadeOut);
  return g;
}

// نزدیک‌ترین جای ممکن برای شروع یه کلیپ به طول len تو یه ترک، بدون هم‌پوشانی با others.
export function resolveStart(others, len, desired) {
  const sorted = [...others].sort((a, b) => a.start - b.start);
  const gaps = [];
  let cursor = 0;
  for (const o of sorted) {
    if (o.start - cursor >= len - EPS) gaps.push([cursor, o.start]);
    cursor = Math.max(cursor, clipEnd(o));
  }
  gaps.push([cursor, Infinity]);
  let best = null;
  for (const [g0, g1] of gaps) {
    const s = Math.min(Math.max(desired, g0), g1 - len);
    const d = Math.abs(s - desired);
    if (!best || d < best.d - EPS) best = { s, d };
  }
  return best.s;
}

// تا کجا می‌شه لبه‌های یه کلیپ رو کشید (بدون رفتن رو کلیپ همسایه یا بیرون از ویدیوی اصلی)
export function trimLimits(p, clip) {
  const others = clipsOnTrack(p, clip.track).filter((c) => c.id !== clip.id);
  const before = others.filter((c) => c.start < clip.start);
  const after = others.filter((c) => c.start > clip.start);
  const prevEnd = before.length ? Math.max(...before.map(clipEnd)) - (clip.xfade || 0) : 0;
  const nextStart = after.length ? Math.min(...after.map((c) => c.start + (c.xfade || 0))) : Infinity;
  if (usesDur(clip)) return { minStart: prevEnd, maxEnd: nextStart };
  const speed = speedOf(clip);
  const duration = (p.media[clip.mediaId] || {}).duration || clip.out;
  return {
    minStart: Math.max(prevEnd, clip.start - clip.in / speed),
    maxEnd: Math.min(nextStart, clip.start + (duration - clip.in) / speed)
  };
}

// نقطه‌های «چسبنده»: صفر، سر پخش و لبه‌ی همه‌ی کلیپ‌ها (به‌جز ignoreId)
export function snapPoints(p, ignoreId, playhead) {
  const pts = [0];
  if (playhead !== undefined) pts.push(playhead);
  for (const c of p.clips) if (c.id !== ignoreId) pts.push(c.start, clipEnd(c));
  return pts;
}

export function snapTime(points, t, threshold) {
  let best = t;
  let bestD = threshold;
  for (const pt of points) {
    const d = Math.abs(pt - t);
    if (d <= bestD) { best = pt; bestD = d; }
  }
  return best;
}

// جابه‌جایی: هم شروع و هم پایان کلیپ می‌تونن بچسبن؛ نزدیک‌ترین انتخاب می‌شه
export function snapMove(points, start, len, threshold) {
  const a = snapTime(points, start, threshold);
  const b = snapTime(points, start + len, threshold);
  const da = Math.abs(a - start);
  const db = Math.abs(b - (start + len));
  if (da === 0 && db === 0) return start;
  if (a !== start && (b === start + len || da <= db)) return a;
  if (b !== start + len) return b - len;
  return start;
}

export { MIN_LEN };
