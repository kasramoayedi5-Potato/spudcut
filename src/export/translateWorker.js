// کارگر پس‌زمینه‌ی مترجم: انگلیسی ← فارسی با مدل NLLB، روی خود دستگاه
import { splitWords } from '../core/translate.js';

const post = (m) => self.postMessage(m);

async function load(model) {
  const { env, pipeline } = await import('../vendor/speech/transformers.min.js');
  env.allowLocalModels = true;
  env.allowRemoteModels = true;
  env.localModelPath = new URL('../../models/', import.meta.url).href;
  env.backends.onnx.wasm.wasmPaths = new URL('../vendor/speech/', import.meta.url).href;
  env.backends.onnx.wasm.numThreads = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2));
  const files = new Map();
  return pipeline('translation', model, {
    device: 'wasm',
    dtype: 'q8',
    progress_callback: (p) => {
      if (p.status !== 'progress' || !p.total) return;
      files.set(p.file, p);
      const all = [...files.values()];
      post({ type: 'download', ratio: all.reduce((s, f) => s + f.loaded, 0) / all.reduce((s, f) => s + f.total, 0) });
    }
  });
}

async function run({ groups, model }) {
  let translator;
  try { translator = await load(model); } catch (err) {
    throw new Error(`مترجم بارگذاری نشد (${err.message || err}). اینترنت و رم آزاد رو چک کن (برنامه‌های دیگه رو ببند).`);
  }
  post({ type: 'ready' });
  const one = async (text) => (await translator(text, { src_lang: 'eng_Latn', tgt_lang: 'pes_Arab', max_new_tokens: 200 }))[0].translation_text.trim();
  const out = [];
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    let parts = splitWords(await one(group.map((c) => c.text).join(' ')), group.map((c) => c.text.length));
    if (!parts) { parts = []; for (const c of group) parts.push(await one(c.text)); }
    group.forEach((c, k) => out.push({ id: c.id, text: parts[k] }));
    post({ type: 'part', ratio: (i + 1) / groups.length });
  }
  post({ type: 'done', items: out });
}

self.onmessage = async ({ data }) => {
  try { await run(data); } catch (err) { post({ type: 'fail', message: err.message || String(err) }); }
};
