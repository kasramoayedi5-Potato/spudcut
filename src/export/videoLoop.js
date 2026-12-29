// تصویر: برای هر فریم خروجی لایه‌های دیده‌شده (حداکثر دو تا) رو از فریم درست ویدیوی اصلی می‌گیره،
// با همون هندسه‌ی پیش‌نمایش می‌کشه، متن‌ها رو روش می‌ذاره و به انکودر می‌ده
import { frameRange } from './plan.js';
import { breathe } from './breathe.js';
import { plainLayer, plainSample } from './directFrame.js';
import { createKeyer } from '../core/keyer.js';
import { drawTexts, loadTextFonts } from './textRender.js';
import { layersAt, needsBlur, sceneSrcTime } from '../core/layout.js';

// کدوم فریم‌های خروجی هر کلیپ دیده می‌شه (برای این‌که هر کلیپ دقیقاً همون‌قدر فریم بخونه)
function planFrames(scene, fps, total) {
  const frames = new Map();
  for (let k = 0; k < total; k++) {
    for (const st of layersAt(scene, k / fps)) {
      const list = frames.get(st.clip.id) || [];
      list.push(k);
      frames.set(st.clip.id, list);
    }
  }
  return frames;
}

// فریم‌های یه کلیپ، به ترتیب. فریز فقط یه فریم می‌خونه. اگه فریمی نبود، فریم قبلی می‌مونه.
function makeFeeder(clip, sink, list, fps) {
  let cur = null;
  const drop = () => { if (cur) { cur.close(); cur = null; } };
  if (clip.hold) {
    let loaded = false;
    return {
      async next() {
        if (!loaded) {
          loaded = true;
          for await (const s of sink.samplesAtTimestamps([clip.at])) { cur = s; break; }
        }
        return cur;
      },
      close: async () => drop()
    };
  }
  const times = (function* () { for (const k of list) yield sceneSrcTime(clip, k / fps); })();
  const it = sink.samplesAtTimestamps(times)[Symbol.asyncIterator]();
  return {
    async next() {
      const r = await it.next();
      if (!r.done && r.value) { drop(); cur = r.value; }
      return cur;
    },
    close: async () => { drop(); await it.return?.(); }
  };
}

export function blurBackground(ctx, sample, st, W, H, bufs) {
  const { small, mid } = bufs;
  const dw = sample.displayWidth;
  const dh = sample.displayHeight;
  const { crop } = st;
  sample.drawWithFit(small.getContext('2d'), {
    fit: 'cover',
    crop: { left: Math.round(dw * crop.l), top: Math.round(dh * crop.t), width: Math.max(1, Math.round(dw * (1 - crop.l - crop.r))), height: Math.max(1, Math.round(dh * (1 - crop.t - crop.b))) }
  });
  mid.getContext('2d').drawImage(small, 0, 0, mid.width, mid.height);
  ctx.drawImage(mid, 0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, W, H);
}

// پرده‌ی سبز: اول تکه‌ی برش‌خورده روی یه بوم کمکی، بعد شفاف کردن رنگ پرده
function keyedImage(sample, st, key) {
  const sw = sample.displayWidth;
  const sh = sample.displayHeight;
  const { crop } = st;
  const cw = sw * (1 - crop.l - crop.r);
  const ch = sh * (1 - crop.t - crop.b);
  const k = Math.min(1, 1920 / Math.max(cw, ch));
  const { scratch, render } = key;
  scratch.width = Math.max(1, Math.round(cw * k));
  scratch.height = Math.max(1, Math.round(ch * k));
  sample.draw(scratch.getContext('2d'), sw * crop.l, sh * crop.t, cw, ch, 0, 0, scratch.width, scratch.height);
  return render(scratch, scratch.width, scratch.height, st.key);
}

export function drawLayer(ctx, sample, st, W, H, key = null) {
  const { rect, crop } = st;
  const sw = sample.displayWidth;
  const sh = sample.displayHeight;
  const dx = rect.x * W;
  const dy = rect.y * H;
  const dw = rect.w * W;
  const dh = rect.h * H;
  ctx.save();
  ctx.globalAlpha = st.alpha;
  if (st.rot || st.flipH || st.flipV) {
    ctx.translate(dx + dw / 2, dy + dh / 2);
    ctx.rotate(((st.rot || 0) * Math.PI) / 180);
    ctx.scale(st.flipH ? -1 : 1, st.flipV ? -1 : 1);
    ctx.translate(-(dx + dw / 2), -(dy + dh / 2));
  }
  if (st.reveal < 0.999) {
    ctx.beginPath();
    ctx.rect(dx, dy, dw * st.reveal, dh);
    ctx.clip();
  }
  if (st.key && key) ctx.drawImage(keyedImage(sample, st, key), dx, dy, dw, dh);
  else sample.draw(ctx, sw * crop.l, sh * crop.t, sw * (1 - crop.l - crop.r), sh * (1 - crop.t - crop.b), dx, dy, dw, dh);
  ctx.restore();
}

// tracks: شناسه‌ی رسانه ← ترک تصویر ورودی
export async function runVideo({ lib, job, tracks, canvas, ctx, source, fps, progress, total, direct }) {
  const { width: W, height: H, texts, scene } = job;
  ctx.imageSmoothingQuality = 'high';
  const bufs = {
    small: new OffscreenCanvas(Math.max(8, Math.round(W / 32)), Math.max(8, Math.round(H / 32))),
    mid: new OffscreenCanvas(Math.max(16, Math.round(W / 8)), Math.max(16, Math.round(H / 8)))
  };
  bufs.small.getContext('2d').imageSmoothingQuality = 'high';
  bufs.mid.getContext('2d').imageSmoothingQuality = 'high';
  let key = null;
  if (scene.video.some((c) => c.key)) {
    const render = createKeyer(new OffscreenCanvas(2, 2));
    if (!render) throw new Error('این دستگاه نمی‌تونه پرده‌ی سبز رو بسازه');
    key = { render, scratch: new OffscreenCanvas(2, 2) };
  }
  const frames = planFrames(scene, fps, total);
  const feeders = new Map();
  const feederOf = (clip) => {
    if (!feeders.has(clip.id)) feeders.set(clip.id, makeFeeder(clip, new lib.VideoSampleSink(tracks.get(clip.mediaId)), frames.get(clip.id) || [], fps));
    return feeders.get(clip.id);
  };

  try {
    for (let k = 0; k < total; k++) {
      progress.check();
      const t = k / fps;
      const layers = layersAt(scene, t);
      const active = texts.filter((x) => x.start <= t + 1e-9 && t < x.end - 1e-9);
      const samples = [];
      for (const st of layers) samples.push(await feederOf(st.clip).next());

      let frame = null;
      if (direct.on && plainLayer(layers, active) && samples[0] && plainSample(samples[0], W, H)) {
        frame = samples[0].clone();
        frame.setTimestamp(t);
        frame.setDuration(1 / fps);
        direct.used++;
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
        if (layers[0]?.bgColor) { ctx.fillStyle = layers[0].bgColor; ctx.fillRect(0, 0, W, H); }
        for (let i = 0; i < layers.length; i++) {
          const st = layers[i];
          const sample = samples[i];
          if (!sample) continue;
          if (i === 0 && needsBlur(st)) {
            ctx.save();
            ctx.globalAlpha = st.alpha;
            blurBackground(ctx, sample, st, W, H, bufs);
            ctx.restore();
          }
          drawLayer(ctx, sample, st, W, H, key);
        }
        if (texts.length) {
          await loadTextFonts();
          drawTexts(ctx, active, W, H);
        }
        frame = new lib.VideoSample(canvas, { timestamp: t, duration: 1 / fps });
      }
      try {
        await source.add(frame);
      } finally {
        frame.close();
      }
      progress.tick();
      if (k % 30 === 0) await breathe();
    }
  } finally {
    await Promise.all([...feeders.values()].map((f) => f.close().catch(() => {})));
  }
}

export { frameRange };
