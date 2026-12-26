// پنجره‌ی اکسپورت: انتخاب رزولوشن، فریم‌ریت و کیفیت، حجم تقریبی، پیشرفت و لغو
import { projectLength } from '../core/timeline.js';
import { buildJob } from '../export/jobBuilder.js';
import { allowedFps, defaultFps, sourceInfo, estimateBytes, outputSize, videoBitrate } from '../export/plan.js';
import { canExport, chooseTarget, cleanupExportTemp, downloadTemp, probeFps, startExport } from '../export/runner.js';
import { fmtBytes, fmtTime } from './format.js';
import { toast } from './toast.js';
import { currentPlan } from '../core/autoPlan.js';

const HTML = `
<div class="card dlg">
  <h3>اکسپورت ویدیو</h3>
  <div class="ex-grid">
    <label>رزولوشن<select id="exRes"><option value="720">۷۲۰</option><option value="1080">۱۰۸۰</option></select></label>
    <label>فریم‌ریت<select id="exFps"></select></label>
    <label>کیفیت<select id="exQuality"><option value="same">هم‌حجم فایل اصلی</option><option value="low">کم‌حجم</option><option value="mid">متوسط</option><option value="high">بالا</option></select></label>
  </div>
  <p class="hint" id="exInfo"></p>
  <div id="exProgress" hidden><div class="bar wide"><div id="exFill"></div></div></div>
  <p id="exMsg" class="hint"></p>
  <div id="exPals" style="display:flex;justify-content:center;align-items:flex-end;gap:12px;flex-wrap:wrap;text-align:center"></div>
  <div class="dlg-actions">
    <button id="exStart" class="primary">شروع اکسپورت</button>
    <button id="exCancel" hidden>لغو</button>
    <button id="exSave" class="primary" hidden>ذخیره‌ی ویدیو</button>
    <button id="exClean" hidden>پاک کردن فایل موقت</button>
    <button id="exClose">بستن</button>
  </div>
</div>`;

export function createExportDialog({ state, media, onExported = () => {} }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector(`#${id}`);
  const settings = ['exRes', 'exFps', 'exQuality'];

  let seconds = 0;
  let aspect = '16:9';
  let prepared = null; // { files, entries }
  let running = null;
  let tempName = null;
  let source = null;

  const setBusy = (busy) => {
    settings.forEach((id) => { $(id).disabled = busy; });
    $('exStart').hidden = busy;
    $('exCancel').hidden = !busy;
    $('exClose').hidden = busy;
    $('exProgress').hidden = !busy && $('exFill').style.width === '';
  };
  const say = (text) => { $('exMsg').textContent = text; };
  const pals = (mode) => {
    let en = false;
    try { en = localStorage.getItem('spudcut-lang') === 'en'; } catch {}
    const img = (n) => `<img src="img/${n}.webp" alt="" style="height:96px;max-width:40%;object-fit:contain">`;
    const line = (fa, e) => `<p class="hint" style="width:100%">${en ? e : fa}</p>`;
    $('exPals').innerHTML = mode === 'wait'
      ? img('dog-wait') + line('🐶 من همین‌جا منتظر می‌مونم…', "🐶 I'll wait right here…")
      : mode === 'done'
        ? img('dog-done') + img('cat-done') + line('🐶 تموم شددد! · 🐱 هوم. بد نیست.', "🐶 IT'S DOOONE! · 🐱 Hmm. Not bad.")
        : '';
  };

  const current = () => ({ res: Number($('exRes').value), fps: Number($('exFps').value), quality: $('exQuality').value });

  function refreshInfo() {
    const { res, fps, quality } = current();
    const size = outputSize(aspect, res);
    $('exInfo').textContent =
      `جهت ${aspect} (${size.w}×${size.h}) · مدت ${fmtTime(seconds, false)} · حجم تقریبی ≈ ${fmtBytes(estimateBytes(seconds, res, fps, quality, source))}`;
  }
  settings.forEach((id) => { $(id).onchange = refreshInfo; });

  function fillFps(sourceFps) {
    const list = allowedFps(sourceFps || 30);
    $('exFps').innerHTML = list.map((f) => `<option value="${f}">${f}</option>`).join('');
    $('exFps').value = String(defaultFps(list));
  }

  async function open() {
    const project = state.getProject();
    if (!project.clips.length) { toast('تایم‌لاین خالیه؛ اول یه ویدیو یا صدا بذار'); return; }
    if (!canExport()) { toast('این مرورگر اکسپورت رو پشتیبانی نمی‌کنه (کروم جدید لازمه)', true); return; }

    seconds = projectLength(project);
    aspect = project.aspect;
    prepared = null;
    tempName = null;
    $('exFill').style.width = '';
    $('exSave').hidden = true;
    $('exClean').hidden = true;
    root.hidden = false; if (!$('exStart').hidden) pals('');
    setBusy(false);
    $('exStart').disabled = true;
    source = sourceInfo(Object.values(project.media).filter((m) => project.clips.some((c) => c.mediaId === m.id) && m.kind !== 'audio'));
    $('exQuality').value = 'same';
    $('exRes').value = source.side && source.side <= 720 ? '720' : '1080';
    const plan = currentPlan(); // نتیجه‌ی تست اول کار
    const advice = plan?.can && plan.res === 720 ? 'طبق تست دستگاه، ۷۲۰ انتخاب شد (۱۰۸۰ رو هم می‌تونی امتحان کنی).' : '';
    if (advice) $('exRes').value = '720';
    fillFps(30);
    refreshInfo();
    say('در حال بررسی ویدیوها…');

    try {
      const built = buildJob(project);
      const files = {};
      for (const id of new Set([...built.needVideo, ...built.needAudio])) files[id] = await media.fileAsking(project.media[id]);
      // فریم‌ریت فقط از ویدیوهایی که تو تصویر دیده می‌شن
      const fps = built.needVideo.length ? await probeFps(built.needVideo.map((id) => files[id])) : 30;
      fillFps(fps);
      refreshInfo();
      prepared = { files };
      say(advice);
      $('exStart').disabled = false;
    } catch (err) {
      say(err.code === 'PERMISSION' ? 'اول دکمه‌ی «اجازه‌ی دسترسی به ویدیوها» پایین صفحه رو بزن، بعد دوباره اکسپورت.' : `❌ ${err.message}`);
    }
  }

  async function start() {
    if (!prepared) return;
    const { res, fps, quality } = current();
    // انتخاب جای ذخیره باید اولین کار داخل کلیک باشه
    let target;
    try { target = await chooseTarget(); } catch (err) { say(`❌ ${err.message}`); return; }
    if (!target) return;
    $('exSave').hidden = true;
    $('exClean').hidden = true;
    tempName = null;

    if (target.kind === 'opfs') {
      const est = await navigator.storage.estimate();
      const need = estimateBytes(seconds, res, fps, quality, source) * 1.3;
      if (est.quota && est.quota - (est.usage || 0) < need) {
        say('❌ فضای خالی برای ساختن ویدیو کافی نیست. چند تا از ویدیوهای پروژه رو پاک کن یا کیفیت رو کمتر کن.');
        return;
      }
    }

    const { w, h } = outputSize(aspect, res);
    const job = {
      ...buildJob(state.getProject()),
      files: prepared.files,
      width: w, height: h, fps, bitrate: videoBitrate(res, fps, quality, source), target
    };
    setBusy(true);
    $('exFill').style.width = '0%';
    $('exProgress').hidden = false; pals('wait');
    say('در حال ساختن ویدیو… صفحه رو باز نگه دار و از برنامه بیرون نرو.');

    running = startExport({
      job,
      onProgress: ({ ratio, seconds: spent }) => {
        $('exFill').style.width = `${Math.round(ratio * 100)}%`;
        const left = ratio > 0.03 ? ` · حدود ${fmtTime((spent * (1 - ratio)) / ratio, false)} مونده` : '';
        say(`${Math.round(ratio * 100)}٪ · ${fmtTime(spent, false)} گذشته${left}`);
      },
      onNote: (text) => toast(text)
    });
    try {
      const { size } = await running.promise; pals('done');
      $('exFill').style.width = '100%';
      onExported(); // موفق بود: پروکسی‌ها پاک می‌شن
      if (target.kind === 'opfs') {
        tempName = target.name;
        $('exSave').hidden = false;
        say(`✅ ویدیو آماده شد (${fmtBytes(size)}). «ذخیره‌ی ویدیو» رو بزن. بعد از تموم شدن دانلود، فایل موقت رو پاک کن.`);
      } else {
        say(`✅ ذخیره شد (${fmtBytes(size)}).`);
      }
    } catch (err) {
      $('exFill').style.width = '';
      $('exProgress').hidden = true; pals('');
      say(err.cancelled ? 'لغو شد و فایل نیمه‌کاره پاک شد.' : `❌ ${err.message}`);
    } finally {
      running = null;
      setBusy(false);
    }
  }

  $('exStart').onclick = start;
  $('exCancel').onclick = () => {
    if (!running) return;
    $('exCancel').disabled = true;
    say('در حال لغو…');
    running.cancel();
  };
  $('exSave').onclick = async () => {
    try {
      await downloadTemp(tempName);
      $('exClean').hidden = false;
    } catch (err) { say(`❌ ${err.message}`); }
  };
  $('exClean').onclick = async () => {
    await cleanupExportTemp();
    tempName = null;
    $('exSave').hidden = true;
    $('exClean').hidden = true;
    say('فایل موقت پاک شد.');
  };
  $('exClose').onclick = () => { root.hidden = true; };

  return { open };
}
