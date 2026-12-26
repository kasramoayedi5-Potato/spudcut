// بار اول: انتخاب زبان، قبل از هر چیز دیگه. انتخاب می‌مونه و با دکمه‌ی زبان بالا عوض می‌شه.
const KEY = 'spudcut-lang'; // همون کلید i18n.js

export function askLanguage() {
  try { if (localStorage.getItem(KEY)) return Promise.resolve(); } catch { return Promise.resolve(); }
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'dlg-back lang-gate';
    root.innerHTML = '<div class="card dlg"><button class="primary" data-lang="fa">فارسی</button><button class="primary" data-lang="en">English</button></div>';
    root.onclick = (e) => {
      const lang = e.target.dataset.lang;
      if (!lang) return;
      try { localStorage.setItem(KEY, lang); } catch { root.remove(); resolve(); return; }
      if (lang === 'en') location.reload(); // ترجمه موقع بالا اومدن صفحه اعمال می‌شه
      else { root.remove(); resolve(); }
    };
    document.body.appendChild(root);
  });
}
