// ظاهر متن روی تصویر (یکسان برای پیش‌نمایش و اکسپورت). همه‌ی اندازه‌ها نسبت به ارتفاع کادرن.
export const TEXT = {
  size: 0.07,      // اندازه‌ی فونت استایل کلاسیک
  bottom: 0.08,    // فاصله‌ی لبه‌ی بالا/پایین تا اولین خط
  width: 0.9,      // بیشترین عرض متن
  line: 1.25,      // فاصله‌ی خط‌ها
  stroke: 0.14,    // ضخامت دور سیاه
  font: '"Vazirmatn", Tahoma, "Segoe UI", sans-serif'
};

const font = (latin, family) => `"${latin}", "${family}", ${TEXT.font}`;
const BODY = font('SC Cap', 'SC Read');   // لوتوس ضخیم: خوانا روی ویدیو
const HEAD = font('SC Title', 'SC Head');   // تیتر: فقط برای عنوان

// استایل‌های آماده. size ضریب TEXT.size، stroke ضخامت دور (۰ = بدون دور)، box رنگ پس‌زمینه (یا null)
export const STYLES = {
  classic: { name: 'کلاسیک', color: '#ffffff', stroke: TEXT.stroke, box: null, size: 1, weight: 700, font: BODY },
  yellow: { name: 'زرد', color: '#ffd84a', stroke: TEXT.stroke, box: null, size: 1, weight: 700, font: BODY },
  box: { name: 'جعبه‌ای', color: '#ffffff', stroke: 0, box: 'rgba(0,0,0,0.62)', size: 1, weight: 700, font: BODY },
  title: { name: 'تیتر', color: '#ffffff', stroke: 0.12, box: null, size: 1.6, weight: 800, font: HEAD },
  subtitle: { name: 'زیرنویس', color: '#ffffff', stroke: 0, box: 'rgba(0,0,0,0.5)', size: 0.8, weight: 600, font: BODY }
};
export const POSITIONS = { bottom: 'پایین', center: 'وسط', top: 'بالا' };
export const BOX_PAD = { h: 0.45, v: 0.1, radius: 0.25 }; // به اندازه‌ی em

export const styleOf = (item) => STYLES[item.style] || STYLES.classic;
export const posOf = (item) => (POSITIONS[item.pos] ? item.pos : 'bottom');
export const sizeOf = (item) => (item.size > 0 ? item.size : 1);

// متن راست‌به‌چپ (فارسی، عربی، عبری)؟
export const isRtl = (text) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(text);
