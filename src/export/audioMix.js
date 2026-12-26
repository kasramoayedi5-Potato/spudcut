// میکس صدای همه‌ی ترک‌ها: بلوک‌های یک‌ثانیه‌ای، هر کلیپ با میزان صدا و فید خودش جمع می‌شه
import { gainAt } from '../core/timeline.js';
import { createDucker } from '../core/duck.js';
import { OUT_RATE } from './audioResample.js';
import { breathe } from './breathe.js';
import { stereoChunks } from './audioStream.js';

const BLOCK = OUT_RATE; // یک ثانیه
const WIN = OUT_RATE / 50; // پنجره‌ی ۲۰ میلی‌ثانیه‌ای داکینگ

// از روی صدای حرف‌ها، برای هر نمونه می‌گه چقدر داره حرف زده می‌شه
function envelope(ducker, l, r, state) {
  const env = new Float32Array(l.length);
  for (let s = 0; s < l.length; s += WIN) {
    const e = Math.min(l.length, s + WIN);
    let sum = 0;
    for (let i = s; i < e; i++) { const v = (l[i] + r[i]) / 2; sum += v * v; }
    const to = ducker.step(Math.sqrt(sum / (e - s)), (e - s) / OUT_RATE);
    for (let i = s; i < e; i++) env[i] = state.env + ((to - state.env) * (i - s + 1)) / (e - s);
    state.env = to;
  }
  return env;
}

class ClipStream {
  constructor(clip, gen) {
    this.clip = clip;
    this.gen = gen;
    this.chunks = [];
    this.covered = clip.start; // تا کجای تایم‌لاین تکه‌هاش آماده‌ست
    this.done = false;
  }

  async fill(until) {
    while (!this.done && this.covered < until) {
      const r = await this.gen.next();
      if (r.done) { this.done = true; break; }
      this.chunks.push(r.value);
      this.covered = Math.max(this.covered, r.value.at + r.value.l.length / OUT_RATE);
    }
  }

  // صدای این کلیپ رو تو بلوک [t0, t0 + n/نرخ) به خروجی اضافه می‌کنه
  mixInto(outL, outR, t0, n, env = null) {
    for (const c of this.chunks) {
      const offset = Math.round((c.at - t0) * OUT_RATE);
      const from = Math.max(0, -offset);
      const to = Math.min(c.l.length, n - offset);
      for (let i = from; i < to; i++) {
        let g = gainAt(this.clip, t0 + (offset + i) / OUT_RATE);
        if (env) g *= 1 - this.clip.duck * env[offset + i];
        outL[offset + i] += c.l[i] * g;
        outR[offset + i] += c.r[i] * g;
      }
    }
    const t1 = t0 + n / OUT_RATE;
    this.chunks = this.chunks.filter((c) => c.at + c.l.length / OUT_RATE > t1 + 1e-9);
  }

  get finished() { return this.done && !this.chunks.length; }
  close() { return this.gen.return(); }
}

// clips: [{ mediaId, start, in, out, vol, fadeIn, fadeOut }] ، tracks: mediaId ← ترک صدای ورودی
export async function runAudioMix({ lib, clips, tracks, source, total, progress }) {
  const sorted = [...clips].sort((a, b) => a.start - b.start);
  const frames = Math.round(total * OUT_RATE);
  const live = [];
  let next = 0;
  const ducker = createDucker();
  const duckState = { env: 0 };
  const ducking = clips.some((c) => c.duck);
  try {
    for (let b = 0; b * BLOCK < frames; b++) {
      await breathe();
      progress.check();
      const n = Math.min(BLOCK, frames - b * BLOCK);
      const t0 = (b * BLOCK) / OUT_RATE;
      const t1 = t0 + n / OUT_RATE;
      while (next < sorted.length && sorted[next].start < t1 - 1e-9) {
        const clip = sorted[next++];
        live.push(new ClipStream(clip, stereoChunks(clip, new lib.AudioSampleSink(tracks.get(clip.mediaId)), progress)));
      }
      const outL = new Float32Array(n);
      const outR = new Float32Array(n);
      for (const stream of live) await stream.fill(t1);
      // اول حرف‌ها، بعد (با توجه به بلندی‌شون) موزیک‌های داکینگ‌دار
      for (const stream of live) if (!stream.clip.duck) stream.mixInto(outL, outR, t0, n);
      if (ducking) {
        const env = envelope(ducker, outL, outR, duckState);
        for (const stream of live) if (stream.clip.duck) stream.mixInto(outL, outR, t0, n, env);
      }
      for (let i = live.length - 1; i >= 0; i--) if (live[i].finished) live.splice(i, 1);
      const data = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        data[i] = Math.max(-1, Math.min(1, outL[i]));
        data[n + i] = Math.max(-1, Math.min(1, outR[i]));
      }
      const sample = new lib.AudioSample({ data, format: 'f32-planar', numberOfChannels: 2, sampleRate: OUT_RATE, timestamp: t0 });
      await source.add(sample);
      sample.close();
    }
  } finally {
    await Promise.all(live.map((s) => s.close().catch(() => {})));
  }
}
