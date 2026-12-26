// پیش‌نمایش پرده‌ی سبز: روی ویدیو یه بوم هم‌اندازه می‌ذاره که رنگ پرده توش شفاف شده
import { createKeyer } from '../core/keyer.js';

const MAX_SIDE = 640; // پیش‌نمایش سبک بمونه

export function createKeyView() {
  const views = new Map(); // عنصر ویدیو ← { canvas, render }

  function viewOf(el) {
    if (!views.has(el)) {
      const canvas = el.ownerDocument.createElement('canvas');
      canvas.className = 'pv pv-key';
      el.after(canvas);
      views.set(el, { canvas, render: createKeyer(canvas) });
    }
    return views.get(el);
  }

  function hide(el) {
    const v = views.get(el);
    if (v) v.canvas.style.visibility = 'hidden';
  }

  function show(el, key) {
    const vw = el.videoWidth;
    const vh = el.videoHeight;
    if (!key || !vw || !vh || el.readyState < 2) return hide(el);
    const v = viewOf(el);
    if (!v.render) return undefined;
    const k = Math.min(1, MAX_SIDE / Math.max(vw, vh));
    try { v.render(el, Math.round(vw * k), Math.round(vh * k), key); } catch { return hide(el); }
    const s = v.canvas.style;
    for (const p of ['left', 'top', 'width', 'height', 'zIndex', 'clipPath', 'opacity']) s[p] = el.style[p];
    s.visibility = 'visible';
    el.style.opacity = '0'; // خود ویدیو زیر بوم دیده نشه
    return undefined;
  }

  return { show, hide };
}
