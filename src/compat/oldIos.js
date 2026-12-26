// آیفون/آیپد با iOS 16 و پایین‌تر: رم کمه و مرورگر مقدارش رو نمی‌گه
export function isOldIos(nav = globalThis.navigator) {
  const m = /\b(?:iPhone|iPad|iPod)\b.*?\bOS (\d+)_/.exec((nav && nav.userAgent) || '');
  return !!m && Number(m[1]) <= 16;
}
