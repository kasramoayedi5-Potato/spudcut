// نوار پایین: فضای اشغال‌شده، وضعیت ذخیره، دکمه‌ی اجازه‌ی دسترسی
import { fmtBytes } from './format.js';

const SAVE_TEXT = { saved: 'ذخیره شد ✓', pending: 'در حال ذخیره...', error: '⚠ ذخیره نشد' };

export function createStatusBar({ media, onGrant }) {
  const text = document.getElementById('spaceText');
  const fill = document.getElementById('spaceFill');
  const grant = document.getElementById('btnPermit');
  const saveEl = document.getElementById('saveState');

  async function updateSpace() {
    const { usage = 0, quota = 0 } = await media.spaceInfo();
    text.textContent = `فضای اشغال‌شده‌ی برنامه: ${fmtBytes(usage)} از ${fmtBytes(quota)}`;
    fill.style.width = `${quota ? Math.min(100, (usage / quota) * 100) : 0}%`;
  }

  function setSave(status) {
    saveEl.textContent = SAVE_TEXT[status] || '';
    if (status === 'saved') updateSpace();
  }

  grant.onclick = onGrant;
  media.onProblemChange(() => { grant.hidden = !media.hasPermissionProblem(); });
  return { updateSpace, setSave };
}
