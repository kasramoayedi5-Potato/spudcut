// نتیجه‌ی تست اول کار ← انتخاب خودکار راه (منطق خالص + ذخیره‌ی نتیجه)
export const BENCH_KEY = 'spudcut-bench2';
const MIN_720 = 30; // کمتر از این: دستگاه کُنده، پیش‌نمایش با پروکسی
const MIN_1080 = 15; // کمتر از این: خروجی ۱۰۸۰ بیشتر از دو برابر مدت ویدیو طول می‌کشه

// bench: { fps720, fps1080 }؛ عدد ۰ یعنی انکود شکست خورد
export function makePlan({ fps720 = 0, fps1080 = 0 } = {}) {
  const can = fps720 > 0;
  const res = fps1080 >= MIN_1080 ? 1080 : 720;
  const weak = can && (fps720 < MIN_720 || res === 720);
  const message = !can ? '❗ این دستگاه یا مرورگر نمی‌تونه ویدیو خروجی بگیره. با کروم (روی آیفون iOS تازه) یا یه دستگاه دیگه امتحان کن.'
    : res === 720 ? '⚠ این دستگاه برای ۱۰۸۰ ضعیفه؛ خروجی رو ۷۲۰ گذاشتم و پیش‌نمایش سبک می‌شه.'
      : weak ? '✅ دستگاه آماده‌ست؛ برای روونی، پیش‌نمایش سبک می‌شه.' : '✅ دستگاه آماده‌ست.';
  return { can, res, weak, message };
}

export function loadBench(store = globalThis.localStorage) {
  try { return JSON.parse(store.getItem(BENCH_KEY)); } catch { return null; }
}
export function saveBench(bench, store = globalThis.localStorage) {
  try { store.setItem(BENCH_KEY, JSON.stringify(bench)); } catch { /* مهم نیست */ }
}
// فقط وقتی تست کامل شده باشه نظر می‌ده
export function currentPlan(store) {
  const b = loadBench(store);
  return b?.done ? makePlan(b) : null;
}

// امتیاز دستگاه ۱ تا ۱۰ از روی همون تست. مرزها تخمینی‌ان.
const STEPS = [[240, 10], [170, 9], [120, 8], [85, 7], [55, 6], [35, 5], [22, 4], [MIN_1080, 3]];
const MIN_USABLE = 15; // زیر این تو ۷۲۰: خروجی بیشتر از دو برابر مدت ویدیو طول می‌کشه

export function deviceKind(ua = '', touches = 0) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touches > 1)) return 'آیفون/آیپد';
  return /Android/.test(ua) ? 'اندروید' : 'کامپیوتر';
}

export function rate({ fps720 = 0, fps1080 = 0 } = {}, { cores, memory } = {}) {
  let score = STEPS.find(([fps]) => fps1080 >= fps)?.[1] ?? (fps720 >= 30 ? 2 : 1);
  if (cores <= 2 || memory <= 4) score = Math.min(score, 5);
  const enough = fps720 >= MIN_USABLE;
  const verdict = !fps720 ? '❌ این دستگاه یا مرورگر حداقل لازم رو نداره (خروجی نمی‌گیره).'
    : !enough ? '⚠ زیر حداقله: کار می‌کنه، ولی خروجی خیلی طول می‌کشه.'
      : '✅ حداقل لازم رو داره.';
  const joke = !enough ? 'صبور باشی، می‌رسیم 🐢'
    : score <= 5 ? 'درست اومدی 😎'
      : 'اینجا هم خوبه، ولی می‌تونی بری سراغ برنامه‌های حرفه‌ای‌تر 🚀';
  return { score, enough, verdict, joke };
}
