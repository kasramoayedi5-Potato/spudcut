// فرمان‌های ادیت برای هوش مصنوعی: ساختن متن درخواست، خوندن جواب، اجرا (همه‌اش یه آندو)
import { clipEnd, clipLen, isHold, isText, speedOf, trackType } from './timeline.js';
import { speechRanges, SILENCE_DEFAULT } from './silence.js';
import { STYLES, POSITIONS } from './textStyle.js';
import { MIN_LEN } from './project.js';

const r2 = (n) => Math.round(n * 100) / 100;
const num = (v, d) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
const TYPE = { video: 'ویدیو', audio: 'صدا', text: 'متن' };

// شماره‌ی کلیپ‌ها: ترتیب ترک‌ها، بعد زمان شروع
export function numberClips(p) {
  const order = new Map(p.tracks.map((t, i) => [t.id, i]));
  const list = [...p.clips].sort((a, b) => order.get(a.track) - order.get(b.track) || a.start - b.start);
  return new Map(list.map((c, i) => [String(i + 1), c.id]));
}

function describe(p, map) {
  const lines = [...map].map(([n, id]) => {
    const c = p.clips.find((x) => x.id === id);
    const track = p.tracks.findIndex((t) => t.id === c.track) + 1;
    let s = `${n}) ${TYPE[trackType(p, c)]}، ترک ${track}، از ${r2(c.start)} تا ${r2(clipEnd(c))} ثانیه`;
    if (isText(c)) return `${s}، متن: ${JSON.stringify(c.text)}`;
    s += `، فایل: ${JSON.stringify(p.media[c.mediaId]?.name || '')}`;
    if (isHold(c)) return `${s}، تصویر ثابت`;
    if (speedOf(c) !== 1) s += `، سرعت ${r2(speedOf(c))}`;
    if (c.mute) s += '، بی‌صدا';
    return s;
  });
  return lines.join('\n') || '(تایم‌لاین خالیه)';
}

export function buildPrompt(p, request, shotAt = null) {
  const map = numberClips(p);
  const text = `تو دستیار یه برنامه‌ی ادیت ویدیو هستی. ویدیو رو نمی‌بینی و صداش رو نمی‌شنوی؛ فقط فهرست زیر رو داری. زمان‌ها ثانیه‌ی تایم‌لاین‌ان.
جواب رو فقط به شکل یه آرایه‌ی JSON داخل بلوک کد بده، با عددهای انگلیسی. فرمان‌ها به ترتیب اجرا می‌شن و زمان‌ها بعد از هر برش یا حذف عوض می‌شن، پس برش‌ها رو از آخر به اول بده. اگه چیزی از دستت برنمیاد، اصلاً فرمانش رو ننویس و بیرون بلوک کد توضیح بده.

فرمان‌ها (clip = شماره‌ی کلیپ):
{"do":"cut_time","from":5,"to":8}  این بازه از همه‌ی ترک‌ها حذف و جاش بسته می‌شه
{"do":"split","clip":1,"at":4,"new":"a"}  برش؛ تیکه‌ی راست از این به بعد "a" صدا زده می‌شه
{"do":"delete","clip":1,"ripple":true}  ripple یعنی جای خالی همون ترک بسته بشه
{"do":"trim","clip":1,"start":2,"end":9}
{"do":"move","clip":1,"start":10}
{"do":"duplicate","clip":1}
{"do":"silence","clip":1}  سکوت‌های کلیپ حذف می‌شه
{"do":"speed","clip":1,"value":1.5}  از 0.25 تا 4؛ کلیپ‌های بعدی همون ترک هم جابه‌جا می‌شن
{"do":"volume","clip":1,"percent":80,"mute":false}  درصد از 0 تا 200
{"do":"fade","clip":1,"in":1,"out":1}
{"do":"transition","clip":1,"side":"in","type":"fade","dur":0.5}  type: fade, wipe, slide, none
{"do":"zoom","clip":1,"scale":1.3,"x":0,"y":0}  x و y از -1 تا 1
{"do":"freeze","clip":1,"at":3,"dur":2}
{"do":"detach_audio","clip":1}
{"do":"add_text","text":"سلام","start":0,"dur":3,"style":"title","pos":"center","size":1}
{"do":"edit_text","clip":2,"text":"...","style":"yellow","pos":"top","size":1.2}
style: ${Object.keys(STYLES).join(', ')} ، pos: ${Object.keys(POSITIONS).join(', ')} ، size از 0.5 تا 2

تایم‌لاین:
${describe(p, map)}

درخواست من:
${request.trim()}`;
  const shot = shotAt == null ? '' : `\n\nیه عکس از کادر تصویر تو ثانیه‌ی ${r2(shotAt)} هم می‌فرستم؛ فقط همون یه لحظه‌ست.`;
  return { text: text + shot, map };
}

export function parseReply(reply) {
  const fence = reply.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : reply;
  const a = body.indexOf('[');
  const b = body.lastIndexOf(']');
  if (a < 0 || b < a) return null;
  try {
    const list = JSON.parse(body.slice(a, b + 1));
    return Array.isArray(list) && list.length && list.every((c) => c && typeof c.do === 'string') ? list : null;
  } catch { return null; }
}

const NAMES = {
  cut_time: (c) => `حذف بازه‌ی ${c.from} تا ${c.to} ثانیه`,
  split: (c) => `برش کلیپ ${c.clip} تو ثانیه‌ی ${c.at}`,
  delete: (c) => `حذف کلیپ ${c.clip}`,
  trim: (c) => `کوتاه/بلند کردن کلیپ ${c.clip}`,
  move: (c) => `بردن کلیپ ${c.clip} به ثانیه‌ی ${c.start}`,
  duplicate: (c) => `تکثیر کلیپ ${c.clip}`,
  silence: (c) => `حذف سکوت‌های کلیپ ${c.clip}`,
  speed: (c) => `سرعت کلیپ ${c.clip} بشه ${c.value}`,
  volume: (c) => `صدای کلیپ ${c.clip}${c.mute ? ' بی‌صدا' : ` بشه ${c.percent}٪`}`,
  fade: (c) => `محو شدن صدا و تصویر کلیپ ${c.clip}`,
  transition: (c) => `ترنزیشن کلیپ ${c.clip}`,
  zoom: (c) => `اندازه و جای کلیپ ${c.clip}`,
  freeze: (c) => `تصویر ثابت روی کلیپ ${c.clip}`,
  detach_audio: (c) => `جدا کردن صدای کلیپ ${c.clip}`,
  add_text: (c) => `متن تازه: «${c.text}» از ثانیه‌ی ${c.start}`,
  edit_text: (c) => `تغییر متن کلیپ ${c.clip}${c.text !== undefined ? `: «${c.text}»` : ''}`
};
export const summarize = (c) => NAMES[c.do]?.(c) ?? `فرمان ناشناخته: ${c.do}`;

// جواب: { done, failed: [{ line, why }] }
export function runCommands(state, commands, map, { peaksOf = () => null } = {}) {
  const ids = new Map(map);
  const p = () => state.getProject();
  const find = (id) => p().clips.find((c) => c.id === id);
  const snap = () => JSON.stringify([p().tracks, p().clips]);
  const later = (c) => p().clips.filter((o) => o.track === c.track && o.id !== c.id && o.start >= clipEnd(c) - 1e-9).sort((a, b) => a.start - b.start);

  function one(cmd) {
    if (cmd.do === 'cut_time') {
      const from = Math.max(0, num(cmd.from, NaN));
      const to = num(cmd.to, NaN);
      if (!(to - from >= MIN_LEN)) return 'بازه درست نیست';
      state.split(from);
      state.split(to);
      for (const c of [...p().clips]) {
        const mid = c.start + clipLen(c) / 2;
        if (mid > from && mid < to) state.removeClip(c.id);
      }
      for (const c of p().clips.filter((x) => x.start >= to - MIN_LEN).sort((a, b) => a.start - b.start)) state.moveClip(c.id, { start: c.start - (to - from) });
      return;
    }
    if (cmd.do === 'add_text') {
      const start = Math.max(0, num(cmd.start, 0));
      const dur = Math.max(MIN_LEN, num(cmd.dur, 3));
      const free = p().tracks.find((t) => t.type === 'text' && p().clips.every((c) => c.track !== t.id || clipEnd(c) <= start + 1e-9 || c.start >= start + dur - 1e-9));
      const id = state.addText({ track: free ? free.id : state.addTrack('text'), start, dur, text: String(cmd.text || 'متن') });
      state.setClipProps(id, { style: cmd.style, pos: cmd.pos, size: num(cmd.size) });
      if (cmd.new) ids.set(String(cmd.new), id);
      return;
    }
    const id = ids.get(String(cmd.clip));
    const c = id && find(id);
    if (!c) return 'این کلیپ پیدا نشد';
    switch (cmd.do) {
      case 'split': {
        const [right] = state.split(num(cmd.at, NaN), id);
        if (right && cmd.new) ids.set(String(cmd.new), right);
        break;
      }
      case 'delete': state.removeClip(id, !!cmd.ripple); break;
      case 'trim':
        if (num(cmd.start) !== undefined) state.trimEdge(id, 'start', num(cmd.start));
        if (num(cmd.end) !== undefined) state.trimEdge(id, 'end', num(cmd.end));
        break;
      case 'move': state.moveClip(id, { start: num(cmd.start) }); break;
      case 'duplicate': state.duplicateClip(id); break;
      case 'silence': {
        if (isText(c) || isHold(c)) return 'این کلیپ صدا نداره';
        const peaks = peaksOf(c.mediaId);
        if (!peaks) return 'شکل موج هنوز آماده نیست';
        const ranges = speechRanges(peaks, { from: c.in, to: c.out, ...SILENCE_DEFAULT, speed: speedOf(c) });
        if (!ranges.length) return 'کلش سکوت دیده شد؛ دست نزدم';
        if (ranges.length === 1 && ranges[0][0] <= c.in && ranges[0][1] >= c.out) return 'سکوتی پیدا نشد';
        state.keepRanges(id, ranges);
        break;
      }
      case 'speed': {
        const s = Math.min(4, Math.max(0.25, num(cmd.value, NaN)));
        if (!s || isText(c) || isHold(c)) return 'سرعت این کلیپ عوض نمی‌شه';
        const delta = (c.out - c.in) / s - clipLen(c);
        const after = later(c);
        if (delta > 0) for (const o of after.reverse()) state.moveClip(o.id, { start: o.start + delta });
        state.setClipProps(id, { speed: s });
        if (delta < 0) for (const o of after) state.moveClip(o.id, { start: o.start + delta });
        break;
      }
      case 'volume': {
        const percent = num(cmd.percent);
        state.setClipProps(id, { vol: percent === undefined ? undefined : percent / 100, mute: cmd.mute });
        break;
      }
      case 'fade': state.setClipProps(id, { fadeIn: num(cmd.in), fadeOut: num(cmd.out) }); break;
      case 'transition': state.setClipProps(id, { [cmd.side === 'out' ? 'vOut' : 'vIn']: { type: cmd.type, dur: num(cmd.dur, 0.5) } }); break;
      case 'zoom': state.setClipProps(id, { scale: num(cmd.scale), x: num(cmd.x), y: num(cmd.y) }); break;
      case 'freeze': if (!state.addFreeze(id, num(cmd.at, NaN), Math.max(MIN_LEN, num(cmd.dur, 2)))) return 'تصویر ثابت اینجا نمی‌شه'; break;
      case 'detach_audio': if (!state.detachAudio(id)) return 'صدایی برای جدا کردن نیست'; break;
      case 'edit_text':
        if (!isText(c)) return 'این کلیپ متن نیست';
        state.setClipProps(id, { text: cmd.text, style: cmd.style, pos: cmd.pos, size: num(cmd.size) });
        break;
      default: return 'این فرمان رو بلد نیستم';
    }
  }

  let done = 0;
  const failed = [];
  state.batch(() => {
    for (const cmd of commands) {
      const before = snap();
      let why;
      try { why = one(cmd); } catch { why = 'خطا تو اجرا'; }
      if (!why && snap() === before) why = 'چیزی عوض نشد';
      if (why) failed.push({ line: summarize(cmd), why }); else done++;
    }
  });
  return { done, failed };
}
