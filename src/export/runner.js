// سمت صفحه‌ی اکسپورت: راه انداختن Worker، انتخاب جای ذخیره، جلوگیری از خاموش شدن صفحه
export const canExport = () =>
  'VideoEncoder' in window && 'Worker' in window && !!(navigator.storage && navigator.storage.getDirectory);

const newWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

// بیشترین فریم‌ریت بین ویدیوها (۰ یعنی نتونستیم بخونیم)
export function probeFps(files) {
  return new Promise((resolve) => {
    const worker = newWorker();
    const finish = (fps) => { clearTimeout(timer); worker.terminate(); resolve(fps); };
    const timer = setTimeout(() => finish(0), 20000);
    worker.onmessage = ({ data }) => finish(data.type === 'probed' ? data.fps : 0);
    worker.onerror = () => finish(0);
    worker.postMessage({ type: 'probe', files });
  });
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

// جای ذخیره: لپ‌تاپ = پنجره‌ی «ذخیره‌ی فایل»؛ گوشی = فایل موقت تو فضای خصوصی برنامه.
// باید اولین کار داخل کلیک کاربر باشه. null یعنی کاربر پشیمون شد.
export async function chooseTarget() {
  const name = `SpudCut-${stamp()}.mp4`;
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'ویدیوی MP4', accept: { 'video/mp4': ['.mp4'] } }]
      });
      return { kind: 'handle', handle };
    } catch (err) {
      if (err.name === 'AbortError') return null;
      throw err;
    }
  }
  await cleanupExportTemp();
  return { kind: 'opfs', name };
}

// فایل‌های موقت اکسپورت (فقط گوشی) پاک می‌شن: موقع باز شدن برنامه، پروژه‌ی جدید، اکسپورت بعدی و دکمه‌ی دستی
export async function cleanupExportTemp() {
  try {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry('export', { recursive: true });
  } catch { /* پوشه‌ای نبود */ }
}

// فایل موقت رو به دانلود می‌ده (همون‌جایی که خود کاربر تو مرورگرش تنظیم کرده)
export async function downloadTemp(name) {
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle('export');
  const file = await (await dir.getFileHandle(name)).getFile();
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
}

// جلوگیری از خاموش شدن صفحه تا وقتی اکسپورت تموم نشده
function keepAwake() {
  let lock = null;
  let active = true;
  const grab = async () => {
    try { if (active && navigator.wakeLock && !document.hidden) lock = await navigator.wakeLock.request('screen'); } catch { /* نشد */ }
  };
  const onVisible = () => { if (!document.hidden) grab(); };
  document.addEventListener('visibilitychange', onVisible);
  grab();
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', onVisible);
    if (lock) lock.release().catch(() => {});
  };
}

// job: همون چیزی که worker می‌خواد. نتیجه: { promise, cancel }
export function startExport({ job, onProgress, onNote }) {
  const worker = newWorker();
  const release = keepAwake();
  const promise = new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress(data);
      else if (data.type === 'note') onNote(data.text);
      else if (data.type === 'done') resolve({ size: data.size });
      else if (data.type === 'cancelled') reject(Object.assign(new Error('لغو شد'), { cancelled: true }));
      else if (data.type === 'error') reject(new Error(data.message));
    };
    worker.onerror = (e) => reject(new Error(`بخش اکسپورت بالا نیومد${e.message ? ': ' + e.message : ''}`));
    worker.postMessage({ type: 'export', job });
  }).finally(() => {
    release();
    worker.terminate();
  });
  return { promise, cancel: () => worker.postMessage({ type: 'cancel' }) };
}
