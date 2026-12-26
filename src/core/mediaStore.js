// پیدا کردن، نگه‌داری و بازیابی فایل‌های ویدیو.
// لپ‌تاپ: فقط «دسته‌ی فایل» نگه می‌داریم (بدون کپی، بعد از باز کردن دوباره یه کلیک اجازه می‌خواد).
// گوشی: ویدیو تو فضای خصوصی برنامه (OPFS) کپی می‌شه.
import { dbGet, dbSet, dbDel, dbClear } from './db.js';

const canPick = 'showOpenFilePicker' in window;
const urls = new Map();       // شناسه‌ی رسانه ← آدرس موقت برای پخش
const problems = new Map();   // شناسه‌ی رسانه ← 'missing' یا 'permission'
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

export const onProblemChange = (fn) => listeners.add(fn);
export const getProblem = (id) => problems.get(id) || null;
export const hasPermissionProblem = () => [...problems.values()].includes('permission');

function problemError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

export async function pickMedia(input) {
  if (canPick) {
    try {
      const handles = await window.showOpenFilePicker({
        multiple: true,
        types: [{
          description: 'ویدیو، صدا و عکس',
          accept: {
            'video/*': ['.mp4', '.mov', '.m4v', '.webm', '.mkv', '.3gp', '.3g2', '.ts', '.mts', '.m2ts', '.ogv', '.avi', '.wmv', '.flv', '.mpg', '.mpeg', '.vob'],
            'audio/*': ['.mp3', '.m4a', '.m4b', '.m4r', '.aac', '.wav', '.ogg', '.oga', '.opus', '.flac', '.weba', '.amr', '.aif', '.aiff', '.caf', '.wma', '.mka', '.mp2', '.ac3'],
            'image/*': ['.png', '.apng', '.jpg', '.jpeg', '.jfif', '.webp', '.gif', '.bmp', '.avif', '.heic', '.heif', '.tif', '.tiff', '.svg', '.ico']
          }
        }]
      });
      return Promise.all(handles.map(async (handle) => ({ file: await handle.getFile(), handle })));
    } catch (err) {
      if (err.name === 'AbortError') return [];
      throw err;
    }
  }
  return new Promise((resolve) => {
    input.onchange = () => {
      const files = [...input.files];
      input.value = '';
      resolve(files.map((file) => ({ file, handle: null })));
    };
    input.oncancel = () => resolve([]);
    input.click();
  });
}

// مدت و ابعاد ویدیو رو می‌خونه (و تشخیص می‌ده فایل باز می‌شه یا نه)
export function probe(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      resolve({ duration: video.duration, w: video.videoWidth, h: video.videoHeight });
      URL.revokeObjectURL(url);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('این فایل باز نشد (خراب یا کدک پشتیبانی‌نشده)'));
    };
    video.src = url;
  });
}

// نتیجه: 'handle' (بدون کپی) یا 'opfs' (کپی شده تو برنامه)
export async function store(id, { file, handle }, onProgress) {
  if (handle) {
    await dbSet('handles', id, handle);
    return 'handle';
  }
  const est = await navigator.storage.estimate();
  if (est.quota && file.size > est.quota - (est.usage || 0)) throw new Error('فضای خالی کافی نیست');
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle('media', { create: true });
  const writable = await (await dir.getFileHandle(id, { create: true })).createWritable();
  let done = 0;
  const counter = new TransformStream({
    transform(chunk, controller) {
      done += chunk.byteLength;
      onProgress(done / file.size);
      controller.enqueue(chunk);
    }
  });
  await file.stream().pipeThrough(counter).pipeTo(writable);
  return 'opfs';
}

async function getFile(media) {
  const gone = () => problemError('MISSING', `فایل «${media.name}» پیدا نشد`);
  if (media.storage === 'opfs') {
    try {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('media');
      return await (await dir.getFileHandle(media.id)).getFile();
    } catch {
      throw gone();
    }
  }
  const handle = await dbGet('handles', media.id);
  if (!handle) throw gone();
  if ((await handle.queryPermission({ mode: 'read' })) !== 'granted') {
    throw problemError('PERMISSION', 'برای باز کردن ویدیوها اجازه لازمه');
  }
  try {
    return await handle.getFile();
  } catch {
    throw gone();
  }
}

// حذف یه رسانه از برنامه. فایل اصلی کاربر هیچ‌وقت دست نمی‌خوره، فقط کپی/دسته‌ی داخل برنامه
export async function remove(media) {
  if (urls.has(media.id)) { URL.revokeObjectURL(urls.get(media.id)); urls.delete(media.id); }
  problems.delete(media.id);
  try {
    if (media.storage === 'opfs') {
      const root = await navigator.storage.getDirectory();
      await (await root.getDirectoryHandle('media')).removeEntry(media.id);
    } else await dbDel('handles', media.id);
  } catch { /* از قبل نبوده */ }
  notify();
}

// مثل fileFor ولی اگه اجازه نبود پنجره‌ی اجازه رو باز می‌کنه و منتظر می‌مونه
let gate = null;
export const setPermissionGate = (fn) => { gate = fn; };
export async function fileAsking(media) {
  try {
    return await getFile(media);
  } catch (err) {
    if (err.code !== 'PERMISSION' || !gate) throw err;
    problems.set(media.id, 'permission');
    await gate();
    return getFile(media);
  }
}

// هر بار فقط برای یه فایل: مرورگر برای هر پنجره‌ی اجازه یه کلیک تازه می‌خواد
export async function grantOne(id) {
  const handle = await dbGet('handles', id);
  try {
    if (handle && (await handle.requestPermission({ mode: 'read' })) === 'granted') problems.delete(id);
  } catch { /* کلیک تازه لازمه */ }
  notify();
}

// راه آخر: کاربر همون فایل رو دوباره انتخاب می‌کنه
export async function repick(id) {
  const [handle] = await window.showOpenFilePicker();
  await dbSet('handles', id, handle);
  problems.delete(id);
  notify();
}

// خود فایل (برای اکسپورت)
export const fileFor = (media) => getFile(media);

// پروکسی (نسخه‌ی سبک برای پیش‌نمایش): اگه آماده باشه آدرسش جای فایل اصلی می‌شینه
let proxyResolver = null;
export const setProxyResolver = (fn) => { proxyResolver = fn; };

// آدرس قابل‌پخش برای یه ویدیو
export async function urlFor(media) {
  if (proxyResolver) {
    const proxy = await proxyResolver(media);
    if (proxy) return proxy;
  }
  if (urls.has(media.id)) return urls.get(media.id);
  const url = URL.createObjectURL(await getFile(media));
  urls.set(media.id, url);
  return url;
}

export async function checkAll(mediaMap) {
  problems.clear();
  for (const media of Object.values(mediaMap)) {
    try {
      await getFile(media);
    } catch (err) {
      problems.set(media.id, err.code === 'PERMISSION' ? 'permission' : 'missing');
    }
  }
  notify();
}

// باید از داخل یه کلیک صدا زده بشه
export async function grantAll() {
  for (const [id, kind] of [...problems]) {
    if (kind !== 'permission') continue;
    const handle = await dbGet('handles', id);
    try {
      if (handle && (await handle.requestPermission({ mode: 'read' })) === 'granted') problems.delete(id);
    } catch { /* بقیه با کلیک بعدی */ }
  }
  notify();
}

export async function clearAll() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls.clear();
  problems.clear();
  await dbClear('handles');
  await dbClear('project');
  await dbClear('peaks');
  await dbClear('thumbs');
  try {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry('media', { recursive: true });
  } catch { /* پوشه‌ای نبود */ }
  notify();
}

export async function spaceInfo() {
  return navigator.storage?.estimate?.() ?? {};
}
