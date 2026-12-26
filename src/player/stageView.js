// صحنه‌ی پیش‌نمایش: جای و شکل عنصرهای ویدیو (از هندسه‌ی مشترک layout.js) و پس‌زمینه‌ی تار.
// bg: یه بوم کوچیک که تصویر پایین‌ترین لایه (پر شده تا لبه‌ها) توش کشیده می‌شه و CSS تارش می‌کنه.
import { cssBox, needsBlur } from '../core/layout.js';
import { atPlayhead } from '../core/motion.js';
import { createKeyView } from './keyView.js';

const BG_EVERY = 0.08; // ثانیه؛ تو پخش پس‌زمینه‌ی تار این‌قدر یه‌بار تازه می‌شه

export function createStageView({ stage, bg, now = () => performance.now() / 1000 }) {
  let lastBg = -1;
  const keys = createKeyView();

  function resizeBg() {
    const small = 48;
    const wide = stage.dataset.aspect !== '9:16';
    bg.width = wide ? small : Math.round((small * 9) / 16);
    bg.height = wide ? Math.round((small * 9) / 16) : small;
  }

  function drawBg(el, st, force) {
    const t = now();
    if (!force && t - lastBg < BG_EVERY) return;
    lastBg = t;
    const vw = el.videoWidth;
    const vh = el.videoHeight;
    if (!vw || !vh || el.readyState < 2) return;
    resizeBg();
    const ctx = bg.getContext('2d');
    if (!ctx) return;
    const { crop } = st;
    const cw = vw * (1 - crop.l - crop.r);
    const ch = vh * (1 - crop.t - crop.b);
    const k = Math.max(bg.width / cw, bg.height / ch); // پر کردن (cover)
    const sw = bg.width / k;
    const sh = bg.height / k;
    try {
      ctx.drawImage(el, vw * crop.l + (cw - sw) / 2, vh * crop.t + (ch - sh) / 2, sw, sh, 0, 0, bg.width, bg.height);
    } catch { /* هنوز فریمی نیست */ }
  }

  // layers: از پایین به بالا؛ elOf: شناسه‌ی کلیپ ← عنصر ویدیو؛ all: همه‌ی عنصرهای ویدیو
  function apply({ layers, elOf, all, playing }) {
    const shown = new Set();
    layers.forEach((st, i) => {
      const el = elOf(st.clip.id);
      if (!el) return;
      shown.add(el);
      const box = cssBox(st);
      const s = el.style;
      s.visibility = 'visible';
      s.zIndex = String(i + 1);
      s.left = box.left; s.top = box.top; s.width = box.width; s.height = box.height;
      s.clipPath = box.clipPath;
      s.transformOrigin = box.transformOrigin;
      s.transform = box.transform;
      s.opacity = box.opacity;
      el.dataset.box = JSON.stringify(box);
      keys.show(el, st.key);
    });
    for (const el of all) if (!shown.has(el)) { el.style.visibility = 'hidden'; delete el.dataset.box; keys.hide(el); }

    const base = layers[0];
    if (stage.style) stage.style.backgroundColor = base?.bgColor || '';
    const baseEl = base && elOf(base.clip.id);
    const blur = !!(base && baseEl && needsBlur(base));
    bg.style.opacity = blur ? String(base.alpha) : '0';
    if (blur) drawBg(baseEl, base, !playing);
  }

  // کشیدن روی صحنه: جابه‌جایی تصویر کلیپ انتخاب‌شده
  function enableDrag({ target, getClip, begin, move, end }) {
    let drag = null;
    target.addEventListener('pointerdown', (e) => {
      const clip = getClip();
      if (!clip) return;
      drag = { x: e.clientX, y: e.clientY, x0: atPlayhead(clip).x || 0, y0: atPlayhead(clip).y || 0, id: clip.id, active: false };
      try { target.setPointerCapture(e.pointerId); } catch { /* بدون ضبط اشاره‌گر هم کار می‌کنه */ }
    });
    target.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.active && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
      if (!drag.active) { drag.active = true; begin(); }
      const r = target.getBoundingClientRect();
      move(drag.id, { x: drag.x0 + (e.clientX - drag.x) / r.width, y: drag.y0 + (e.clientY - drag.y) / r.height });
    });
    const up = () => { if (drag && drag.active) end(); drag = null; };
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }

  resizeBg();
  return { apply, enableDrag, resizeBg };
}
