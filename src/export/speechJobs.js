// صدای یه بازه از فایل رو به شکل تک‌کاناله‌ی ۱۶ کیلوهرتز (ورودی مدل گفتار) پنجره‌پنجره می‌ده
export const SPEECH_RATE = 16000;
export const WINDOW_S = 600; // هر پنجره ۱۰ دقیقه، تا حافظه کم بمونه

// میانگین‌گیری ساده، با هر نرخ نمونه‌ی ورودی
export class Mono16k {
  constructor(rate) { this.rate = rate; this.sum = 0; this.n = 0; this.pos = 0; }
  push(mono) {
    const out = new Float32Array(Math.ceil((mono.length * SPEECH_RATE) / this.rate) + 1);
    let k = 0;
    for (let i = 0; i < mono.length; i++) {
      this.sum += mono[i];
      this.n++;
      this.pos += SPEECH_RATE;
      if (this.pos >= this.rate) { out[k++] = this.sum / this.n; this.sum = 0; this.n = 0; this.pos -= this.rate; }
    }
    return out.subarray(0, k);
  }
}

// نتیجه: دنباله‌ی { offset (ثانیه‌ی منبع)، audio (Float32Array) }
export async function* windows16k(lib, file, from, to, check = () => {}) {
  const input = new lib.Input({ source: new lib.BlobSource(file), formats: lib.ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new Error('این کلیپ صدا نداره');
    const sink = new lib.AudioSampleSink(track);
    let rs = null;
    let parts = [];
    let len = 0;
    let offset = from;
    for await (const s of sink.samples(from, to)) {
      check();
      const first = Math.max(0, Math.round((from - s.timestamp) * s.sampleRate));
      const last = Math.min(s.numberOfFrames, Math.round((to - s.timestamp) * s.sampleRate));
      if (last - first >= 1) {
        const n = s.numberOfFrames;
        const mono = new Float32Array(n);
        const plane = new Float32Array(n);
        const ch = Math.min(s.numberOfChannels, 2);
        for (let c = 0; c < ch; c++) {
          s.copyTo(plane, { planeIndex: c, format: 'f32-planar' });
          for (let i = 0; i < n; i++) mono[i] += plane[i] / ch;
        }
        if (!rs || rs.rate !== s.sampleRate) rs = new Mono16k(s.sampleRate);
        const piece = rs.push(mono.subarray(first, last));
        parts.push(piece);
        len += piece.length;
      }
      s.close();
      if (len >= WINDOW_S * SPEECH_RATE) {
        yield { offset, audio: concat(parts, len) };
        offset += len / SPEECH_RATE;
        parts = [];
        len = 0;
      }
    }
    if (len > SPEECH_RATE * 0.3) yield { offset, audio: concat(parts, len) };
  } finally { input.dispose(); }
}

function concat(parts, len) {
  const all = new Float32Array(len);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}
