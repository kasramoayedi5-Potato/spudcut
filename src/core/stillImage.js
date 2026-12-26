// عکس ← ویدیوی ساکن و سبک، تا پیش‌نمایش و اکسپورت همون‌طور که هست باهاش کار کنن
const IMAGE_EXT = /\.(png|apng|jpe?g|jfif|webp|gif|bmp|avif|heic|heif|tiff?|svg|ico)$/i;
const LENGTH = 60;      // بیشترین طولی که کلیپ عکس کشیده می‌شه (ثانیه)
const FPS = 2;
export const STILL_CLIP = 5;

export const isImage = (file) => file.type.startsWith('image/') || IMAGE_EXT.test(file.name);

async function decode(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new Error('این دستگاه این نوع عکس رو باز نمی‌کنه');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function imageToVideo(file) {
  if (typeof VideoEncoder === 'undefined') throw new Error('این دستگاه نمی‌تونه عکس رو به کلیپ تبدیل کنه');
  const img = await decode(file);
  const w = img.naturalWidth || 1080;
  const h = img.naturalHeight || 1080;
  const k = Math.min(1, 1920 / Math.max(w, h), 1080 / Math.min(w, h));
  const even = (v) => Math.max(64, Math.round((v * k) / 2) * 2);
  const canvas = new OffscreenCanvas(even(w), even(h));
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height); // جای شفاف سیاه می‌شه

  const lib = await import('../vendor/mediabunny.min.mjs');
  const output = new lib.Output({ format: new lib.Mp4OutputFormat(), target: new lib.BufferTarget() });
  const source = new lib.CanvasSource(canvas, { codec: 'avc', bitrate: 4e6, keyFrameInterval: 2 });
  output.addVideoTrack(source, { frameRate: FPS });
  await output.start();
  for (let i = 0; i < LENGTH * FPS; i++) await source.add(i / FPS, 1 / FPS);
  await output.finalize();
  return new File([output.target.buffer], file.name, { type: 'video/mp4' });
}
