// کارگر اکسپورت: کار سنگین تو این رشته‌ی جدا انجام می‌شه تا صفحه قفل نکنه
import '../compat/writeFallback.js';
import { ensureAudioCodecs } from '../compat/audioCodecs.js';
import { exportProject, Cancelled, UserError } from './pipeline.js';

const flags = { cancelled: false };
const post = (message) => self.postMessage(message);
let libPromise = null;
// کتابخونه‌ی بسته‌بندی MP4 فقط وقتی لازم شد بارگذاری می‌شه
const loadLib = () => libPromise || (libPromise = import('../vendor/mediabunny.min.mjs'));

// بیشترین فریم‌ریت بین ویدیوهای داده‌شده
async function probeFps(lib, files) {
  let best = 0;
  for (const file of files) {
    const input = new lib.Input({ source: new lib.BlobSource(file), formats: lib.ALL_FORMATS });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (track) best = Math.max(best, (await track.computePacketStats(120)).averagePacketRate);
    } finally {
      input.dispose();
    }
  }
  return best;
}

function friendly(err) {
  if (err instanceof UserError) return err.message;
  if (err && err.name === 'QuotaExceededError') return 'فضای خالی برای ذخیره‌ی ویدیو کافی نیست';
  if (err && err.name === 'NotAllowedError') return 'اجازه‌ی نوشتن فایل داده نشد';
  return `خطا تو اکسپورت: ${err && err.message ? err.message : err}`;
}

self.onmessage = async ({ data }) => {
  if (data.type === 'cancel') { flags.cancelled = true; return; }
  try {
    const lib = await loadLib();
    if (data.type === 'probe') post({ type: 'probed', fps: await probeFps(lib, data.files) });
    if (data.type === 'export') await ensureAudioCodecs(lib);
    if (data.type === 'export') await exportProject(data.job, post, flags, lib);
  } catch (err) {
    post(flags.cancelled || err instanceof Cancelled ? { type: 'cancelled' } : { type: 'error', message: friendly(err) });
  }
};
