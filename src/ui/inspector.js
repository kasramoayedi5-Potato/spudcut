// پنل ویژگی‌های کلیپ انتخاب‌شده: صدا، سرعت، فریز، اندازه و جای تصویر، کراپ، ترنزیشن، متن و استایلش، تکثیر و حذف
import { clipLen, isHold, isText, speedOf, trackType } from '../core/timeline.js';
import { TRANSITIONS } from '../core/layout.js';
import { canCrossfade } from '../core/crossfade.js';
import { KEY_DEFAULT } from '../core/keyer.js';
import { SILENCE_DEFAULT, speechRanges, removedSeconds } from '../core/silence.js';
import { DUCK_DEFAULT } from '../core/duck.js';
import { POSITIONS, STYLES } from '../core/textStyle.js';
import { atPlayhead } from '../core/motion.js';
import { createMotionBox } from './motionBox.js';
import { fmtTime } from './format.js';
import { toast } from './toast.js';

const $ = (id) => document.getElementById(id);
const FITS = { '': 'مثل پیش‌فرض پروژه', blur: 'تمام تصویر + پس‌زمینه‌ی تار', cover: 'پر کردن کادر (با برش)', contain: 'تمام تصویر + نوار سیاه' };

const fill = (select, map) => { select.innerHTML = Object.entries(map).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); };
const pctText = (v) => `${Math.round(v)}٪`;

// اسلایدرهای ساده: id، خوندن مقدار از کلیپ، ساختن patch از مقدار اسلایدر، متن کنارش
const SLIDERS = [
  { id: 'insVol', get: (c) => (c.vol === undefined ? 1 : c.vol) * 100, patch: (v) => ({ vol: v / 100 }), text: pctText },
  { id: 'insFi', get: (c) => c.fadeIn || 0, patch: (v) => ({ fadeIn: v }), text: (v) => `${v.toFixed(1)} ث` },
  { id: 'insFo', get: (c) => c.fadeOut || 0, patch: (v) => ({ fadeOut: v }), text: (v) => `${v.toFixed(1)} ث` },
  { id: 'insSpeed', get: (c) => speedOf(c) * 100, patch: (v) => ({ speed: v / 100 }), text: (v) => `×${(v / 100).toFixed(2)}` },
  { id: 'insScale', get: (c) => (c.scale || 1) * 100, patch: (v) => ({ scale: v / 100 }), text: pctText },
  { id: 'insX', get: (c) => (c.x || 0) * 100, patch: (v) => ({ x: v / 100 }), text: pctText },
  { id: 'insY', get: (c) => (c.y || 0) * 100, patch: (v) => ({ y: v / 100 }), text: pctText },
  ...[['insCL', 'l'], ['insCT', 't'], ['insCR', 'r'], ['insCB', 'b']].map(([id, k]) => (
    { id, get: (c) => ((c.crop || {})[k] || 0) * 100, patch: (v) => ({ crop: { [k]: v / 100 } }), text: pctText })),
  { id: 'insTrInDur', get: (c) => ((c.vIn && c.vIn.dur) || 0.5) * 10, patch: (v, c) => ({ vIn: { type: (c.vIn && c.vIn.type) || 'fade', dur: v / 10 } }), text: (v) => `${(v / 10).toFixed(1)} ث` },
  { id: 'insTrOutDur', get: (c) => ((c.vOut && c.vOut.dur) || 0.5) * 10, patch: (v, c) => ({ vOut: { type: (c.vOut && c.vOut.type) || 'fade', dur: v / 10 } }), text: (v) => `${(v / 10).toFixed(1)} ث` },
  { id: 'insDuck', get: (c) => (c.duck || DUCK_DEFAULT) * 100, patch: (v) => ({ duck: v / 100 }), text: pctText },
  ...[['insKeySim', 'sim'], ['insKeySmooth', 'smooth'], ['insKeySpill', 'spill']].map(([id, k]) => (
    { id, get: (c) => (c.key || KEY_DEFAULT)[k], patch: (v) => ({ key: { [k]: v } }), text: pctText })),
  { id: 'insTSize', get: (c) => (c.size || 1) * 100, patch: (v) => ({ size: v / 100 }), text: pctText }
];

// رنگ ویدیو تو نقطه‌ی کلیک‌شده (میانگین یه تکه‌ی کوچیک)
function colorAt(el, x, y) {
  const box = el.getBoundingClientRect();
  const u = (x - box.left) / box.width;
  const v = (y - box.top) / box.height;
  if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1)) return null;
  const canvas = el.ownerDocument.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(el, Math.max(0, u * el.videoWidth - 3), Math.max(0, v * el.videoHeight - 3), 6, 6, 0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

export function createInspector({ state, timeline, player, assets, onSubtitles = () => {}, onTranslate = () => {} }) {
  let editing = false; // یه «کشیدن» (مثلاً اسلایدر) شروع شده و آندو ثبت شده

  const selected = () => {
    const id = timeline.getSelected();
    return id ? state.getProject().clips.find((c) => c.id === id) || null : null;
  };

  fill($('insTStyle'), Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.name])));
  fill($('insTPos'), POSITIONS);
  fill($('insFit'), FITS);
  fill($('insTrIn'), TRANSITIONS);
  fill($('insTrOut'), TRANSITIONS);

  $('insSilLevel').value = String(SILENCE_DEFAULT.level);
  $('insSilGap').value = String(SILENCE_DEFAULT.gap);

  // تیکه‌هایی که می‌مونن، با تنظیمات الان؛ و نوشتن نتیجه زیر اسلایدرها
  function silence() {
    const level = Number($('insSilLevel').value);
    const gap = Number($('insSilGap').value);
    $('insSilLevelVal').textContent = pctText(level);
    $('insSilGapVal').textContent = `${gap.toFixed(1)} ث`;
    const c = selected();
    let ranges = null;
    let note = '';
    if (c && !isText(c) && !isHold(c) && $('insSilence').open) {
      const peaks = assets?.get(c.mediaId).peaks;
      if (c.mute) note = 'این کلیپ بی‌صداست';
      else if (!peaks) note = 'شکل موج هنوز آماده نیست؛ چند ثانیه بعد دوباره بازش کن';
      else {
        const opts = { from: c.in, to: c.out, level, gap, speed: speedOf(c) };
        const found = speechRanges(peaks, opts);
        const cut = found.length ? removedSeconds(found, c.in, c.out, opts.speed) : 0;
        if (!found.length) note = 'کل کلیپ سکوت حساب شد؛ حساسیت رو کم کن';
        else if (cut < 0.05) note = 'سکوتی برای حذف پیدا نشد';
        else { ranges = found; note = `${cut.toFixed(1)} ثانیه حذف می‌شه (${found.length} تیکه می‌مونه)`; }
      }
    }
    $('insSilInfo').textContent = note;
    $('insSilRun').disabled = !ranges;
    return ranges;
  }

  function refresh() {
    const clip = selected();
    $('insEmpty').hidden = !!clip;
    $('insBody').hidden = !clip;
    if (!clip) return;
    const p = state.getProject();
    const text = isText(clip);
    const hold = isHold(clip);
    const info = p.media[clip.mediaId];
    const isVideo = !text && trackType(p, clip) === 'video';
    const hasAudio = !text && !hold && info && info.hasAudio !== false;
    $('insTitle').textContent = text ? 'متن' : `${hold ? '❄ ' : ''}${info ? info.name : '؟'}`;
    $('insInfo').textContent = `شروع ${fmtTime(clip.start)} · طول ${fmtTime(clipLen(clip))}`;
    $('insTextSec').hidden = !text;
    $('insAudioSec').hidden = !hasAudio;
    $('insSpeedSec').hidden = text || hold;
    $('insPitch').checked = !!clip.keepPitch;
    $('insXfadeSec').hidden = !canCrossfade(p, clip);
    $('insXfade').textContent = clip.xfade ? '✖ برداشتن محو' : '🌫 محو از کلیپ قبلی';
    $('insVideoSec').hidden = !isVideo;
    $('insTrSec').hidden = !isVideo;
    $('insFreeze').hidden = hold;
    $('insSubs').hidden = !hasAudio || clip.mute;
    $('insDetach').hidden = !hasAudio || trackType(p, clip) !== 'video' || clip.mute;
    if (text && document.activeElement !== $('insText')) $('insText').value = clip.text;
    if (text) { $('insTStyle').value = clip.style || 'classic'; $('insTPos').value = clip.pos || 'bottom'; }
    if (hasAudio) {
      $('insMute').checked = !!clip.mute;
      const len = clipLen(clip);
      // داکینگ فقط برای صداهای ترک صدا (موزیک)
      $('insDuckBox').hidden = trackType(p, clip) !== 'audio';
      $('insDuckOn').checked = !!clip.duck;
      $('insDuck').disabled = !clip.duck;
      silence();
      for (const id of ['insFi', 'insFo']) $(id).max = String(Math.max(0.1, Math.min(5, len)));
    }
    if (isVideo) {
      $('insFit').value = clip.fit || '';
      $('insKeyOn').checked = !!clip.key;
      $('insKeyColor').value = (clip.key || KEY_DEFAULT).color;
      for (const id of ['insKeySim', 'insKeySmooth', 'insKeySpill']) $(id).disabled = !clip.key;
      $('insTrIn').value = (clip.vIn && clip.vIn.type) || 'none';
      $('insTrOut').value = (clip.vOut && clip.vOut.type) || 'none';
    }
    for (const s of SLIDERS) {
      const input = $(s.id);
      if (input.closest('[hidden]')) continue;
      const v = s.get(atPlayhead(clip));
      input.value = String(v);
      const label = $(`${s.id}Val`);
      if (label) label.textContent = s.text(Number(input.value));
    }
  }

  const begin = () => { if (!editing) { state.checkpoint(); editing = true; } };
  const finish = () => { if (editing) { editing = false; state.endEdit(); } };
  const set = (patch) => { const c = selected(); if (c) state.setClipProps(c.id, patch); };

  for (const s of SLIDERS) {
    const input = $(s.id);
    input.addEventListener('pointerdown', begin);
    input.addEventListener('input', () => { begin(); const c = selected(); if (c) state.setClipProps(c.id, s.patch(Number(input.value), c)); });
    input.addEventListener('change', finish);
  }
  const pickType = (key, durId) => () => {
    const c = selected();
    if (!c) return;
    const type = $(key === 'vIn' ? 'insTrIn' : 'insTrOut').value;
    state.checkpoint();
    state.setClipProps(c.id, { [key]: { type, dur: Number($(durId).value) / 10 || 0.5 } });
    state.endEdit();
  };
  $('insTrIn').addEventListener('change', pickType('vIn', 'insTrInDur'));
  $('insTrOut').addEventListener('change', pickType('vOut', 'insTrOutDur'));
  for (const [id, key] of [['insFit', 'fit'], ['insTStyle', 'style'], ['insTPos', 'pos']]) {
    $(id).addEventListener('change', () => { begin(); set({ [key]: $(id).value }); finish(); });
  }
  $('insPitch').addEventListener('change', () => { begin(); set({ keepPitch: $('insPitch').checked }); finish(); });
  $('insXfade').onclick = () => { const c = selected(); if (c) state.crossfade(c.id); };
  $('insMute').addEventListener('change', () => { begin(); set({ mute: $('insMute').checked }); finish(); });
  const once = (patch) => { begin(); set(patch); finish(); };
  $('insDuckOn').addEventListener('change', () => once({ duck: $('insDuckOn').checked ? DUCK_DEFAULT : 0 }));
  $('insKeyOn').addEventListener('change', () => once({ key: $('insKeyOn').checked ? {} : null }));
  $('insKeyColor').addEventListener('change', () => once({ key: { color: $('insKeyColor').value } }));
  $('insKeyPick').onclick = () => {
    const c = selected();
    if (!c) return;
    const slot = player.slots.slotOf(c.id);
    if (!slot) { toast('سر پخش رو روی همین کلیپ بذار، بعد دوباره بزن'); return; }
    player.pause();
    $('props').classList.remove('open'); // تو گوشی پنل جلوی تصویر رو نگیره
    toast('حالا روی رنگ پرده، تو تصویر، بزن');
    const stage = $('stage');
    stage.addEventListener('pointerdown', (e) => {
      e.stopImmediatePropagation();
      const color = colorAt(slot.el, e.clientX, e.clientY);
      if (!color) { toast('روی خود ویدیو بزن'); return; }
      begin(); set({ key: { color } }); finish();
    }, { capture: true, once: true });
  };
  for (const id of ['insSilLevel', 'insSilGap']) $(id).addEventListener('input', silence);
  $('insSilence').addEventListener('toggle', silence);
  assets?.onChange(silence);
  $('insSilRun').onclick = () => {
    const c = selected();
    const ranges = c && silence();
    if (!ranges) return;
    const id = state.keepRanges(c.id, ranges);
    if (id) { timeline.select(id); toast('سکوت‌ها حذف شد (با ↶ برمی‌گرده)'); }
  };
  $('insText').addEventListener('focus', begin);
  $('insText').addEventListener('input', () => set({ text: $('insText').value }));
  $('insText').addEventListener('blur', finish);
  $('insTfReset').onclick = () => { begin(); set({ clearKeys: true, ax: 0, ay: 0, curve: 0, rot: 0, sx: 1, sy: 1, flipH: false, flipV: false, scale: 1, x: 0, y: 0, crop: { l: 0, t: 0, r: 0, b: 0 } }); finish(); };
  $('insFreeze').onclick = () => {
    const c = selected();
    if (!c) return;
    const id = state.addFreeze(c.id, player.getTime());
    if (id) timeline.select(id); else toast('سر پخش رو روی همین کلیپ بذار، بعد فریز رو بزن');
  };
  $('insSubs').onclick = () => { const c = selected(); if (c) onSubtitles(c.id); };
  $('insTranslate').onclick = () => { const c = selected(); if (c) onTranslate(c.id); };
  $('insDetach').onclick = () => { const c = selected(); if (c) state.detachAudio(c.id); };
  $('insDup').onclick = () => { const c = selected(); const id = c && state.duplicateClip(c.id); if (id) timeline.select(id); };
  $('insDel').onclick = () => { const c = selected(); if (c) state.removeClip(c.id); };

  $('btnProps').onclick = () => $('props').classList.toggle('open');
  $('btnPropsClose').onclick = () => $('props').classList.remove('open');

  const motion = createMotionBox({ host: $('insVideoSec'), state, player, selected, begin, finish });
  state.subscribe(() => { refresh(); motion.refresh(); });
  timeline.onSelect(() => motion.refresh());
  // وقتی سر پخش جابه‌جا می‌شه، عددهای کلیپِ کلیددار تازه بشن
  let seen = 0;
  const tick = setInterval(() => {
    const t = player.getTime();
    if (t !== seen && selected()?.kf && !editing) { seen = t; refresh(); motion.refresh(); }
  }, 250);
  tick.unref?.();
  timeline.onSelect(refresh);
  refresh();
  return { refresh };
}
