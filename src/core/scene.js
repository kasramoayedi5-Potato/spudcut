// «صحنه»ی تصویر: فقط چیزی که برای کشیدن ویدیو لازمه (بدون وابستگی به بقیه‌ی پروژه).
// هم پیش‌نمایش و هم اکسپورت از همین استفاده می‌کنن تا یکی بشن.
import { clipEnd, clipLen, isHold, isText, projectLength, speedOf, trackType } from './timeline.js';
import { clamp } from './mathx.js';

export const MAX_CROP = 0.45;

export function normCrop(c) {
  const k = c || {};
  return { l: clamp(k.l || 0, 0, MAX_CROP), t: clamp(k.t || 0, 0, MAX_CROP), r: clamp(k.r || 0, 0, MAX_CROP), b: clamp(k.b || 0, 0, MAX_CROP) };
}

export function buildScene(project) {
  const rank = new Map(project.tracks.map((t, i) => [t.id, i]));
  const video = project.clips
    .filter((c) => !isText(c) && trackType(project, c) === 'video' && project.media[c.mediaId])
    .map((c) => {
      const m = project.media[c.mediaId];
      return {
        id: c.id, mediaId: c.mediaId, start: c.start, len: clipLen(c), end: clipEnd(c),
        in: c.in || 0, speed: speedOf(c), hold: isHold(c), at: c.at || 0,
        rank: rank.get(c.track), fit: c.fit || null,
        scale: !c.tfOff && c.scale > 0 ? c.scale : 1, x: c.tfOff ? 0 : c.x || 0, y: c.tfOff ? 0 : c.y || 0,
        rot: c.tfOff ? 0 : c.rot || 0, sx: c.tfOff ? 1 : c.sx || 1, sy: c.tfOff ? 1 : c.sy || 1,
        flipH: !c.tfOff && !!c.flipH, flipV: !c.tfOff && !!c.flipV, kf: (!c.tfOff && c.kf) || null, ax: c.tfOff ? 0 : c.ax || 0, ay: c.tfOff ? 0 : c.ay || 0, curve: c.tfOff ? 0 : c.curve || 0, bgColor: c.bgColor || null, crop: normCrop(c.crop),
        vIn: c.vIn && c.vIn.type !== 'none' && c.vIn.dur > 0 ? { type: c.vIn.type, dur: c.vIn.dur } : null,
        vOut: c.vOut && c.vOut.type !== 'none' && c.vOut.dur > 0 ? { type: c.vOut.type, dur: c.vOut.dur } : null,
        key: c.key || null,
        mw: m.w > 0 ? m.w : 16, mh: m.h > 0 ? m.h : 9
      };
    })
    .sort((a, b) => a.rank - b.rank || b.start - a.start);
  return { aspect: project.aspect, fit: project.fit || 'blur', total: projectLength(project), video };
}
