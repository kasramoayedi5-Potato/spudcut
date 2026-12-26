// کارگر پس‌زمینه برای شکل موج صدا و تصاویر ریز (و تشخیص این‌که فایل صدا داره یا نه)
import { ensureAudioCodecs } from '../compat/audioCodecs.js';
import { computeInfo, computePeaks, computeThumbs } from './assetJobs.js';

let libPromise = null;
const loadLib = () => libPromise || (libPromise = import('../vendor/mediabunny.min.mjs'));
const post = (m, transfer) => self.postMessage(m, transfer || []);

self.onmessage = async ({ data }) => {
  try {
    const lib = await loadLib();
    await ensureAudioCodecs(lib);
    if (data.type === 'info') post({ type: 'info', ...(await computeInfo(lib, data.file)) });
    if (data.type === 'peaks') {
      const peaks = await computePeaks(lib, data.file, data.duration);
      post({ type: 'peaks', peaks }, [peaks.buffer]);
    }
    if (data.type === 'thumbs') {
      await computeThumbs(lib, data.file, data.duration, data.interval, (items, done) => post({ type: done ? 'thumbsDone' : 'thumbs', items }));
    }
  } catch (err) {
    post({ type: 'fail', message: err && err.message ? err.message : String(err) });
  }
};
