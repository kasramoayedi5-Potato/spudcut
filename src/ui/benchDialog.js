// کارت «تست اول کار»: با اجازه‌ی کاربر توان دستگاه رو می‌سنجه
import { addHelp } from './sectionHelp.js';
import { mascotResult } from './mascots.js';
import { currentPlan, loadBench, makePlan, saveBench, rate, deviceKind } from '../core/autoPlan.js';

function encodeOnce(height, opts, limit, via) {
  return new Promise((done) => {
    let worker;
    const end = (result) => { clearTimeout(timer); worker?.terminate(); done(result); };
    const timer = setTimeout(() => end({ fps: 0 }), 60000);
    try {
      worker = new Worker(new URL('../export/benchWorker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => end(e.data);
      worker.onerror = () => end({ fps: 0 });
      worker.postMessage({ height, opts, limit, via });
    } catch { end({ fps: 0 }); }
  });
}

// حالت‌های آزمایشی انکود؛ فقط با «تست دوباره»، و روی امتیاز و خروجی واقعی اثر ندارن
const MODES = {
  export: { bitrateMode: 'variable', keyFrameInterval: 5 }, // همون تنظیم خروجی واقعی
  realtime: { bitrateMode: 'variable', keyFrameInterval: 5, latencyMode: 'realtime' },
  hardware: { bitrateMode: 'variable', keyFrameInterval: 5, hardwareAcceleration: 'prefer-hardware' },
  software: { bitrateMode: 'variable', keyFrameInterval: 5, hardwareAcceleration: 'prefer-software' }
};

async function runModes(bench) {
  const modes = {};
  const trials = [
    ...Object.entries(MODES).map(([name, opts]) => [name, opts, 'gpu']),
    ['noCanvas', MODES.export, 'direct'],
    ['cpuCanvas', MODES.export, 'cpu']
  ];
  for (const [name, opts, via] of trials) {
    const r = await encodeOnce(1080, opts, 10000, via);
    modes[name] = { fps: Math.round(r.fps * 10) / 10, mbps: r.mbps };
    saveBench({ ...bench, modes });
  }
}

// قبل از هر مرحله نتیجه ذخیره می‌شه؛ اگه صفحه وسط ۱۰۸۰ کرش کنه، دفعه‌ی بعد ۱۰۸۰ «ناموفق» حسابه
async function runBench(extra) {
  const first = await encodeOnce(720);
  if (first.missing) return null;
  saveBench({ fps720: first.fps, fps1080: 0, at1080: true });
  const second = first.fps > 0 ? await encodeOnce(1080) : { fps: 0 };
  if (second.missing) return null;
  const bench = { fps720: first.fps, fps1080: second.fps, done: true, steps720: first.steps, steps1080: second.steps };
  saveBench(bench);
  if (extra && first.fps > 0) await runModes(bench);
  return makePlan(bench);
}

function scoreView(bench) {
  const r = rate(bench, { cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory });
  return mascotResult(r.score, r.verdict, deviceKind(navigator.userAgent, navigator.maxTouchPoints));
}

export function showBench(force = false) {
  const saved = loadBench();
  if (saved?.at1080 && !saved.done) saveBench({ fps720: saved.fps720, fps1080: 0, done: true });
  if (document.getElementById('bench') || (!force && currentPlan())) return;
  const card = document.createElement('div');
  card.id = 'bench';
  card.className = 'card dlg';
  card.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:24;width:min(92vw,360px);box-shadow:0 6px 30px #0009';
  card.innerHTML = '<h3>🧪 تست اول کار</h3><p>یه ویدیوی آماده رو آزمایشی خروجی می‌گیرم تا بهترین راه رو برای این دستگاه انتخاب کنم. ویدیوهای خودت دست نمی‌خوره و چیزی جایی فرستاده نمی‌شه.</p><div class="dlg-actions"><button class="primary">اجازه می‌دم</button><button>بعداً</button></div>';
  const text = card.querySelector('p');
  const [go, later] = card.querySelectorAll('button');
  later.onclick = () => card.remove();
  go.onclick = async () => {
    go.hidden = later.hidden = true;
    text.textContent = 'در حال تست… چند لحظه صبر کن و از برنامه بیرون نرو.';
    const plan = await runBench(force);
    text.textContent = plan ? plan.message : 'ویدیوی آزمایشی پیدا نشد (اینترنت رو چک کن). دفعه‌ی بعد دوباره می‌پرسم.';
    if (plan?.can) text.before(scoreView(loadBench()));
    go.textContent = 'دوباره تست کن';
    go.hidden = false;
    go.onclick = () => { card.remove(); showBench(true); };
    later.textContent = 'باشه';
    later.hidden = false;
  };
  document.body.append(card);
  addHelp(card.querySelector('h3'), 'rate');
}
