// هشدار «جهت ویدیو با جهت پروژه نمی‌خونه» با سه راه. اگه کاربر انتخاب نکنه، همون پیش‌فرض (تار) می‌مونه.
import { trackType, isText } from '../core/timeline.js';

const HTML = `
<div class="card dlg">
  <h3>جهت ویدیو با پروژه نمی‌خونه</h3>
  <p class="hint" id="fdText"></p>
  <div class="fit-opts">
    <button data-fit="blur" class="primary">تمام تصویر، با پس‌زمینه‌ی تار (پیشنهادی)</button>
    <button data-fit="cover">پر کردن صفحه (یه قسمتی از تصویر بریده می‌شه)</button>
    <button data-fit="contain">تمام تصویر با نوار سیاه</button>
  </div>
  <p class="hint">این انتخاب برای کل پروژه یادآوری می‌شه و بعداً روی هر کلیپ جدا هم می‌تونی عوضش کنی.</p>
  <div class="dlg-actions"><button id="fdLater">بعداً (فعلاً حالت تار)</button></div>
</div>`;

const landscape = (m) => m.w > m.h * 1.05;
const portrait = (m) => m.h > m.w * 1.05;

// کلیپ ویدیویی که جهتش با کادر پروژه فرق داره
export function findMismatch(project) {
  const wantWide = project.aspect !== '9:16';
  return project.clips.find((c) => {
    if (isText(c) || trackType(project, c) !== 'video') return false;
    const m = project.media[c.mediaId];
    return m && m.w > 0 && (wantWide ? portrait(m) : landscape(m));
  }) || null;
}

export function createFitDialog({ state }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  let dismissed = false; // تو همین نشست یه بار پرسیده شد

  function check() {
    const p = state.getProject();
    if (p.fitChosen || dismissed || !root.hidden) return;
    const clip = findMismatch(p);
    if (!clip) return;
    const wide = p.aspect !== '9:16';
    root.querySelector('#fdText').textContent = wide
      ? `پروژه افقیه (۱۶:۹) ولی «${p.media[clip.mediaId].name}» عمودیه. چطوری تو کادر بشینه؟`
      : `پروژه عمودیه (۹:۱۶) ولی «${p.media[clip.mediaId].name}» افقیه. چطوری تو کادر بشینه؟`;
    root.hidden = false;
  }

  root.querySelectorAll('[data-fit]').forEach((b) => {
    b.onclick = () => { root.hidden = true; state.setFit(b.dataset.fit, true); };
  });
  root.querySelector('#fdLater').onclick = () => { dismissed = true; root.hidden = true; };

  state.subscribe(check);
  return { check, reset() { dismissed = false; root.hidden = true; } };
}
