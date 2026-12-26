// متن روی پیش‌نمایش: همون جا، اندازه و استایل اکسپورت (نسبت به ارتفاع کادر). سه گروه: بالا، وسط، پایین.
import { TEXT, STYLES, BOX_PAD, styleOf, posOf, sizeOf } from '../core/textStyle.js';

export function createTextOverlay(layer, stage) {
  let key = '';
  const groups = {};
  for (const pos of ['top', 'center', 'bottom']) {
    const g = document.createElement('div');
    g.className = `tg tg-${pos}`;
    layer.appendChild(g);
    groups[pos] = g;
  }

  function resize() {
    layer.style.fontSize = `${Math.round(stage.clientHeight * TEXT.size)}px`;
  }

  // items: [{ text, style, pos, size }] به ترتیب ترک‌ها (بالاترین ترک اول)
  function render(items) {
    const next = items.map((i) => [i.text, i.style, i.pos, i.size].join('\u0001')).join('\u0000');
    if (next === key) return;
    key = next;
    resize();
    for (const pos of Object.keys(groups)) {
      groups[pos].replaceChildren(...items.filter((i) => posOf(i) === pos).map((item) => {
        const st = styleOf(item);
        const div = document.createElement('div');
        div.className = `txt${st.box ? ' boxed' : ''}`;
        div.textContent = item.text;
        div.style.fontSize = `${st.size * sizeOf(item)}em`;
        div.style.fontFamily = st.font;
        div.style.fontWeight = String(st.weight);
        div.style.color = st.color;
        div.style.webkitTextStroke = st.stroke ? `${st.stroke}em #000` : '0';
        if (st.box) {
          div.style.background = st.box;
          div.style.padding = `${BOX_PAD.v}em ${BOX_PAD.h}em`;
          div.style.borderRadius = `${BOX_PAD.radius}em`;
        }
        return div;
      }));
    }
  }

  window.addEventListener('resize', resize);
  return { render, resize, STYLES };
}
