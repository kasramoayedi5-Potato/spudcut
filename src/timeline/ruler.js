// خط‌کش زمان بالای تایم‌لاین
import { fmtTime } from '../ui/format.js';

const STEPS = [0.5, 1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600];

export function renderRuler(el, totalSec, zoom, widthPx) {
  const step = STEPS.find((s) => s * zoom >= 80) || 600;
  const end = Math.max(totalSec, widthPx / zoom);
  const ticks = [];
  for (let t = 0; t <= end; t += step) {
    const tick = document.createElement('div');
    tick.className = 'tick';
    tick.style.left = `${t * zoom}px`;
    tick.textContent = fmtTime(t, false);
    ticks.push(tick);
  }
  el.replaceChildren(...ticks);
}
