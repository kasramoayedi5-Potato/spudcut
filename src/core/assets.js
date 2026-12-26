// شکل موج صدا و تصاویر ریز رسانه‌ها: تو پس‌زمینه ساخته می‌شن، تو IndexedDB نگه‌داری می‌شن (موقتی، با پروژه پاک می‌شن)
import { dbGet, dbSet } from './db.js';
import { thumbInterval } from '../export/assetJobs.js';

const defaultWorker = () => new Worker(new URL('../export/assetWorker.js', import.meta.url), { type: 'module' });
const JOB_TIMEOUT = 15 * 60 * 1000;

export function createAssets({ media, newWorker = defaultWorker, toBitmap = (blob) => createImageBitmap(blob) }) {
  const entries = new Map(); // شناسه ← { peaks, thumbs: { interval, items: [{t, bitmap}] }, checked }
  const listeners = new Set();
  const queue = [];
  let busy = false;

  const notify = () => listeners.forEach((fn) => fn());
  const entryOf = (id) => {
    if (!entries.has(id)) entries.set(id, { peaks: null, thumbs: null, checked: false });
    return entries.get(id);
  };

  // یه کار رو تو Worker جدید اجرا می‌کنه. onMessage برای پیام‌های میانی؛ نتیجه: پیام آخر
  function job(message, finalTypes, onMessage = () => {}) {
    return new Promise((resolve, reject) => {
      const worker = newWorker();
      const finish = (fn, value) => { clearTimeout(timer); worker.terminate(); fn(value); };
      const timer = setTimeout(() => finish(reject, new Error('زمان کار تموم شد')), JOB_TIMEOUT);
      worker.onmessage = ({ data }) => {
        if (data.type === 'fail') finish(reject, new Error(data.message));
        else if (finalTypes.includes(data.type)) finish(resolve, data);
        else onMessage(data);
      };
      worker.onerror = (e) => finish(reject, new Error(e.message || 'خطای کارگر'));
      worker.postMessage(message);
    });
  }

  const sortThumbs = (items) => items.sort((a, b) => a.t - b.t);

  async function addThumbItems(entry, items) {
    const made = await Promise.all(items.map(async (it) => ({ t: it.t, bitmap: await toBitmap(it.blob) })));
    entry.thumbs.items = sortThumbs(entry.thumbs.items.concat(made));
    notify();
  }

  async function runPeaks(info, file) {
    const res = await job({ type: 'peaks', file, duration: info.duration }, ['peaks']);
    const entry = entryOf(info.id);
    entry.peaks = res.peaks;
    await dbSet('peaks', info.id, res.peaks).catch(() => {});
    notify();
  }

  async function runThumbs(info, file) {
    const entry = entryOf(info.id);
    const interval = thumbInterval(info.duration);
    entry.thumbs = { interval, items: [] };
    const blobs = [];
    let chain = Promise.resolve();
    const take = (items) => { blobs.push(...items); chain = chain.then(() => addThumbItems(entry, items)); };
    await job({ type: 'thumbs', file, duration: info.duration, interval }, ['thumbsDone'], (m) => { if (m.type === 'thumbs') take(m.items); })
      .then((m) => take(m.items));
    await chain;
    await dbSet('thumbs', info.id, { interval, items: blobs }).catch(() => {});
  }

  async function pump() {
    if (busy) return;
    const next = queue.shift();
    if (!next) return;
    busy = true;
    try {
      const file = await media.fileFor(next.info);
      if (next.kind === 'peaks') await runPeaks(next.info, file);
      else await runThumbs(next.info, file);
    } catch (err) {
      // دسترسی نبود → بعداً دوباره امتحان می‌شه؛ خطای دیگه → این بار بی‌خیال
      if (err && (err.code === 'PERMISSION' || err.code === 'MISSING')) entryOf(next.info.id).checked = false;
      if (next.kind === 'thumbs' && entryOf(next.info.id).thumbs && !entryOf(next.info.id).thumbs.items.length) entryOf(next.info.id).thumbs = null;
    } finally {
      busy = false;
      pump();
    }
  }

  // برای هر رسانه یه بار صدا زده می‌شه: اول از حافظه، بعد اگه نبود می‌سازه
  async function ensure(info) {
    const entry = entryOf(info.id);
    if (entry.checked) return;
    entry.checked = true;
    const [peaks, thumbs] = await Promise.all([dbGet('peaks', info.id).catch(() => null), dbGet('thumbs', info.id).catch(() => null)]);
    if (peaks && !entry.peaks) entry.peaks = peaks;
    if (thumbs && !entry.thumbs) {
      entry.thumbs = { interval: thumbs.interval, items: [] };
      await addThumbItems(entry, thumbs.items);
    }
    notify();
    if (info.hasAudio !== false && !entry.peaks) queue.push({ kind: 'peaks', info });
    if (info.kind !== 'audio' && !entry.thumbs) queue.push({ kind: 'thumbs', info });
    pump();
  }

  // قبل از وارد کردن: فایل صدا داره؟ (اگه نشد، فرض می‌کنیم داره)
  async function probeInfo(file) {
    try {
      const r = await job({ type: 'info', file }, ['info']);
      return { hasAudio: r.hasAudio, hasVideo: r.hasVideo, videoOk: r.videoOk, readable: r.readable };
    } catch {
      return { hasAudio: true, hasVideo: true, videoOk: false, readable: false }; // فرمت ناشناخته
    }
  }

  return {
    ensure, probeInfo,
    ensureAll: (mediaMap) => Promise.all(Object.values(mediaMap).map(ensure)),
    get: (id) => entries.get(id) || { peaks: null, thumbs: null },
    onChange: (fn) => listeners.add(fn),
    clear() {
      entries.forEach((e) => e.thumbs && e.thumbs.items.forEach((it) => it.bitmap && it.bitmap.close && it.bitmap.close()));
      entries.clear();
      queue.length = 0;
      notify();
    }
  };
}
