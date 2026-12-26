// پرده‌ی سبز: رنگ انتخاب‌شده شفاف می‌شه. پیش‌نمایش و اکسپورت هر دو از همین استفاده می‌کنن.
// اول کارت گرافیک (WebGL2)؛ اگه نبود همون حساب رو خود پردازنده انجام می‌ده (کندتر).
import { clamp } from './mathx.js';

export const KEY_DEFAULT = { color: '#1eb450', sim: 50, smooth: 20, spill: 60 };

export function cleanKey(v) {
  if (!v) return undefined;
  const k = { ...KEY_DEFAULT, ...v };
  if (!/^#[0-9a-f]{6}$/i.test(k.color)) k.color = KEY_DEFAULT.color;
  for (const n of ['sim', 'smooth', 'spill']) k[n] = clamp(Number(k[n]) || 0, 0, 100);
  return k;
}

const cb = (r, g, b) => -0.168736 * r - 0.331264 * g + 0.5 * b;
const cr = (r, g, b) => 0.5 * r - 0.418688 * g - 0.081312 * b;

// عددهای لازم از روی تنظیمات کلیپ
export function keyParams(key) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(key.color.slice(i, i + 2), 16) / 255);
  const main = g >= r && g >= b ? 1 : b >= r ? 2 : 0; // کانال غالب رنگ پرده
  return { cb: cb(r, g, b), cr: cr(r, g, b), lo: 0.03 + key.sim * 0.0034, soft: 0.005 + key.smooth * 0.002, spill: key.spill / 100, main };
}

// یه پیکسل (مقدارها ۰ تا ۲۵۵)؛ جواب: [r, g, b, a]
export function keyPixel(r, g, b, p) {
  const d = Math.hypot(cb(r, g, b) / 255 - p.cb, cr(r, g, b) / 255 - p.cr);
  const u = clamp((d - p.lo) / p.soft, 0, 1);
  const out = [r, g, b, Math.round(255 * u * u * (3 - 2 * u))];
  const other = Math.max(out[(p.main + 1) % 3], out[(p.main + 2) % 3]);
  if (out[p.main] > other) out[p.main] -= (out[p.main] - other) * p.spill; // گرفتن ته‌رنگ سبز از لبه‌ها
  return out;
}

const BAND = 128; // تصویر نوار‌نوار حساب می‌شه تا رم کمتری یک‌جا گرفته بشه

// همون حساب keyPixel روی کل داده، بدون ساختن آرایه‌ی تازه برای هر پیکسل
export function keyBuffer(d, p) {
  const m = p.main;
  const a = (m + 1) % 3;
  const b = (m + 2) % 3;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const bl = d[i + 2];
    const x = cb(r, g, bl) / 255 - p.cb;
    const y = cr(r, g, bl) / 255 - p.cr;
    let u = (Math.sqrt(x * x + y * y) - p.lo) / p.soft;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    d[i + 3] = Math.round(255 * u * u * (3 - 2 * u));
    const va = d[i + a];
    const vb = d[i + b];
    const other = va > vb ? va : vb;
    const v = d[i + m];
    if (v > other) d[i + m] = v - (v - other) * p.spill;
  }
}

const VS = `#version 300 es
in vec2 pos; out vec2 uv;
void main(){ uv = vec2(pos.x, -pos.y) * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`;
const FS = `#version 300 es
precision mediump float;
in vec2 uv; out vec4 o;
uniform sampler2D tex; uniform vec2 key; uniform float lo, soft, spill; uniform int main_;
void main(){
  vec3 c = texture(tex, uv).rgb;
  vec2 cc = vec2(dot(c, vec3(-0.168736, -0.331264, 0.5)), dot(c, vec3(0.5, -0.418688, -0.081312)));
  float a = smoothstep(lo, lo + soft, distance(cc, key));
  int i = main_, j = (main_ + 1) % 3, k = (main_ + 2) % 3;
  float other = max(c[j], c[k]);
  if (c[i] > other) c[i] -= (c[i] - other) * spill;
  o = vec4(c * a, a);
}`;

function glKeyer(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const n of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, n, gl.LINEAR);
  for (const n of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE);
  const u = (n) => gl.getUniformLocation(prog, n);
  const at = { key: u('key'), lo: u('lo'), soft: u('soft'), spill: u('spill'), main: u('main_') };
  return (source, w, h, p) => {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform2f(at.key, p.cb, p.cr);
    gl.uniform1f(at.lo, p.lo);
    gl.uniform1f(at.soft, p.soft);
    gl.uniform1f(at.spill, p.spill);
    gl.uniform1i(at.main, p.main);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function cpuKeyer(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  return (source, w, h, p) => {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    for (let y = 0; y < h; y += BAND) {
      const img = ctx.getImageData(0, y, w, Math.min(BAND, h - y));
      keyBuffer(img.data, p);
      ctx.putImageData(img, 0, y);
    }
  };
}

// render(منبع تصویر، عرض، ارتفاع، تنظیمات) ← بوم شفاف‌شده، یا null اگه هیچ راهی نبود
export function createKeyer(canvas) {
  let run = null;
  try { run = glKeyer(canvas) || cpuKeyer(canvas); } catch { /* هیچ‌کدوم نشد */ }
  if (!run) return null;
  return (source, w, h, key) => { run(source, w, h, keyParams(key)); return canvas; };
}
