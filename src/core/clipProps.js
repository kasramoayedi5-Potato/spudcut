// تغییر ویژگی‌های یه کلیپ (با محدودیت‌های درست). آندو رو صدا زننده مدیریت می‌کنه.
import { clamp } from './mathx.js';
import { applyPreset, hasKeyNow as hasKey, toggleKey, relNow } from './motion.js';
import { cleanKey } from './keyer.js';
import { MAX_CROP } from './scene.js';
import { STYLES, POSITIONS } from './textStyle.js';
import { clipLen, isHold, isText, usesDur } from './timeline.js';

export const SPEED_MIN = 0.25;
export const SPEED_MAX = 4;
export const SCALE_MIN = 0.1;
export const SCALE_MAX = 4;
const KINDS = ['none', 'fade', 'wipe', 'slide'];

function cleanTransition(v, len) {
  if (!v || !KINDS.includes(v.type) || v.type === 'none') return undefined;
  return { type: v.type, dur: clamp(Number(v.dur) || 0.5, 0.1, Math.max(0.1, Math.min(3, len))) };
}

// nextStart: شروع کلیپ بعدیِ همون ترک (برای این‌که با تغییر سرعت روش نره)
export function applyProps(c, patch, { nextStart = Infinity } = {}) {
  if (isText(c)) {
    if (patch.text !== undefined) c.text = String(patch.text);
    if (patch.style !== undefined && STYLES[patch.style]) c.style = patch.style;
    if (patch.pos !== undefined && POSITIONS[patch.pos]) c.pos = patch.pos;
    if (patch.size !== undefined) c.size = clamp(Number(patch.size), 0.5, 2);
    return;
  }
  if (!isHold(c)) {
    if (patch.vol !== undefined) c.vol = clamp(Number(patch.vol), 0, 2);
    if (patch.mute !== undefined) c.mute = !!patch.mute;
    if (patch.keepPitch !== undefined) { if (patch.keepPitch) c.keepPitch = true; else delete c.keepPitch; }
    if (patch.speed !== undefined) setSpeed(c, Number(patch.speed), nextStart);
    // فید تغییرداده‌شده با فید دیگه از طول کلیپ بیشتر نمی‌شه (فید دیگه دست‌نخورده می‌مونه)
    const len = clipLen(c);
    if (patch.fadeIn !== undefined) c.fadeIn = clamp(Number(patch.fadeIn), 0, Math.max(0, len - (c.fadeOut || 0)));
    if (patch.fadeOut !== undefined) c.fadeOut = clamp(Number(patch.fadeOut), 0, Math.max(0, len - (c.fadeIn || 0)));
    fitFades(c);
  }
  const moved = ['scale', 'x', 'y', 'rot', 'sx', 'sy'].filter((k) => patch[k] !== undefined);
  if (c.kf && moved.length) { keyed(c, patch, moved); patch = Object.fromEntries(Object.entries(patch).filter(([k]) => !moved.includes(k))); }
  if (patch.rot !== undefined) c.rot = clamp(Number(patch.rot), -360, 360);
  for (const k of ['sx', 'sy']) if (patch[k] !== undefined) c[k] = clamp(Number(patch[k]), 0.1, 3);
  for (const [k, max] of [['ax', 0.5], ['ay', 0.5], ['curve', 1]]) {
    if (patch[k] === undefined) continue;
    const v = clamp(Number(patch[k]) || 0, -max, max);
    if (v) c[k] = v; else delete c[k];
  }
  for (const k of ['flipH', 'flipV', 'tfOff']) if (patch[k] !== undefined) { if (patch[k]) c[k] = true; else delete c[k]; }
  if (patch.bgColor !== undefined) { if (/^#[0-9a-f]{6}$/i.test(patch.bgColor || '')) c.bgColor = patch.bgColor; else delete c.bgColor; }
  if (patch.clearKeys) delete c.kf;
  if (patch.toggleKey) toggleKey(c);
  if (patch.preset) applyPreset(c, patch.preset);
  if (patch.scale !== undefined) c.scale = clamp(Number(patch.scale), SCALE_MIN, SCALE_MAX);
  if (patch.x !== undefined) c.x = clamp(Number(patch.x), -1, 1);
  if (patch.y !== undefined) c.y = clamp(Number(patch.y), -1, 1);
  if (patch.fit !== undefined) { if (['blur', 'cover', 'contain'].includes(patch.fit)) c.fit = patch.fit; else delete c.fit; }
  if (patch.crop !== undefined) {
    const next = { l: 0, t: 0, r: 0, b: 0, ...(c.crop || {}), ...patch.crop };
    for (const k of ['l', 't', 'r', 'b']) next[k] = clamp(Number(next[k]) || 0, 0, MAX_CROP);
    c.crop = next;
  }
  if (patch.duck !== undefined && !isHold(c)) {
    const d = clamp(Number(patch.duck) || 0, 0, 0.9);
    if (d) c.duck = d; else delete c.duck;
  }
  if (patch.key !== undefined) {
    const k = patch.key && cleanKey({ ...(c.key || {}), ...patch.key });
    if (k) c.key = k; else delete c.key;
  }
  for (const key of ['vIn', 'vOut']) {
    if (patch[key] === undefined) continue;
    const v = cleanTransition(patch[key], clipLen(c));
    if (v) c[key] = v; else delete c[key];
  }
}

// وقتی کلیپ کلید داره، تغییر اندازه و جا روی کلیدِ سرِ پخش ثبت می‌شه
function keyed(c, patch, moved) {
  if (!hasKey(c)) toggleKey(c);
  const s = (isHold(c) ? relNow(c) : (c.in || 0) + relNow(c) * (c.speed || 1));
  const i = c.kf.reduce((best, q, n) => (Math.abs(q.t - s) < Math.abs(c.kf[best].t - s) ? n : best), 0);
  c.kf = c.kf.map((q, n) => (n === i ? { ...q, ...Object.fromEntries(moved.map((k) => [k, Number(patch[k])])) } : q));
}

export function fitFades(c) {
  if (usesDur(c)) return;
  const len = clipLen(c);
  c.fadeIn = clamp(c.fadeIn || 0, 0, len);
  c.fadeOut = clamp(c.fadeOut || 0, 0, len - c.fadeIn);
}

// سرعت: طول کلیپ روی تایم‌لاین عوض می‌شه؛ اگه به کلیپ بعدی می‌خورد سرعت کمی بیشتر می‌شه
function setSpeed(c, wanted, nextStart) {
  if (!(wanted > 0)) return;
  const src = c.out - c.in;
  let s = clamp(wanted, SPEED_MIN, SPEED_MAX);
  if (c.start + src / s > nextStart + 1e-9) s = Math.min(SPEED_MAX, src / (nextStart - c.start));
  if (c.start + src / s > nextStart + 1e-9) return;
  if (Math.abs(s - 1) < 1e-9) delete c.speed; else c.speed = s;
}
