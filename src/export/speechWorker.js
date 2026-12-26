// کارگر پس‌زمینه‌ی زیرنویس خودکار: صدا رو می‌خونه و با مدل Whisper (روی خود دستگاه) به متن تبدیل می‌کنه
import { ensureAudioCodecs } from '../compat/audioCodecs.js';
import { windows16k } from './speechJobs.js';

const post = (m) => self.postMessage(m);

async function loadPipeline(model, onProgress) {
  const lib = await import('../vendor/speech/transformers.min.js');
  const { env, pipeline } = lib;
  env.allowLocalModels = true;
  env.allowRemoteModels = true;
  env.localModelPath = new URL('../../models/', import.meta.url).href;
  env.backends.onnx.wasm.wasmPaths = new URL('../vendor/speech/', import.meta.url).href;
  env.backends.onnx.wasm.numThreads = Math.max(1, Math.min(4, (self.navigator && navigator.hardwareConcurrency) || 2));
  const files = new Map();
  return pipeline('automatic-speech-recognition', model, {
    device: 'wasm',
    dtype: 'q8',
    progress_callback: (p) => {
      if (p.status !== 'progress' || !p.total) return;
      files.set(p.file, { loaded: p.loaded, total: p.total });
      let loaded = 0;
      let total = 0;
      for (const f of files.values()) { loaded += f.loaded; total += f.total; }
      onProgress(loaded / total);
    }
  });
}

async function run({ file, from, to, model, language }) {
  const lib = await import('../vendor/mediabunny.min.mjs');
  await ensureAudioCodecs(lib);
  post({ type: 'stage', stage: 'model' });
  let asr;
  try {
    asr = await loadPipeline(model, (r) => post({ type: 'download', ratio: r }));
  } catch (err) {
    throw new Error(`مدل گفتار بارگذاری نشد (${err && err.message ? err.message : err}). اینترنت رو چک کن یا فایل‌های مدل رو دستی تو پوشه‌ی models بذار.`);
  }
  post({ type: 'stage', stage: 'listen' });
  const span = Math.max(0.001, to - from);
  const options = { task: 'transcribe', return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 };
  if (language) options.language = language;
  for await (const { offset, audio } of windows16k(lib, file, from, to)) {
    const result = await asr(audio, options);
    const chunks = (result.chunks || []).map((c) => ({
      text: c.text,
      start: offset + (c.timestamp[0] ?? 0),
      end: c.timestamp[1] == null ? null : offset + c.timestamp[1]
    }));
    post({ type: 'part', chunks, ratio: Math.min(1, (offset + audio.length / 16000 - from) / span) });
  }
  post({ type: 'done' });
}

self.onmessage = async ({ data }) => {
  try { await run(data); } catch (err) { post({ type: 'fail', message: err && err.message ? err.message : String(err) }); }
};
