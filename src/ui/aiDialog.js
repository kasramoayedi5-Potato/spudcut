// فرمان متنی (روش کپی/چسبوندن): درخواست ← کپی ← چسبوندن جواب ← دیدن فهرست ← اجرا
import { buildPrompt, numberClips, parseReply, runCommands, summarize } from '../core/aiCommands.js';
import { createShotBox } from './shotBox.js';
import { toast } from './toast.js';

const HTML = `
<div class="card dlg">
  <h3>📋 فرمان متنی</h3>
  <p class="hint">خود برنامه هوش مصنوعی نداره؛ متن رو می‌بری تو یه چت (مثل Claude) و جوابش رو برمی‌گردونی. اون چت ویدیوت رو نمی‌بینه و نمی‌شنوه؛ فقط فهرست کلیپ‌ها و متن‌ها (و اگه بخوای یه عکس) رو داره. برای کار با حرف‌ها، اول زیرنویس خودکار بگیر.</p>
  <p class="hint">۱) بنویس چی می‌خوای</p>
  <textarea id="aiAsk" rows="3" dir="auto" style="width:100%" placeholder="مثلاً: سکوت‌ها رو حذف کن و اولش بنویس سلام"></textarea>
  <div id="aiShot"></div>
  <button id="aiCopy">📋 ۲) کپی کن و بده به چت</button>
  <p class="hint">۳) کل جوابش رو اینجا بچسبون</p>
  <textarea id="aiPaste" rows="4" dir="auto" style="width:100%"></textarea>
  <ol id="aiList"></ol>
  <p id="aiStatus"></p>
  <div class="dlg-actions"><button id="aiClose">بستن</button><button id="aiRun" class="primary">اجرا کن</button></div>
</div>`;

export function createAiDialog({ state, assets, player }) {
  const root = document.createElement('div');
  root.className = 'dlg-back';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector(`#${id}`);
  let map = null; // شماره‌ها همونی که موقع کپی بود
  let commands = null;

  const list = (lines) => $('aiList').replaceChildren(...lines.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  const say = (t) => { $('aiStatus').textContent = t; };

  const shot = createShotBox($('aiShot'), { state, player, say });

  $('aiCopy').onclick = async () => {
    const ask = $('aiAsk').value.trim();
    if (!ask) return say('اول بنویس چی می‌خوای.');
    const built = buildPrompt(state.getProject(), ask, shot.time());
    map = built.map;
    try {
      await navigator.clipboard.writeText(built.text);
      say('✅ کپی شد. تو یه چت بچسبونش و جوابش رو بیار.');
    } catch {
      $('aiPaste').value = built.text;
      $('aiPaste').select();
      say('کپی خودکار نشد؛ متن تو کادر پایینه، خودت کپیش کن، بعد پاکش کن و جواب رو بچسبون.');
    }
  };
  $('aiPaste').oninput = () => {
    commands = parseReply($('aiPaste').value);
    $('aiRun').disabled = !commands;
    list(commands ? commands.map(summarize) : []);
    say(commands ? 'این کارها انجام می‌شه. اگه درسته «اجرا کن» رو بزن.' : ($('aiPaste').value.trim() ? '❌ فرمانی تو این متن پیدا نشد. کل جواب رو کپی کن.' : ''));
  };
  $('aiRun').onclick = () => {
    if (!commands) return;
    player?.pause();
    const res = runCommands(state, commands, map || numberClips(state.getProject()), { peaksOf: (id) => assets?.get(id).peaks });
    commands = null;
    map = null;
    $('aiRun').disabled = true;
    $('aiPaste').value = '';
    list(res.failed.map((f) => `${f.line} ← ${f.why}`));
    say(`✅ ${res.done} کار انجام شد (یه بار ↶ همه‌اش برمی‌گرده).${res.failed.length ? ' این‌ها انجام نشد:' : ''}`);
    if (!res.failed.length) { root.hidden = true; toast(`📋 ${res.done} کار انجام شد (↶ برمی‌گردونه)`); }
  };
  $('aiClose').onclick = () => { root.hidden = true; };

  return {
    open() {
      commands = null;
      $('aiPaste').value = '';
      $('aiRun').disabled = true;
      shot.clear();
      list([]);
      say('');
      root.hidden = false;
    }
  };
}
