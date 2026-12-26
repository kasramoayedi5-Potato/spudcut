// کارگر ساخت پروکسی: ویدیو رو کوچیک می‌کنه (ضلع کوتاه ۴۸۰، ۳۰ فریم، کلید فریم زیاد) و تو پوشه‌ی proxy می‌نویسه
import '../compat/writeFallback.js';
import { ensureAudioCodecs } from '../compat/audioCodecs.js';
import { createProxyStore } from './proxyStore.js';
import { PROXY_AUDIO_BITRATE, PROXY_BITRATE, PROXY_KEYFRAME } from './proxyPolicy.js';

let conversion = null;
let cancelled = false;
const post = (m) => self.postMessage(m);

async function build({ file, id, dims }) {
  const lib = await import('../vendor/mediabunny.min.mjs');
  await ensureAudioCodecs(lib);
  const store = createProxyStore();
  const input = new lib.Input({ source: new lib.BlobSource(file), formats: lib.ALL_FORMATS });
  const writable = await store.openWritable(id);
  const output = new lib.Output({
    format: new lib.Mp4OutputFormat({ fastStart: false }),
    target: new lib.StreamTarget(writable, { chunked: true, chunkSize: 4 * 1024 * 1024 })
  });
  try {
    conversion = await lib.Conversion.init({
      input, output,
      video: { width: dims.width, height: dims.height, fit: 'fill', codec: 'avc', bitrate: PROXY_BITRATE, keyFrameInterval: PROXY_KEYFRAME, frameRate: 30 },
      audio: { codec: 'aac', bitrate: PROXY_AUDIO_BITRATE }
    });
    if (!conversion.isValid) throw new Error('این ویدیو برای پروکسی قابل تبدیل نیست');
    conversion.onProgress = (ratio) => post({ type: 'progress', ratio });
    if (cancelled) throw new Error('لغو شد');
    await conversion.execute();
    if (cancelled) throw new Error('لغو شد');
    post({ type: 'done' });
  } finally {
    input.dispose();
  }
}

self.onmessage = async ({ data }) => {
  if (data.type === 'cancel') { cancelled = true; if (conversion) conversion.cancel().catch(() => {}); return; }
  try { await build(data); } catch (err) { post({ type: 'error', message: err && err.message ? err.message : String(err) }); }
};
