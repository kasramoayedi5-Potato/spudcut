// محو شدن دو کلیپ پشت‌سرهم روی یه ترک: کلیپ دوم می‌ره روی آخر قبلی (xfade = طول هم‌پوشانی)
import { clipEnd, clipLen, clipsOnTrack, isText } from './timeline.js';

export const XFADE = 0.5;
const NEAR = 0.05;

// کلیپ قبلی که c دقیقاً بهش چسبیده (یا روش محو شده)
export function prevOf(p, c) {
  const at = c.start + (c.xfade || 0);
  return clipsOnTrack(p, c.track).find((o) => o.id !== c.id && o.start < c.start && Math.abs(clipEnd(o) - at) < NEAR) || null;
}

export const canCrossfade = (p, c) => !isText(c) && (!!c.xfade || !!prevOf(p, c));

// فید و ترنزیشن محو رو برمی‌داره (زمان‌بندی رو صدا زننده عوض می‌کنه)
function clearFade(p, c) {
  const prev = prevOf(p, c);
  if (prev) prev.fadeOut = 0;
  c.fadeIn = 0;
  delete c.vIn;
  delete c.xfade;
}

// وقتی c جابه‌جا یا حذف می‌شه: محو خودش و کلیپ بعدیش بی‌معنی می‌شه
export function breakAround(p, c) {
  for (const o of clipsOnTrack(p, c.track)) if (o.xfade && o.id !== c.id && prevOf(p, o)?.id === c.id) clearFade(p, o);
  if (c.xfade) clearFade(p, c);
}

// روشن/خاموش. کلیپ و همه‌ی بعدی‌های همون ترک با هم جابه‌جا می‌شن. false = نشد
export function toggleCrossfade(p, c) {
  const prev = prevOf(p, c);
  const later = clipsOnTrack(p, c.track).filter((o) => o.start >= c.start);
  if (c.xfade) {
    const d = c.xfade;
    clearFade(p, c);
    for (const o of later) o.start += d;
    return true;
  }
  if (!prev) return false;
  const d = Math.min(XFADE, clipLen(c) / 2, clipLen(prev) / 2);
  const shift = c.start - (clipEnd(prev) - d);
  for (const o of later) o.start -= shift;
  c.xfade = d;
  c.vIn = { type: 'fade', dur: d };
  delete prev.vOut;
  c.fadeIn = d;
  prev.fadeOut = d;
  c.fadeOut = Math.min(c.fadeOut || 0, clipLen(c) - d);
  prev.fadeIn = Math.min(prev.fadeIn || 0, clipLen(prev) - d);
  return true;
}
