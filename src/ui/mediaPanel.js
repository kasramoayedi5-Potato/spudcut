// پنل رسانه (سمت چپ): فهرست ویدیوها و فایل‌های صدای وارد شده
import { fmtTime } from './format.js';

export function createMediaPanel({ state, media, onRemove = () => {} }) {
  const list = document.getElementById('mediaList');

  function row(info) {
    const li = document.createElement('li');
    const kind = document.createElement('span');
    kind.className = 'kind';
    kind.textContent = info.kind === 'audio' ? '🎵' : '🎬';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = `${media.getProblem(info.id) ? '⚠ ' : ''}${info.name}`;
    name.title = info.name;
    const length = document.createElement('small');
    length.textContent = fmtTime(info.duration, false);
    const add = document.createElement('button');
    add.textContent = '+';
    add.title = 'اضافه به تایم‌لاین';
    add.onclick = () => state.addClip(info.id);
    const del = document.createElement('button');
    del.textContent = '🗑';
    del.title = 'پاک کردن از برنامه';
    del.onclick = () => {
      if (confirm(`«${info.name}» از برنامه و تایم‌لاین پاک بشه؟ فایل اصلی خودت دست‌نخورده می‌مونه. (این کار برگشت نداره)`)) onRemove(info);
    };
    li.append(kind, name, length, add, del);
    return li;
  }

  function render() {
    const items = Object.values(state.getProject().media);
    if (!items.length) {
      const hint = document.createElement('li');
      hint.className = 'hint';
      hint.textContent = 'هنوز چیزی وارد نشده';
      list.replaceChildren(hint);
      return;
    }
    list.replaceChildren(...items.map(row));
  }

  state.subscribe(render);
  media.onProblemChange(render);
  render();
}
