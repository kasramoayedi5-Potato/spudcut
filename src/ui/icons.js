// شکلک‌های دکمه‌ها و سربرگ‌ها رو با آیکن وکتور عوض می‌کنه (بدون دست زدن به کار دکمه‌ها)
import { ICONS } from './iconSet.js';

const EMOJI = {
  '↶': 'undo', '↷': 'redo', '⬇': 'download', '📋': 'clipboard', '❔': 'help', '🛠': 'gear', '⛶': 'fullscreen', '⤢': 'exitFull',
  '⏮': 'skipStart', '▶': 'play', '⏸': 'pause', '⏹': 'stop', '🔍': 'search', '↩': 'undo', '✂': 'scissors', '🗑': 'trash', '⧉': 'copy',
  '❄': 'snowflake', '🎙': 'mic', '⚙': 'sliders', '✕': 'close', '✖': 'close', '🌐': 'globe', '🎯': 'target', '💬': 'cc', '🔊': 'volume',
  '🌫': 'fade', '📂': 'folder', '📸': 'camera', '🩺': 'pulse', '🧪': 'flask', '🔓': 'unlock', '🧹': 'broom', '✅': 'check',
  '🎵': 'music', '🎬': 'video', 'T+': 'text'
};
const ALONE = { '+': 'addSmall', '−': 'subSmall', '⚠': 'warn' }; // فقط وقتی کل نوشته‌ی دکمه همینه
const TARGETS = 'button, h3, summary, #mediaList .kind';

const CSS = `
:root { --ic1: #34e6b0; --ic2: #a98bff; }
.ic { width: 1.15em; height: 1.15em; vertical-align: -0.22em; flex: none; fill: url(#icg); pointer-events: none; }
.ic .s, .ic .g { fill: none; stroke: url(#icg); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.ic .g { stroke-width: 3.5; }
.ic .h { fill: none; stroke: var(--card); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.ic .hf { fill: var(--card); }
button.primary .ic, button.on .ic { fill: currentColor; }
button.primary .ic .s, button.on .ic .s { stroke: currentColor; }
button.primary .ic .h { stroke: var(--accent); }
@media (max-width: 1100px) { #btnBig::before { content: none; } #btnBig .ic { width: 18px; height: 18px; } }`;

export const iconSvg = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function match(text) {
  const t = text.trim();
  if (ALONE[t]) return [ALONE[t], ''];
  if (t.startsWith('+ ')) return ['addSmall', t.slice(1)];
  const key = Object.keys(EMOJI).find((k) => t.startsWith(k));
  return key ? [EMOJI[key], t.slice(key.length).replace(/^\uFE0F/, '')] : null;
}

function decorate(el) {
  for (const node of [...el.childNodes]) {
    if (node.nodeType !== 3) continue;
    const found = match(node.nodeValue);
    if (!found) continue;
    const box = document.createElement('template');
    box.innerHTML = iconSvg(found[0]);
    node.before(box.content);
    node.nodeValue = found[1];
  }
}

export function startIcons() {
  if (typeof MutationObserver === 'undefined' || !document.body) return;
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
  // گرادیان مشترک؛ رنگش از تم میاد
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="icg" gradientUnits="userSpaceOnUse" x1="2" y1="4" x2="22" y2="20"><stop offset="0" style="stop-color:var(--ic1)"/><stop offset="1" style="stop-color:var(--ic2)"/></linearGradient></defs></svg>');
  const scan = (root) => {
    if (root.matches?.(TARGETS)) decorate(root);
    root.querySelectorAll?.(TARGETS).forEach(decorate);
  };
  scan(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.target.nodeType === 1) { const host = m.target.closest(TARGETS); if (host) decorate(host); }
      m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); });
    }
  }).observe(document.body, { childList: true, subtree: true });
}
