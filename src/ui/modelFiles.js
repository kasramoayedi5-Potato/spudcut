// فایل‌های مدل گفتار که کاربر خودش دانلود کرده: می‌ره تو همون انبار مرورگر که کتابخونه ازش می‌خونه
const FILES = ['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
  'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
export const TRANSLATOR_FILES = ['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json',
  'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
const CACHE = 'transformers-cache';
const urlOf = (model, file) => `https://huggingface.co/${model}/resolve/main/${file}`;
const baseName = (file) => file.split('/').pop();

export const modelLinks = (model, files = FILES) => files.map((f) => [baseName(f), `${urlOf(model, f)}?download=true`]);

export async function cachedModel(model, files = FILES) {
  try {
    const cache = await caches.open(CACHE);
    const found = await Promise.all(files.map((f) => cache.match(urlOf(model, f))));
    return found.every(Boolean);
  } catch { return false; }
}

// جواب: اسم فایل‌هایی که هنوز کمه
export async function importModelFiles(model, picked, files = FILES) {
  const cache = await caches.open(CACHE);
  for (const file of files) {
    // مرورگر گاهی به اسم تکراری «(1)» اضافه می‌کنه
    const found = picked.find((p) => p.name.replace(/ ?\(\d+\)/, '') === baseName(file));
    if (found) await cache.put(urlOf(model, file), new Response(found, { headers: { 'content-length': String(found.size) } }));
  }
  const missing = [];
  for (const file of files) if (!(await cache.match(urlOf(model, file)))) missing.push(baseName(file));
  return missing;
}
