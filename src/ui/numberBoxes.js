// کنار هر اسلایدر یه خونه‌ی عدد: کاربر می‌تونه به‌جای کشیدن، عدد رو تایپ کنه (فارسی یا انگلیسی)
const FACTOR = { insSpeed: 100, insTrInDur: 10, insTrOutDur: 10 }; // مقدار اسلایدر = عدد × ضریب
const UNIT = { insSpeed: '×', insFi: 'ث', insFo: 'ث', insTrInDur: 'ث', insTrOutDur: 'ث', insSilGap: 'ث' };

const toLatin = (s) => s.replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776).replace(/[٫/،,]/g, '.').replace('−', '-');

export function createNumberBoxes(root) {
  const pairs = [];
  for (const range of root.querySelectorAll('input[type=range]')) {
    const factor = FACTOR[range.id] || 1;
    const label = root.querySelector(`label[for="${range.id}"]`) || range.previousElementSibling.previousElementSibling;
    const old = root.querySelector(`#${range.id}Val`);
    if (old) old.style.display = 'none';
    const wrap = document.createElement('span');
    wrap.className = 'num';
    const box = document.createElement('input');
    box.type = 'text';
    box.inputMode = 'decimal';
    box.dataset.for = range.id;
    wrap.append(box, UNIT[range.id] || '٪');
    label.append(wrap);
    const show = () => {
      if (document.activeElement !== box) box.value = String(+(Number(range.value) / factor).toFixed(2));
      box.disabled = range.disabled;
    };
    box.addEventListener('change', () => {
      const n = Number(toLatin(box.value.trim()));
      if (box.value.trim() !== '' && Number.isFinite(n)) {
        range.value = String(n * factor); // خود مرورگر تو محدوده‌ی مجاز نگهش می‌داره
        range.dispatchEvent(new Event('input'));
        range.dispatchEvent(new Event('change'));
      }
      box.blur();
      show();
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') box.blur(); });
    box.addEventListener('focus', () => box.select());
    range.addEventListener('input', show);
    pairs.push(show);
  }
  // مقدار اسلایدرها از کد هم عوض می‌شه، پس بعد از هر رویداد دوباره خونده می‌شن
  const sync = () => requestAnimationFrame(() => pairs.forEach((show) => show()));
  for (const type of ['pointerup', 'click', 'keyup', 'toggle']) document.addEventListener(type, sync, true);
  setInterval(() => pairs.forEach((show) => show()), 300);
}
