// پیام کوچیک پایین صفحه
let timer = 0;
const box = () => document.getElementById('toast');

export function toast(text, sticky = false) {
  const el = box();
  el.textContent = text;
  el.hidden = false;
  clearTimeout(timer);
  if (!sticky) timer = setTimeout(hideToast, 4000);
}

export function hideToast() {
  box().hidden = true;
}
