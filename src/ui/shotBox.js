// بخش اختیاری «عکس از کادر» تو پنجره‌ی فرمان متنی
import { takeSnapshot } from '../core/snapshot.js';

export function createShotBox(host, { state, player, say }) {
  host.innerHTML = `<button data-a="take">📸 عکس از کادر (دلبخواه)</button>
    <div hidden>
      <img alt="عکس کادر" style="display:block;max-width:100%;max-height:160px;margin:6px 0;border-radius:8px">
      <button data-a="copy">کپی عکس</button> <button data-a="save">ذخیره‌ی عکس</button> <button data-a="drop">بی‌خیال عکس</button>
    </div>`;
  const panel = host.querySelector('div');
  const img = host.querySelector('img');
  let shot = null;

  const clear = () => {
    if (shot) URL.revokeObjectURL(img.src);
    shot = null;
    img.removeAttribute('src');
    panel.hidden = true;
  };

  const actions = {
    async take() {
      try {
        const next = await takeSnapshot({ state, player });
        clear();
        shot = next;
        img.src = URL.createObjectURL(shot.blob);
        panel.hidden = false;
        say('عکس حاضره. اول متن رو کپی و تو چت بچسبون، بعد «کپی عکس» رو بزن و همون‌جا بچسبون.');
      } catch (err) { say(`❌ ${err.message}`); }
    },
    async copy() {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': shot.blob })]);
        say('✅ عکس کپی شد. تو همون چت بچسبونش.');
      } catch { say('این مرورگر نمی‌ذاره عکس کپی بشه. «ذخیره‌ی عکس» رو بزن و فایلش رو به چت بده.'); }
    },
    save() {
      Object.assign(document.createElement('a'), { href: img.src, download: 'spudcut-frame.png' }).click();
    },
    drop: clear
  };
  host.onclick = (e) => actions[e.target.dataset.a]?.();

  return { clear, time: () => (shot ? shot.time : null) };
}
