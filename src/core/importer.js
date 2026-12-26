// وارد کردن ویدیو و صدا: انتخاب فایل، بررسی، نگه‌داری و گذاشتن تو تایم‌لاین
import { uid } from './project.js';
import { toast, hideToast } from '../ui/toast.js';
import { imageToVideo, isImage, STILL_CLIP } from './stillImage.js';
import { convertMedia, convertImage } from './converter.js';

async function stillFile(file) {
  try {
    return await imageToVideo(file);
  } catch {
    return imageToVideo(await convertImage(file));
  }
}

// فایلی که مرورگر می‌فهمه دست‌نخورده می‌مونه؛ بقیه خودکار تبدیل می‌شن
async function prepare(pick, media, assets) {
  const { name } = pick.file;
  let extra = await assets.probeInfo(pick.file);
  const info = await media.probe(pick.file).catch(() => null);
  if (info && extra.readable) return { pick, info, extra };
  const say = (r) => toast(`تبدیل «${name}»: ${Math.round(r * 100)}٪`, true);
  toast('آماده‌کردن مبدل… (بار اول حدود ۳۲ مگ دانلود می‌شه)', true);
  const file = await convertMedia(pick.file, {
    hasVideo: extra.hasVideo,
    copyVideo: extra.videoOk && !!info && info.w > 0,
    onProgress: say
  });
  extra = await assets.probeInfo(file);
  return { pick: { file, handle: null }, info: await media.probe(file), extra };
}

export async function importMedia({ state, media, assets, input, onAdded = () => {} }) {
  let picks;
  try {
    picks = await media.pickMedia(input);
  } catch (err) {
    toast(`❌ ${err.message}`);
    return;
  }
  let failed = false;
  for (let pick of picks) {
    const name = pick.file.name;
    try {
      const still = isImage(pick.file);
      if (still) {
        toast(`آماده‌کردن عکس «${name}»…`, true);
        pick = { file: await stillFile(pick.file), handle: null };
      }
      toast(`بررسی «${name}»…`, true);
      let info, extra;
      if (still) {
        info = await media.probe(pick.file);
        extra = await assets.probeInfo(pick.file);
      } else ({ pick, info, extra } = await prepare(pick, media, assets));
      const kind = info.w > 0 && extra.hasVideo !== false ? 'video' : 'audio';
      if (kind === 'audio' && extra.hasAudio === false) throw new Error('نه تصویر داره نه صدا');
      const id = uid();
      const storage = await media.store(id, pick, (r) => toast(`کپی «${name}» تو برنامه: ${Math.round(r * 100)}٪`, true));
      const item = { id, name, size: pick.file.size, duration: info.duration, w: info.w, h: info.h, kind, hasAudio: extra.hasAudio, storage };
      if (still) Object.assign(item, { still: true, clipLen: STILL_CLIP });
      state.addMedia(item);
      state.addClip(id);
      assets.ensure(item); // شکل موج و تصاویر ریز تو پس‌زمینه ساخته می‌شن
      onAdded(item);       // پروکسی (اگه لازم باشه)
    } catch (err) {
      failed = true;
      toast(`❌ ${name}: ${err.message}`);
    }
  }
  if (picks.length && !failed) hideToast();
}
