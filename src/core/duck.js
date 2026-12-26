// داکینگ: هر وقت «حرف» شنیده می‌شه (صدای کلیپ‌هایی که داکینگ ندارن)، کلیپ‌های داکینگ‌دار آروم می‌شن.
// خروجی step: ۰ = کسی حرف نمی‌زنه، ۱ = کامل داره حرف می‌زنه
export const DUCK_DEFAULT = 0.7;
const THRESHOLD = 0.02; // بلندی‌ای که «حرف» حساب می‌شه
const ATTACK = 0.08;    // ثانیه: چقدر سریع موزیک پایین بیاد
const HOLD = 0.35;      // مکث بین کلمه‌ها موزیک رو بالا نبره
const RELEASE = 0.4;    // برگشتن نرم موزیک

export function createDucker() {
  let env = 0;
  let hold = 0;
  return {
    step(rms, dt) {
      if (rms > THRESHOLD) hold = HOLD; else hold = Math.max(0, hold - dt);
      const target = hold > 0 ? 1 : 0;
      env += (target - env) * (1 - Math.exp(-dt / (target ? ATTACK : RELEASE)));
      return env;
    }
  };
}
