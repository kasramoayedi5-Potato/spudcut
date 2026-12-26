// زیرنویس خودکار: انتخاب زبان و مدل، پیشرفت، و گذاشتن زیرنویس‌ها تو یه ترک متن تازه
import { clipLen, isText } from '../core/timeline.js';
import { buildCues, dropJunk, mapToTimeline } from '../core/subtitles.js';
import { toast } from './toast.js';
import { cachedModel, importModelFiles, modelLinks } from './modelFiles.js';

export const MODELS = {
  base: { id: 'onnx-community/whisper-base', name: 'سریع و سبک (حدود ۸۰ مگابایت)' },
  small: { id: 'onnx-community/whisper-small', name: 'دقیق‌تر ولی کندتر (حدود ۲۵۰ مگابایت)' }
};
const LANGS = { fa: 'فارسی', en: 'انگلیسی', '': 'خودکار (تشخیص بده)' };

const HTML = `
<div class="card dlg">
  <h3>💬 زیرنویس خودکار</h3>
  <p class="hint" id="sdClip"></p>
  <label>زبان حرف زدن <select id="sdLang"></select></label>
  <label>مدل <select id="sdModel"></select></label>
  <p class="hint" id="sdModelInfo"></p>
  <p class="hint">همه‌چیز روی خود دستگاه انجام می‌شه و صدات جایی آپلود نمی‌شه. تو لپ‌تاپ ضعیف چند برابرِ طول کلیپ طول می‌کشه و فارسی‌ش غلط داره؛ بعدش هر زیرنویس رو انتخاب کن و درستش کن.</p>
  <details><summary>دانلود نمی‌شه؟ دستی بده</summary>
    <p class="hint">این ۷ تا فایل رو دانلود کن (اسمشون رو عوض نکن)، بعد دکمه‌ی پایین رو بزن و همه رو باهم انتخاب کن.</p>
    <ol class="links" id="sdLinks"></ol>
    <button id="sdPick">📂 انتخاب فایل‌های دانلودشده</button>
    <input type="file" id="sdFiles" multiple hidden>
  </details>
  <progress id="sdBar" max="1" value="0" hidden></progress>
  <p id="sdStatus"></p>
  <div class="dlg-actions"><button id="sdCancel">بستن</button><button id="sdGo" class="primary">شروع</button></div>
</div>`;

const defaultWorker = () => new Worker(new URL('../export/speechWorker.js', import.meta.url), { type: 'module' });

export function createSubtitleDialog({ state, media, assets, newWorker = defaultWorker }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector(`#${id}`);
  let worker = null;
  let clip = null;

  $('sdLang').innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('sdModel').innerHTML = Object.entries(MODELS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');

  // مدل رو تو پوشه‌ی models داریم؟ (وگرنه بار اول دانلود می‌شه)
  async function modelInfo() {
    $('sdModelInfo').textContent = '';
    const model = MODELS[$('sdModel').value];
    $('sdLinks').innerHTML = modelLinks(model.id).map(([name, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`).join('');
    try {
      const res = await fetch(`models/${model.id}/config.json`, { method: 'HEAD' });
      $('sdModelInfo').textContent = res.ok || await cachedModel(model.id) ? '✅ مدل آماده‌ست؛ بدون اینترنت کار می‌کنه.' : 'بار اول مدل از اینترنت دانلود می‌شه (بعدش تو مرورگر می‌مونه).';
    } catch { $('sdModelInfo').textContent = ''; }
  }

  function setBusy(busy) {
    $('sdGo').disabled = busy;
    $('sdLang').disabled = busy;
    $('sdModel').disabled = busy;
    $('sdBar').hidden = !busy;
    $('sdCancel').textContent = busy ? 'لغو' : 'بستن';
  }

  function stop() {
    if (worker) { worker.terminate(); worker = null; }
    setBusy(false);
  }

  function finish(chunks) {
    const peaks = assets.get(clip.mediaId).peaks;
    const cues = dropJunk(buildCues(chunks), peaks);
    const items = mapToTimeline(cues, clip);
    stop();
    if (!items.length) { $('sdStatus').textContent = 'حرفی پیدا نشد. زبان رو درست انتخاب کردی؟'; return; }
    state.addSubtitles(items);
    root.hidden = true;
    toast(`${items.length} زیرنویس ساخته شد. هر کدوم رو انتخاب کن تا متنش رو درست کنی (با ↶ همه برمی‌گردن)`);
  }

  async function start() {
    const info = state.getProject().media[clip.mediaId];
    let file;
    try { file = await media.fileAsking(info); } catch (err) { $('sdStatus').textContent = `❌ ${err.message}`; return; }
    setBusy(true);
    const chunks = [];
    worker = newWorker();
    worker.onmessage = ({ data }) => {
      if (data.type === 'stage') $('sdStatus').textContent = data.stage === 'model' ? 'آماده کردن مدل…' : 'دانلود و آماده‌سازی تموم شد. دارم به صدا گوش می‌دم؛ کمی منتظر بمون، هنگ نکرده.';
      if (data.type === 'stage' && data.stage === 'listen') $('sdBar').removeAttribute('value');
      if (data.type === 'download') { $('sdBar').value = data.ratio; $('sdStatus').textContent = `دانلود مدل: ${Math.round(data.ratio * 100)}٪`; }
      if (data.type === 'part') { chunks.push(...data.chunks); $('sdBar').value = data.ratio; $('sdStatus').textContent = `گوش دادن به صدا: ${Math.round(data.ratio * 100)}٪`; }
      if (data.type === 'done') finish(chunks);
      if (data.type === 'fail') { stop(); $('sdStatus').textContent = `❌ ${data.message}`; }
    };
    worker.onerror = (e) => { stop(); $('sdStatus').textContent = `❌ ${e.message || 'خطای کارگر'}`; };
    worker.postMessage({ file, from: clip.in, to: clip.out, model: MODELS[$('sdModel').value].id, language: $('sdLang').value });
  }

  $('sdPick').onclick = () => $('sdFiles').click();
  $('sdFiles').onchange = async () => {
    try {
      const missing = await importModelFiles(MODELS[$('sdModel').value].id, [...$('sdFiles').files]);
      $('sdStatus').textContent = missing.length ? `هنوز این‌ها کمه: ${missing.join('، ')}` : '✅ همه‌ی فایل‌ها اضافه شد.';
    } catch (err) { $('sdStatus').textContent = `❌ ${err.message}`; }
    $('sdFiles').value = '';
    modelInfo();
  };
  $('sdGo').onclick = start;
  $('sdCancel').onclick = () => { stop(); root.hidden = true; };
  $('sdModel').onchange = modelInfo;

  return {
    open(clipId) {
      const c = state.getProject().clips.find((x) => x.id === clipId);
      if (!c || isText(c) || worker) return;
      clip = { ...c };
      $('sdClip').textContent = `کلیپ «${state.getProject().media[c.mediaId].name}» (${Math.round(clipLen(c))} ثانیه)`;
      $('sdStatus').textContent = '';
      $('sdBar').value = 0;
      root.hidden = false;
      setBusy(false);
      modelInfo();
    }
  };
}
