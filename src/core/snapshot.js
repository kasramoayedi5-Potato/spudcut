// عکس از کادر پیش‌نمایش (همون لحظه): لایه‌ها و متن‌ها با همون هندسه‌ی اکسپورت روی یه بوم کشیده می‌شن
import { buildScene } from './scene.js';
import { layersAt, needsBlur } from './layout.js';
import { activeAt, isText } from './timeline.js';
import { createKeyer } from './keyer.js';
import { drawTexts, loadTextFonts } from '../export/textRender.js';
import { blurBackground, drawLayer } from '../export/videoLoop.js';

const LONG_SIDE = 1280;

// عنصر ویدیو رو به شکلی که drawLayer می‌فهمه درمیاره
const asSample = (el) => ({
  displayWidth: el.videoWidth,
  displayHeight: el.videoHeight,
  draw: (ctx, ...args) => ctx.drawImage(el, ...args)
});

export async function takeSnapshot({ state, player }) {
  const p = state.getProject();
  const t = player.getTime();
  const scene = buildScene(p);
  const wide = scene.aspect !== '9:16';
  const W = wide ? LONG_SIDE : Math.round((LONG_SIDE * 9) / 16);
  const H = wide ? Math.round((LONG_SIDE * 9) / 16) : LONG_SIDE;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  const layers = layersAt(scene, t);
  const bufs = layers.length && {
    small: Object.assign(document.createElement('canvas'), { width: Math.round(W / 32), height: Math.round(H / 32) }),
    mid: Object.assign(document.createElement('canvas'), { width: Math.round(W / 8), height: Math.round(H / 8) })
  };
  let key = null;
  if (layers.some((l) => l.key)) {
    const render = createKeyer(document.createElement('canvas'));
    if (render) key = { render, scratch: document.createElement('canvas') };
  }
  if (layers[0]?.bgColor) { ctx.fillStyle = layers[0].bgColor; ctx.fillRect(0, 0, W, H); }
  for (let i = 0; i < layers.length; i++) {
    const st = layers[i];
    const el = player.slots.slotOf(st.clip.id)?.el;
    if (!el || !el.videoWidth || el.readyState < 2) throw new Error('تصویر هنوز آماده نیست؛ یه لحظه دیگه دوباره بزن.');
    const sample = asSample(el);
    if (i === 0 && needsBlur(st)) {
      ctx.save();
      ctx.globalAlpha = st.alpha;
      blurBackground(ctx, sample, st, W, H, bufs);
      ctx.restore();
    }
    drawLayer(ctx, sample, st, W, H, key);
  }
  const order = new Map(p.tracks.map((tr, i) => [tr.id, i]));
  const texts = activeAt(p, t).filter(isText).sort((a, b) => order.get(a.track) - order.get(b.track));
  if (texts.length) await loadTextFonts();
  if (texts.length) drawTexts(ctx, texts, W, H);
  if (!layers.length && !texts.length) throw new Error('تو این لحظه چیزی روی کادر نیست؛ نشانگر رو ببر رو یه کلیپ.');

  const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('ساختن عکس نشد.');
  return { blob, time: t };
}
