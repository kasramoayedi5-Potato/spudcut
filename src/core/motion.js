// حرکت کلیپ: کی‌فریم‌ها و حالت‌های آماده (خالص). زمان کلید روی خود ویدیوی اصلیه تا برش و سرعت خرابش نکنه.
import { clipLen, isHold, speedOf } from './timeline.js';
import { clamp } from './mathx.js';

export const PROPS = ['scale', 'x', 'y', 'rot', 'sx', 'sy', 'a'];
const DEF = { scale: 1, x: 0, y: 0, rot: 0, sx: 1, sy: 1, a: 1 };
const NEAR = 0.05;
let clock = () => 0;
export const setPlayhead = (fn) => { clock = fn; };
export const relNow = (c) => clamp(clock() - c.start, 0, clipLen(c));
const toSrc = (c, rel) => (isHold(c) ? rel : (c.in || 0) + rel * speedOf(c));

export function valuesAtSrc(c, s) {
  const k = c.kf;
  const out = {};
  if (!k?.length) { for (const p of PROPS) out[p] = c[p] ?? DEF[p]; return out; }
  let i = k.findIndex((q) => q.t > s);
  if (i < 0) i = k.length;
  const a = k[Math.max(0, i - 1)];
  const b = k[Math.min(k.length - 1, i)];
  let u = b.t > a.t ? clamp((s - a.t) / (b.t - a.t), 0, 1) : 0;
  u = u * u * (3 - 2 * u);
  for (const p of PROPS) out[p] = a[p] + (b[p] - a[p]) * u;
  // خم مسیر: بین دو کلید، جا روی یه کمان حرکت می‌کنه (روی خود کلیدها صفره)
  const bend = (c.curve || 0) * 2 * u * (1 - u);
  if (bend) { out.x += bend * (b.y - a.y); out.y -= bend * (b.x - a.x); }
  return out;
}

export const atPlayhead = (c) => (c.kf ? { ...c, ...valuesAtSrc(c, toSrc(c, relNow(c))) } : c);

const nearest = (c, s) => (c.kf || []).findIndex((q) => Math.abs(q.t - s) < NEAR * (isHold(c) ? 1 : speedOf(c)));
export const hasKeyNow = (c) => nearest(c, toSrc(c, relNow(c))) >= 0;

function put(c, rel, change) {
  const t = toSrc(c, rel);
  const key = { ...valuesAtSrc(c, t), ...change, t };
  const list = [...(c.kf || [])];
  const i = nearest(c, t);
  if (i >= 0) list[i] = key; else list.push(key);
  c.kf = list.sort((a, b) => a.t - b.t);
}

export function toggleKey(c) {
  const i = nearest(c, toSrc(c, relNow(c)));
  if (i < 0) { put(c, relNow(c), {}); return; }
  const list = c.kf.filter((_, n) => n !== i);
  if (list.length) c.kf = list; else delete c.kf;
}

export const PRESETS = {
  fadeIn: ['محو ورود', 'in', () => ({ a: 0 })],
  fadeOut: ['محو خروج', 'out', () => ({ a: 0 })],
  pause: ['مکث', 'pause'],
  slideRight: ['سُر به راست', 'in', (v) => ({ x: v.x - 1 })],
  slideLeft: ['سُر به چپ', 'in', (v) => ({ x: v.x + 1 })],
  slideUp: ['سُر به بالا', 'in', (v) => ({ y: v.y + 1 })],
  slideDown: ['سُر به پایین', 'in', (v) => ({ y: v.y - 1 })],
  vortexIn: ['گرداب ورود', 'in', (v) => ({ rot: v.rot - 360, scale: v.scale * 0.1 })],
  vortexOut: ['گرداب خروج', 'out', (v) => ({ rot: v.rot + 360, scale: v.scale * 0.1 })],
  zoomIn: ['زوم این', 'in', (v) => ({ scale: v.scale * 0.5 })],
  zoomOut: ['زوم اوت', 'in', (v) => ({ scale: v.scale * 1.5 })]
};

export function applyPreset(c, name) {
  const preset = PRESETS[name];
  if (!preset) return;
  const [, kind, from] = preset;
  const len = clipLen(c);
  const d = Math.min(1, len / 2);
  if (kind === 'pause') {
    const r = relNow(c);
    const v = valuesAtSrc(c, toSrc(c, r));
    put(c, r, v);
    put(c, Math.min(len, r + 1), v);
    return;
  }
  const edge = kind === 'in' ? 0 : len;
  const inner = kind === 'in' ? d : len - d;
  const rest = valuesAtSrc(c, toSrc(c, inner));
  put(c, inner, rest);
  put(c, edge, { ...rest, ...from(rest) });
}
