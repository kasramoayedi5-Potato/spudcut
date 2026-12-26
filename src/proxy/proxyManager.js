// مدیر پروکسی: صف ساخت (یکی‌یکی)، آدرس پخش، و پاک شدن خودکار.
// پاک می‌شه: بعد از اکسپورت موفق، با پروژه‌ی جدید، موقع باز شدن برنامه (یتیم‌ها و نیمه‌کاره‌ها)، و با دکمه‌ی دستی.
import { needsProxy, proxyDims } from './proxyPolicy.js';

const MODE_KEY = 'spud.proxyMode';

export function createProxyManager({ store, getFile, build, storage = globalThis.localStorage, device, makeUrl = (f) => URL.createObjectURL(f), revokeUrl = (u) => URL.revokeObjectURL(u) }) {
  const listeners = new Set();
  const ready = new Set();
  const urls = new Map();
  const failed = new Set();
  let queue = [];
  let current = null;       // { info, run: { promise, cancel }, ratio }
  let mode = 'auto';
  let suppressed = false;   // بعد از اکسپورت تا رسانه‌ی تازه یا دکمه‌ی دستی، خودکار نمی‌سازه
  let epoch = 0;            // با هر پاک‌سازی عوض می‌شه تا کار نیمه‌تموم قبلی اثر نذاره
  try { mode = (storage && storage.getItem(MODE_KEY)) || 'auto'; } catch { /* بی‌خیال */ }

  const notify = (event, id) => listeners.forEach((fn) => fn(event, id));
  const status = () => ({
    mode, building: current ? current.info.id : null, ratio: current ? current.ratio : 0,
    queued: queue.length, ready: ready.size, failed: failed.size, suppressed
  });

  async function pump() {
    if (current || !queue.length) return;
    const info = queue.shift();
    const mine = epoch;
    const dims = proxyDims(info.w, info.h);
    current = { info, ratio: 0, run: null };
    notify('progress', info.id);
    try {
      const file = await getFile(info);
      if (mine !== epoch) return;
      current.run = build({ file, id: info.id, dims, onProgress: (r) => { if (current) { current.ratio = r; notify('progress', info.id); } } });
      await current.run.promise;
      if (mine !== epoch) { await store.remove(info.id); return; }
      await store.markDone(info.id);
      ready.add(info.id);
      notify('ready', info.id);
    } catch (err) {
      if (mine === epoch) {
        failed.add(info.id);
        await store.remove(info.id);
        notify('failed', info.id);
      }
    } finally {
      if (mine === epoch) { current = null; notify('progress', info.id); pump(); }
    }
  }

  function enqueue(info) {
    if (ready.has(info.id) || failed.has(info.id) || (current && current.info.id === info.id) || queue.some((q) => q.id === info.id)) return false;
    queue.push(info);
    pump();
    return true;
  }

  // رسانه‌ی تازه (یا هر رسانه): اگه لازم باشه تو صف می‌ره. fresh: تازه وارد شده (جلوگیری بعد از اکسپورت برداشته می‌شه)
  function consider(info, fresh = false) {
    if (fresh) suppressed = false;
    if (suppressed || !needsProxy(info, mode, device)) return false;
    return enqueue(info);
  }

  async function init(mediaMap) {
    const infos = Object.values(mediaMap);
    await store.sweep(infos.map((i) => i.id)); // یتیم‌ها و نیمه‌کاره‌ها
    for (const id of await store.list()) ready.add(id);
    infos.forEach(consider);
  }

  // دکمه‌ی دستی: برای همه‌ی ویدیوهای بزرگ‌تر از پروکسی
  function buildAll(mediaMap) {
    suppressed = false;
    for (const info of Object.values(mediaMap)) if (info.kind !== 'audio' && proxyDims(info.w, info.h)) { failed.delete(info.id); enqueue(info); }
    notify('progress', null);
  }

  async function purgeAll({ suppress = false } = {}) {
    epoch++;
    queue = [];
    if (current && current.run) current.run.cancel();
    current = null;
    const had = [...ready];
    ready.clear();
    failed.clear();
    urls.forEach((u) => revokeUrl(u));
    urls.clear();
    await store.clear();
    suppressed = suppress;
    had.forEach((id) => notify('removed', id));
    notify('progress', null);
  }

  async function urlFor(id) {
    if (!ready.has(id)) return null;
    if (!urls.has(id)) {
      try { urls.set(id, makeUrl(await store.file(id))); } catch { ready.delete(id); return null; }
    }
    return urls.get(id);
  }

  async function setMode(next) {
    mode = next;
    try { storage && storage.setItem(MODE_KEY, next); } catch { /* بی‌خیال */ }
    if (next === 'never') await purgeAll({ suppress: false });
    else suppressed = false;
    notify('progress', null);
  }

  return {
    drop: (id) => store.remove(id).catch(() => {}),
    init, consider, buildAll, purgeAll, urlFor, setMode, status,
    afterExport: () => purgeAll({ suppress: true }),
    isReady: (id) => ready.has(id),
    onChange: (fn) => listeners.add(fn)
  };
}
