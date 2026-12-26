// صدای یه کلیپ به‌صورت تکه‌های استریو ۴۸ کیلوهرتز با زمان شروع روی تایم‌لاین
import { OUT_RATE, StereoResampler, mixToStereo } from './audioResample.js';
import { TimeStretcher } from './timeStretch.js';

// clip: { start, in, out, speed }  (زمان‌ها ثانیه). سرعت: صدا سریع‌تر خونده می‌شه (مثل صفحه‌ی گرامافون، صدا نازک/کلفت می‌شه)
export async function* stereoChunks(clip, sink, progress) {
  let rs = null;
  let st = null; // فقط وقتی «حفظ صدا» روشنه
  let t0 = 0; // زمان منبع اولین نمونه‌ی این مرحله‌ی تبدیل
  const speed = clip.speed > 0 ? clip.speed : 1;
  const keep = !!clip.keepPitch && speed !== 1;
  const stretched = (c) => (st && c ? st.push(c) : c);
  const finish = () => {
    const tail = rs.flush();
    if (!st) return tail ? [tail] : [];
    return [tail && st.push(tail), st.flush()].filter(Boolean);
  };
  const stamp = (c) => ({ ...c, at: clip.start + (t0 - clip.in) / speed + c.startFrame / OUT_RATE });

  for await (const raw of sink.samples(clip.in, clip.out)) {
    progress.check();
    // فقط بخشی از نمونه که تو بازه‌ی کلیپه
    const from = Math.max(0, Math.round((clip.in - raw.timestamp) * raw.sampleRate));
    const to = Math.min(raw.numberOfFrames, Math.round((clip.out - raw.timestamp) * raw.sampleRate));
    if (to - from < 1) { raw.close(); continue; }
    const piece = from > 0 || to < raw.numberOfFrames ? raw.trim(from, to) : raw;
    if (piece !== raw) raw.close();

    if (!rs || rs.sourceRate !== piece.sampleRate) {
      if (rs) for (const c of finish()) yield stamp(c);
      st = keep ? new TimeStretcher(speed) : null;
      rs = new StereoResampler(piece.sampleRate * (keep ? 1 : speed));
      rs.sourceRate = piece.sampleRate;
      t0 = piece.timestamp;
    }
    const chunk = stretched(rs.push(mixToStereo(piece)));
    piece.close();
    if (chunk) yield stamp(chunk);
  }
  if (rs) for (const c of finish()) yield stamp(c);
}
