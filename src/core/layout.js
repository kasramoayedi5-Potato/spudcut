// هندسه‌ی کشیدن ویدیو (خالص، بدون صفحه): جای هر لایه، ترنزیشن، لایه‌های دیده‌شده تو هر لحظه.
// پیش‌نمایش (CSS) و اکسپورت (بوم) هر دو از همین حساب می‌گیرن.
import { clamp } from './mathx.js';
import { valuesAtSrc } from './motion.js';

const EPS = 1e-9;
export const FIT_MODES = ['blur', 'cover', 'contain'];
export const TRANSITIONS = { none: 'بدون', fade: 'محو', wipe: 'پرده', slide: 'سُر خوردن' };
export const MAX_LAYERS = 2; // بیشتر از دو لایه‌ی تصویر هم‌زمان نشون داده نمی‌شه (گوشی ضعیف)

export const frameUnits = (aspect) => (aspect === '9:16' ? { W: 9, H: 16 } : { W: 16, H: 9 });
export const fitOf = (scene, c) => (FIT_MODES.includes(c.fit) ? c.fit : scene.fit);

// کوچک‌شده یا جابه‌جاشده = «رویی» (زیرش دیده می‌شه). زوم بیشتر از ۱۰۰٪ بدون جابه‌جایی رویی حساب نمی‌شه.
export const isOverlay = (c) => c.scale < 0.999 || Math.abs(c.x) > 1e-3 || Math.abs(c.y) > 1e-3;

const ease = (u) => u * u * (3 - 2 * u);

// حالت ترنزیشن ورود/خروج تو زمان t
export function transitionAt(c, t) {
  const out = { alpha: 1, reveal: 1, dx: 0 };
  const apply = (tr, u, dir) => {
    if (!tr || u >= 1) return;
    if (tr.type === 'fade') out.alpha *= u;
    else if (tr.type === 'wipe') out.reveal = Math.min(out.reveal, ease(u));
    else if (tr.type === 'slide') out.dx += dir * (1 - ease(u));
  };
  const uIn = c.vIn ? clamp((t - c.start) / Math.min(c.vIn.dur, c.len), 0, 1) : 1;
  const uOut = c.vOut ? clamp((c.end - t) / Math.min(c.vOut.dur, c.len), 0, 1) : 1;
  apply(c.vIn, uIn, 1);
  apply(c.vOut, uOut, -1);
  return out;
}

// جای تکه‌ی برش‌خورده‌ی تصویر تو کادر (نسبت به عرض و ارتفاع کادر، ۰ تا ۱)
export function layerRect(scene, c) {
  const { W, H } = frameUnits(scene.aspect);
  const { l, t, r, b } = c.crop;
  const sw = c.mw * (1 - l - r);
  const sh = c.mh * (1 - t - b);
  const f = fitOf(scene, c) === 'cover' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh);
  const dw = sw * f * c.scale;
  const dh = sh * f * c.scale;
  return { x: (W / 2 + c.x * W - dw / 2) / W, y: (H / 2 + c.y * H - dh / 2) / H, w: dw / W, h: dh / H };
}

// نقطه‌ی لنگر (ax, ay: نسبت به خود تصویر، ۰ = وسط): موقع بزرگ‌نمایی و چرخش همون نقطه ثابت می‌مونه
function anchorShift(scene, c, scale, sx, sy, rot, rect) {
  const ax = c.ax || 0;
  const ay = c.ay || 0;
  if (!ax && !ay) return;
  const { W, H } = frameUnits(scene.aspect);
  const w = rect.w * W;
  const h = rect.h * H;
  const q = (rot * Math.PI) / 180;
  const vx = -ax * w;
  const vy = -ay * h;
  rect.x += (ax * (w / (scale * sx) - w) + vx * Math.cos(q) - vy * Math.sin(q) - vx) / W;
  rect.y += (ay * (h / (scale * sy) - h) + vx * Math.sin(q) + vy * Math.cos(q) - vy) / H;
}

export function layerState(scene, c, t) {
  const tr = transitionAt(c, t);
  const m = c.kf ? valuesAtSrc(c, c.hold ? t - c.start : c.in + (t - c.start) * c.speed) : c;
  const moved = c.kf ? { ...c, scale: m.scale, x: m.x, y: m.y } : c;
  const rect = layerRect(scene, moved);
  const sx = m.sx ?? 1;
  const sy = m.sy ?? 1;
  const rot = m.rot || 0;
  rect.x += (rect.w * (1 - sx)) / 2;
  rect.y += (rect.h * (1 - sy)) / 2;
  rect.w *= sx;
  rect.h *= sy;
  anchorShift(scene, c, moved.scale, sx, sy, rot, rect);
  rect.x += tr.dx;
  const overlay = isOverlay(moved) || Math.abs(rot % 360) > 0.01 || sx < 0.999 || sy < 0.999;
  return { rot, flipH: !!c.flipH, flipV: !!c.flipV, bgColor: c.bgColor || null, clip: c, alpha: tr.alpha * (c.kf ? m.a : 1), reveal: tr.reveal, dx: tr.dx, rect, crop: c.crop, fit: fitOf(scene, c), overlay, key: c.key || null };
}

// تصویری که کامل و بی‌شفافیت جا رو می‌گیره (چیزی از زیرش دیده نمی‌شه)
export const isOpaque = (st) => !st.overlay && !st.key && st.alpha > 0.999 && st.reveal > 0.999 && Math.abs(st.dx) < EPS;

export const coversFrame = (rect) => rect.x <= 1e-6 && rect.y <= 1e-6 && rect.x + rect.w >= 1 - 1e-6 && rect.y + rect.h >= 1 - 1e-6;

// لایه‌ی پایینی که کادر رو پر نمی‌کنه و حالتش «تار»ه: پس‌زمینه‌ی تار می‌خواد
export const needsBlur = (st) => !st.bgColor && !st.overlay && !st.key && st.fit === 'blur' && !coversFrame(st.rect);

// لایه‌های دیده‌شده تو زمان t، از پایین به بالا (بیشترین MAX_LAYERS تا). scene.video از ترک بالا به پایینه.
export function layersAt(scene, t) {
  const out = [];
  for (const c of scene.video) {
    if (!(c.start <= t + EPS && t < c.end - EPS)) continue;
    const st = layerState(scene, c, t);
    out.push(st);
    if (isOpaque(st) || out.length >= MAX_LAYERS) break;
  }
  return out.reverse();
}

// زمان روی فایل منبع برای کلیپ صحنه
export const sceneSrcTime = (c, t) => (c.hold ? c.at : c.in + (t - c.start) * c.speed);

const pct = (v) => `${+(v * 100).toFixed(4)}%`;

// جای عنصر ویدیو تو پیش‌نمایش: عنصر کل تصویرِ برش‌نخورده‌ست (fill) و clip-path بخش دیده‌شده رو می‌ده
export function cssBox(st) {
  const { rect, crop } = st;
  const kx = 1 - crop.l - crop.r;
  const ky = 1 - crop.t - crop.b;
  const fw = rect.w / kx;
  const fh = rect.h / ky;
  const insetR = crop.r + (1 - st.reveal) * kx;
  return {
    left: pct(rect.x - crop.l * fw), top: pct(rect.y - crop.t * fh), width: pct(fw), height: pct(fh),
    clipPath: `inset(${pct(crop.t)} ${pct(insetR)} ${pct(crop.b)} ${pct(crop.l)})`,
    transformOrigin: `${pct(crop.l + kx / 2)} ${pct(crop.t + ky / 2)}`,
    transform: st.rot || st.flipH || st.flipV ? `rotate(${+(st.rot || 0).toFixed(3)}deg) scale(${st.flipH ? -1 : 1}, ${st.flipV ? -1 : 1})` : '',
    opacity: String(+st.alpha.toFixed(4))
  };
}
