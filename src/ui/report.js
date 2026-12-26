// دکمه‌ی «گزارش مشکل»: خطاها رو نگه می‌داره، توان دستگاه رو چک می‌کنه، متن قابل کپی می‌ده
import { VERSION } from '../core/version.js';
import { loadBench } from '../core/autoPlan.js';
import { showBench } from './benchDialog.js';

const errors = [];
const note = (t) => {
  const line = `${new Date().toLocaleTimeString('en-GB')} ${String(t).slice(0, 300)}`;
  errors.push(line);
  if (errors.length > 30) errors.shift();
};
window.addEventListener('error', (e) => note(`${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}`));
window.addEventListener('unhandledrejection', (e) => note(e.reason?.stack || e.reason));
// پیام‌های ❌ که کاربر رو صفحه می‌بینه
if (globalThis.MutationObserver) new MutationObserver((list) => {
  for (const m of list) {
    const text = m.target.textContent || '';
    if (text.startsWith('❌') && !errors.at(-1)?.endsWith(text.slice(0, 300))) note(text);
  }
}).observe(document.body, { subtree: true, childList: true, characterData: true });

async function supports(name, config) {
  if (!globalThis[name]) return false;
  try { return (await globalThis[name].isConfigSupported(config)).supported; } catch { return false; }
}

async function deviceCheck() {
  const video = (width, height) => ({ codec: 'avc1.640028', width, height, bitrate: 4e6, framerate: 30 });
  const audio = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 };
  const space = await navigator.storage?.estimate?.().catch(() => null);
  const yes = (v) => (v ? 'بله' : 'نه');
  const video720 = await supports('VideoEncoder', video(1280, 720));
  const video1080 = await supports('VideoEncoder', video(1920, 1080));
  const lines = [
    `آدرس امن: ${yes(globalThis.isSecureContext)}`,
    `ساخت ویدیو ۷۲۰: ${yes(video720)}`,
    `ساخت ویدیو ۱۰۸۰: ${yes(video1080)}`,
    `ساخت صدا: ${yes(await supports('AudioEncoder', audio))} (اگه نه، راه دوم برنامه استفاده می‌شه)`,
    `فضای برنامه: ${yes(!!navigator.storage?.getDirectory)}`,
    `تصویر تو پس‌زمینه: ${yes(!!globalThis.OffscreenCanvas)}`,
    `هسته: ${navigator.hardwareConcurrency || '?'} | رم: ${navigator.deviceMemory || '?'}`,
    `تست اول کار: ${JSON.stringify(loadBench()) || 'انجام نشده'}`,
    space ? `فضای خالی تقریبی: ${Math.round((space.quota - space.usage) / 1e6)} مگ` : 'فضای خالی: نامعلوم'
  ];
  const verdict = !video720 ? '❗ این مرورگر احتمالاً نمی‌تونه خروجی بگیره. مرورگر رو به‌روز کن.'
    : !video1080 ? '⚠ خروجی ۷۲۰ رو انتخاب کن.' : '✅ ظاهراً همه‌چی برای خروجی آماده‌ست.';
  return { verdict, lines };
}

function openDialog() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000a;display:flex;align-items:center;justify-content:center';
  box.innerHTML = `<div class="card" style="width:min(520px,92vw);max-height:90vh;overflow:auto;padding:14px">
    <h3>گزارش مشکل و راهنما</h3>
    <p id="rpVerdict">دارم دستگاه رو چک می‌کنم…</p>
    <textarea id="rpText" readonly style="width:100%;height:40vh;box-sizing:border-box" dir="rtl"></textarea>
    <p><button id="rpCopy" class="primary">کپی گزارش</button> <button id="rpClose">بستن</button> <button id="rpBench">تست دوباره‌ی دستگاه</button>
    <a href="guide.html" target="_blank" style="color:inherit">راهنمای برنامه</a></p>
    <p class="hint">این گزارش جایی فرستاده نمی‌شه؛ خودت کپی کن و بفرست.</p></div>`;
  document.body.append(box);
  const q = (id) => box.querySelector(`#${id}`);
  q('rpClose').onclick = () => box.remove();
  q('rpBench').onclick = () => { box.remove(); showBench(true); };
  q('rpCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(q('rpText').value); q('rpCopy').textContent = 'کپی شد ✓'; }
    catch { q('rpText').select(); q('rpCopy').textContent = 'انتخاب شد؛ دستی کپی کن'; }
  };
  deviceCheck().then(({ verdict, lines }) => {
    q('rpVerdict').textContent = verdict;
    q('rpText').value = [`SpudCut ${VERSION}`, navigator.userAgent, ...lines, '--- خطاها ---', ...(errors.length ? errors : ['خطایی ثبت نشده'])].join('\n');
  });
}

const button = document.createElement('button');
button.id = 'btnReport';
button.textContent = '🩺 گزارش';
button.title = 'گزارش مشکل و راهنما';
button.onclick = openDialog;
document.getElementById('btnSettings').after(button);
