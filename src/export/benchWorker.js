// انکود آزمایشی ۷۲۰/۱۰۸۰ با ویدیوی آماده‌ی پوشه‌ی bench؛ هیچ‌چی ذخیره نمی‌شه
import * as lib from '../vendor/mediabunny.min.mjs';

async function encode(height) {
  const res = await fetch(new URL(`../../bench/s${height}.sample`, import.meta.url));
  if (!res.ok) throw Object.assign(new Error('sample missing'), { missing: true });
  const input = new lib.Input({ source: new lib.BlobSource(await res.blob()), formats: lib.ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  const width = (height * 16) / 9;
  const bitrate = height === 720 ? 4e6 : 8e6;
  if (!(await track.canDecode()) || !(await lib.canEncodeVideo('avc', { width, height, bitrate }))) throw new Error('unsupported');
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const output = new lib.Output({ format: new lib.Mp4OutputFormat(), target: new lib.BufferTarget() });
  const source = new lib.CanvasSource(canvas, { codec: 'avc', bitrate });
  output.addVideoTrack(source, { frameRate: 30 });
  await output.start();
  const begin = performance.now();
  let start = begin; // بعد از گرم شدن انکودر دوباره تنظیم می‌شه
  let skipped = 0;
  let n = 0;
  const sink = new lib.VideoSampleSink(track);
  // کلیپ آزمایشی کوتاهه (۳ ثانیه)، پس سه بار تکرارش می‌کنیم
  for (let pass = 0; pass < 3 && performance.now() - begin < 20000; pass++) {
    for await (const sample of sink.samples()) {
      sample.draw(ctx, 0, 0, width, height);
      sample.close();
      await source.add(n++ / 30, 1 / 30);
      if (n === 30) { skipped = n; start = performance.now(); } // ۳۰ فریم اول حساب نمی‌شه
      if (performance.now() - begin > 20000) break; // دستگاه خیلی کُند: همین‌قدر کافیه
    }
  }
  await output.finalize();
  input.dispose();
  return (n - skipped) / ((performance.now() - start) / 1000);
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ fps: await encode(data.height) });
  } catch (e) {
    self.postMessage({ fps: 0, missing: !!e.missing });
  }
};
