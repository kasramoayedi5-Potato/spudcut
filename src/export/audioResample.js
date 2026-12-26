// تبدیل صدا به قالب ثابت خروجی: استریو ۴۸ کیلوهرتز. جریانی (تکه‌تکه) و با درون‌یابی مکعبی.
// لازمه چون انکودر صدا اجازه نمی‌ده نرخ یا تعداد کانال وسط کار عوض بشه (کلیپ‌ها می‌تونن فرق داشته باشن).
export const OUT_RATE = 48000;

// هر تعداد کانال رو به دو کانال (چپ و راست) تبدیل می‌کنه
export function mixToStereo(sample) {
  const n = sample.numberOfFrames;
  const planes = [];
  for (let c = 0; c < Math.min(sample.numberOfChannels, 6); c++) {
    const plane = new Float32Array(n);
    sample.copyTo(plane, { planeIndex: c, format: 'f32-planar' });
    planes.push(plane);
  }
  if (planes.length === 1) return { l: planes[0], r: planes[0] };
  if (planes.length < 6) return { l: planes[0], r: planes[1] };
  const k = Math.SQRT1_2;
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    l[i] = Math.max(-1, Math.min(1, planes[0][i] + k * (planes[2][i] + planes[4][i])));
    r[i] = Math.max(-1, Math.min(1, planes[1][i] + k * (planes[2][i] + planes[5][i])));
  }
  return { l, r };
}

const cubic = (p0, p1, p2, p3, t) =>
  p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));

export class StereoResampler {
  constructor(rate) {
    this.rate = rate;
    this.step = rate / OUT_RATE;   // هر فریم خروجی چند فریم ورودی جلو می‌ره
    this.buf = [new Float32Array(0), new Float32Array(0)];
    this.base = 0;                 // شماره‌ی کلی اولین فریم داخل بافر
    this.total = 0;                // کل فریم‌های ورودی تا الان
    this.next = 0;                 // شماره‌ی فریم خروجی بعدی
  }

  // یه تکه‌ی استریو می‌گیره؛ هر چقدر خروجی آماده شد برمی‌گردونه (یا null)
  push({ l, r }) {
    if (this.rate === OUT_RATE) {
      const startFrame = this.next;
      this.next += l.length;
      return l.length ? { l, r, startFrame } : null;
    }
    const keep = Math.max(0, Math.floor(this.next * this.step) - 1 - this.base);
    this.buf = [concat(this.buf[0].subarray(keep), l), concat(this.buf[1].subarray(keep), r)];
    this.base += keep;
    this.total += l.length;
    return this.emit(false);
  }

  flush() {
    return this.rate === OUT_RATE ? null : this.emit(true);
  }

  emit(final) {
    const startFrame = this.next;
    const last = this.total - 1;
    const outL = [];
    const outR = [];
    for (;;) {
      const pos = this.next * this.step;
      const i = Math.floor(pos);
      if (final ? pos > last : i + 2 > last) break;
      const t = pos - i;
      outL.push(this.sample(0, i, t, last));
      outR.push(this.sample(1, i, t, last));
      this.next++;
    }
    if (!outL.length) return null;
    return { l: Float32Array.from(outL), r: Float32Array.from(outR), startFrame };
  }

  // چهار نمونه‌ی دور i (با محدود کردن به ابتدا و انتهای صدا)
  sample(ch, i, t, last) {
    const b = this.buf[ch];
    const at = (k) => b[Math.max(0, Math.min(last, k)) - this.base];
    return cubic(at(i - 1), at(i), at(i + 1), at(i + 2), t);
  }
}

function concat(a, b) {
  const out = new Float32Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}
