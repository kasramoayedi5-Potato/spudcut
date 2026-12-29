// پنجره‌ی تنظیمات: نصب برنامه، نگه داشتن اطلاعات، پاک کردن مدل زیرنویس
import { toast } from './toast.js';

const MODEL_CACHE = 'transformers-cache';

const HTML = `
<div class="card dlg">
  <h3>تنظیمات <small id="stVer"></small></h3>
  <div class="tmp-row"><span>نسخه‌ی برنامه: <b id="stNow" dir="ltr"></b></span><button id="stUpdate">به‌روزرسانی</button></div>
  <div class="tmp-row"><span>نصب مثل برنامه</span><button id="stInstall">نصب</button></div>
  <p class="hint" id="stInstallMsg"></p>
  <div class="tmp-row"><span>مرورگر خودسر پروژه رو پاک نکنه</span><button id="stKeep">فعال کن</button></div>
  <div class="tmp-row"><span>مدل زیرنویس دانلودشده</span><button id="stModel">پاک کن</button></div>
  <p class="hint">⚠️ داده‌های مرورگر (Site data / حافظه) رو پاک نکن، مخصوصاً مال SpudCut؛ وگرنه مدل‌ها و پروژه‌ی ذخیره‌شده می‌پرن.</p>
  <div class="dlg-actions"><button id="stClose">بستن</button></div>
</div>`;

export function createSettingsDialog({ version }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector(`#${id}`);
  $('stVer').textContent = version;
  $('stNow').textContent = version;

  // فایل‌ها رو دوباره از اینترنت می‌گیره و برنامه رو باز می‌کنه؛ پروژه و مدل‌ها دست نمی‌خورن
  $('stUpdate').onclick = async () => {
    const button = $('stUpdate');
    button.disabled = true;
    toast('دارم نسخه‌ی تازه رو می‌گیرم…');
    try {
      const fresh = (url) => fetch(url, { cache: 'reload' }).then((r) => { if (!r.ok) throw new Error(r.status); return r; });
      await fresh('sw.js');
      // همه‌ی فایل‌هایی که قبلاً گرفته شدن، تا نسخه‌ی قدیمیِ حافظه‌ی مرورگر نمونه
      const urls = new Set([location.href]);
      for (const key of (await globalThis.caches?.keys()) || []) {
        if (!key.startsWith('spudcut-')) continue;
        for (const req of await (await caches.open(key)).keys()) urls.add(req.url);
      }
      await Promise.allSettled([...urls].map(fresh));
      await (await navigator.serviceWorker?.getRegistration())?.update();
      location.reload();
    } catch {
      toast('❌ نشد؛ اینترنت رو چک کن و دوباره بزن');
      button.disabled = false;
    }
  };

  let installEvent = null;
  const installed = () => !!window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; refresh(); });
  window.addEventListener('appinstalled', () => { installEvent = null; toast('نصب شد ✅'); });
  navigator.serviceWorker?.register('sw.js').catch(() => {});

  async function refresh() {
    $('stInstall').disabled = !installEvent;
    $('stInstallMsg').textContent = installEvent ? '' : installed() ? 'الان به شکل برنامه بازه (یا تمام‌صفحه‌ای).'
      : 'اگه دکمه خاموشه: از منوی مرورگر «نصب برنامه» یا تو آیفون «Add to Home Screen» رو بزن.';
    const kept = await navigator.storage?.persisted?.().catch(() => false);
    $('stKeep').disabled = !!kept || !navigator.storage?.persist;
    $('stKeep').textContent = kept ? 'فعاله ✅' : 'فعال کن';
    $('stModel').disabled = !(await globalThis.caches?.has(MODEL_CACHE).catch(() => false));
  }

  $('stInstall').onclick = async () => { await installEvent?.prompt(); installEvent = null; refresh(); };
  $('stKeep').onclick = async () => {
    const ok = await navigator.storage.persist().catch(() => false);
    if (!ok) toast('مرورگر فعلاً قبول نکرد؛ برنامه رو نصب کن و دوباره بزن');
    refresh();
  };
  $('stModel').onclick = async () => { await caches.delete(MODEL_CACHE); toast('مدل پاک شد؛ دفعه‌ی بعد دوباره دانلود می‌شه'); refresh(); };
  $('stClose').onclick = () => { root.hidden = true; };
  return { open: () => { root.hidden = false; refresh(); } };
}
