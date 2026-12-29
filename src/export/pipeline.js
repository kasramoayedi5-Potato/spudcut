// خط تولید اکسپورت: ورودی‌ها رو باز می‌کنه، تصویر و صدا رو همزمان انکود می‌کنه و فایل MP4 می‌سازه
import { AUDIO_BITRATE, totalFrames } from './plan.js';
import { openTarget, sizeOf } from './target.js';
import { runVideo } from './videoLoop.js';
import { runAudioMix } from './audioMix.js';

export class Cancelled extends Error {}
export class UserError extends Error {}

function makeProgress(total, flags, post) {
  const t0 = performance.now();
  let last = 0;
  let frames = 0;
  return {
    check() { if (flags.cancelled) throw new Cancelled(); },
    tick() {
      frames++;
      const now = performance.now();
      if (now - last < 250) return;
      last = now;
      post({ type: 'progress', ratio: Math.min(1, frames / total), seconds: (now - t0) / 1000 });
    }
  };
}

// فایل‌های لازم رو باز می‌کنه: media: شناسه ← { video: sink|null, audioTrack|null }
async function openInputs(lib, job) {
  const inputs = [];
  const media = new Map();
  for (const id of new Set([...job.needVideo, ...job.needAudio])) {
    const input = new lib.Input({ source: new lib.BlobSource(job.files[id]), formats: lib.ALL_FORMATS });
    inputs.push(input);
    let video = null;
    let audioTrack = null;
    if (job.needVideo.includes(id)) {
      const track = await input.getPrimaryVideoTrack();
      if (!track) throw new UserError('یکی از ویدیوها تصویر نداره');
      if (!(await track.canDecode())) throw new UserError('این دستگاه نمی‌تونه یکی از ویدیوها رو بخونه (کدک پشتیبانی‌نشده)');
      video = track;
    }
    if (job.needAudio.includes(id)) {
      const track = await input.getPrimaryAudioTrack();
      if (track && !(await track.canDecode())) throw new UserError('صدای یکی از فایل‌ها قابل خوندن نیست (کدک پشتیبانی‌نشده)');
      audioTrack = track || null;
    }
    media.set(id, { video, audioTrack });
  }
  return { inputs, media };
}

// کدکی که این دستگاه برای صدا می‌تونه بسازه (AAC ترجیح داده می‌شه)
async function pickAudioCodec(lib, post) {
  const opts = { numberOfChannels: 2, sampleRate: 48000, bitrate: AUDIO_BITRATE };
  if (await lib.canEncodeAudio('aac', opts)) return 'aac';
  if (await lib.canEncodeAudio('opus', opts)) {
    post({ type: 'note', text: 'این دستگاه AAC نداره؛ صدا با Opus ساخته می‌شه (تو بعضی پخش‌کننده‌های قدیمی ممکنه نباشه)' });
    return 'opus';
  }
  throw new UserError('این دستگاه نمی‌تونه صدا رو فشرده کنه');
}

// اول با مسیر مستقیم؛ اگه این دستگاه باهاش خطا داد، یه بار از اول فقط با تخته
export async function exportProject(job, post, flags, lib) {
  const direct = { on: true, used: 0 };
  try {
    await runExport(job, post, flags, lib, direct);
  } catch (err) {
    if (!direct.used || err instanceof Cancelled || err instanceof UserError) throw err;
    post({ type: 'note', text: 'مسیر سریع نشد؛ خروجی از اول با روش قبلی ساخته می‌شه' });
    await runExport(job, post, flags, lib, { on: false, used: 0 });
  }
}

async function runExport(job, post, flags, lib, direct) {
  const { width, height, fps, bitrate } = job;
  const total = totalFrames(job.total, fps);
  let inputs = [];
  let output = null;
  let out = null;
  let finalized = false;
  try {
    const opened = await openInputs(lib, job);
    inputs = opened.inputs;
    const audioClips = job.audio.filter((a) => opened.media.get(a.mediaId).audioTrack);
    const tracks = new Map([...opened.media].map(([id, m]) => [id, m.audioTrack]));

    if (!(await lib.canEncodeVideo('avc', { width, height, bitrate, frameRate: fps }))) {
      throw new UserError('این دستگاه با این تنظیمات نمی‌تونه اکسپورت کنه. ۷۲۰ یا فریم‌ریت کمتر رو امتحان کن');
    }
    const audioCodec = audioClips.length ? await pickAudioCodec(lib, post) : null;

    out = await openTarget(job.target);
    output = new lib.Output({
      format: new lib.Mp4OutputFormat({ fastStart: false }),
      target: new lib.StreamTarget(out.writable, { chunked: true, chunkSize: 4 * 1024 * 1024 })
    });
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingQuality = 'high';
    const videoSource = new lib.VideoSampleSource({ codec: 'avc', bitrate, bitrateMode: 'variable', keyFrameInterval: 5 });
    output.addVideoTrack(videoSource, { frameRate: fps });
    let audioSource = null;
    if (audioCodec) {
      // ورودی از قبل استریو ۴۸ کیلوهرتزه (audioMix.js)، پس تبدیل لازم نیست
      audioSource = new lib.AudioSampleSource({ codec: audioCodec, bitrate: AUDIO_BITRATE });
      output.addAudioTrack(audioSource);
    }
    await output.start();

    const progress = makeProgress(total, flags, post);
    // تصویر و صدا باید همزمان تغذیه بشن تا فایل مرتب بسته‌بندی بشه
    await Promise.all([
      runVideo({ lib, job, tracks: new Map([...opened.media].map(([id, m]) => [id, m.video])), canvas, ctx, source: videoSource, fps, progress, total, direct }),
      audioSource ? runAudioMix({ lib, clips: audioClips, tracks, source: audioSource, total: job.total, progress }) : null
    ]);
    progress.check();
    await output.finalize();
    finalized = true;
    if (direct.used) post({ type: 'note', text: '⚡ مسیر سریع استفاده شد' });
    post({ type: 'done', size: await sizeOf(out.handle) });
  } catch (err) {
    if (!finalized) {
      if (output) await output.cancel().catch(() => {});
      const willRetry = direct.used && !(err instanceof Cancelled) && !(err instanceof UserError);
      if (out && !willRetry) await out.remove();
    }
    throw err;
  } finally {
    inputs.forEach((input) => input.dispose());
  }
}
