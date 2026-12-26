// سمت صفحه‌ی ساخت پروکسی: یه Worker راه می‌ندازه. نتیجه: { promise, cancel }
export function startProxyBuild({ file, id, dims, onProgress, newWorker = () => new Worker(new URL('./proxyWorker.js', import.meta.url), { type: 'module' }) }) {
  const worker = newWorker();
  const promise = new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress(data.ratio);
      else if (data.type === 'done') resolve();
      else if (data.type === 'error') reject(new Error(data.message));
    };
    worker.onerror = (e) => reject(new Error(e.message || 'کارگر پروکسی بالا نیومد'));
    worker.postMessage({ type: 'build', file, id, dims });
  }).finally(() => worker.terminate());
  return { promise, cancel: () => worker.postMessage({ type: 'cancel' }) };
}
