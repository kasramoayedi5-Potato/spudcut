// پنجره‌ی «فایل‌های موقت و پروکسی»: حالت پروکسی، حجم فایل‌های موقت، ساخت دستی و پاک کردن
import { MODES } from '../proxy/proxyPolicy.js';
import { fmtBytes } from './format.js';
import { toast } from './toast.js';

const HTML = `
<div class="card dlg">
  <h3>فایل‌های موقت و پروکسی</h3>
  <p class="hint">پروکسی یه نسخه‌ی سبک از ویدیوئه که فقط برای پیش‌نمایش روان ساخته می‌شه. اکسپورت همیشه از فایل اصلی ساخته می‌شه. بعد از اکسپورت موفق، با «پروژه‌ی جدید» و با این دکمه پاک می‌شه.</p>
  <label class="tmp-row">حالت پروکسی <select id="tmMode"></select></label>
  <div class="tmp-row"><span>پروکسی‌ها</span><b id="tmProxy"></b></div>
  <div class="tmp-row"><span>فایل اکسپورت موقت (گوشی)</span><b id="tmExport"></b></div>
  <div class="tmp-row"><span>جمع فایل‌های موقت</span><b id="tmTotal"></b></div>
  <p class="hint" id="tmMsg"></p>
  <div class="dlg-actions">
    <button id="tmBuild">ساخت پروکسی برای ویدیوها</button>
    <button id="tmClean" class="primary">پاک کردن موقتی‌ها</button>
    <button id="tmClose">بستن</button>
  </div>
</div>`;

export function createTempDialog({ state, proxy, store, exportBytes, cleanupExport }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector(`#${id}`);
  $('tmMode').innerHTML = Object.entries(MODES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');

  async function refresh() {
    const st = proxy.status();
    $('tmMode').value = st.mode;
    const [u, ex] = await Promise.all([store.usage(), exportBytes()]);
    $('tmProxy').textContent = `${fmtBytes(u.bytes)} (${u.count} فایل)`;
    $('tmExport').textContent = fmtBytes(ex);
    $('tmTotal').textContent = fmtBytes(u.bytes + ex);
    $('tmMsg').textContent = st.building ? `در حال ساخت پروکسی: ${Math.round(st.ratio * 100)}٪${st.queued ? ` (${st.queued} تا تو صف)` : ''}` : (st.failed ? `${st.failed} ویدیو پروکسی نشد؛ از فایل اصلی پخش می‌شن.` : '');
  }

  const open = async () => { root.hidden = false; await refresh(); };
  $('tmMode').onchange = async () => { await proxy.setMode($('tmMode').value); await refresh(); };
  $('tmBuild').onclick = () => { proxy.buildAll(state.getProject().media); toast('ساخت پروکسی شروع شد'); refresh(); };
  $('tmClean').onclick = async () => { await proxy.purgeAll({ suppress: true }); await cleanupExport(); await refresh(); toast('فایل‌های موقت پاک شد'); };
  $('tmClose').onclick = () => { root.hidden = true; };
  proxy.onChange(() => { if (!root.hidden) refresh(); });
  return { open, refresh };
}
