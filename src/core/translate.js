// ترجمه‌ی زیرنویس: تیکه‌های یه جمله رو کنار هم می‌ذاره (ترجمه بهتر بشه) و جواب رو دوباره پخش می‌کنه
export const needsTranslation = (text) => /[A-Za-z]/.test(text || '');

// cues: [{ id, text, start, dur }] ← گروه‌های هم‌جمله
export function groupSentences(cues, { maxLen = 4, maxGap = 1 } = {}) {
  const groups = [];
  let group = [];
  const close = () => { if (group.length) groups.push(group); group = []; };
  for (const c of cues.filter((x) => needsTranslation(x.text)).sort((a, b) => a.start - b.start)) {
    const prev = group[group.length - 1];
    if (prev && c.start - (prev.start + prev.dur) > maxGap) close();
    group.push(c);
    if (group.length >= maxLen || /[.?!]["')]*\s*$/.test(c.text)) close();
  }
  close();
  return groups;
}

// کلمه‌ها رو به نسبت طول متن اصلی بین تیکه‌ها پخش می‌کنه؛ اگه کلمه کم باشه null
export function splitWords(text, weights) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < weights.length) return null;
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let at = 0;
  let sum = 0;
  return weights.map((w, i) => {
    sum += w;
    const left = weights.length - 1 - i;
    const end = left ? Math.min(words.length - left, Math.max(at + 1, Math.round((words.length * sum) / total))) : words.length;
    const piece = words.slice(at, end).join(' ');
    at = end;
    return piece;
  });
}
