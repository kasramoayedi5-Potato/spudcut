// مسیر مستقیم: فریمی که هیچ تغییری لازم نداره بدون تخته (canvas) مستقیم می‌ره به انکودر
const near = (a, b) => Math.abs(a - b) < 1e-4;

// فقط از روی پروژه: یه لایه‌ی ساده که دقیقاً کل کادر رو پر می‌کنه، بدون متن
export function plainLayer(layers, texts) {
  if (layers.length !== 1 || texts.length) return false;
  const st = layers[0];
  const { rect, crop } = st;
  return !st.key && !st.bgColor && !st.rot && !st.flipH && !st.flipV && !st.dx
    && st.alpha > 0.999 && st.reveal > 0.999
    && !crop.l && !crop.t && !crop.r && !crop.b
    && near(rect.x, 0) && near(rect.y, 0) && near(rect.w, 1) && near(rect.h, 1);
}

// خود فریم هم باید هم‌اندازه‌ی خروجی، بدون چرخش و غیر HDR باشه
export function plainSample(sample, W, H) {
  const transfer = sample.colorSpace?.transfer;
  return !sample.rotation && !sample.flip
    && sample.codedWidth === W && sample.codedHeight === H
    && sample.displayWidth === W && sample.displayHeight === H
    && transfer !== 'hlg' && transfer !== 'pq';
}
