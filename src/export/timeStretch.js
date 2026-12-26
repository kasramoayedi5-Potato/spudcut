// تند/کند کردن صدا بدون عوض شدن لحنش (تکه‌تکه، هر تکه جایی بریده می‌شه که با قبلی جور باشه)
const HOP = 960;    // ۲۰ میلی‌ثانیه
const SEEK = 480;   // ۱۰ میلی‌ثانیه جست‌وجو برای جورترین جا

export class TimeStretcher {
  constructor(speed) {
    this.speed = speed;
    this.l = [];
    this.r = [];
    this.base = 0;   // شماره‌ی اولین نمونه‌ی داخل بافر
    this.total = 0;  // کل ورودی
    this.k = 0;      // شماره‌ی تکه‌ی خروجی
    this.prev = 0;   // جای تکه‌ی قبلی تو ورودی
    this.made = 0;   // کل خروجی
  }

  push({ l, r }) {
    for (let i = 0; i < l.length; i++) { this.l.push(l[i]); this.r.push(r[i]); }
    this.total += l.length;
    return this.emit(false);
  }

  flush() { return this.emit(true); }

  at(buf, i) { return buf[i - this.base] || 0; }

  best(nominal, target) {
    let pos = nominal;
    let top = -Infinity;
    for (let p = Math.max(this.base, nominal - SEEK); p <= nominal + SEEK; p += 4) {
      let xy = 0;
      let yy = 1e-9;
      for (let i = 0; i < HOP; i += 4) {
        const y = this.at(this.l, p + i) + this.at(this.r, p + i);
        xy += y * (this.at(this.l, target + i) + this.at(this.r, target + i));
        yy += y * y;
      }
      const score = xy / Math.sqrt(yy);
      if (score > top) { top = score; pos = p; }
    }
    return pos;
  }

  emit(final) {
    const startFrame = this.made;
    const want = Math.round(this.total / this.speed);
    const outL = [];
    const outR = [];
    for (;;) {
      const nominal = Math.round(this.k * HOP * this.speed);
      const target = this.prev + HOP;
      if (final ? this.made >= want : Math.max(nominal + SEEK, target) + HOP > this.total) break;
      const pos = this.k ? this.best(nominal, target) : 0;
      const n = final ? Math.min(HOP, want - this.made) : HOP;
      for (let i = 0; i < n; i++) {
        const w = this.k ? i / HOP : 1;
        outL.push(this.at(this.l, target + i) * (1 - w) + this.at(this.l, pos + i) * w);
        outR.push(this.at(this.r, target + i) * (1 - w) + this.at(this.r, pos + i) * w);
      }
      this.made += n;
      this.prev = pos;
      this.k++;
    }
    // دور ریختن ورودی مصرف‌شده
    const keep = Math.min(this.prev + HOP, Math.round(this.k * HOP * this.speed) - SEEK);
    const drop = Math.min(this.l.length, Math.max(0, keep - this.base));
    this.l.splice(0, drop);
    this.r.splice(0, drop);
    this.base += drop;
    if (!outL.length) return null;
    return { l: Float32Array.from(outL), r: Float32Array.from(outR), startFrame };
  }
}
