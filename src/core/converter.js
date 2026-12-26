// مبدل داخلی: فایلی که مرورگر خودش نمی‌فهمه رو به MP4 (یا M4A / PNG) تبدیل می‌کنه. همه‌چی روی خود دستگاه.
import { FFmpeg } from '../vendor/ffmpeg/index.js';

const vendor = (name) => new URL(`../vendor/ffmpeg/${name}`, import.meta.url).href;
const extOf = (name) => (name.match(/\.[a-z0-9]{1,5}$/i) || [''])[0].toLowerCase();

// هر تبدیل یه موتور تازه می‌سازه و آخرش می‌بنده، تا رم آزاد شه
async function withEngine(file, onProgress, action) {
  const engine = new FFmpeg();
  engine.on('progress', ({ progress }) => onProgress(Math.min(1, Math.max(0, progress || 0))));
  try {
    await engine.load({ coreURL: vendor('ffmpeg-core.js'), wasmURL: vendor('ffmpeg-core.wasm') });
    const input = `src${extOf(file.name)}`;
    await engine.createDir('/in');
    // فایل ورودی کامل تو رم کپی نمی‌شه؛ موتور از خود فایل تکه‌تکه می‌خونه
    await engine.mount('WORKERFS', { files: [new File([file], input)] }, '/in');
    return await action(engine, `/in/${input}`);
  } finally {
    engine.terminate();
  }
}

async function run(engine, args, out, type, name) {
  if ((await engine.exec(args)) !== 0) return null;
  const data = await engine.readFile(out);
  return data.length ? new File([data], name, { type }) : null;
}

const AUDIO = ['-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-ar', '48000'];
// ضلع بلند حداکثر ۱۹۲۰ و هر دو ضلع زوج
const SCALE = "scale='min(1920,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2";

// hasVideo: فایل تصویر داره؛ copyVideo: تصویرش سالمه و فقط بسته‌بندی/صدا مشکل داره
export async function convertMedia(file, { hasVideo, copyVideo, onProgress }) {
  try {
    const result = await withEngine(file, onProgress, async (engine, input) => {
      const head = ['-i', input];
      if (hasVideo) {
        const maps = [...head, '-map', '0:V:0', '-map', '0:a:0?'];
        const tail = [...AUDIO, 'out.mp4'];
        const out = (args) => run(engine, ['-y', ...args], 'out.mp4', 'video/mp4', file.name);
        const quick = copyVideo && (await out([...maps, '-c:v', 'copy', ...tail]));
        if (quick) return quick;
        const full = await out([...maps, '-vf', SCALE, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '21', '-pix_fmt', 'yuv420p', ...tail]);
        if (full) return full;
      }
      // فایل صدا (یا ویدیویی که تصویرش پیدا نشد)
      return run(engine, ['-y', ...head, '-map', '0:a:0', '-vn', ...AUDIO, 'out.m4a'], 'out.m4a', 'audio/mp4', file.name);
    });
    if (result) return result;
  } catch (err) {
    console.error(err);
  }
  throw new Error('مبدل هم نتونست این فایل رو بخونه (خرابه، قفل‌داره، برای رم این دستگاه بزرگه یا مبدل دانلود نشد)');
}

// عکسی که مرورگر باز نمی‌کنه (مثلاً TIFF) ← PNG
export async function convertImage(file) {
  try {
    const png = await withEngine(file, () => {}, (engine, input) =>
      run(engine, ['-i', input, '-frames:v', '1', 'out.png'], 'out.png', 'image/png', file.name));
    if (png) return png;
  } catch (err) {
    console.error(err);
  }
  throw new Error('این دستگاه این نوع عکس رو باز نمی‌کنه');
}
