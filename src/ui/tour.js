import { tourDir } from './tourDir.js';
// آموزش قدم‌به‌قدم با ویدیوی نمایشی (پوشه‌ی tour). بار اول خودش باز می‌شه و همیشه می‌شه ردش کرد.
const STEPS = [
  { file: 'overview', target: '#btnImport', title: 'کل کار تو یه نگاه', text: 'وارد کردن ← برش ← متن ← اکسپورت.' },
  { target: '.workspace .side', title: 'رسانه', text: 'فایل‌هایی که وارد کردی اینجان.' },
  { target: '.preview', title: 'صفحه‌ی پخش', text: 'نتیجه‌ی کارت رو اینجا می‌بینی.' },
  { target: '#timeline', title: 'تایم‌لاین', text: 'برش و چیدن کلیپ‌ها اینجاست.' },
  { target: '#props', title: 'ویژگی‌ها', text: 'تنظیمات کلیپِ انتخاب‌شده. هر بخش دکمه‌ی ❔ خودش رو داره که آموزش مفصلش رو نشون می‌ده.' },
  { file: 'record', target: '#btnRec', title: 'ضبط صدا', text: 'روی ویدیو حرف بزن. دوباره بزنی ضبط تموم می‌شه. بدون میکروفون کار نمی‌کنه.' },
  { file: 'ai', target: '#btnAi', title: 'فرمان متنی', text: 'بنویس چی می‌خوای، متن رو ببر تو یه چت، جوابش رو برگردون. عکس کادر هم دلبخواهه.' },
  { file: 'export', target: '#btnHelp', title: 'تمومه', text: 'آخر کار «اکسپورت» رو بزن. این آموزش همیشه از همین دکمه دوباره باز می‌شه.' }
];
const KEY = 'spudcut.tour';

export function createTour() {
  const root = document.createElement('div');
  root.className = 'tour';
  root.hidden = true;
  root.innerHTML = `<div class="tour-ring"></div><div class="card tour-card">
    <h3></h3><video muted loop autoplay controls playsinline></video><p></p>
    <div class="dlg-actions"><button data-a="skip">رد کردن</button><button data-a="prev">قبلی</button><button data-a="next" class="primary"></button></div></div>`;
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);
  let at = 0;

  function show() {
    const s = STEPS[at];
    q('h3').textContent = `${s.title} (${at + 1}/${STEPS.length})`;
    q('p').textContent = s.text;
    q('video').hidden = !s.file;
    if (s.file) q('video').src = `${tourDir()}${s.file}.mp4`;
    q('[data-a=prev]').disabled = at === 0;
    q('[data-a=next]').textContent = at === STEPS.length - 1 ? 'تمام' : 'بعدی';
    const r = document.querySelector(s.target)?.getBoundingClientRect();
    const ring = q('.tour-ring');
    ring.hidden = !r || !r.width;
    if (!ring.hidden) Object.assign(ring.style, { left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px` });
    // کارت طرف مقابلِ چیزی که داره نشون می‌ده می‌شینه
    q('.tour-card').classList.toggle('left', !!r && r.left + r.width / 2 > window.innerWidth / 2);
  }
  const close = () => {
    root.hidden = true;
    q('video').removeAttribute('src');
    try { localStorage.setItem(KEY, '1'); } catch { /* مهم نیست */ }
  };
  const open = () => { at = 0; root.hidden = false; show(); };

  root.addEventListener('click', (e) => {
    const a = e.target.dataset.a;
    if (a === 'skip' || (a === 'next' && at === STEPS.length - 1)) close();
    else if (a) { at += a === 'next' ? 1 : -1; show(); }
  });
  document.getElementById('btnHelp').onclick = open;
  return { firstRun: () => { let seen = null; try { seen = localStorage.getItem(KEY); } catch { /* */ } if (!seen) open(); } };
}
