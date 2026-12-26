// بار کردن فونت‌ها برای بوم (Worker فایل CSS رو نمی‌بینه)
const RANGE = 'U+0600-06FF, U+0750-077F, U+200C-200F, U+FB50-FDFF, U+FE70-FEFF, U+00AB, U+00BB';
const LATIN = 'U+0020-007E, U+00A0-00AA, U+00AC-00BA, U+00BC-024F, U+2010-2027, U+2030-205E, U+20AC, U+2122, U+2190-2193, U+2212';
// [خانواده، فایل، وزن، بازه، اندازه]
const FACES = [
  ['SC Read', 'vazirmatn.ttf', '100 900', RANGE, '100%'], ['SC Head', 'vazirmatn.ttf', '100 900', RANGE, '100%'],
  ['SC Cap', 'inter-semibold.otf', '100 600', LATIN, '100%'], ['SC Cap', 'inter-bold.otf', '700 900', LATIN, '100%'],
  ['SC Title', 'stix.ttf', '400 700', LATIN, '100%']
];
let loading = null;

export function loadTextFonts() {
  const set = globalThis.fonts || globalThis.document?.fonts;
  if (!set || !globalThis.FontFace) return Promise.resolve();
  loading ||= Promise.all(FACES.map(async ([family, file, weight, unicodeRange, sizeAdjust]) => {
    const url = new URL(`../fonts/${file}`, import.meta.url);
    const face = new FontFace(family, `url("${url}")`, { weight, unicodeRange, sizeAdjust });
    try { set.add(await face.load()); } catch { /* فونت نیومد: فونت سیستم */ }
  }));
  return loading;
}
