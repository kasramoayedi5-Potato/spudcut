// بخش «حرکت و پس‌زمینه» تو پنل ویژگی‌ها
import { PRESETS, atPlayhead, hasKeyNow, setPlayhead } from '../core/motion.js';

const SLIDERS = [['rot', 'چرخش', -180, 180, 1, '°'], ['sx', 'کشیدگی عرض', 10, 300, 100, '٪'], ['sy', 'کشیدگی ارتفاع', 10, 300, 100, '٪'], ['ax', 'لنگر افقی', -50, 50, 100, '٪'], ['ay', 'لنگر عمودی', -50, 50, 100, '٪'], ['curve', 'خم مسیر', -100, 100, 100, '٪']];

export function createMotionBox({ host, state, player, selected, begin, finish }) {
  setPlayhead(() => player.getTime());
  const doc = host.ownerDocument;
  const box = doc.createElement('details');
  box.id = 'insMotion';
  box.innerHTML = `<summary>حرکت، چرخش و پس‌زمینه</summary>
    <label><input type="checkbox" data-k="on"> Transform روشن</label>
    ${SLIDERS.map(([k, name, min, max]) => `<label>${name} <b data-v="${k}"></b></label><input type="range" data-k="${k}" min="${min}" max="${max}" step="1">`).join('')}
    <label><input type="checkbox" data-k="flipH"> برعکس افقی</label>
    <label><input type="checkbox" data-k="flipV"> برعکس عمودی</label>
    <button type="button" data-k="key"></button>
    <button type="button" data-k="clear">پاک کردن همه‌ی کلیدها</button>
    <label id="insPresetLabel">حالت آماده</label>
    <select data-k="preset"><option value="">انتخاب کن…</option>${Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select>
    <label><input type="checkbox" data-k="bgOn"> پس‌زمینه‌ی رنگی</label>
    <input type="color" data-k="bg" value="#000000">`;
  host.appendChild(box);
  // همون دکمه‌ی کلید، کنار اسلایدرهای اندازه و جا
  const quick = doc.createElement('button');
  quick.type = 'button';
  host.querySelector?.('#insTfReset')?.before(quick);
  const el = (k) => box.querySelector(`[data-k="${k}"]`);
  const set = (patch) => { const c = selected(); if (c) state.setClipProps(c.id, patch); };
  const once = (patch) => { begin(); set(patch); finish(); };

  for (const [k, , , , mul] of SLIDERS) {
    el(k).addEventListener('input', () => { begin(); set({ [k]: Number(el(k).value) / mul }); });
    el(k).addEventListener('change', finish);
  }
  el('on').addEventListener('change', () => once({ tfOff: !el('on').checked }));
  for (const k of ['flipH', 'flipV']) el(k).addEventListener('change', () => once({ [k]: el(k).checked }));
  el('key').onclick = () => once({ toggleKey: true });
  quick.onclick = el('key').onclick;
  el('clear').onclick = () => once({ clearKeys: true });
  el('preset').addEventListener('change', () => { once({ preset: el('preset').value }); el('preset').value = ''; });
  el('bgOn').addEventListener('change', () => once({ bgColor: el('bgOn').checked ? el('bg').value : null }));
  el('bg').addEventListener('change', () => once({ bgColor: el('bg').value }));

  function refresh() {
    const c = selected();
    if (!c || host.hidden) return;
    const v = atPlayhead(c);
    el('on').checked = !c.tfOff;
    for (const [k, , , , mul, unit] of SLIDERS) {
      const n = Math.round((v[k] ?? (k === 'sx' || k === 'sy' ? 1 : 0)) * mul);
      el(k).value = String(n);
      box.querySelector(`[data-v="${k}"]`).textContent = `${n}${unit}`;
    }
    el('flipH').checked = !!c.flipH;
    el('flipV').checked = !!c.flipV;
    el('key').textContent = c.kf && hasKeyNow(c) ? '◆ برداشتن کلید اینجا' : '◇ گذاشتن کلید اینجا';
    quick.textContent = el('key').textContent;
    el('clear').hidden = !c.kf;
    el('bgOn').checked = !!c.bgColor;
    if (c.bgColor) el('bg').value = c.bgColor;
  }
  return { refresh };
}
