// ذخیره‌ی خودکار پروژه (فقط متن کوچیک، نه ویدیو). بعد از هر تغییر و هر ۱۰ ثانیه
import { dbGet, dbSet } from './db.js';

const KEY = 'current';

export const loadProject = () => dbGet('project', KEY);

export function startAutosave(state, onStatus) {
  let timer = 0;
  let dirty = false;

  async function save() {
    try {
      await dbSet('project', KEY, state.getProject());
      dirty = false;
      onStatus('saved');
    } catch {
      onStatus('error');
    }
  }

  state.subscribe(() => {
    dirty = true;
    onStatus('pending');
    clearTimeout(timer);
    timer = setTimeout(save, 800);
  });
  setInterval(() => { if (dirty) save(); }, 10000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) save(); });
}
