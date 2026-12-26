// فریز فریم: یه کلیپ ثابت از یه لحظه‌ی ویدیو. (آندو و emit رو state مدیریت می‌کنه)
import { MIN_LEN } from './project.js';
import * as T from './timeline.js';

export function freezeAt({ project, clip: c, t, dur, uid, splitOne, onTrack }) {
  const pos = t - c.start;
  const len = T.clipLen(c);
  let at = T.srcTime(c, t);
  at = Math.min(Math.max(at, c.in), Math.max(c.in, c.out - 0.001));
  let when = t;
  // دم لبه‌ها برش نمی‌خوره: فریم اول جلوی کلیپ، فریم آخر بعد از کلیپ می‌شینه
  if (pos < MIN_LEN) when = c.start;
  else if (len - pos < MIN_LEN) when = T.clipEnd(c);
  else splitOne(c, t);
  for (const o of onTrack(c.track)) if (o.start >= when - 1e-9) o.start += dur;
  const freeze = {
    id: uid(), track: c.track, mediaId: c.mediaId, start: when, dur, hold: true, at,
    ...(c.fit ? { fit: c.fit } : {}), ...(c.scale ? { scale: c.scale, x: c.x, y: c.y } : {}), ...(c.crop ? { crop: { ...c.crop } } : {}), ...(c.key ? { key: { ...c.key } } : {})
  };
  project.clips.push(freeze);
  return freeze;
}
