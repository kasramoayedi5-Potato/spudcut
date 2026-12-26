// انتخاب تم: منوی بالای صفحه؛ انتخاب روی همین دستگاه می‌مونه
const THEMES = { green: '🌿 سبز', raven: '🟠 نارنجی پرکلاغی', berry: '🍓 توت‌فرنگی', firoozeh: '💠 فیروزه‌ای' };
const KEY = 'spudcut-theme';

export function createThemePicker(select) {
  select.innerHTML = Object.entries(THEMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  const apply = (name) => {
    const theme = THEMES[name] ? name : 'green';
    document.documentElement.dataset.theme = theme;
    select.value = theme;
    const icon = select.parentElement.querySelector('#themeIcon');
    icon.textContent = THEMES[theme].split(' ')[0]; // دکمه فقط شکلک رو نشون می‌ده
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#02141a');
  };
  let saved = 'green';
  try { saved = localStorage.getItem(KEY) || saved; } catch { /* حافظه بسته‌ست */ }
  apply(saved);
  select.onchange = () => {
    apply(select.value);
    try { localStorage.setItem(KEY, select.value); } catch { /* فقط ذخیره نمی‌شه */ }
  };
}
