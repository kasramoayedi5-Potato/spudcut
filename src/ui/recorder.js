// ضبط صدا (وویس‌اوور): از جای سر پخش، همزمان با پخش تایم‌لاین
import { uid } from '../core/project.js';
import { projectLength } from '../core/timeline.js';
import { encodeWav } from '../core/wav.js';
import { fmtTime } from './format.js';
import { toast } from './toast.js';

async function toWav(blob) {
  const ctx = new AudioContext({ sampleRate: 48000 });
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    return { wav: encodeWav(audio.getChannelData(0), audio.sampleRate), duration: audio.duration };
  } finally { ctx.close(); }
}

export async function createRecorder({ button, state, player, media, assets, onSaved = () => {} }) {
  const devices = navigator.mediaDevices;
  let rec = null;
  let busy = false;

  async function hasMic() {
    if (!devices?.getUserMedia || !window.MediaRecorder) return false;
    try { return (await devices.enumerateDevices()).some((d) => d.kind === 'audioinput'); } catch { return false; }
  }
  const update = async () => {
    if (rec) return;
    const ok = await hasMic();
    button.disabled = !ok;
    button.title = ok ? 'ضبط صدا از جای سر پخش' : 'میکروفونی پیدا نشد';
  };

  async function save(chunks, start) {
    const { wav, duration } = await toWav(new Blob(chunks));
    if (duration < 0.2) { toast('ضبط خیلی کوتاه بود'); return; }
    const n = Object.values(state.getProject().media).filter((m) => m.recorded).length + 1;
    const name = `ضبط صدا ${n}.wav`;
    const file = new File([wav], name, { type: 'audio/wav' });
    const id = uid();
    const storage = await media.store(id, { file, handle: null }, () => {});
    const item = { id, name, size: file.size, duration, w: 0, h: 0, kind: 'audio', hasAudio: true, recorded: true, storage };
    state.addMedia(item);
    state.placeAudio(id, start);
    assets.ensure(item);
    onSaved();
  }

  async function begin() {
    const stream = await devices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const start = player.getTime();
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    let timer = 0;
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      rec = null;
      busy = true;
      button.textContent = '🎙 ضبط';
      player.pause();
      try { await save(chunks, start); } catch (err) { toast(`❌ ضبط ذخیره نشد: ${err.message}`); }
      busy = false;
    };
    recorder.start(1000);
    rec = recorder;
    const t0 = Date.now();
    const show = () => { button.textContent = `⏹ توقف ${fmtTime((Date.now() - t0) / 1000)}`; };
    show();
    timer = setInterval(show, 500);
    // اگه سر پخش ته تایم‌لاینه پخش نمی‌کنیم (وگرنه از اول شروع می‌شد)
    if (start < projectLength(state.getProject()) - 0.1) player.play();
  }

  button.onclick = async () => {
    if (rec) { rec.stop(); return; }
    if (busy) return;
    busy = true;
    try { await begin(); } catch (err) {
      toast(err.name === 'NotAllowedError' ? '❌ اجازه‌ی میکروفون داده نشد' : `❌ میکروفون باز نشد: ${err.message}`);
    }
    busy = false;
  };
  devices?.addEventListener?.('devicechange', update);
  await update();
}
