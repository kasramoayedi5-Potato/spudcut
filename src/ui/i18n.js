// رابط انگلیسی: متن‌های فارسیِ صفحه موقع نمایش ترجمه می‌شن (متن پنجره‌ها تو i18nDialogs.js)
import { DIALOGS, DIALOG_PATTERNS } from './i18nDialogs.js';
import { STAGE3, stage3Patterns } from './i18nStage3.js';
const KEY = 'spudcut-lang';
let lang = 'fa';
try { lang = localStorage.getItem(KEY) || 'fa'; } catch {}

const D = `🌿 سبز|🌿 Green
🟠 نارنجی پرکلاغی|🟠 Raven orange
🍓 توت‌فرنگی|🍓 Strawberry
💠 فیروزه‌ای|💠 Turquoise
گزارش|Report
تایم‌لاین|Timeline
تست اول کار|First-run test
یه ویدیوی آماده رو آزمایشی خروجی می‌گیرم تا بهترین راه رو برای این دستگاه انتخاب کنم. ویدیوهای خودت دست نمی‌خوره و چیزی جایی فرستاده نمی‌شه.|I'll export a built-in sample video to pick the best method for this device. Your videos aren't touched and nothing is sent anywhere.
اجازه می‌دم|Allow
بعداً|Later
گوشی رو بچرخون (حالت افقی)|Rotate your phone (landscape)
+ وارد کردن ویدیو یا صدا|+ Import video or audio
وارد کردن ویدیو یا صدا|Import video or audio
آندو (Ctrl+Z)|Undo (Ctrl+Z)
↶ برگرد|↶ Undo
ردو (Ctrl+Y)|Redo (Ctrl+Y)
↷ دوباره|↷ Redo
جهت پروژه|Project orientation
۱۶:۹ افقی|16:9 landscape
۹:۱۶ عمودی|9:16 portrait
ساختن فایل MP4|Create MP4 file
⬇ اکسپورت|⬇ Export
فرمان متنی|Text command
📋 فرمان متنی|📋 Text command
آموزش برنامه|App tutorial
❔ آموزش|❔ Tutorial
رنگ برنامه|App theme
تنظیمات و نصب برنامه|Settings and install
🛠 تنظیمات|🛠 Settings
پروژه‌ی جدید|New project
تمام‌صفحه (فضای بیشتر روی گوشی)|Fullscreen (more room on phones)
رسانه|Media
هنوز ویدیویی نیست.|No videos yet.
«وارد کردن ویدیو یا صدا» رو بزن.|Tap “Import video or audio”.
برو اول|Go to start
پخش / توقف (Space)|Play / pause (Space)
تصویر بزرگ: پنل‌های کناری قایم می‌شن|Big preview: hides side panels
🔍 تصویر بزرگ|🔍 Big preview
ویژگی‌ها|Properties
بستن|Close
یه کلیپ رو انتخاب کن.|Select a clip.
متن روی تصویر|Text on screen
همه‌ی زیرنویس‌های انگلیسی این ترک فارسی می‌شن|Translates all English subtitles on this track to Persian
🌐 ترجمه‌ی زیرنویس‌ها به فارسی|🌐 Translate subtitles to Persian
استایل|Style
جای متن|Text position
اندازه|Size
میزان صدا|Volume
بی‌صدا|Mute
محو شدن اول (فید این)|Fade in
محو شدن آخر (فید اوت)|Fade out
داکینگ: موقع حرف زدن آروم شو|Ducking: lower during speech
چقدر آروم بشه|Ducking amount
حذف سکوت|Silence removal
حساسیت (بیشتر = بیشتر حذف می‌کنه)|Sensitivity (higher = removes more)
مکث‌های بلندتر از|Pauses longer than
✂ سکوت‌ها رو حذف کن|✂ Remove silences
تبدیل حرف‌های این کلیپ به زیرنویس، روی دستگاه خودت|Turns this clip's speech into subtitles, on your device
💬 زیرنویس خودکار|💬 Auto subtitles
صدای این ویدیو تو یه ترک صدای جدا می‌ره|Moves this video's audio to its own track
🔊 جدا کردن صدا از ویدیو|🔊 Detach audio
سرعت|Speed
صدا عوض نشه (موقع تند/کند کردن)|Keep pitch when changing speed
این کلیپ نرم از تو کلیپ قبلی همین ترک درمیاد|Crossfades from the previous clip on this track
🌫 محو از کلیپ قبلی|🌫 Crossfade from previous
✖ برداشتن محو|✖ Remove crossfade
یه فریم ثابت ۲ ثانیه‌ای تو جای سر پخش می‌ذاره|Inserts a 2-second still frame at the playhead
❄ فریز فریم|❄ Freeze frame
اندازه‌ی تصویر (زوم)|Scale (zoom)
جای افقی|Horizontal position
جای عمودی|Vertical position
برگردوندن اندازه و جا|Reset size and position
جا شدن تو کادر|Fit to frame
پرده‌ی سبز (کروما کی)|Green screen (chroma key)
رنگ پرده رو حذف کن|Remove screen color
🎯 رنگ پرده رو از روی تصویر بردار|🎯 Pick screen color from picture
رنگ پرده|Screen color
قدرت حذف|Strength
نرمی لبه|Edge softness
پاک کردن ته‌رنگ|Spill removal
برش تصویر (کراپ)|Crop
از چپ|Left
از بالا|Top
از راست|Right
از پایین|Bottom
ترنزیشن ورود|Transition in
ترنزیشن خروج|Transition out
⧉ تکثیر|⧉ Duplicate
🗑 حذف|🗑 Delete
بکش تا صفحه‌ی پخش بزرگ و کوچیک بشه (دابل‌کلیک: حالت اول)|Drag to resize the preview (double-click: reset)
برش تو جای سر پخش (Ctrl+B)|Split at playhead (Ctrl+B)
✂ برش|✂ Split
حذف کلیپ انتخاب‌شده (Delete). با Shift جای خالی بسته می‌شه|Delete selected clip (Delete). Shift closes the gap
تکثیر کلیپ انتخاب‌شده (Ctrl+D)|Duplicate selected clip (Ctrl+D)
اضافه کردن متن تو جای سر پخش|Add text at playhead
T+ متن|T+ Text
فریز فریم: یه تصویر ثابت ۲ ثانیه‌ای از جای سر پخش|Freeze frame: 2-second still from the playhead
❄ فریز|❄ Freeze
ضبط صدا از جای سر پخش|Record audio from playhead
🎙 ضبط|🎙 Record
اضافه کردن ترک|Add track
+ ترک|+ Track
ترک ویدیو|Video track
ترک صدا|Audio track
ترک متن|Text track
ویژگی‌های کلیپ انتخاب‌شده|Selected clip properties
کوچیک‌تر|Smaller
بزرگ‌تر|Larger
بکش تا تایم‌لاین کوچیک و بزرگ بشه|Drag to resize the timeline
زوم تایم‌لاین|Timeline zoom
فایل‌های موقت و پروکسی|Temporary and proxy files
🧹 موقتی‌ها|🧹 Temp files
اجازه‌ی دسترسی به ویدیوها|Allow access to videos
اکسپورت ویدیو|Export video
رزولوشن|Resolution
فریم‌ریت|Frame rate
کیفیت|Quality
هم‌حجم فایل اصلی|Match source size
کم‌حجم|Small file
متوسط|Medium
بالا|High
شروع اکسپورت|Start export
لغو|Cancel
ذخیره‌ی ویدیو|Save video
پاک کردن فایل موقت|Delete temp file
تایم‌لاین خالیه؛ اول یه ویدیو یا صدا بذار|The timeline is empty; add a video or audio first
این مرورگر اکسپورت رو پشتیبانی نمی‌کنه (کروم جدید لازمه)|This browser can't export (a recent Chrome is needed)
طبق تست دستگاه، ۷۲۰ انتخاب شد (۱۰۸۰ رو هم می‌تونی امتحان کنی).|720 was chosen based on the device test (you can still try 1080).
در حال بررسی ویدیوها…|Checking videos…
اول دکمه‌ی «اجازه‌ی دسترسی به ویدیوها» پایین صفحه رو بزن، بعد دوباره اکسپورت.|First tap “Allow access to videos” at the bottom, then export again.
❌ فضای خالی برای ساختن ویدیو کافی نیست. چند تا از ویدیوهای پروژه رو پاک کن یا کیفیت رو کمتر کن.|❌ Not enough free space. Remove some project videos or lower the quality.
در حال ساختن ویدیو… صفحه رو باز نگه دار و از برنامه بیرون نرو.|Creating video… keep this page open and don't leave the app.
لغو شد و فایل نیمه‌کاره پاک شد.|Cancelled; the partial file was deleted.
در حال لغو…|Cancelling…
فایل موقت پاک شد.|Temp file deleted.
مثل پیش‌فرض پروژه|Project default
تمام تصویر + پس‌زمینه‌ی تار|Whole picture + blurred background
پر کردن کادر (با برش)|Fill frame (crops)
تمام تصویر + نوار سیاه|Whole picture + black bars
این کلیپ بی‌صداست|This clip has no sound
شکل موج هنوز آماده نیست؛ چند ثانیه بعد دوباره بازش کن|Waveform isn't ready; reopen in a few seconds
کل کلیپ سکوت حساب شد؛ حساسیت رو کم کن|The whole clip counts as silence; lower the sensitivity
سکوتی برای حذف پیدا نشد|No silence found
متن|Text
سر پخش رو روی همین کلیپ بذار، بعد دوباره بزن|Put the playhead on this clip, then try again
حالا روی رنگ پرده، تو تصویر، بزن|Now tap the screen color in the picture
روی خود ویدیو بزن|Tap on the video itself
سکوت‌ها حذف شد (با ↶ برمی‌گرده)|Silences removed (↶ brings them back)
سر پخش رو روی همین کلیپ بذار، بعد فریز رو بزن|Put the playhead on this clip, then tap Freeze
اضافه به تایم‌لاین|Add to timeline
پاک کردن از برنامه|Remove from app
هنوز چیزی وارد نشده|Nothing imported yet
تصویر|Picture
صدا|Audio
سرعت و ترنزیشن|Speed & transitions
اینجا نمی‌شه برش زد (سر پخش رو وسط یه کلیپ بذار، نه خیلی نزدیک لبه)|Can't split here (put the playhead inside a clip, away from the edges)
اول یه کلیپ رو انتخاب کن|Select a clip first
سر پخش رو روی یه کلیپ ویدیو بذار، بعد فریز رو بزن|Put the playhead on a video clip, then tap Freeze
میکروفونی پیدا نشد|No microphone found
ضبط خیلی کوتاه بود|Recording was too short
❌ اجازه‌ی میکروفون داده نشد|❌ Microphone permission denied
ذخیره شد ✓|Saved ✓
در حال ذخیره...|Saving...
⚠ ذخیره نشد|⚠ Not saved
پروژه‌ی جدید؟ پروژه‌ی فعلی و ویدیوهایی که تو برنامه کپی شده پاک می‌شن (فایل‌های اصلی خودت دست‌نخورده می‌مونن).|New project? The current project and videos copied into the app will be deleted (your original files stay untouched).
جا کمه؛ دکمه‌ی ⛶ (تمام‌صفحه) بالا رو بزن|Not enough room; tap ⛶ (fullscreen) at the top`;

const map = new Map(`${STAGE3}\n${DIALOGS}\n${D}`.split('\n').map((l) => l.split('|')));
const P = [
  [/^پروکسی: (.+)$/, 'Proxy: $1'],
  [/^❌ خطا تو راه‌اندازی: (.*)$/, '❌ Startup error: $1'],
  [/^جهت (.+) · مدت (.+) · حجم تقریبی ≈ (.+)$/, 'Orientation $1 · length $2 · size ≈ $3'],
  [/^(.+?) · (\S+) گذشته(?: · حدود (\S+) مونده)?$/, (m, a, b, c) => `${a} · ${b} elapsed${c ? ` · about ${c} left` : ''}`],
  [/^✅ ویدیو آماده شد \((.+?)\)\..*$/, '✅ Video ready ($1). Tap “Save video”. After the download finishes, delete the temp file.'],
  [/^✅ ذخیره شد \((.+)\)\.$/, '✅ Saved ($1).'],
  [/^(\S+) ثانیه حذف می‌شه \((\S+) تیکه می‌مونه\)$/, '$1 s will be removed ($2 pieces remain)'],
  [/^(\S+) ث$/, '$1 s'],
  [/^شروع (.+) · طول (.+)$/, 'Start $1 · length $2'],
  [/^«(.+)» از برنامه و تایم‌لاین پاک بشه؟.*$/, 'Remove “$1” from the app and timeline? Your original file stays untouched. (This can’t be undone.)'],
  [/^ضبط صدا (\S+\.wav)$/, 'Recording $1'],
  [/^❌ ضبط ذخیره نشد: (.*)$/, '❌ Recording not saved: $1'],
  [/^آماده‌کردن عکس «(.*)»…$/, 'Preparing photo “$1”…'],
  [/^❌ میکروفون باز نشد: (.*)$/, '❌ Couldn’t open the microphone: $1'],
  [/^⏹ توقف (.+)$/, '⏹ Stop $1'],
  [/^فضای اشغال‌شده‌ی برنامه: (.+) از (.+)$/, 'App storage used: $1 of $2'],
  ...stage3Patterns((s) => tr(s)),
  ...DIALOG_PATTERNS,
];
const digits = (s) => s.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٪/g, '%');

export function tr(text) {
  if (lang !== 'en' || !/[\u0600-\u06FF]/.test(text)) return text;
  const k = text.trim().replace(/\s+/g, ' ');
  let out = map.get(k);
  if (out === undefined) for (const [re, to] of P) if (re.test(k)) { out = k.replace(re, to); break; }
  if (out === undefined) {
    if (!/^[^آ-ی]*$/.test(k)) return text; // ترجمه‌نشده
    out = k; // فقط عدد و علامت فارسی
  }
  return text.match(/^\s*/)[0] + digits(out) + text.match(/\s*$/)[0];
}

const ATTR = ['title', 'placeholder', 'aria-label'];
function walk(node) {
  if (node.nodeType === 3) {
    if (node.parentElement?.closest('textarea, script, style')) return;
    const t = tr(node.data);
    if (t !== node.data) node.data = t;
  } else if (node.nodeType === 1) {
    for (const a of ATTR) {
      const v = node.getAttribute(a);
      if (v && tr(v) !== v) node.setAttribute(a, tr(v));
    }
    node.childNodes.forEach(walk);
  }
}

function addSwitch() {
  const anchor = [...document.querySelectorAll('button')].find((b) => /تنظیمات|Settings/.test(b.textContent));
  if (!anchor) return;
  const b = document.createElement('button');
  b.textContent = lang === 'en' ? 'ENG' : 'فا'; // زبان الان
  b.id = 'langBtn';
  b.title = lang === 'en' ? 'Switch to Persian' : 'تغییر به انگلیسی';
  b.className = anchor.className;
  b.onclick = () => {
    try { localStorage.setItem(KEY, lang === 'en' ? 'fa' : 'en'); } catch {}
    location.reload();
  };
  anchor.after(b);
}

addSwitch();
if (lang === 'en') {
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  const ask = window.confirm.bind(window);
  window.confirm = (m) => ask(tr(String(m)));
  walk(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else walk(m.target);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
