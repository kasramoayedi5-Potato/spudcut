// ترجمه‌ی زیرنویس‌های یه ترک متن از انگلیسی به فارسی (با یه آندو برمی‌گرده)
import { isText } from '../core/timeline.js';
import { groupSentences } from '../core/translate.js';
import { buildText, parseText } from '../core/textTransfer.js';
import { toast } from './toast.js';
import { cachedModel, importModelFiles, modelLinks, TRANSLATOR_FILES } from './modelFiles.js';

export const TRANSLATOR = 'Xenova/nllb-200-distilled-600M';

const HTML = `
<div class="card dlg">
  <h3>🌐 ترجمه‌ی انگلیسی به فارسی</h3>
  <p class="hint" id="trInfo"></p>
  <p class="hint">همه‌چیز روی خود دستگاهه. بار اول حدود ۹۰۰ مگابایت دانلود می‌شه و رم زیادی می‌خواد، پس برنامه‌های دیگه رو ببند. ترجمه‌ی ماشینی غلط داره؛ بعدش هر زیرنویس رو می‌تونی درست کنی.</p>
  <p class="hint">⚠️ داده‌های مرورگر (Site data / حافظه) رو پاک نکن، مخصوصاً مال SpudCut؛ وگرنه مدل‌ها و پروژه‌ی ذخیره‌شده می‌پرن.</p>
  <button id="trDownload">⬇️ فقط دانلود مترجم (بدون ترجمه)</button>
  <details><summary>ترجمه با هوش مصنوعی دیگه (بدون دانلود)</summary>
    <p class="hint">۱) کپی کن و بده به هوش مصنوعی. ۲) جوابش رو اینجا بچسبون. ۳) جایگذاری رو بزن.</p>
    <button id="trCopy">📋 کپی برای ترجمه</button>
    <textarea id="trPaste" rows="5" dir="auto" style="width:100%" placeholder="ترجمه رو اینجا بچسبون"></textarea>
    <button id="trApply">✅ جایگذاری</button>
  </details>
  <details><summary>دانلود نمی‌شه؟ دستی بده</summary>
    <p class="hint">این ${TRANSLATOR_FILES.length} تا فایل رو دانلود کن (اسمشون رو عوض نکن)، بعد همه رو باهم انتخاب کن.</p>
    <ol class="links" id="trLinks"></ol>
    <button id="trPick">📂 انتخاب فایل‌های دانلودشده</button>
    <input type="file" id="trFiles" multiple hidden>
  </details>
  <progress id="trBar" max="1" value="0" hidden></progress>
  <p id="trStatus"></p>
  <div class="dlg-actions"><button id="trCancel">بستن</button><button id="trGo" class="primary">ترجمه کن</button></div>
</div>`;

const defaultWorker = () => new Worker(new URL('../export/translateWorker.js', import.meta.url), { type: 'module' });

export function createTranslateDialog({ state, newWorker = defaultWorker }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector(`#${id}`);
  $('trLinks').innerHTML = modelLinks(TRANSLATOR, TRANSLATOR_FILES).map(([name, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`).join('');
  let worker = null;
  let groups = [];
  let cues = [];
  let downloadOnly = false;

  function setBusy(busy) {
    $('trGo').disabled = busy || !groups.length;
    $('trDownload').disabled = busy;
    $('trBar').hidden = !busy;
    $('trCancel').textContent = busy ? 'لغو' : 'بستن';
  }
  function stop() {
    if (worker) { worker.terminate(); worker = null; }
    setBusy(false);
  }
  const say = (text, ratio) => {
    $('trStatus').textContent = text;
    if (ratio === undefined) $('trBar').removeAttribute('value'); else $('trBar').value = ratio;
  };

  function start(onlyDownload) {
    downloadOnly = onlyDownload;
    navigator.storage?.persist?.().catch(() => {});
    setBusy(true);
    say('آماده کردن مترجم…');
    worker = newWorker();
    worker.onmessage = ({ data }) => {
      if (data.type === 'download') {
        if (data.ratio < 0.999) say(`گرفتن مدل: ${Math.round(data.ratio * 100)}٪`, data.ratio);
        else say('دانلود تموم شد. داره مدل رو آماده می‌کنه؛ کمی منتظر بمون، هنگ نکرده.');
      }
      if (data.type === 'ready' && !downloadOnly) say('دارم ترجمه می‌کنم… جمله‌ی اول یه کم طول می‌کشه، منتظر بمون.');
      if (data.type === 'part') say(`ترجمه: ${Math.round(data.ratio * 100)}٪`, data.ratio);
      if (data.type === 'done' && downloadOnly) { stop(); $('trStatus').textContent = '✅ مترجم دانلود و آماده شد.'; }
      else if (data.type === 'done') {
        stop();
        root.hidden = true;
        state.setTexts(data.items);
        toast(`${data.items.length} زیرنویس فارسی شد (با ↶ انگلیسی برمی‌گرده)`);
      }
      if (data.type === 'fail') { stop(); $('trStatus').textContent = `❌ ${data.message}`; }
    };
    worker.onerror = (e) => { stop(); $('trStatus').textContent = `❌ ${e.message || 'خطای مترجم (شاید رم کم اومد)'}`; };
    worker.postMessage({ groups: onlyDownload ? [] : groups, model: TRANSLATOR });
  }
  $('trGo').onclick = () => start(false);
  $('trDownload').onclick = () => start(true);
  $('trCopy').onclick = async () => {
    if (!cues.length) { $('trStatus').textContent = 'تو این ترک متنی نیست.'; return; }
    const text = buildText(cues);
    try {
      await navigator.clipboard.writeText(text);
      $('trStatus').textContent = `✅ ${cues.length} خط کپی شد.`;
    } catch {
      $('trPaste').value = text;
      $('trPaste').select();
      $('trStatus').textContent = 'کپی خودکار نشد؛ متن تو کادره، خودت کپیش کن.';
    }
  };
  $('trApply').onclick = () => {
    const { items, missing } = parseText($('trPaste').value, cues);
    if (!items.length) { $('trStatus').textContent = '❌ خط شماره‌دار مثل [1] پیدا نشد.'; return; }
    state.setTexts(items);
    $('trStatus').textContent = `✅ ${items.length} خط جایگذاری شد (↶ برمی‌گردونه).${missing.length ? ` این شماره‌ها نبودن: ${missing.join('، ')}` : ''}`;
  };
  $('trPick').onclick = () => $('trFiles').click();
  $('trFiles').onchange = async () => {
    try {
      const missing = await importModelFiles(TRANSLATOR, [...$('trFiles').files], TRANSLATOR_FILES);
      $('trStatus').textContent = missing.length ? `هنوز این‌ها کمه: ${missing.join('، ')}` : '✅ همه‌ی فایل‌ها اضافه شد.';
    } catch (err) { $('trStatus').textContent = `❌ ${err.message}`; }
    $('trFiles').value = '';
  };
  $('trCancel').onclick = () => { stop(); root.hidden = true; };

  return {
    async open(clipId) {
      const { clips } = state.getProject();
      const c = clips.find((x) => x.id === clipId);
      if (!c || !isText(c) || worker) return;
      cues = clips.filter((x) => x.track === c.track && isText(x)).sort((a, b) => a.start - b.start);
      $('trPaste').value = '';
      groups = groupSentences(cues.map(({ id, text, start, dur }) => ({ id, text, start, dur })));
      const n = groups.reduce((s, g) => s + g.length, 0);
      const info = n ? `${n} زیرنویس انگلیسی تو این ترک.` : 'تو این ترک متن انگلیسی نیست.';
      $('trInfo').textContent = info;
      $('trStatus').textContent = '';
      root.hidden = false;
      setBusy(false);
      if (await cachedModel(TRANSLATOR, TRANSLATOR_FILES)) $('trInfo').textContent = `${info} ✅ مدل آماده‌ست.`;
    }
  };
}
