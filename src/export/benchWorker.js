// انکود آزمایشی ۷۲۰/۱۰۸۰ با ویدیوی آماده‌ی پوشه‌ی bench؛ هیچ‌چی ذخیره نمی‌شه
import * as lib from '../vendor/mediabunny.min.mjs';

// via: 'gpu' تخته‌ی معمولی، 'cpu' تخته تو رم، 'direct' بدون تخته
async function encode(height, opts = {}, limit = 20000, via = 'gpu') {
  const res = await fetch(new URL(`../../bench/s${height}.sample`, import.meta.url));
  if (!res.ok) throw Object.assign(new Error('sample missing'), { missing: true });
  const input = new lib.Input({ source: new lib.BlobSource(await res.blob()), formats: lib.ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  const width = (height * 16) / 9;
  const bitrate = height === 720 ? 4e6 : 8e6;
  if (!(await track.canDecode()) || !(await lib.canEncodeVideo('avc', { width, height, bitrate, ...opts }))) throw new Error('unsupported');
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', via === 'cpu' ? { willReadFrequently: true } : undefined);
  const output = new lib.Output({ format: new lib.Mp4OutputFormat(), target: new lib.BufferTarget() });
  const config = { codec: 'avc', bitrate, ...opts };
  const source = via === 'direct' ? new lib.VideoSampleSource(config) : new lib.CanvasSource(canvas, config);
  output.addVideoTrack(source, { frameRate: 30 });
  await output.start();
  const begin = performance.now();
  let start = begin; // بعد از گرم شدن انکودر دوباره تنظیم می‌شه
  let skipped = 0;
  let n = 0;
  // زمان هر مرحله (میلی‌ثانیه): خوندن فریم، کشیدن، انکود
  const ms = { read: 0, draw: 0, enc: 0 };
  const sink = new lib.VideoSampleSink(track);
  // کلیپ آزمایشی کوتاهه (۳ ثانیه)، پس سه بار تکرارش می‌کنیم
  for (let pass = 0; pass < 3 && performance.now() - begin < limit; pass++) {
    let mark = performance.now();
    for await (const sample of sink.samples()) {
      const t0 = performance.now();
      if (via !== 'direct') {
        sample.draw(ctx, 0, 0, width, height);
        sample.close();
      }
      const t1 = performance.now();
      if (via === 'direct') {
        sample.setTimestamp(n++ / 30);
        sample.setDuration(1 / 30);
        await source.add(sample);
        sample.close();
      } else await source.add(n++ / 30, 1 / 30);
      {
        const t2 = performance.now();
        if (n > 30) { ms.read += t0 - mark; ms.draw += t1 - t0; ms.enc += t2 - t1; }
        mark = t2;
      }
      if (n === 30) { skipped = n; start = performance.now(); } // ۳۰ فریم اول حساب نمی‌شه
      if (performance.now() - begin > limit) break; // دستگاه خیلی کُند: همین‌قدر کافیه
    }
  }
  await output.finalize();
  input.dispose();
  const count = n - skipped;
  // حجم خروجی (مگابیت بر ثانیه) برای مقایسه‌ی حالت‌ها
  const mbps = Math.round((output.target.buffer.byteLength * 8 / (n / 30)) / 1e5) / 10;
  const per = (v) => Math.round((v / count) * 10) / 10;
  return {
    fps: count / ((performance.now() - start) / 1000),
    mbps,
    steps: { read: per(ms.read), draw: per(ms.draw), enc: per(ms.enc) }
  };
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage(await encode(data.height, data.opts, data.limit, data.via));
  } catch (e) {
    self.postMessage({ fps: 0, missing: !!e.missing });
  }
};
