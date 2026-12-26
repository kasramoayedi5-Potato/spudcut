// کشیدن متن روی تصویر اکسپورت (بوم): سه گروه بالا/وسط/پایین، هر گروه متن‌های هم‌زمان رو زیر هم می‌چینه.
import { TEXT, BOX_PAD, isRtl, styleOf, posOf, sizeOf } from '../core/textStyle.js';

import { loadTextFonts } from './textFonts.js';
export { loadTextFonts };

const BASELINE = 0.28; // خط پایه‌ی متن چند em بالاتر از ته خط قرار می‌گیره (مثل مرورگر)

// شکستن متن به خط‌هایی که تو عرض جا بشن
export function wrapText(ctx, text, maxWidth) {
  const lines = [];
  for (const paragraph of String(text).split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

// اندازه و خط‌های یه متن
function measure(ctx, item, W, H) {
  const st = styleOf(item);
  const size = Math.round(H * TEXT.size * st.size * sizeOf(item));
  ctx.font = `${st.weight} ${size}px ${st.font}`;
  const lines = wrapText(ctx, item.text, W * TEXT.width);
  const lineH = size * TEXT.line;
  const padV = st.box ? BOX_PAD.v * size : 0;
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width));
  return { item, st, size, lines, lineH, padV, width, height: lines.length * lineH + 2 * padV, gap: size * 0.2 };
}

function drawOne(ctx, m, top, W) {
  const { st, size, lines, lineH, padV, item } = m;
  ctx.font = `${st.weight} ${size}px ${st.font}`;
  ctx.direction = isRtl(item.text) ? 'rtl' : 'ltr';
  if (st.box) {
    const padH = BOX_PAD.h * size;
    ctx.fillStyle = st.box;
    roundRectPath(ctx, W / 2 - m.width / 2 - padH, top, m.width + 2 * padH, m.height, BOX_PAD.radius * size);
    ctx.fill();
  }
  ctx.lineWidth = size * st.stroke;
  ctx.strokeStyle = '#000';
  ctx.fillStyle = st.color;
  lines.forEach((line, i) => {
    const y = top + padV + (i + 1) * lineH - BASELINE * size;
    if (st.stroke) ctx.strokeText(line, W / 2, y);
    ctx.fillText(line, W / 2, y);
  });
}

// items: آرایه‌ی { text, style, pos, size } به ترتیب ترک‌ها (بالاترین ترک اول)
export function drawTexts(ctx, items, W, H) {
  if (!items.length) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const edge = H * TEXT.bottom;
  const group = (pos) => items.filter((i) => posOf(i) === pos).map((i) => measure(ctx, i, W, H));

  const bottom = group('bottom');
  let cursor = H - edge;
  for (const m of [...bottom].reverse()) { cursor -= m.height; drawOne(ctx, m, cursor, W); cursor -= m.gap; }

  const top = group('top');
  cursor = edge;
  for (const m of top) { drawOne(ctx, m, cursor, W); cursor += m.height + m.gap; }

  const center = group('center');
  if (center.length) {
    const total = center.reduce((s, m) => s + m.height, 0) + center.slice(1).reduce((s, m) => s + m.gap, 0);
    cursor = (H - total) / 2;
    for (const m of center) { drawOne(ctx, m, cursor, W); cursor += m.height + m.gap; }
  }
  ctx.restore();
}
