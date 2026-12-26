// ساختار داده‌ی پروژه (نسخه ۲: چند ترک، کلیپ با جای آزاد) و تبدیل پروژه‌های قدیمی
//
// پروژه: { v: 2, aspect, media: {id: {...}}, tracks: [{id, type}], clips: [...] }
// ترک‌ها از بالا به پایین چیده شدن؛ تو ترک‌های ویدیو، ترک بالاتر روی ترک پایین‌تر دیده می‌شه.
// کلیپ رسانه: { id, track, mediaId, start, in, out, vol, fadeIn, fadeOut, mute }
//   فیلدهای اختیاری ویدیو: speed (۰.۲۵ تا ۴)، scale/x/y (اندازه و جای تصویر)، crop {l,t,r,b}، fit (جا شدن)،
//   vIn/vOut: { type: 'fade'|'wipe'|'slide', dur } (ترنزیشن ورود و خروج)
//   key: { color, sim, smooth, spill } (پرده‌ی سبز) ، duck: ۰ تا ۰.۹ (موقع حرف زدن چقدر آروم بشه)
// کلیپ فریز: { id, track, mediaId, start, dur, hold: true, at } (فریم ثابت از زمان at فایل)
// کلیپ متن:   { id, track, start, dur, text, style, pos, size }
// خود پروژه: fit (جا شدن پیش‌فرض: blur|cover|contain)، fitChosen (کاربر انتخاب کرده؟)

export const MIN_LEN = 0.1; // کوتاه‌ترین کلیپ (ثانیه)

export const uid = () => Math.random().toString(36).slice(2, 10);

export const defaultTracks = () => [
  { id: 't1', type: 'text' },
  { id: 'v1', type: 'video' },
  { id: 'a1', type: 'audio' }
];

export const emptyProject = () => ({ v: 2, aspect: '16:9', fit: 'blur', fitChosen: false, media: {}, tracks: defaultTracks(), clips: [] });

// پروژه‌های ذخیره‌شده‌ی قدیمی فیلدهای تازه رو ندارن
export function withDefaults(p) {
  if (!p) return p;
  if (!['blur', 'cover', 'contain'].includes(p.fit)) p.fit = 'blur';
  p.fitChosen = !!p.fitChosen;
  return p;
}

// پروژه‌ی نسخه ۱ (یه ردیف کلیپ پشت‌سرهم) رو به نسخه ۲ تبدیل می‌کنه
export function migrate(project) {
  if (!project) return project;
  if (project.v === 2) return withDefaults(project);
  const media = {};
  for (const [id, info] of Object.entries(project.media || {})) media[id] = { kind: 'video', hasAudio: true, ...info };
  let start = 0;
  const clips = (project.clips || []).map((c) => {
    const clip = { id: c.id, track: 'v1', mediaId: c.mediaId, start, in: c.in, out: c.out, vol: 1, fadeIn: 0, fadeOut: 0, mute: false };
    start += c.out - c.in;
    return clip;
  });
  return withDefaults({ v: 2, aspect: project.aspect || '16:9', media, tracks: defaultTracks(), clips });
}

// اسم کوتاه ترک برای نمایش: T1، V1 (پایین‌ترین ویدیو)، A1 (بالاترین صدا)
export function trackLabel(project, track) {
  const same = project.tracks.filter((t) => t.type === track.type);
  const index = same.indexOf(track);
  if (track.type === 'text') return `T${index + 1}`;
  if (track.type === 'video') return `V${same.length - index}`;
  return `A${index + 1}`;
}
