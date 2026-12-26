// ساختن «دستور کار» اکسپورت از پروژه (بدون وابستگی به مرورگر)
import { audibleClips, clipEnd, isText, projectLength, speedOf, trackById } from '../core/timeline.js';
import { buildScene } from '../core/scene.js';

export function buildJob(project) {
  const total = projectLength(project);
  const scene = buildScene(project);
  // متن‌ها از ترک بالا به پایین (پایین‌ترین ترک آخره)
  const order = new Map(project.tracks.map((t, i) => [t.id, i]));
  const texts = project.clips
    .filter((c) => isText(c) && trackById(project, c.track))
    .sort((a, b) => order.get(a.track) - order.get(b.track))
    .map((c) => ({ start: c.start, end: clipEnd(c), text: c.text, style: c.style || 'classic', pos: c.pos || 'bottom', size: c.size || 1 }));
  const audio = audibleClips(project).map((c) => ({
    mediaId: c.mediaId, start: c.start, in: c.in, out: c.out, speed: speedOf(c), keepPitch: !!c.keepPitch,
    vol: c.vol === undefined ? 1 : c.vol, fadeIn: c.fadeIn || 0, fadeOut: c.fadeOut || 0, duck: c.duck || 0
  }));
  // رسانه‌هایی که واقعاً لازمن (برای باز کردن فایل‌ها)
  const needVideo = [...new Set(scene.video.map((c) => c.mediaId))];
  const needAudio = [...new Set(audio.map((a) => a.mediaId))];
  return { total, scene, texts, audio, needVideo, needAudio };
}
