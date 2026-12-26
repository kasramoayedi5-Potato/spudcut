// همه‌ی آیکن‌های دو برگه‌ی طرح، به‌صورت وکتور (کادر ۲۴×۲۴). s = خطی، f = توپر
const s = (d) => `<path class="s" d="${d}"/>`;
const f = (d) => `<path d="${d}"/>`;
const c = (x, y, r, k = '') => `<circle ${k && `class="${k}" `}cx="${x}" cy="${y}" r="${r}"/>`;
const r = (x, y, w, h, rx = 2, k = '') => `<rect ${k && `class="${k}" `}x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
const h = (d) => `<path class="h" d="${d}"/>`; // خط تیره‌ی روی شکل توپر
const disc = (d) => c(12, 12, 10) + h(d);
const lens = (d = '') => c(10, 10, 6.5, 's') + s(`M15 15l6 6${d}`);
const spk = f('M3 9h4l6-5v16l-6-5H3z');
const corners = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5';
const tray = 'M4 20h16';
const cloud = f('M7 19a5 5 0 01-.6-10A6 6 0 0118 10a4.500 4.500 0 01-.5 9z');

export const ICONS = {
  // پخش
  play: f('M6 4l14 8-14 8z'), pause: r(5, 4, 5, 16, 1.500) + r(14, 4, 5, 16, 1.500), stop: r(5, 5, 14, 14),
  skipStart: f('M20 4L8 12l12 8z') + r(4, 4, 3, 16, 1), skipEnd: f('M4 4l12 8-12 8z') + r(17, 4, 3, 16, 1),
  rewind: f('M12 5L2 12l10 7zM22 5l-10 7 10 7z'), forward: f('M2 5l10 7-10 7zM12 5l10 7-10 7z'),
  loop: s('M19 8a8 8 0 00-14 1M5 16a8 8 0 0014-1M19 4v4h-4M5 20v-4h4'),
  timer: c(12, 13, 8, 's') + s('M12 13l4-4M10 2h4'),
  shuffle: s('M3 7h4l10 10h4M3 17h4l10-10h4M18 4l3 3-3 3M18 14l3 3-3 3'),
  volumeLow: spk + s('M16.500 9a4 4 0 010 6'), volume: spk + s('M16 9a4 4 0 010 6M18.500 6a8 8 0 010 12'),
  mute: spk + s('M16 9l6 6M22 9l-6 6'), fullscreen: s(corners), exitFull: s('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'),
  // ابزار ادیت
  scissors: c(6, 6, 3, 's') + c(6, 18, 3, 's') + s('M8 8l12 11M8 16L20 5'),
  crop: s('M6 2v16h16M2 6h16v16'), wand: s('M4 20L15 9M15 3v3M21 9h-3M19 5l-2 2M7 4v4M5 6h4'),
  eraser: f('M3 15L13 5l8 8-8 8H9z'), brush: f('M3 21c0-4 1-7 5-7l3 3c0 4-4 4-8 4zM10 12l8-9 3 3-9 8z'),
  text: f('M4 4h16v4h-6v12h-4V8H4z'), image: r(3, 4, 18, 16, 3, 's') + c(9, 9, 1.800) + f('M5 18l5-6 3 3 3-4 4 7z'),
  droplet: f('M12 3c4 6 7 8 7 12a7 7 0 01-14 0c0-4 3-6 7-12z'),
  palette: f('M12 2a10 10 0 100 20c3 0 1-4 3-5s7 1 7-5S17 2 12 2z') + h('M7 11h.1M10 7h.1M15 7h.1'),
  sliders: s('M3 6h18M3 12h18M3 18h18') + c(15, 6, 2.200) + c(8, 12, 2.200) + c(16, 18, 2.200),
  marquee: s(corners + 'M9 9h6v6H9z'), layersCopy: r(3, 3, 12, 12, 2, 's') + r(9, 9, 12, 12),
  history: s('M4 12a8 8 0 108-8 9 9 0 00-6 3M5 3v5h5M12 8v5l3 2'),
  trash: f('M5 8h14l-1.500 13h-11zM4 4h5l1-2h4l1 2h5v2.500H4z'),
  undo: s('M9 5L4 10l5 5M4 10h11a5 5 0 010 10h-3'), redo: s('M15 5l5 5-5 5M20 10H9a5 5 0 000 10h3'),
  // تایم‌لاین و جابه‌جایی
  pin: f('M12 2a7 7 0 017 7c0 5-7 13-7 13S5 14 5 9a7 7 0 017-7z') + h('M12 9h.1'),
  marker: f('M6 3h12v8l-6 6-6-6z') + s('M12 16v6'), ruler: r(2, 8, 20, 8) + h('M7 8v4M12 8v4M17 8v4'),
  list: s('M4 6h16M4 12h16M4 18h16'), mirror: f('M3 4l8 8-8 8zM21 4l-8 8 8 8z'),
  splitArrows: s('M10 4v16M14 4v16M6 8l-4 4 4 4M18 8l4 4-4 4'),
  left: s('M20 12H4M10 6l-6 6 6 6'), right: s('M4 12h16M14 6l6 6-6 6'),
  zoomOut: lens('M7 10h6'), zoomIn: lens('M7 10h6M10 7v6'), search: lens(),
  resize: s('M4 9V4h5M20 15v5h-5M5 5l14 14'), bars: s('M9 4v16M15 4v16'),
  wave: s('M3 10v4M7 7v10M11 3v18M15 7v10M19 9v6'), bookmark: f('M6 3h12v18l-6-4-6 4z'),
  camera: f('M3 7h4l2-3h6l2 3h4v13H3z') + h('M12 13h.1'), video: r(2, 6, 13, 12, 3) + f('M16 10l6-4v12l-6-4z'),
  // نمایش
  eye: s('M2 12q10-13 20 0-10 13-20 0z') + c(12, 12, 3), eyeOff: s('M2 12q10-13 20 0-10 13-20 0zM4 3l16 18') + c(12, 12, 2),
  grid: r(3, 3, 8, 8) + r(13, 3, 8, 8) + r(3, 13, 8, 8) + r(13, 13, 8, 8),
  panels: r(3, 3, 18, 7) + r(3, 13, 8, 8) + r(13, 13, 8, 8),
  // صدا، افکت، متن
  mic: r(9, 2, 6, 12, 3) + s('M5 11a7 7 0 0014 0M12 18v4M8 22h8'),
  music: c(7, 18, 3) + c(18, 16, 3) + s('M10 18V5l11-2v13'), equalizer: s('M5 21v-8M10 21V4M15 21v-11M20 21v-5'),
  headphones: s('M4 15v-3a8 8 0 0116 0v3') + r(3, 13, 5, 8) + r(16, 13, 5, 8),
  levels: s('M4 21v-5M9 21v-9M14 21V8M19 21V4'),
  star: f('M12 2l3 6.500 7 .8-5 5 1.500 7-6.500-3.700L5.500 21.300l1.500-7-5-5 7-.8z'),
  layers: f('M12 3l10 5-10 5L2 8z') + s('M3 13l9 4.500 9-4.500M3 17l9 4.500 9-4.500'),
  cube: f('M12 2l9 5v10l-9 5-9-5V7z') + h('M3 7l9 5 9-5M12 12v10'), focus: s(corners) + c(12, 12, 3.500),
  cc: r(2, 5, 20, 14, 3) + h('M10 10a2.500 2.500 0 100 4M18 10a2.500 2.500 0 100 4'),
  subtitles: r(2, 4, 20, 16, 3) + h('M6 11h12M6 15h8'),
  // پرونده و خروجی
  folder: f('M2 5h7l2 3h11v12H2z'), file: f('M5 2h10l5 5v15H5z'),
  download: s('M12 3v12M7 10l5 5 5-5' + tray), upload: s('M12 16V4M7 9l5-5 5 5' + tray),
  cloudDown: cloud + h('M12 10v6M9.500 13.500L12 16l2.500-2.500'), cloudUp: cloud + h('M12 16v-6M9.500 12.500L12 10l2.500 2.500'),
  cloudAdd: cloud + h('M12 10v6M9 13h6'), save: f('M3 3h14l4 4v14H3z') + h('M8 4v4h7V4M8 20v-6h8v6'),
  share: c(18, 5, 3) + c(6, 12, 3) + c(18, 19, 3) + s('M6 12l12-7M6 12l12 7'), more: c(5, 12, 2) + c(12, 12, 2) + c(19, 12, 2),
  youtube: r(2, 5, 20, 14, 4) + '<path class="hf" d="M10 9l6 3-6 3z"/>', send: f('M22 3L2 11l6 3 1 7 4-4 5 4z'),
  clipboard: r(5, 4, 14, 18) + h('M9 4h6M9 11h6M9 15h6'), copy: r(8, 8, 13, 13) + s('M16 4H4v12'),
  // ابزارها و چیدمان
  cursor: f('M5 2l15 11h-7l4 7-3.500 2-3.500-7-5 5z'),
  hand: f('M7 13V6a1.500 1.500 0 013 0V4a1.500 1.500 0 013 0v2a1.500 1.500 0 013 0v2a1.500 1.500 0 013 0v7c0 9-9 9-12 4l-4-6c1-2 3-1 4 0z'),
  eyedropper: s('M4 20l1-4 9-9 3 3-9 9z') + f('M13 5l6 6 2-4a3 3 0 00-4-4z'),
  measure: f('M3 16L16 3l5 5L8 21z') + h('M7 13l2 2M10 10l2 2M13 7l2 2'),
  target: c(12, 12, 7, 's') + c(12, 12, 2.500) + s('M12 2v4M12 18v4M2 12h4M18 12h4'),
  move: s('M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'),
  alignLeft: s('M4 3v18M8 7h12M8 12h8M8 17h11'), distribute: s('M4 3h16M4 21h16') + r(9, 7, 6, 10, 1),
  inset: r(3, 3, 18, 18, 3, 's') + r(8, 8, 8, 8, 1), flipV: f('M12 3l6 7H6zM5 21l7-7 7 7z'),
  rotate: s('M20 12a8 8 0 11-3-6M18 2v5h-5'), flipH: f('M10 4v16H3zM14 9l7 11h-7z'), frame: s(corners) + f('M7 17l5-8 5 8z'),
  // ناوبری و متفرقه
  home: f('M2 11l10-9 10 9h-3v10h-5v-6h-4v6H5V11z'),
  gear: c(12, 12, 6, 'g') + s('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'),
  bell: f('M12 2a7 7 0 017 7v6l2 3H3l2-3V9a7 7 0 017-7zM9 20h6a3 3 0 01-6 0z'),
  help: disc('M9 9.500a3 3 0 115 2c-1.500 1-2 1.500-2 3M12 18h.1'), info: disc('M12 11v6M12 7h.1'),
  gift: r(3, 8, 18, 5, 1) + r(5, 14, 14, 8, 1) + s('M12 8C4 8 6 1 12 8c6-7 8 0 0 0'),
  heart: f('M12 21C-4 11 5-1 12 7c7-8 16 4 0 14z'), flag: s('M5 22V3') + f('M5 3h15l-4 5 4 5H5z'),
  tag: f('M3 3h9l10 10-9 9L3 12z') + h('M8 8h.1'), bolt: f('M14 2L4 14h7l-1 8 10-12h-7z'),
  link: s('M10 14l4-4M9 7l3-3a4.500 4.500 0 016 6l-3 3M15 17l-3 3a4.500 4.500 0 01-6-6l3-3'),
  // وضعیت‌ها
  check: disc('M7 12l3.500 3.500L17 9'), alert: disc('M12 7v6M12 17h.1'), error: disc('M8 8l8 8M16 8l-8 8'),
  minus: disc('M7 12h10'), plus: disc('M12 7v10M7 12h10'), close: s('M6 6l12 12M18 6L6 18'),
  addSmall: s('M12 5v14M5 12h14'), subSmall: s('M5 12h14'), warn: f('M12 2l11 19H1z') + h('M12 9v5M12 17.500h.1'),
  circle: c(12, 12, 9, 's'), dot: c(12, 12, 10), radio: c(12, 12, 9, 's') + c(12, 12, 4),
  box: r(3, 3, 18, 18, 3, 's'), boxOn: r(3, 3, 18, 18, 3) + h('M7 12l3.500 3.500L17 9'), square: r(3, 3, 18, 18, 3),
  toggleOn: r(1, 6, 22, 12, 6) + '<circle class="hf" cx="17" cy="12" r="4"/>', toggleOff: r(2, 7, 20, 10, 5, 's') + c(8, 12, 3),
  spinner: s('M12 3a9 9 0 109 9'), slider: s('M2 12h20') + c(15, 12, 4), dropdown: f('M5 8h14l-7 9z'),
  // مخصوص خود برنامه (تو برگه‌ها نبود)
  snowflake: s('M12 2v20M3 7l18 10M21 7L3 17M9 3l3 3 3-3M9 21l3-3 3 3'),
  globe: c(12, 12, 9, 's') + s('M3 12h18M12 3c-6 6-6 12 0 18M12 3c6 6 6 12 0 18'),
  pulse: s('M2 13h4l3-8 5 15 3-7h5'), flask: s('M9 2h6M10 2v6L4 20h16L14 8V2') + f('M7 15h10l2 4H5z'),
  unlock: r(4, 11, 16, 11) + s('M8 11V7a4 4 0 018-1'), broom: s('M20 3l-8 8') + f('M9 9l6 6-3 7c-4 0-9-4-10-8z'),
  fade: r(3, 5, 6, 14) + s('M13 6v12M17 8v8M21 10v4'),
};
