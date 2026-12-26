// رفت‌وبرگشت متن زیرنویس با هوش مصنوعی بیرون از برنامه: هر خط یه شماره‌ی [n] داره
const PROMPT = 'این زیرنویس‌ها رو به فارسی خودمونی ترجمه کن. شماره‌های داخل [ ] و علامت ⏎ رو دست نزن، هر خط جدا بمونه و فقط همین خط‌ها رو برگردون:';

export const buildText = (cues) => `${PROMPT}\n\n${cues.map((c, i) => `[${i + 1}] ${c.text.replace(/\r?\n/g, ' ⏎ ')}`).join('\n')}`;

const toLatin = (s) => s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 0xf));

// جواب: items برای جایگذاری، missing شماره‌هایی که تو متن چسبونده‌شده نبود
export function parseText(pasted, cues) {
  const found = new Map();
  for (const line of pasted.split(/\r?\n/)) {
    const m = line.match(/^[\s*\-\u200e\u200f]*\[\s*([0-9۰-۹٠-٩]+)\s*\][\s*]*(.*)$/);
    if (!m) continue;
    const n = Number(toLatin(m[1]));
    const text = m[2].replace(/\s*⏎\s*/g, '\n').trim();
    if (n >= 1 && n <= cues.length && text) found.set(n, text);
  }
  const missing = cues.map((_, i) => i + 1).filter((n) => !found.has(n));
  return { items: [...found].map(([n, text]) => ({ id: cues[n - 1].id, text })), missing };
}
