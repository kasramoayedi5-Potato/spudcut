// پنجره‌ی اجازه: بعد از باز کردن دوباره‌ی برنامه، مرورگر برای خوندن فایل‌ها اجازه می‌خواد
export function createPermissionGate({ state, media, onGranted = () => {} }) {
  const root = document.createElement('div');
  root.className = 'dlg-back gate';
  root.hidden = true;
  document.body.appendChild(root);
  let waiting = [];

  const missing = () => Object.values(state.getProject().media).filter((m) => media.getProblem(m.id) === 'permission');

  function close() {
    root.hidden = true;
    waiting.forEach((done) => done());
    waiting = [];
  }

  function button(text, cls, run) {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = cls;
    b.onclick = async () => {
      try { await run(); } catch { /* کاربر پنجره رو بست */ }
      if (missing().length) render(true); else { close(); onGranted(); }
    };
    return b;
  }

  function render(tried = false) {
    const card = document.createElement('div');
    card.className = 'card dlg';
    card.innerHTML = '<h3>🔓 اجازه‌ی باز کردن فایل‌ها</h3><p>مرورگر بعد از بستن برنامه اجازه رو پس می‌گیره. دکمه‌ی «اجازه می‌دم» رو بزن و تو پنجره‌ی مرورگر «اجازه / Allow» رو انتخاب کن (اگه داشت: Allow on every visit).</p>';
    card.append(button('اجازه می‌دم', 'primary', () => media.grantAll()));
    if (tried) {
      const hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = 'هنوز مونده؛ دونه‌دونه بزن. اگه پنجره نیومد، «دوباره انتخاب فایل» رو بزن و همون فایل رو بده.';
      card.append(hint);
      for (const m of missing()) {
        const row = document.createElement('div');
        row.className = 'gate-row';
        const name = document.createElement('span');
        name.textContent = m.name;
        row.append(name, button('اجازه', '', () => media.grantOne(m.id)), button('دوباره انتخاب فایل', '', () => media.repick(m.id)));
        card.append(row);
      }
    }
    const later = document.createElement('button');
    later.textContent = 'بعداً';
    later.onclick = close;
    card.append(later);
    root.replaceChildren(card);
  }

  return {
    open() {
      if (!missing().length) return Promise.resolve();
      if (root.hidden) { render(); root.hidden = false; }
      return new Promise((done) => waiting.push(done));
    }
  };
}
