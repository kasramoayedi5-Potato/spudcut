// اندازه‌ی دلخواه صفحه‌ی پخش: دسته‌ی بالای تایم‌لاین و دکمه‌ی «تصویر بزرگ». انتخاب کاربر یادش می‌مونه.
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* مهم نیست */ } };

export function createLayoutResize() {
  const app = document.getElementById('app');
  const bar = document.getElementById('splitter');
  const timeline = document.getElementById('timeline');
  const big = document.getElementById('btnBig');

  const apply = (px) => {
    if (px) app.style.setProperty('--tl-h', `${px}px`); else app.style.removeProperty('--tl-h');
  };
  apply(Number(load('spudcut.tl')) || 0);

  let drag = null;
  bar.addEventListener('pointerdown', (e) => {
    drag = { y: e.clientY, h: timeline.offsetHeight };
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const px = Math.round(Math.max(110, Math.min(window.innerHeight * 0.7, drag.h + drag.y - e.clientY)));
    apply(px);
    save('spudcut.tl', px);
  });
  const up = () => { drag = null; };
  bar.addEventListener('pointerup', up);
  bar.addEventListener('pointercancel', up);
  bar.addEventListener('dblclick', () => { apply(0); save('spudcut.tl', null); });

  const setBig = (on) => {
    app.classList.toggle('big', on);
    big.textContent = on ? '↩ حالت عادی' : '🔍 تصویر بزرگ';
  };
  big.onclick = () => setBig(!app.classList.contains('big'));
}
