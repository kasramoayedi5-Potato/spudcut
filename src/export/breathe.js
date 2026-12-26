// بین کارهای پشت‌سرهم یه لحظه به رویدادها (مثل دکمه‌ی لغو) نوبت می‌ده
export const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));
